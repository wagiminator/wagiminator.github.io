# Builds the low-poly unit models: python3 -I build.py units.json <id,id,...> <output folder>
#  raw/<id>.glb: the detailed model (front +z), sheet/<id>.png: side, top, front and rear view in one picture.
#  The shape is simplified without its texture, the running gear (round wheels, closed tracks) and the gun barrels are
#  built anew, the hull is closed under the turret, and the colours are painted on from the four views.
#  Then: gltf-transform meshopt <file> <file>. Needs numpy scipy pillow xatlas embreex pymeshlab shapely mapbox_earcut fast_simplification
import sys,json,io,os,numpy as np,xatlas,fast_simplification as fs
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
from scipy import ndimage
from scipy.spatial import cKDTree
from common import load,weld,cells,json_out
def clip(P,F,s):  # keep the part with s>=0 (s: value per vertex), triangles split at the line
    P=P.tolist();s=list(s);o=[];E={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in E: t=s[a]/(s[a]-s[b]);E[k]=len(P);P.append([P[a][i]+(P[b][i]-P[a][i])*t for i in range(3)]);s.append(0.)
        return E[k]
    for t in F.tolist():
        i=[s[v]>=0 for v in t];n=sum(i)
        if n==3:o.append(t)
        elif n:
            pts=[]
            for j in range(3):
                a,b=t[j],t[(j+1)%3]
                if i[j]:pts.append(a)
                if i[j]!=i[(j+1)%3]:pts.append(cut(a,b))
            for j in range(1,len(pts)-1):o.append([pts[0],pts[j],pts[j+1]])
    return np.array(P),np.array(o,int).reshape(-1,3)
def clipz(P,F,z): # the part with |z|<=z
    P,F=clip(P,F,z-P[:,2]);return clip(P,F,z+P[:,2])
def split(P,F,fn): # both sides
    a=clip(P,F,fn(P));b=clip(P,F,-fn(P));return a,b
def join(*M):
    P=[];F=[];n=0
    for p,f in M:P.append(p);F.append(f+n);n+=len(p)
    return np.concatenate(P),np.concatenate(F)
def reduce(p,f,n,c):
    if c.get('by','ml')=='bl':
        import bpy
        for o in list(bpy.data.objects):bpy.data.objects.remove(o)
        me=bpy.data.meshes.new('m');me.from_pydata(p.tolist(),[],f.tolist());me.validate();ob=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
        import bmesh
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.dissolve_degenerate(bm,dist=.004,edges=bm.edges)
        # loose small parts away
        bm.verts.ensure_lookup_table();seen=set();kill=[]
        for v in bm.verts:
            if v in seen:continue
            st=[v];gp=[];seen.add(v)
            while st:
                x=st.pop();gp.append(x)
                for e in x.link_edges:
                    y=e.other_vert(x)
                    if y not in seen:seen.add(y);st.append(y)
            co=np.array([x.co for x in gp])
            if np.linalg.norm(co.max(0)-co.min(0))<c.get('minpart',.35):kill+=gp
        bmesh.ops.delete(bm,geom=kill,context='VERTS');bmesh.ops.triangulate(bm,faces=bm.faces);nf=len(bm.faces);bm.to_mesh(me);bm.free()
        md=ob.modifiers.new('d','DECIMATE');md.decimate_type='COLLAPSE';md.ratio=min(1,n/nf);md.use_collapse_triangulate=True
        ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());m2=ev.to_mesh();m2.calc_loop_triangles();return np.array([v.co for v in m2.vertices]).astype('f8'),np.array([t.vertices for t in m2.loop_triangles]).astype('i8')
    import pymeshlab as ml
    m=ml.MeshSet(verbose=False);m.add_mesh(ml.Mesh(p,f));m.meshing_merge_close_vertices(threshold=ml.PercentageValue(.02));m.meshing_remove_duplicate_faces();m.meshing_remove_null_faces()
    try:m.meshing_repair_non_manifold_edges();m.meshing_repair_non_manifold_vertices()
    except Exception as e:print('repair',e)
    m.meshing_decimation_quadric_edge_collapse(targetfacenum=n,qualitythr=.35,preserveboundary=True,boundaryweight=1.5,preservenormal=True,preservetopology=False,optimalplacement=True,planarquadric=True,planarweight=.002,autoclean=True)
    m.meshing_remove_connected_component_by_diameter(mincomponentdiag=ml.PureValue(c.get('minpart',.35)))
    q=m.current_mesh();return q.vertex_matrix().astype('f8'),q.face_matrix().astype('i8')
