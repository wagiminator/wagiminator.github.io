# helpers of build.py: reading a GLB, the views of a four-view sheet, writing the GLB
import json,io,struct,numpy as np
from PIL import Image
from scipy import ndimage
def load(f):
    d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];g=json.loads(d[20:20+n]);b=d[28+n:]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);T={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
        st=v.get('byteStride');
        if st and st!=k*np.dtype(T).itemsize: return np.stack([np.frombuffer(b,T,k,o+i*st) for i in range(a['count'])])
        return np.frombuffer(b,T,a['count']*k,o).reshape(-1,k)
    p=g['meshes'][0]['primitives'][0];A=p['attributes'];M=g['materials'][p['material']];tx=(M['pbrMetallicRoughness'].get('baseColorTexture') or M['emissiveTexture'])['index'];im=g['images'][g['textures'][tx].get('source',0)];v=g['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
    return acc(A['POSITION']).astype('f8'),acc(A['TEXCOORD_0']),acc(p['indices']).reshape(-1,3).astype('i8'),np.asarray(Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGB'))
def weld(P,F,tol=1e-5):
    q=np.round(P/tol).astype('i8');u,i,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);F=inv.reshape(-1)[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return P[i],F
def cells(path,rects=None,mirror=False):
    S=np.asarray(Image.open(path).convert('RGB')).astype('f4');H,W=S.shape[:2];r={}
    R0=dict(side=[0,0,W//2,H//2],top=[W//2,0,W,H//2],front=[0,H//2,W//2,H],rear=[W//2,H//2,W,H])
    for k,z in R0.items():
        x,y,x2,y2=(rects or {}).get(k,z);I=S[y:y2,x:x2]
        if mirror and k in('side','top'):I=I[:,::-1] if k=='side' else I[::-1,::-1]
        bg=np.median(np.concatenate([I[:6].reshape(-1,3),I[:,:6].reshape(-1,3),I[:,-6:].reshape(-1,3)]),0);d=np.abs(I-bg).max(2);m=ndimage.binary_opening(d>30,iterations=1)
        l,n=ndimage.label(m)
        if n: sz=ndimage.sum(m,l,range(1,n+1));m=np.isin(l,1+np.nonzero(sz>sz.max()*.002)[0])
        mo=ndimage.binary_opening(m,np.ones((1,13 if k=='side' else 9)))
        ys=np.nonzero(mo.sum(1)>2)[0];xs=np.nonzero(m.sum(0)>2)[0];r[k]=(I,m,(xs[0],ys[0],xs[-1]+1,ys[-1]+1))
    return r
def json_out(out,parts,img,c):
    B=b'';views=[];acc=[];nodes=[];meshes=[]
    def add(a,ty,tgt):
        nonlocal B
        B+=b'\0'*(-len(B)%4);views.append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes,target=tgt));B+=a.tobytes();x=dict(bufferView=len(views)-1,componentType={'f':5126,'u':5123}[a.dtype.kind],count=len(a),type=ty)
        if ty=='VEC3':x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        acc.append(x);return len(acc)-1
    f=lambda a:a.astype('<f4')
    for nm,p,n,u,i in parts:
        meshes.append(dict(name=nm,primitives=[dict(attributes=dict(POSITION=add(f(p),'VEC3',34962),NORMAL=add(f(n),'VEC3',34962),TEXCOORD_0=add(f(u),'VEC2',34962)),indices=add(i.reshape(-1).astype('<u2'),'SCALAR',34963),material=0)]));nodes.append(dict(name=nm,mesh=len(meshes)-1))
    mats=[dict(name='m',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.85))]
    if 'plug' in c:
        x,y,r=c['plug'];a=np.arange(16)/16*2*np.pi;p=np.concatenate([[[0,0,0]],np.stack([np.cos(a)*r,0*a,np.sin(a)*r],1)]);n=np.tile([0,1,0],(17,1));i=np.array([[0,(k+1)%16+1,k+1] for k in range(16)]);mats.append(dict(pbrMetallicRoughness=dict(baseColorFactor=[.0356,.0423,.0252,1],metallicFactor=0,roughnessFactor=.9)))
        meshes.append(dict(name='plug',primitives=[dict(attributes=dict(POSITION=add(f(p),'VEC3',34962),NORMAL=add(f(n),'VEC3',34962)),indices=add(i.reshape(-1).astype('<u2'),'SCALAR',34963),material=1)]));nodes.append(dict(name='plug',mesh=len(meshes)-1,translation=[x,y,0]))
    if 'mast' in c:nodes.append(dict(name='mast',translation=c['mast']))
    B+=b'\0'*(-len(B)%4);views.append(dict(buffer=0,byteOffset=len(B),byteLength=len(img)));B+=img;B+=b'\0'*(-len(B)%4)
    g=dict(asset=dict(version='2.0'),extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(B))],materials=mats,textures=[dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=0)))],samplers=[dict(magFilter=9729,minFilter=9987)],images=[dict(mimeType='image/webp',bufferView=len(views)-1)])
    j=json.dumps(g).encode();j+=b' '*(-len(j)%4);open(out,'wb').write(b'glTF'+struct.pack('<II',2,28+len(j)+len(B))+struct.pack('<I',len(j))+b'JSON'+j+struct.pack('<I',len(B))+b'BIN\0'+B)