def cap(p,f,h,cl): # closes the hull where the turret was cut off
    from shapely.geometry import LineString,Polygon
    from shapely.ops import unary_union
    import mapbox_earcut as ec
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1);u,n=np.unique(e,axis=0,return_counts=True);u=u[n==1];d=np.abs(h(p));u=u[(d[u[:,0]]<2e-3)&(d[u[:,1]]<2e-3)]
    if not len(u):return None
    U=unary_union([LineString([p[a][[0,2]],p[b][[0,2]]]).buffer(.05,cap_style=3) for a,b in u if np.hypot(*(p[a]-p[b])[[0,2]])>1e-4]);W_=U.buffer(.3).buffer(-.3);Ps=[Polygon(g.exterior) for g in (W_.geoms if hasattr(W_,'geoms') else [W_]) if not g.is_empty];ch=U.convex_hull
    if sum(g.area for g in Ps)<.8*ch.area:Ps=[ch] # an open outline: its convex hull
    P=[];F=[];n=0
    for g in Ps:
        g=Polygon(g.exterior).simplify(.03)
        if g.area<.08:continue
        q=np.array(g.exterior.coords)[:-1];t=ec.triangulate_float64(q,np.array([len(q)],np.uint32)).reshape(-1,3).astype(int);y=np.interp(q[:,0],cl[:,0],cl[:,1])-.012;y=np.minimum(y,np.median(y)+.02);v=np.stack([q[:,0],y,q[:,1]],1)
        nn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])[:,1];t[nn<0]=t[nn<0][:,::-1];P.append(v);F.append(t+n);n+=len(v)
    return (np.concatenate(P),np.concatenate(F)) if P else None
class Gear: # left side (z<0); faces with a mode: colour tuple, 'side' (from the picture) or 'pad' (track pads by length)
    def __init__(s):s.P=[];s.F=[];s.M=[];s.L=[]
    def quad(s,a,b,c,d,m,l=(0,0)):
        n=len(s.P);s.P+=[a,b,c,d];s.L+=[l[0],l[1],l[1],l[0]];s.F+=[[n,n+1,n+2],[n,n+2,n+3]];s.M+=[m,m]
    def tri(s,a,b,c,m):
        n=len(s.P);s.P+=[a,b,c];s.L+=[0,0,0];s.F.append([n,n+1,n+2]);s.M.append(m)
def wheel(g,x,y,r,zi,zo,seg,tyre,face,back=None,inset=0):
    a=np.arange(seg)/seg*2*np.pi+np.pi/seg;C,S=np.cos(a),np.sin(a);ch=min(.06,abs(zo-zi)*.2);sg=np.sign(zo-zi);r2=r*.93
    for k in range(seg):
        j=(k+1)%seg;p=lambda i,rr,z:[x+C[i]*rr,y+S[i]*rr,z];o=(lambda A:A) if sg<0 else (lambda A:A[::-1])
        def q(A,m):A=A if sg<0 else A[::-1];g.quad(*A,m)
        q([p(k,r,zo-sg*ch),p(j,r,zo-sg*ch),p(j,r2,zo),p(k,r2,zo)][::-1],tyre if face=='solid' else face)
        q([p(k,r,zi),p(j,r,zi),p(j,r,zo-sg*ch),p(k,r,zo-sg*ch)][::-1],tyre)
        t=[[x,y,zo+sg*-inset],p(k,r2,zo),p(j,r2,zo)];t=t[::-1] if sg<0 else t;g.tri(*t,face)
        if back is not None:t=[[x,y,zi],p(k,r,zi),p(j,r,zi)];t=t if sg<0 else t[::-1];g.tri(*t,back)
def orient(g):pass
def hullpath(W,off): # convex hull of circles (x,y,r+off) as a closed counter-clockwise line
    pts=[]
    for x,y,r in W:
        a=np.arange(28)/28*2*np.pi;pts+=np.stack([x+np.cos(a)*(r+off),y+np.sin(a)*(r+off)],1).tolist()
    pts=sorted(map(tuple,pts));cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);lo=[]
    for p in pts:
        while len(lo)>1 and cr(lo[-2],lo[-1],p)<=1e-9:lo.pop()
        lo.append(p)
    up=[]
    for p in reversed(pts):
        while len(up)>1 and cr(up[-2],up[-1],p)<=1e-9:up.pop()
        up.append(p)
    H=lo[:-1]+up[:-1];o=[H[0]] # drop points closer than 6 cm
    for p in H[1:]:
        if np.hypot(p[0]-o[-1][0],p[1]-o[-1][1])>.13:o.append(p)
    return np.array(o)
def run(cfg,name,out):
    c=cfg[name];P,UV,F,tex=load(c['glb']);y0=P[:,1].min();P=np.stack([P[:,2],P[:,1]-y0,-P[:,0]],1);keepc=c.get('flip')
    if keepc:P[:,[0,2]]*=-1
    V=cells(c['sheet'],c.get('rects'),c.get('mirror'));
    if 'box' in c:
        for q,b in c['box'].items():V[q]=(V[q][0],V[q][1],tuple(b))
    # thin aerials away: the top is the highest row that is at least about 1 % of the length wide
    rg=np.random.default_rng(1);T=P[F];ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1);ii=rg.choice(len(F),400000,p=ar/ar.sum());a,b=rg.random((2,400000));fl=a+b>1;a[fl]=1-a[fl];b[fl]=1-b[fl];pt=T[ii,0]+(T[ii,1]-T[ii,0])*a[:,None]+(T[ii,2]-T[ii,0])*b[:,None]
    lx=np.ptp(P[:,0]);q=400;g=np.zeros((q+1,q+1),bool);g[(pt[:,1]/lx*q).astype(int).clip(0,q),((pt[:,0]-P[:,0].min())/lx*q).astype(int)]=1;g=ndimage.binary_opening(g,np.ones((1,4)));ty=(np.nonzero(g.any(1))[0].max()+1)/q*lx
    if ty<P[:,1].max()*.985 and not c.get('noaer'):F=F[P[F][:,:,1].max(1)<ty];u=np.unique(F);mp=np.zeros(len(P),int);mp[u]=np.arange(len(u));P,UV,F=P[u],UV[u],mp[F];print('aerials cut at',round(ty/lx*c['L'],2))
    lo,hi=P.min(0),P.max(0);L=c['L'];s=L/(hi[0]-lo[0]) # L: length over everything in metres
    P*=s
    if 'H' in c:P[:,1]*=c['H']/P[:,1].max()
    zr=P[P[:,1]<P[:,1].max()*c.get('zlow',9),2];P[:,2]-=(zr.max()+zr.min())/2
    if 'Wd' in c:P[:,2]*=c['Wd']/(zr.max()-zr.min())
    P[:,0]-=(P[:,0].max()+P[:,0].min())/2;P0=P.copy();lo,hi=P0.min(0),P0.max(0);Fd=F
    bx=V['side'][2];X=lambda px:hi[0]-(px-bx[0])/(bx[2]-bx[0])*(hi[0]-lo[0]);Y=lambda py:hi[1]-(py-bx[1])/(bx[3]-bx[1])*(hi[1]-lo[1]);mpp=(hi[0]-lo[0])/(bx[2]-bx[0]);mpy=(hi[1]-lo[1])/(bx[3]-bx[1])
    G=None;exact=[];body=weld(P,F);gr=c.get('gear');rub=(38,37,35);dark=(24,24,22)
    if gr:
        G=Gear();zi,zo=-gr['z'][0],-gr['z'][1];W=[(X(a),Y(b),r*(mpp+mpy)/2) for a,b,r in gr['w']];En=[(X(a),Y(b),r*(mpp+mpy)/2) for a,b,r in gr.get('e',[])]
        if gr['t']=='track':
            ln=np.array([[X(a),Y(b)] for a,b in gr['line']]);ln=ln[np.argsort(ln[:,0])];line=lambda x:np.interp(x,ln[:,0],ln[:,1])
            th=gr.get('th',.09);r0=min(b-r for a,b,r in W)
            # out with everything below the skirt and outside the hull tub
            zc=abs(zi)-.02
            def cutgear(b,m):
                A,B=split(*b,lambda p:p[:,1]-line(p[:,0])+m);B=clipz(*B,zc+m);return weld(*join(A,B)) if len(B[1]) else weld(*A)
            C_=body[0][body[1]].mean(1);body=(body[0],body[1][(C_[:,1]>line(C_[:,0])-.16)|(np.abs(C_[:,2])<zc+.16)]);exact.append(lambda b:cutgear(b,0))
            Wn=[(x,y-(y-r)+th,r) for x,y,r in W] # stand on the track
            path=hullpath(Wn+En,th);n=len(path);nx=np.roll(path,-1,0);cen=path.mean(0)
            inn=hullpath(Wn+En,.0);acc=0
            # inner line: the outer one moved inwards along its normals
            d=nx-path;d/=np.linalg.norm(d,axis=1,keepdims=True);nm=np.stack([d[:,1],-d[:,0]],1);vn=nm+np.roll(nm,1,0);vn/=np.linalg.norm(vn,axis=1,keepdims=True);ins=path-vn*th
            for i in range(n):
                j=(i+1)%n;a,b=path[i],path[j];ia,ib=ins[i],ins[j];l=np.hypot(*(b-a));f=lambda p,z:[p[0],p[1],z]
                G.quad(f(a,zo),f(b,zo),f(b,zi),f(a,zi),'pad',(acc,acc+l));G.quad(f(ia,zi),f(ib,zi),f(ib,zo),f(ia,zo),dark)
                G.quad(f(a,zi),f(b,zi),f(ib,zi),f(ia,zi),dark);G.quad(f(ia,zo),f(ib,zo),f(b,zo),f(a,zo),'link',(acc,acc+l));acc+=l
            for x,y,r in Wn:wheel(G,x,y,r,zi+(zo-zi)*.15,zo+.05,gr.get('seg',16),rub,'side',back=(34,34,31))
            for x,y,r in En:wheel(G,x,y,r,zi+(zo-zi)*.2,zo+.08,12,dark,'side',back=(34,34,31))
            # dark wall of the tub and the roof over the track
            xa,xb=min(q[0] for q in Wn+En),max(q[0] for q in Wn+En);xs=np.unique(np.concatenate([ln[:,0],[xa,xb]]));xs=xs[(xs>=xa-1e-6)&(xs<=xb+1e-6)];zw=-(zc-.03);by=gr.get('belly',.45)
            for a,b in zip(xs[:-1],xs[1:]):
                ya,yb=line(a),line(b);G.quad([a,min(by,ya),zw],[a,ya,zw],[b,yb,zw],[b,min(by,yb),zw],dark);
                if gr.get('fender'):
                    fc=tuple(gr['fender']);zf=zo-.06;G.quad([a,ya+.07,zw],[b,yb+.07,zw],[b,yb+.07,zf],[a,ya+.07,zf],fc);G.quad([a,ya-.05,zf],[a,ya+.07,zf],[b,yb+.07,zf],[b,yb-.05,zf],tuple(int(q*.8) for q in fc))
                G.quad([a,ya+.01,zw],[a,ya+.01,zo+.03],[b,yb+.01,zo+.03],[b,yb+.01,zw],dark)
        else:
            wl=gr.get('well',1.1)
            for x,y,r in W:
                y=max(y,r) if not gr.get('free') else y;y=r if gr['t']=='wheel' and gr.get('ground',1) else y
                R=r*wl
                rad=lambda p:np.hypot(p[:,0]-x,p[:,1]-y)-R
                C_=body[0][body[1]].mean(1);body=(body[0],body[1][(np.hypot(C_[:,0]-x,C_[:,1]-y)>R-.12)|(np.abs(C_[:,2])<abs(zi)-.02+.12)])
                def cw(b,rad=rad):
                    A,B=split(*b,rad);B=clipz(*B,abs(zi)-.02);return weld(*join(A,B)) if len(B[1]) else weld(*A)
                exact.append(cw)
                def low(b,x=x,r=r,R=R): # nothing of the old tyre may stay under the new one
                    A,B=split(*b,lambda p:np.maximum(p[:,1]-r*.55,np.abs(p[:,0]-x)-R*1.12));B=clipz(*B,abs(zi)-.02);return weld(*join(A,B)) if len(B[1]) else weld(*A)
                if not gr.get('free'):exact.append(low)
                wheel(G,x,y,r,zi,zo,gr.get('seg',18),rub,'side',back=dark)
                if not gr.get('free'):
                    a=np.linspace(gr.get('arc',.12),np.pi-gr.get('arc',.12),11);zw=zi+.01
                    for i in range(10):
                        p=lambda t,z:[x+np.cos(t)*R*1.01,y+np.sin(t)*R*1.01,z];G.quad(p(a[i],zw),p(a[i+1],zw),p(a[i+1],zo+.06),p(a[i],zo+.06),dark);G.tri([x,y,zw],p(a[i+1],zw),p(a[i],zw),dark)
    P,F=body;C=P[F].mean(1)
    drop=np.zeros(len(F),bool)
    for a in c.get('drop',[]):drop|=np.all((C>=a[0])&(C<=a[1]),1)
    F=F[~drop];B2=Gear();fb=V['front'][2];Z=lambda px:hi[2]-(px-fb[0])/(fb[2]-fb[0])*(hi[2]-lo[2])
    for b in c.get('barrel',[]): # pixels: x0,x1,y in the side view, z in the front view (None: middle), profile [t,radius m], real end x
        xa,xb,yc=X(b['x'][0]),X(b['x'][1]),Y(b['y']);xe=b.get('end',xb);rm=max(r for _,r in b['p']);col=tuple(b.get('c',(70,74,52)));cl_=b.get('clear',rm*1.9)
        for zb_ in ([0.] if b.get('z') is None else [(Z(q) if not b.get('m') else q) for q in b['z']]):
            C=P[F].mean(1);F=F[~((C[:,0]>xa+.02)&(np.hypot(C[:,1]-yc,C[:,2]-zb_)<cl_))];n=b.get('seg',8);a=np.arange(n)/n*2*np.pi+np.pi/n;pr=[(xa+(xe-xa)*t,r) for t,r in b['p']];pt=lambda q,k:[q[0],yc+np.sin(a[k%n])*q[1],zb_+np.cos(a[k%n])*q[1]]
            for u,v in zip(pr[:-1],pr[1:]):
                for k in range(n):B2.quad(pt(u,k),pt(v,k),pt(v,k+1),pt(u,k+1),col if v[1]<=u[1]*1.6 else col)
            for k in range(n):B2.tri(pt(pr[-1],k),[pr[-1][0]-.03,yc,zb_],pt(pr[-1],k+1),(22,22,21))
    gun=c.get('gun');parts=[]
    def stretch(A,inv=False):
        if gun:
            a,b,q=gun[:3];w=gun[3] if len(gun)>3 else 9;m=(A[:,0]>a)&(A[:,1]>b)&(np.abs(A[:,2])<w);A[m,0]=a+(A[m,0]-a)*q
        return A
    if c.get('cut'): # the turret: everything above the line (x,y points), split exactly
        cl=np.array(c['cut']);h=lambda p:p[:,1]-np.interp(p[:,0],cl[:,0],cl[:,1]);C=P[F].mean(1);hh=h(C);zm=c.get('zmax',99);mt=(hh>-.12)&(np.abs(C[:,2])<zm+.12);mh=(hh<.12)|(np.abs(C[:,2])>zm-.12);parts=[('hull',)+weld(P,F[mh]),('turret',)+weld(P,F[mt])]
        def ext(b):
            r=clip(*b,h(b[0]));return clipz(*r,zm) if zm<90 else r
        def exh(b):
            a,o=split(*b,lambda p:-h(p))
            return a if zm>90 else join(a,clip(*o,np.abs(o[0][:,2])-zm))
    else:parts=[('hull',)+weld(P,F)]
    ng=(len(G.F)*2 if G else 0)+len(B2.F);tot=sum(len(p[2]) for p in parts);nb=max(400,c['tri']-ng);V2=[]
    for nm,p,f in parts:
        sh=c.get('tshare',len(parts[-1][2])/tot);n=int(nb*(1 if len(parts)<2 else sh if nm=='turret' else 1-sh))
        p2,f2=reduce(p,f,n,c)
        if c.get('cut'):p2,f2=(ext if nm=='turret' else exh)((p2,f2))
        if nm=='hull':
            for q in exact:p2,f2=q((p2,f2))
        if nm=='hull' and c.get('cut'):capm=cap(p2,f2,h,cl)
        e=np.linalg.norm(np.cross(p2[f2[:,1]]-p2[f2[:,0]],p2[f2[:,2]]-p2[f2[:,0]]),axis=1);V2.append((nm,p2,f2[e>1e-8],None,None))
    if c.get('cut') and capm is not None:V2.insert(1,('cap',capm[0],capm[1],None,None))
    if G:
        gp=np.array(G.P,float);gf=np.array(G.F);pic=np.array([isinstance(m,str) for m in G.M]);V2.append(('gear',gp,gf,G.M,np.array(G.L)))
    at=xatlas.Atlas();S=c.get('tex',512);co=xatlas.ChartOptions();co.max_cost=c.get('cost',4.);po=xatlas.PackOptions();po.resolution=S;po.padding=2;po.bruteForce=True
    for nm,p,f,M,_ in V2:
        ff=f[pic] if nm=='gear' else f;pp=p*1.0
        if nm=='gear':pp=p*c.get('gearscale',1.25)
        at.add_mesh(pp.astype('f4'),ff.astype('u4'))
    at.generate(co,po);SS=2;w=h_=S*SS;ST=8;sv=(S-ST)/S;fx,fy=max(at.width,1),max(at.height,1)
    pos=np.zeros((h_,w,3));nor=np.zeros((h_,w,3));mode=np.zeros((h_,w),'u1');arc=np.zeros((h_,w));outp=[];pal=[]
    for i,(nm,p,f,M,Lg) in enumerate(V2):
        vm,ix,uv=at[i];uv=uv.copy();uv[:,1]*=sv;ff=f[pic] if nm=='gear' else f;Mi=[m for m in M if isinstance(m,str)] if M else None
        fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);fu=fn/np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12)
        # smooth by position below the crease angle
        key=np.unique(np.round(p*2000).astype('i8'),axis=0,return_inverse=True)[1].reshape(-1);inc={}
        for q,tr in enumerate(f):
            for v in tr:inc.setdefault(key[v],[]).append(q)
        cs=np.cos(np.radians(c.get('crease',36)));PP=[];NN=[];UU=[];II=[];m={}
        idx=np.nonzero(pic)[0] if nm=='gear' else np.arange(len(f))
        def corner(o,q,uvv,tag):
            nn=[z for z in inc[key[o]] if fu[z]@fu[q]>cs];nv=fn[nn].sum(0);nv/=max(np.linalg.norm(nv),1e-12);kk=(tag,int(key[o]),tuple(np.round(nv*40).astype(int)),tuple(np.round(uvv*4096).astype(int)))
            if kk not in m:m[kk]=len(PP);PP.append(p[o]);NN.append(nv);UU.append(uvv)
            return m[kk]
        for q,tr in enumerate(ix):II.append([corner(vm[j],idx[q],uv[j],0) for j in tr])
        if nm=='gear':
            for q in np.nonzero(~pic)[0]:
                cq=M[q]
                if cq not in pal:pal.append(cq)
                uvv=np.array([(pal.index(cq)*8+4)/S,(S-ST/2)/S]);II.append([corner(o,q,uvv,1) for o in f[q]])
        PP,NN,UU,II=np.array(PP),np.array(NN),np.array(UU),np.array(II)
        if nm=='gear': # the right side: mirrored, same colours
            n=len(PP);PP=np.concatenate([PP,PP*[1,1,-1]]);NN=np.concatenate([NN,NN*[1,1,-1]]);UU=np.concatenate([UU,UU]);II=np.concatenate([II,II[:,::-1]+n]);hn,hp,hnn,hu,hi_=outp[0];outp[0]=(hn,np.concatenate([hp,PP]),np.concatenate([hnn,NN]),np.concatenate([hu,UU]),np.concatenate([hi_,II+len(hp)]))
        elif nm=='cap':hn,hp,hnn,hu,hi_=outp[0];outp[0]=(hn,np.concatenate([hp,PP]),np.concatenate([hnn,NN]),np.concatenate([hu,UU]),np.concatenate([hi_,II+len(hp)]))
        else:outp.append((nm,PP,NN,UU,II))
        for q,tr in enumerate(ix):
            a=uv[tr]*[w,h_];l0=np.maximum(np.floor(a.min(0)).astype(int)-1,0);h0=np.minimum(np.ceil(a.max(0)).astype(int)+1,[w,h_])
            if (h0<=l0).any():continue
            XX,YY=np.meshgrid(np.arange(l0[0],h0[0])+.5,np.arange(l0[1],h0[1])+.5);d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
            if abs(d)<1e-9:continue
            b0=((a[1,1]-a[2,1])*(XX-a[2,0])+(a[2,0]-a[1,0])*(YY-a[2,1]))/d;b1=((a[2,1]-a[0,1])*(XX-a[2,0])+(a[0,0]-a[2,0])*(YY-a[2,1]))/d;b2=1-b0-b1;z=(b0>=-.001)&(b1>=-.001)&(b2>=-.001);yy=l0[1]+np.nonzero(z)[0];xx=l0[0]+np.nonzero(z)[1];B=np.stack([b0[z],b1[z],b2[z]],1);vv=vm[tr]
            pos[yy,xx]=B@p[vv];nor[yy,xx]=fu[idx[q]];mode[yy,xx]=5 if nm=='cap' else 1 if nm!='gear' else dict(side=2,pad=3,link=4)[Mi[q]]
            if nm=='gear':arc[yy,xx]=B@Lg[vv]
    mk=mode>0;Q=pos[mk];N=nor[mk];md=mode[mk];col=np.zeros((len(Q),3));o=md==1
    col[o]=paint(c,Q[o],N[o],P0,UV,Fd,tex,V,lo,hi,body if gr else None)
    I,mm,b=V['side'];er=ndimage.binary_erosion(mm,iterations=2);ii=ndimage.distance_transform_edt(~er,return_distances=False,return_indices=True)
    g=md==2
    if g.any():
        # the gear stands on the ground: undo the lift of the wheels (th) is below a pixel or two, ignored
        u=np.clip((bx[0]+(hi[0]-Q[g][:,0])/mpp).astype(int),0,I.shape[1]-1);v=np.clip((bx[1]+(hi[1]-Q[g][:,1])/mpy).astype(int),0,I.shape[0]-1);cc=I[ii[0][v,u],ii[1][v,u]]
        if gr['t']=='track': # above the skirt the picture shows the skirt: the mean wheel colour there
            ab=Q[g][:,1]>line(Q[g][:,0])-.02;cc[ab]=np.median(cc[~ab],0)*.6 if (~ab).any() else 40
        col[g]=cc*c.get('bright',1)
    g=md==5
    if g.any(): # the deck under the turret: the pattern of the hull side just below it
        u=np.clip((bx[0]+(hi[0]-(Q[g][:,0]+.35*Q[g][:,2]))/mpp).astype(int),bx[0]+int((bx[2]-bx[0])*.3),bx[2]-12);v=np.clip((bx[1]+(hi[1]-(np.median(Q[g][:,1])+c.get('capv',[-.25,-.55])[0]+(c.get('capv',[-.25,-.55])[1]-c.get('capv',[-.25,-.55])[0])*np.clip(np.abs(Q[g][:,2])/1.4,0,1)))/mpy).astype(int),0,I.shape[0]-1);cc=I[ii[0][v,u],ii[1][v,u]];col[g]=cc*.9*c.get('bright',1)
    g=md==3
    if g.any():
        t=(arc[mk][g]/gr.get('pitch',.2))%1;zz=np.abs(Q[g][:,2]);zm=(gr['z'][0]+gr['z'][1])/2;hw=(gr['z'][1]-gr['z'][0])/2;e=np.abs(zz-zm)/hw
        col[g]=np.where(((t<.24)|(e<.1)|(e>.93))[:,None],np.array([66,56,49]),np.array([44,43,41]))
    g=md==4
    if g.any():t=(arc[mk][g]/gr.get('pitch',.2))%1;col[g]=np.where((t<.3)[:,None],np.array([84,70,58]),np.array([52,47,43]))
    im=np.zeros((h_,w,3),'u1');im[mk]=np.clip(col,0,255);ii=ndimage.distance_transform_edt(~mk,return_distances=False,return_indices=True);im=im[ii[0],ii[1]];img=np.asarray(Image.fromarray(im).resize((S,S),Image.LANCZOS)).copy()
    img[S-ST:]=0
    if B2.F: # barrels: one colour each, part of the turret (or of the hull)
        p=np.array(B2.P,float);f=np.array(B2.F);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);ky=np.unique(np.round(p*2000).astype('i8'),axis=0,return_inverse=True)[1].reshape(-1);fu=fn/np.linalg.norm(fn,axis=1,keepdims=True);PP=p[f].reshape(-1,3);NN=[]
        inc={}
        for q,tr in enumerate(f):
            for v in tr:inc.setdefault(ky[v],[]).append(q)
        for q,tr in enumerate(f):
            for v in tr:nv=fn[[z for z in inc[ky[v]] if fu[z]@fu[q]>.65]].sum(0);NN.append(nv/np.linalg.norm(nv))
        UU=[]
        for m in B2.M:
            if m not in pal:pal.append(m)
            UU+=[[(pal.index(m)*8+4)/S,(S-ST/2)/S]]*3
        kk,ix_,iv=np.unique(np.round(np.concatenate([PP,NN,UU],1)*1000).astype('i8'),axis=0,return_index=True,return_inverse=True);nm,a,b_,u_,i_=outp[-1];outp[-1]=(nm,np.concatenate([a,PP[ix_]]),np.concatenate([b_,np.array(NN)[ix_]]),np.concatenate([u_,np.array(UU)[ix_]]),np.concatenate([i_,iv.reshape(-1,3)+len(a)]))
    for q,cq in enumerate(pal):img[S-ST:,q*8:q*8+8]=cq
    if c.get('turn'):
        for q,(nm,p,n_,u,i) in enumerate(outp):
            if nm=='turret':outp[q]=(nm,(p-[c['plug'][0],0,0])*[-1,1,-1]+[c['plug'][0],0,0],n_*[-1,1,-1],u,i)
    fin=[(nm,stretch(p.copy()),n,u,i) for nm,p,n,u,i in outp]
    bio=io.BytesIO();Image.fromarray(img).save(bio,'WEBP',quality=c.get('q',82),method=6);json_out(f'{out}/{name}.glb',fin,bio.getvalue(),c)
    A=np.concatenate([x[1] for x in fin]);print(name,sum(len(x[4]) for x in fin),'tri, gear',ng,'size',(A.max(0)-A.min(0)).round(2),'x',A[:,0].min().round(2),A[:,0].max().round(2),os.path.getsize(f'{out}/{name}.glb')//1024,'KB')
def paint(c,Q,N,P,UV,F,tex,V,lo,hi,_):
    sc=rs.EmbreeScene();TriangleMesh(sc,P[F].astype('f4'));best=np.full(len(Q),-1);dist=np.full(len(Q),1e9);hit=np.zeros((len(Q),3));off=.12
    for org,dr in((Q+N*off,-N),(Q-N*.01,N)):
        r=sc.run(org.astype('f4'),dr.astype('f4'),query='INTERSECT',output=1);g=r['geomID']>=0;hp=org+dr*r['tfar'][:,None];dd=np.linalg.norm(hp-Q,axis=1);u=g&(dd<off*1.6)&(dd<dist);best[u]=r['primID'][u];dist[u]=dd[u];hit[u]=hp[u]
    ms=best<0
    if ms.any():cc=P[F].mean(1);best[ms]=cKDTree(cc).query(Q[ms])[1];hit[ms]=cc[best[ms]]
    T=P[F[best]];v0=T[:,1]-T[:,0];v1=T[:,2]-T[:,0];v2=hit-T[:,0];a=(v0*v0).sum(1);b=(v0*v1).sum(1);d=(v1*v1).sum(1);e=(v2*v0).sum(1);f=(v2*v1).sum(1);de=np.maximum(a*d-b*b,1e-18);B=np.clip((d*e-b*f)/de,0,1);C=np.clip((a*f-b*e)/de,0,1-B);u=UV[F[best]];uvh=u[:,0]*(1-B-C)[:,None]+u[:,1]*B[:,None]+u[:,2]*C[:,None];th,tw=tex.shape[:2]
    gen=tex[np.clip((uvh[:,1]%1*th).astype(int),0,th-1),np.clip((uvh[:,0]%1*tw).astype(int),0,tw-1)].astype('f4')
    if 'gen' in c:return gen*c['gen']
    acc=np.zeros((len(Q),3));ws=np.zeros(len(Q));D=dict(side=[(0,0,-1),(0,0,1)],top=[(0,1,0)],front=[(1,0,0)],rear=[(-1,0,0)]);f=lambda k:(Q[:,k]-lo[k])/(hi[k]-lo[k]);uv=dict(side=(1-f(0),1-f(1)),top=(1-f(0),1-f(2)),front=(1-f(2),1-f(1)),rear=(f(2),1-f(1)))
    if 'mirx' in c:
        a_,b_,xm=c['mirx'];q=np.all((Q>=a_)&(Q<=b_),1);t=1-f(0);t[q]=1-((2*xm-Q[q,0])-lo[0])/(hi[0]-lo[0]);uv['top']=(t,uv['top'][1])
    for k,(I,m,b) in V.items():
        x0,y0,x1,y1=b;er=ndimage.binary_erosion(m,iterations=2);ii=ndimage.distance_transform_edt(~er,return_distances=False,return_indices=True);u=np.clip((x0+uv[k][0]*(x1-x0)).astype(int),0,I.shape[1]-1);v=np.clip((y0+uv[k][1]*(y1-y0)).astype(int),0,I.shape[0]-1);cl=I[ii[0][v,u],ii[1][v,u]];far=np.hypot(ii[0][v,u]-v,ii[1][v,u]-u)
        for d in D[k]:
            nd=N@np.array(d,'f8');s=nd>.15;w=np.zeros(len(Q))
            if s.any():h=sc.run((Q[s]+np.array(d)*c.get('occ',.14)).astype('f4'),np.tile(np.array(d,'f4'),(s.sum(),1)),query='INTERSECT',output=1)['geomID']>=0;w[s]=nd[s]**4*np.where(h,.002,1)*np.where(far[s]>14,.05,1)
            for v_,a_,b_ in c.get('no',[]):
                if v_==k:w[np.all((Q>=a_)&(Q<=b_),1)]=0
            acc+=cl*w[:,None];ws+=w
    good=ws>.2;gain=np.clip((acc[good]/ws[good][:,None]).mean(0)/np.maximum(gen[good].mean(0),1),.5,4);t=np.clip(ws/.05,0,1)[:,None];under=np.clip(1+N[:,1]*.5,.45,1)[:,None]
    return ((acc/np.maximum(ws,1e-9)[:,None])*t+np.clip(gen*gain,0,220)*under*(1-t))*c.get('bright',1)
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1]))
    for k in sys.argv[2].split(','):run(cfg,k,sys.argv[3])
