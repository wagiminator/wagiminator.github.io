#!/usr/bin/env python3
"""DINO HAVEN: the score. Writes the pieces for the orchestra: haven.py OUT_DIR (needs score.py from the sound generator library in PYTHONPATH).
Everything grows from the tune of the title: a fifth up, a fourth up to the octave (d a d), and a bow back down.
title: in full. park: thirteen quiet parts, about 13 minutes, the tune in major, as a waltz, on tiptoe, under the stars. storm, escape: the same tune in the brass."""
import sys, os
from score import *
OUT=sys.argv[1]
H=lambda t,m=4,tr=0: Harm(t,m,tr)
UP=(0,2,3,4,5,4,3,2); WIDE=(0,2,3,4,5,6,7,6,5,4,3,4,5,4,3,2); RIP=(0,3,2,4,3,5,4,3)
MIX='mix timp=1.9 bd=1.7 tai=2.4 snr=2 clash=2.1 susp=2 snrr=2.2 timr=2.6 tam=2 glock=2.4 bell=1.6 cym=2 cbs=1.3 vcs=1.2 vlas=1.1 cbt=1.6 vct=1.3 hrnm=1.2 tptm=1.3 fl=0.85 ob=0.8 picc=0.5 org=0.85 cel=1.1 vib=1.2 harp=1.1 tree=1.5 slap=2 anv=1.8 tom=2 tri=1.4 xyl=1 mar=1.1'
# ---- the tunes
T ='d5:1 a5 d6:1.5 c6:.5 | bb5:1 f5 bb5:2 | a5:1 f5:.5 a5 c6:1.5 bb5:.5 | a5:1 g5 e5:2 | f5:.5 a5 d6:1 e6 f6 | d6:1 bb5 c6:.5 d6 c6:2 g5:1 c6 e6 | g6:1 f6 e6 c6'; HT='Dm Bb F C Dm Bb C Csus4,C'
T2='d5:1 a5 d6:1.5 c6:.5 | bb5:1 f5 bb5:2 | a5:1 f5:.5 a5 c6:1.5 bb5:.5 | a5:1 g5 e5:2 | f5:.5 a5 d6:1 e6 f6 | g6:1 f6 d6:2 | e6:1 a5 c#6 e6 | d6:4'; HT2='Dm Bb F C Dm Bb A D'
TA='d5:1 a5 d6:1.5 c6:.5 | bb5:1 f5 bb5:2 | a5:1 f5:.5 a5 c6:1.5 bb5:.5 | a5:1 g5 e5:2 | f5:.5 a5 d6:1 e6 f6 | d6:1 bb5 f6 d6 | bb5:1 g5 d6 bb5 | a5:1 c#6 e6 a5'; HTA='Dm Bb F C Dm Bb Gm A'
TM='d5:1 a5 d6:1.5 c#6:.5 | b5:1 g5 b5:2 | a5:1 f#5:.5 a5 d6:1.5 b5:.5 | a5:1 g5 e5:2 | f#5:.5 a5 d6:1 e6 f#6 | d6:1 b5 c#6:.5 d6 b5:1 | g5:1 b5 a5 c#6 | d6:4'; HTM='D G D/F# A7 Bm G Em7,A7 D'
P1='b5:1 d6 g6 f#6:.5 e6 | e6:1 b5 e6 g6 | g6:1 e6 c6 e6:.5 d6 | d6:1 a5 d6 f#6 | g6:1 f#6:.5 e6 d6:1 b5 | e6:.5 f#6 g6:1 b6 g6 | a6:.5 g6 e6:1 c6:.5 e6 a6:1 | f#6:1 a6 d6:2'; HP1='G Em C D G Em Am D'
P1B='c6:1 e6:.5 g6 e6:1 c6 | d6:1 f#6:.5 a6 f#6:1 d6 | b5:.5 d6 f#6:1 d6 b5 | e6:2 g6:1 e6 | g6:.5 e6 c6:1 e6:.5 g6 c7:1 | a6:1 f#6:.5 d6 a6:1 d6 | b6:1 g6:.5 d6 g6:1 b6 | g6:4'; HP1B='C D Bm Em C D G G'
P2='e6:.5 a6 c7:1 b6:.5 a6 e6:1 | f6:.5 a6 c7:1 a6 f6 | g6:.5 e6 c6:1 e6 g6 | d6:.5 g6 b6:1 a6:.5 g6 d6:1 | e6:.5 a6 c7:1 b6:.5 a6 e6:1 | f6:.5 a6 f6:1 c6 a5 | b5:.5 d6 g6:1 d6 b5 | e6:1 g#6 b6:2'; HP2='Am F C G Am F G E'
P2E='e6:.5 a6 c7:1 b6:.5 a6 e6:1 | f6:.5 a6 c7:1 a6 f6 | g6:.5 e6 c6:1 e6 g6 | d6:.5 g6 b6:1 a6:.5 g6 d6:1 | e6:.5 a6 c7:1 b6:.5 a6 e6:1 | f6:.5 a6 f6:1 d6 a5 | b5:1 e6 g#5:2 | a5:4'; HP2E='Am F C G Am Dm E Am'
P3='a5:1 d6 f6 e6:.5 d6 | e6:1 g6 c6:2 | d6:.5 f6 bb6:1 f6:.5 d6 bb5:1 | c6:1 e6 g6:2 | f6:.5 e6 d6:1 a6 f6 | g6:.5 a6 g6:1 e6 c6 | f6:.5 g6 f6:1 d6 bb5 | c#6:1 e6 a5:2'; HP3='Dm C Bb C Dm C Bb A'
P4='f6:.5 a6 c7:1 a6 f6 | e6:.5 g6 c7:1 g6 e6 | d6:.5 f6 a6:1 f6:.5 e6 d6:1 | bb5:1 d6 f6:2 | a6:.5 g6 f6:1 c6 f6 | g6:.5 a6 g6:1 e6 c6 | d6:.5 f6 bb6:1 f6:.5 d6 bb5:1 | c6:1 e6 f6:2'; HP4='F C Dm Bb F C Bb C,F'
P5='e6:1 g6 c7:2 | b6:1 g6 d6:2 | c6:1 e6 a6:2 | f6:1 a6 c7:2 | e6:1 d6 c6 g5 | a5:1 f5 g5:2 | d6:1 f6 e6:2 | c6:4'; HP5='C G Am F C F,G G7,C C'
def roll(S,who,note,at,n,a,b): S.emit(who+'/roll',at,f'{a} <{b}:{fmt(n)}',f'{note}:{fmt(n)}')
def deep(S,h,d,a='',who='cb',lo=28): S.held([who],[(t,l,(near(c.bass,lo),)) for t,l,c in h.items],d,a)
def score(title,note,gain,hall='3.0 0.3 1.6 0.68'): S=Score(title,[f'hall {hall}',f'gain {gain}',MIX],note); S.bank='orchestra film'; return S
# ---------------------------------------------------------------- title: the tune in full, with everything
def title():
    S=score('Dino Haven','Title of DINO HAVEN.',.62)
    def tutti(x,hx,tr,k):
        h=H(hx,4,tr); d,e=(('f','ff'),('f','ff'),('ff','fff'))[k]
        S.melody('vln',x,d,e,harm=h,tr=tr); S.melody('hrn',x,d,e,tr=tr-12); S.melody('tpt',x,('mf','mf','f')[k],e,tr=tr-12); S.below('vla',x,h,'f','',tr=tr); S.melody('fl',x,'mf','f',tr=tr)
        if k: S.melody('picc',x,'mf','f',tr=tr+12 if k<2 else tr)
        S.held(['choir']*3,S.voices(h,57,76,3),('mp','f','ff')[k],('f','ff','fff')[k]); S.held(['tbn','tbn','hrn'],S.voices(h,46,65,3),'mf',e); deep(S,h,'mf','f','tuba',33); S.bass(h,d,e); S.figure('harp',h,WIDE,.25,'mf','f'); S.figure('vlas',h,(3,4,5,4),.25,'mp','mf',lo=41,touch='.'); S.figure('vcs',h,(0,'-',0,1),.5,'mf','',lo=36,touch='.')
        if k==2: S.held(['org']*3,[(t,l,(near(c.bass,28),near(c.bass,40),near(c.fifth,48))) for t,l,c in h.items],'mf','ff')
        r=h.items[0][2].root; S.hits('clash','c4',(0,) if k<2 else (0,16),'f',4); S.hits('bd','c4',(0,8,16,24),'f',2); S.hits('timp',nam(near(r,41)),(0,2,16),'f',1.5); S.hits('timp',nam(near(r+7,41)),(12,14,28,29,30,31),'f',.9); S.hits('bell',nam(near(r,60)),(0,16),'mf',4); S.hits('glock',nam(near(r,84)),(0,16),'mf',3); S.hits('tai','c4',(0,3,4,8,11,12,16,19,20,24,27,28,30),'mf')
        S.go(h)
    S.speed(80); S.mark('call','The call over the bay'); h=H('Dm Dm Bb A')
    S.held(['cb','vct'],[(0,8,(38,50)),(8,4,(34,46)),(12,4,(33,45))],'p','<f:16'); S.held(['vln','vln'],S.voices(h,69,84,2),'pp','<f:16'); S.melody('hrn','d4:1 a4 d5:2 | r:4 | d4:1 f4 bb4:2 | r:4','mf','f'); S.melody('tpt','r:4 | d4:1 a4 d5:2 | r:4 | e4:1 a4 c#5:2','mf','f'); S.figure('harp',h,WIDE,.25,'mp','f'); S.hits('timp','d3',(0,2,4,6),'mp',1.5); S.hits('timp','a2',(12,13),'mf'); roll(S,'timr','a2',13.5,2.5,'p','f'); roll(S,'susp','c4',12,4,'mp','f'); roll(S,'snrr','c4',14,2,'p','mf'); S.go(h)
    S.speed(84); S.mark('theme','The tune'); tutti(T,HT,0,0); tutti(T2,HT2,0,1)
    S.mark('valley','The valley opens'); h=H(HP1)                                       # the tune of the first park song, broad
    S.melody('hrn',P1,'mf','f',harm=h,oct=-2); S.melody('vc',P1,'mp','mf',oct=-2); S.pad(h,'p','mp',('vla','vln','vln'),57,76); S.bass(h,'p','mp'); S.figure('harp',h,WIDE,.25,'mp','mf'); S.melody('fl','r:16 | g5:2 b5 | e6:1 b5 g5:2 | a5:1 c6 e6:2 | d6:2 f#6','p','mp'); S.hits('glock','g6',(0,),'mp',3); S.go(h)
    h=H('C D Bm Em C D Em B7'); x=P1B.replace('b6:1 g6:.5 d6 g6:1 b6 | g6:4','b6:1 g6:.5 e6 g6:1 e6 | f#6:1 d#6 b5 d#6')
    S.melody('vln',x,'f','ff',harm=h,oct=-1); S.melody('vln',x,'mf','f',lane='high'); S.below('vla',x,h,'mf','f',oct=-1); S.held(['hrn','hrn','choir'],S.voices(h,53,71,3),'mp','f'); S.held(['tbn','tbn'],S.voices(h,45,58,2),'p','f'); S.bass(h,'mf','f'); S.figure('harp',h,WIDE,.25,'mf','f'); S.hits('timp','b2',(28,29,30,31),'f',.9); roll(S,'timr','b2',28,4,'p','f'); roll(S,'susp','c4',28,4,'mp','ff'); roll(S,'snrr','c4',30,2,'p','f'); S.hits('cym','c4',(0,),'mf',4); S.go(h)
    S.mark('all','Everyone'); tutti(T,HT,2,1); tutti(T2,HT2,2,2)
    S.mark('bay','Back to the bay'); h=H('E C/E Bb A')
    S.held(['vln','vln','vla','hrn','choir'],[(0,4,(83,76,68,64,71)),(4,4,(84,76,67,64,72)),(8,4,(82,77,65,62,70)),(12,4,(81,76,64,61,69))],'f','>p:16'); S.bass(h,'f','>p:16'); S.figure('harp',h,WIDE,.25,'mf','>p:16'); S.melody('hrn','e4:1 b4 e5:2 | c5:1 g4 c5:2 | r:8','f','>mp:16',lane='call'); S.hits('timp','a2',(8,12),'mp',2); S.go(h)
    S.write(OUT+'/title.orc')
# ---------------------------------------------------------------- the park: quiet water, always somewhere else
def park():
    S=score('Dino Haven, in the park','Thirteen quiet parts for the park of DINO HAVEN.',.75,'2.8 0.3 1.5 0.62'); S.head.append('mix cbp=2 vcp=1.8 vlap=1.5 vlnp=1.3 cb=1.2 mar=1.3 ob=0.7 tai=1.2')
    def dawn():
        S.meter=4; S.speed(66); S.mark('dawn','Dawn: harp and flute, the tune in major'); h=H('D G/D'); S.figure('harp',h,UP,.5,'p','mp'); S.held(['vla','vln'],S.voices(h,62,76,2),'ppp','pp'); S.go(h)
        h=H(HTM); S.melody('fl',TM,'mp','mf',harm=h); S.figure('harp',h,UP,.5,'p','mp'); S.pad(h,'ppp','p',('vla','vln','vln'),57,74); deep(S,h,'pp','p'); S.go(h)
        S.melody('hrn',TM.split('| f#5:.5')[0],'p','mp',oct=-1); S.melody('cl','r:16 | f#5:.5 a5 d6:1 e6 f#6 | d6:1 b5 c#6:.5 d6 b5:1 | g5:1 b5 a5 c#6 | d6:4','mp',''); S.figure('harp',h,RIP,.5,'p','mp'); S.pad(h,'ppp','p',('vla','vln'),59,74); S.bass(h,'pp','p'); S.figure('cel',h,('-','-','-',7,'-','-','-','-','-',8,'-','-','-','-','-','-'),.5,'pp',lo=50); S.go(h); S.slow(4,56)
    def ferns():
        S.speed(86); S.mark('ferns','A path through the ferns: oboe over plucked strings'); h=H('G C/G'); pz=((0,'r'),(2,'5')); S.plucks(h,pz,dyn='p'); S.comp(h,(1,1.5,3),dyn='pp',n=3); S.go(h)
        h=H(HP1); S.melody('ob',P1,'mp','mf',harm=h,oct=-1); S.plucks(h,pz,dyn='p'); S.comp(h,(1,1.5,3),dyn='pp',n=3); S.held(['vla'],[(t,l,(near(c.third,55),)) for t,l,c in h.items],'ppp','pp'); S.go(h)
        h=H(HP1B); S.melody('cl',P1B,'mp','mf',harm=h,oct=-1); S.below('bsn',P1B,h,'p','mp',oct=-2); S.plucks(h,pz,dyn='p'); S.comp(h,(1,1.5,3),dyn='pp',n=3); S.pad(h,'ppp','p',('vln','vln'),66,79); S.melody('fl','r:20 | d6:.5 f#6 a6:1 r:2 | r:4 | g6:.5 d6 b5:1 g5:2','p',''); S.go(h); S.slow(3,72)
    def lagoon():
        S.meter=3; S.speed(94); S.mark('lagoon','The lagoon: the tune as a waltz'); f3=(0,2,3,4,3,2)
        A='f5:1 c6 f6 | e6:.5 d6 c6:2 | d6:2 bb5:1 | g5:2 c6:1 | a5:1 c6 f6 | f6:1 e6:.5 d6 a5:1 | bb5:1 d6 f6 | e6:3'; HA='F F/A Bb C F Dm Gm7 C7'; A2=A.replace('bb5:1 d6 f6 | e6:3','bb5:1 g5 e5 | f5:3'); HA2='F F/A Bb C F Dm C7 F'
        h=H('F C7/E',3); S.figure('harp',h,f3,.5,'p'); S.go(h)
        h=H(HA,3); S.melody('cel',A,'mp','mf',harm=h); S.figure('harp',h,f3,.5,'p','mp'); S.pad(h,'ppp','p',('vla','vln'),57,72); deep(S,h,'pp','p'); S.go(h)
        h=H(HA2,3); S.melody('fl',A2,'mp','mf',harm=h); S.figure('harp',h,f3,.5,'p','mp'); S.pad(h,'pp','p',('vla','vln','vln'),57,74); S.bass(h,'pp','p'); S.go(h)
        h=H('Db Ab/C Bbm7 F/A Gm7 C7 F F',3); S.melody('vc','ab4:2 f4:1 | eb4:2 ab4:1 | db5:2 bb4:1 | a4:3 | bb4:2 g4:1 | e4:2 g4:1 | a4:3 | r:3','mf','',harm=h); S.figure('harp',h,(0,2,3,4,5,4),.5,'p','mp'); S.pad(h,'pp','p',('vln','vln'),62,77); deep(S,h,'pp','p'); S.go(h)
        h=H(HA2,3); S.melody('vln',A2,'mp','mf',harm=h); S.below('cl',A2,h,'p','mp'); S.figure('harp',h,f3,.5,'p','mp'); S.held(['hrn'],[(t,l,(near(c.fifth,53),)) for t,l,c in h.items],'ppp','p'); S.bass(h,'pp','p'); S.go(h); S.slow(4,70)
    def herd():
        S.meter=4; S.speed(78); S.mark('herd','The herd: a bassoon with big feet'); t=-7; pz=((0,'r'),(2,'5')); h=H('F C',4,t); S.plucks(h,pz,dyn='mp'); S.hits('timp','bb2',(0,),'pp'); S.go(h)
        h=H(HP4,4,t); S.melody('bsn',P4,'mf','',harm=h,tr=t-24); S.plucks(h,pz,dyn='mp'); S.comp(h,(1,3),dyn='p',lo=58,hi=75,n=3); S.hits('tai','c4',(0,16),'ppp'); S.go(h)
        S.melody('cl',P4,'mp','mf',harm=h,tr=t-12); S.melody('bsn',P4,'p','',tr=t-24); S.plucks(h,pz,dyn='mp'); S.comp(h,(1,3),dyn='p',lo=58,hi=75,n=3); S.held(['hrn','hrn'],S.voices(h,50,65,2),'ppp','p'); S.hits('tri','c4',(0,8,16,24),'pp',2); S.go(h); S.slow(3,64)
    def mist():
        S.speed(60); S.mark('mist','Mist in the tall trees'); h=H('Dm Bb/D'); v=('-','-',3,'-',4,'-',5,'-'); S.figure('vib',h,v,.5,'p',lo=50); S.held(['choir'],[(0,8,(57,))],'ppp','pp'); S.go(h)
        h=H(HP3); S.melody('cl',P3,'mp','mf',harm=h,oct=-1); S.figure('vib',h,v,.5,'p',lo=48); S.held(['choir','choir'],S.voices(h,57,70,2),'ppp','p'); deep(S,h,'pp','p'); S.held(['vlnt'],[(t,l,(near(c.fifth,74),)) for t,l,c in h.items],'ppp'); S.go(h)
        h=H(HT); S.melody('hrn',T,'mp','mf',harm=h,oct=-1); S.figure('harp',h,(0,'-',2,'-',3,'-',4,'-'),.5,'p','mp'); S.held(['vla','vln','choir'],S.voices(h,57,74,3),'ppp','p'); S.bass(h,'pp','p'); S.melody('fl','r:12 | e6:1 g6 e6:2 | r:12 | c6:.5 e6 g6:1 e6:2','p',''); S.hits('timp','d3',(0,16),'ppp',2); S.go(h); S.slow(4,50)
    def paddocks():
        S.speed(104); S.mark('paddocks','Small feet in the paddock: the tune plucked and pecked'); h=H('D A7/C#'); pz=((0,'r'),(1,'5'),(2,'r'),(3,'5')); S.plucks(h,pz,dyn='p'); S.go(h)
        h=H(HTM); S.melody('vlnp',TM,'mf','',harm=h,touch=''); S.melody('cl',TM,'p','mp',oct=-1,touch='.'); S.plucks(h,pz,dyn='p'); S.comp(h,(.5,1.5,2.5,3.5),dyn='pp',n=2,lo=57,hi=72); S.hits('tri','c4',(0,16),'pp',1); S.go(h)
        S.melody('mar',TM,'mp','',oct=-1,touch=''); S.melody('fl',TM,'mp','',harm=h,touch='.'); S.melody('bsn','r:4 | g3.:.5 b3. d4.:1 r:2 | r:4 | a3.:.5 c#4. e4.:1 r:2 | r:4 | g3.:.5 b3. d4.:1 r:2 | r:4 | d3.:1 a2. d3:2','mp','',touch=''); S.plucks(h,pz,dyn='p'); S.comp(h,(.5,1.5,2.5,3.5),dyn='pp',n=2,lo=57,hi=72); S.hits('glock','a6',(12,),'p',1); S.go(h); S.slow(2,86)
    def sails():
        S.speed(74); S.mark('sails','White sails: strings alone, then a horn'); t=-3; h=H('G D/F#',4,t); S.pad(h,'pp','p',('vla','vln','vln'),57,74); S.bass(h,'pp'); S.go(h)
        h=H(HP1B,4,t); S.melody('vln',P1B,'mp','mf',harm=h,tr=t-12); S.below('vla',P1B,h,'p','mp',tr=t-12); S.held(['vln','vln'],S.voices(h,64,76,2),'pp','p'); S.bass(h,'p','mp'); S.go(h)
        h=H(HP1,4,t); S.melody('hrn',P1,'mp','mf',harm=h,tr=t-24); S.figure('harp',h,RIP,.5,'p','mp'); S.pad(h,'pp','p',('vla','vln','vln'),59,76); S.bass(h,'pp','p'); S.melody('ob','r:12 | b5:1 f#5 b5:2 | r:12 | f#5:1 b5 d#6:2','p',''); S.go(h); S.slow(4,62)
    def evening():
        S.speed(66); S.mark('evening','Evening over the island: a cello'); h=H('Am F/A'); S.figure('harp',h,UP,.5,'p'); S.go(h)
        h=H(HP2); S.melody('vc',P2,'mf','',harm=h,oct=-2); S.figure('harp',h,UP,.5,'p','mp'); S.pad(h,'ppp','p',('vln','vln'),64,79); deep(S,h,'pp','p'); S.go(h)
        h=H(HP2E); S.melody('vln',P2E,'mp','mf',harm=h,oct=-1); S.below('cl',P2E,h,'p','mp',oct=-1); S.figure('harp',h,UP,.5,'p','mp'); S.held(['vla'],[(t,l,(near(c.third,52),)) for t,l,c in h.items],'pp','p'); S.bass(h,'pp','p'); S.go(h); S.slow(4,54)
    def footprints():
        S.speed(80); S.mark('footprints','Footprints: the tune on tiptoe'); t=5; h=H('Dm A7/C#',4,t); w=((0,'r'),(2,'5')); S.plucks(h,w,dyn='p'); S.hits('xyl','g5',(3.5,7.5),'pp',.4); S.go(h)
        h=H(HTA,4,t); S.melody('bsn',TA,'mp','mf',harm=h,tr=t-24,touch='.'); S.plucks(h,w,dyn='p'); S.comp(h,(1,3),dyn='pp',n=3); S.hits('tri','c4',(7,23),'pp',1); S.go(h)
        h=H(HT2,4,t); S.melody('cl',T2,'mp','mf',harm=h,tr=t-12); S.melody('vlnp',T2,'p','',tr=t-12,touch=''); S.plucks(h,w,dyn='p'); S.comp(h,(1,3),dyn='pp',n=2); S.figure('mar',h,('-',3,'-',4,'-',3,'-',2),.5,'p',lo=43); S.held(['vla','vla'],S.voices(h,53,67,2),'ppp','p'); S.go(h); S.slow(3,66)
    def stars():
        S.speed(58); S.mark('stars','Stars: celesta, vibraphone, choir'); t=6; h=H('D G/D',4,t); S.figure('vib',h,(0,'-',2,'-',3,'-',4,'-'),.5,'p',lo=48); S.go(h)
        h=H(HTM,4,t); S.melody('cel',TM,'mp','mf',harm=h,tr=t); S.figure('vib',h,(0,'-',2,'-',3,'-',2,'-'),.5,'p',lo=48); S.held(['choir','choir'],S.voices(h,56,70,2),'ppp','p'); deep(S,h,'pp','p'); S.go(h)
        h=H('Bm G D/F# A7 Em7 A7 D D',4,t); S.melody('vln','f#5:2 b5 | d6:3 b5:1 | a5:2 f#5 | g5:3 e5:1 | g5:1 b5 d6:2 | c#6:1 a5 g5:2 | f#5:4 | r:4','p','mp',harm=h,tr=t-12); S.figure('harp',h,RIP,.5,'p'); S.held(['choir','choir'],S.voices(h,56,70,2),'ppp','p'); S.bass(h,'pp','p'); S.hits('tree','c4',(24,),'pp',4); S.go(h); S.slow(4,48)
    def longnecks():
        S.speed(70); S.mark('longnecks','Long necks above the trees: horns'); t=1; h=H('D Bm',4,t); S.pad(h,'pp','p',('vla','vln','vln'),57,74); S.bass(h,'pp','p'); S.go(h)
        h=H(HTM,4,t); S.melody('hrn',TM,'mp','mf',harm=h,tr=t-12); S.pad(h,'pp','p',('vla','vln','vln'),57,76); S.bass(h,'pp','p'); S.figure('harp',h,(0,'-',2,'-',3,'-',4,'-'),.5,'p','mp'); S.go(h)
        S.melody('vln',TM,'mp','f',harm=h,tr=t); S.below('vla',TM,h,'p','mf',tr=t); S.held(['hrn','hrn'],S.voices(h,53,67,2),'p','mf'); S.figure('harp',h,WIDE,.25,'p','mp'); S.bass(h,'p','mf'); S.hits('timp','eb3',(0,28),'p',2); S.hits('glock','bb6',(16,),'p',3); S.go(h); S.slow(4,58)
    def islands():
        S.meter=3; S.speed(104); S.mark('islands','From island to island: clarinet and marimba'); f3=(0,'-',2,3,'-',2); B='f5:.5 a5 c6:1 a5 | g5:.5 c6 e6:1 c6 | d6:.5 c6 a5:1 f5 | bb5:1 d6 f6 | a5:.5 c6 f6:1 c6 | e6:.5 d6 c6:1 g5 | bb5:.5 d6 c6:1 bb5 | c6:3'; B2=B.replace('bb5:.5 d6 c6:1 bb5 | c6:3','bb5:.5 a5 g5:1 e5 | f5:3'); HB='F C Dm Bb F/A C Bb C7'; HB2='F C Dm Bb F/A C C7 F'
        h=H('F Bb/F',3,2); S.figure('mar',h,f3,.5,'p',lo=43); S.go(h)
        for k,(w,x,hx) in enumerate((('cl',B,HB),('fl',B2,HB2),('ob',B,HB),('vln',B2,HB2))):
            h=H(hx,3,2); S.melody(w,x,'mp','mf',harm=h,tr=2); S.figure('mar',h,f3,.5,'p','mp',lo=43); S.plucks(h,((0,'r'),),dyn='p'); S.pad(h,'ppp','p',('vla','vln') if w!='vln' else ('vla','vla'),57,72)
            if k>1: S.figure('harp',h,(0,2,3,4,3,2),.5,'p')
            if k==3: S.below('cl',x,h,'p','mp',tr=2)
            S.go(h)
        S.slow(3,80)
    def brook():
        S.meter=4; S.speed(84); S.mark('brook','The brook: running water and two woodwinds'); br=(0,2,3,4,5,4,3,4,2,3,4,5,6,5,4,3); h=H('C F/C'); S.figure('harp',h,br,.25,'p'); S.go(h)
        h=H(HP5); S.melody('fl','e5:1 g5 c6:2 | b5:1 g5 d5:2 | c5:1 e5 a5:2 | f5:1 a5 c6:2 | e6:1 d6 c6 g5 | a5:1 f5 g5:2 | d5:1 f5 e5:2 | c5:4','mp','mf',harm=h); S.figure('harp',h,br,.25,'p','mp'); S.pad(h,'ppp','p',('vla','vln'),57,72); deep(S,h,'pp','p'); S.go(h)
        h=H('Am Em F C Dm Am F G'); S.melody('ob','a5:1.5 b5:.5 c6:1 a5 | g5:2 e5:1 g5 | f5:1 a5 c6 a5 | g5:3 e5:1 | f5:1 a5 d6 c6 | a5:2 e5 | f5:1 a5 c6 a5 | g5:4','mp','',harm=h); S.below('cl','a5:1.5 b5:.5 c6:1 a5 | g5:2 e5:1 g5 | f5:1 a5 c6 a5 | g5:3 e5:1 | f5:1 a5 d6 c6 | a5:2 e5 | f5:1 a5 c6 a5 | g5:4',h,'p',''); S.figure('harp',h,br,.25,'p'); S.pad(h,'ppp','p',('vla','vln'),57,72); S.bass(h,'pp','p'); S.go(h); S.slow(4,66)
    for part in (dawn,ferns,lagoon,herd,mist,paddocks,sails,evening,footprints,stars,longnecks,islands,brook): part()
    S.write(OUT+'/park.orc')
# ---------------------------------------------------------------- storm
def storm():
    S=score('Dino Haven, storm','A tropical storm over DINO HAVEN.',.6); S.speed(116)
    run=lambda h,d,a='',tr=0: (S.figure('vlas',h,(2,3,4,5,4,3,2,3),.25,d,a,lo=43,touch='.'),S.figure('vcs',h,(0,1,2,3,2,1,0,1),.25,d,a,lo=36,touch='.'))
    gust=lambda at,up=True: S.emit('vln/gust',at,'mf <ff:2' if up else 'ff >mf:2',' '.join(f'{n}:.25' for n in ('a4 bb4 c5 d5 e5 f5 g5 a5' if up else 'a6 g6 f6 e6 d6 c6 bb5 a5').split()))
    bolt=lambda *at: (S.hits('clash','d4',at,'ff',1),S.hits('bd','c4',at,'ff',2),S.hits('slap','c4',at,'f'))
    S.mark('strike','The first bolt'); h=H('Dm Dm'); S.hits('tam','c4',(0,),'ff',8); bolt(0); S.hits('timp','d3',(0,),'ff',2); roll(S,'timr','d3',1,7,'mf','ff'); run(h,'f','ff'); S.held(['tbn','tbn','tuba','hrn','hrn','tpt'],[(0,3,(50,57,38,62,65,69))],'ff','>mf:3'); gust(2); gust(4,False); gust(6); S.held(['cb','cbt'],[(0,8,(38,38))],'ff'); S.go(h); a=S.t
    def wave(x,hx,tr,k):
        h=H(hx,4,tr); run(h,'mf','f'); S.melody('hrn',x,'ff','',harm=h,tr=tr-12); S.melody('tbn',x,'f','ff',tr=tr-24); S.bass(h,'f','ff'); deep(S,h,'f','','tuba',33); deep(S,h,'f','','cbt'); S.held(['choir']*3,S.voices(h,57,76,3),'mf' if not k else 'f','ff')
        if k: S.melody('vln',x,'ff','fff',tr=tr); S.melody('tpt',x,'f','ff',tr=tr-12); S.melody('picc',x,'f','',tr=tr); S.held(['org','org'],[(t,l,(near(c.bass,28),near(c.bass,40))) for t,l,c in h.items],'f')
        else: S.held(['vlnt','vlnt'],S.voices(h,74,88,2),'mf','ff'); [gust(b,u) for b,u in ((6,1),(14,0),(22,1),(30,1))]
        r=h.items[0][2].root; S.hits('timp',nam(near(r,41)),(0,1.5,3,8,16,17.5,19,24),'f',.8); S.hits('timp',nam(near(r+7,41)),(12,13,14,28,29,30,30.5,31,31.5),'f',.5); S.hits('tai','c4',(0,1.5,3,4,5.5,7,8,9.5,11,12,14,16,17.5,19,20,21.5,23,24,25.5,27,28,29,30,31),'f'); bolt(0,(11,19)[k%2],27); roll(S,'susp','d4',5,3,'mp','f'); roll(S,'susp','d4',21,3,'mp','f'); roll(S,'snrr','c4',28,4,'p','f'); S.go(h)
    S.mark('waves','The tune in horns and trombones, the sea under it'); wave(TA,HTA,0,0); wave(TA,HTA,3,1)
    S.mark('eye','The eye of the storm'); h=H('Db Bbm/Db A/C# A7/C#'); S.held(['vct','cbt'],[(0,8,(49,37)),(8,8,(49,37))],'p','<f:16'); S.held(['vlnt','vlnt'],S.voices(h,72,84,2),'pp','<f:16'); S.melody('fl','f6:1 e6:.5 eb6 db6:2 | bb5:1 f6 db6:2 | e6:1 eb6:.5 d6 c#6:2 | a5:1 c#6 e6 g6','mp','f'); S.held(['choir','choir'],S.voices(h,58,72,2),'pp','f'); S.hits('timp','c#3',(0,3,8,11),'p'); roll(S,'timr','a2',12,4,'p','ff'); roll(S,'susp','c4',12,4,'mp','ff'); S.hits('tam','d4',(0,),'mp',3); S.go(h)
    S.mark('climb','Higher and higher'); h=H('Dm Eb/D F/D Gm/D A/D Bb A7 A7'); up=[(0,4,(74,69,65)),(4,4,(75,70,67)),(8,4,(77,72,69)),(12,4,(79,74,70)),(16,4,(81,76,73)),(20,4,(82,77,74)),(24,4,(85,79,76)),(28,4,(88,81,76))]; S.held(['vln','vln','vla'],up,'mf','<ff:32'); S.held(['tpt','hrn','hrn'],[(t,l,tuple(x-12 for x in n)) for t,l,n in up],'mf','<ff:32'); S.held(['choir']*2,[(t,l,(n[0]-12,n[2]-12+(12 if n[2]-12<57 else 0))) for t,l,n in up],'mf','<ff:32'); run(h,'mf','<ff:32'); S.bass(h,'f','<ff:32'); S.held(['tbn','tuba'],[(0,20,(50,38)),(20,4,(46,34)),(24,8,(45,33))],'f','<ff:32'); S.hits('timp','d3',(0,3,8,11,16,19),'f'); S.hits('timp','a2',(24,25.5,27,28,29,30,30.5,31,31.5),'ff',.5); S.hits('tai','c4',tuple(x*1.5 for x in range(21)),'f'); bolt(4,13,20); roll(S,'snrr','c4',24,8,'p','ff'); roll(S,'susp','c4',28,4,'mp','ff'); S.go(h)
    S.mark('peak','The whole tune against the wind'); wave(TA,HTA,0,2); S.write(OUT+'/storm.orc',loop=(a,S.t))
# ---------------------------------------------------------------- a dinosaur is loose
def escape():
    S=score('Dino Haven, loose!','A dinosaur has broken out in DINO HAVEN.',.7,'2.2 0.34 1.3 0.55'); S.speed(158)
    A1='d6:.5 f6 a6 d7 a6 f6 d6 f6 | a6:.5 g6 f6 e6 d6:1 a5 | bb6:.5 a6 f6 d6 f6:1 bb6 | e6:1 c6 g6 e6'; HA='Dm Dm Bb C'; B1='g6:.5 bb6 d7 bb6 g6:1 d6 | bb6:.5 a6 g6 f6 d6:2 | e6:.5 a6 c#7 a6 e6:1 c#6 | e6:1 g6 a6 c#7'; HB='Gm Gm A A'
    def chase(h,d='f',a='',brass=1,snare=1):
        S.figure('vcs',h,(0,0,0,1,0,0,2,0),.5,d,a,lo=36,touch='.'); S.figure('cbs',h,(0,'-',0,'-',0,'-','-',0),.5,d,a,lo=28,touch='.'); S.figure('vlas',h,(2,2,2,3,2,2,4,3),.5,d,a,lo=43,touch='.'); n=int(h.len//4)
        S.hits('tai','c4',tuple(b*4+x for b in range(n) for x in (0,1.5,3)),'f'); S.hits('tom','g3',tuple(b*4+x for b in range(n) for x in (2,2.5)),'mf',.5); S.hits('bd','c4',tuple(range(0,int(h.len),4)),'f',1)
        if snare: S.out.append(f'snr/r: @{fmt(S.t)} mf ( c4!:.5 v45 c4:.25 c4 mf c4:.5 v45 c4 mf c4!:.5 v45 c4 mf c4:.5 v45 c4:.25 c4 )x{n}')
        if brass: S.out.append('hrns,tbns-12/s: '+' '.join(f'@{fmt(S.t+t+x)} f {nam(near(c.root,60 if near(c.root,60)<67 else 48))}!:.4' for t,l,c in h.items for x in ((0,1.5,3) if l>=4 else (0,))))
    S.mark('gate','The fence breaks'); h=H('Dm Dm'); S.held(['tbn','tbn','tuba','hrn','hrn','tpt','tpt','cb'],[(0,1,(50,56,38,62,68,69,74,38)),(1.5,2.5,(50,56,38,62,68,71,74,38))],'ff'); S.hits('tam','c4',(0,),'ff',6); S.hits('clash','c4',(0,1.5),'ff',3); S.hits('bd','c4',(0,1.5),'ff',1); S.hits('tai','c4',(0,1.5,4,5,6,6.5,7,7.5),'ff',.5); S.hits('timp','d3',(0,1.5,4,5,6,7),'ff',.5); S.emit('xyl',2,'f','d6:.25 ab5 f5 d5 ab5 f5 d5 b4'); roll(S,'snrr','c4',4,4,'mp','ff'); roll(S,'susp','d4',4,4,'mp','ff'); S.go(h); a=S.t
    S.mark('run','Run! the head of the tune in the low brass'); h=H('Dm Dm Bb C Dm Dm Gm A'); chase(h,'f','',0); S.melody('hrn','d4:.5 a4 d5:2 r:1 | c5:.5 a4 d5:2 r:1 | bb3:.5 f4 bb4:2 r:1 | c4:.5 g4 c5:2 r:1 | d4:.5 a4 d5:2 r:1 | f4:.5 d5 f5:2 r:1 | g4:.5 bb4 d5:2 r:1 | a4:.5 c#5 e5:3','ff','',touch=''); S.melody('tbn','d3:.5 a3 d4:2 r:1 | c4:.5 a3 d4:2 r:1 | bb2:.5 f3 bb3:2 r:1 | c3:.5 g3 c4:2 r:1 | d3:.5 a3 d4:2 r:1 | f3:.5 d4 f4:2 r:1 | g3:.5 bb3 d4:2 r:1 | a3:.5 c#4 e4:3','f','ff',touch=''); [S.emit('tptm',b+2.5,'f',x) for b,x in ((4,'a5:.25 ab5 a5:.5 d5:.5'),(12,'g5:.25 f#5 g5:.5 c5:.5'),(20,'a5:.25 ab5 a5:.5 d5:.5'))]; S.hits('timp','d3',(0,1.5,3,16,17.5,19),'f',.5); S.go(h)
    def hunt(x,hx,tr,k):
        h=H(hx+' '+hx,4,tr); xx=x+' | '+x; chase(h,'f'); S.melody('vln',xx,'ff','',harm=h,tr=tr-12); S.melody('fl',xx,'f','',tr=tr-12); S.melody('xyl',xx,'mf','',tr=tr-12,touch='') if k else None; S.melody('tpt',xx,'f','',tr=tr-24,touch='') if k else None; S.held(['choir','choir'],S.voices(h,60,76,2),'mf','f') if k else None; S.held(['hrn','hrn'],S.voices(h,53,67,2),'mf','f'); r=h.items[0][2].root; S.hits('timp',nam(near(r,41)),(0,1.5,3,16,17.5,19),'f',.5); S.hits('clash','c4',(0,16) if k else (0,),'f',2); S.go(h)
    S.mark('hunt','The hunt'); hunt(A1,HA,0,0); hunt(B1,HB,0,1)
    S.mark('wait','Where is it?'); h=H('Bbm Bbm Abm Abm Em7b5 A7'); S.held(['cbt','vct'],[(0,8,(34,46)),(8,8,(32,44)),(16,4,(28,40)),(20,4,(33,45))],'mp','<f:24'); S.figure('vcp',h,(0,'-','-',0,'-','-',0,'-'),.5,'mf','',lo=36); S.hits('tai','c4',(0,4,8,12,14,16,18,20,21,22,22.5,23,23.5),'mf',.5); S.emit('hrnm',2,'mf','f4!:.5 gb4:2'); S.emit('hrnm',10,'f','eb4!:.5 e4:2'); S.emit('bsn',5,'mf','db3.:.5 f3. e3. db3. bb2:1'); S.emit('bsn',13,'mf','b2.:.5 eb3. d3. b2. ab2:1'); S.emit('xyl',7,'mf','f6:.125 db6 bb5 gb5 f5'); S.emit('xyl',15,'mf','eb6:.125 b5 ab5 e5 eb5'); S.hits('anv','c4',(6,14),'mp'); S.held(['vlnt','vlnt'],S.voices(h,70,84,2),'pp','<ff:24'); roll(S,'timr','a2',16,8,'p','ff'); roll(S,'snrr','c4',20,4,'p','ff'); roll(S,'susp','c4',20,4,'mp','ff'); S.go(h)
    S.mark('jaws','The whole tune, wide over the chase'); h=H(HTA); chase(h,'f'); S.melody('hrn',TA,'ff','fff',harm=h,oct=-1); S.melody('tpt',TA,'f','ff',oct=-1); S.melody('vln',TA,'ff','fff'); S.melody('tbn',TA,'f','ff',oct=-2); S.held(['choir']*3,S.voices(h,57,76,3),'f','ff'); deep(S,h,'f','ff','tuba',33); deep(S,h,'f','ff'); S.hits('clash','c4',(0,16),'ff',3); S.hits('timp','d3',(0,1.5,3,16,17.5,19),'f',.5); S.hits('timp','a2',(28,29,30,31),'ff',.5); S.hits('anv','c4',(4,12,20,28),'f'); roll(S,'snrr','c4',28,4,'p','f'); S.go(h)
    S.mark('hunt2','The hunt, higher'); hunt(A1,HA,3,1); h=H('Bb Gm A A'); chase(h,'f','<ff:16'); S.held(['vln','vln','hrn','hrn','tpt','tbn','tuba'],[(0,4,(82,77,65,70,70,58,34)),(4,4,(82,79,67,70,70,55,43)),(8,8,(85,81,69,73,73,57,33))],'f','<ff:16'); roll(S,'timr','a2',8,8,'mp','ff'); roll(S,'susp','d4',12,4,'mp','ff'); S.go(h)
    S.write(OUT+'/escape.orc',loop=(a,S.t))
# ---------------------------------------------------------------- all clear, and the two ends of an island
def relief():
    S=score('Dino Haven, all clear','The danger is over.',.8); S.speed(70); h=H('D G/D D/F# Em7,A7 D'); S.melody('hrn','d4:1 a4 d5:2 | b4:1 g4 b4:2 | a4:1 f#4:.5 a4 d5:2 | b4:2 c#5 | d5:4','mf','',harm=h); S.figure('harp',h,UP,.5,'mp','>p:20'); S.pad(h,'p','>pp:20',('vla','vln','vln'),57,76); S.bass(h,'p','>pp:20'); S.hits('glock','a6',(16,),'p',3); S.go(h); S.slow(5,56); S.write(OUT+'/relief.orc',once=True)
def won():
    S=score('Dino Haven, island complete','An island is complete.',.72); S.speed(92); S.mark('cheer'); h=H(HTM)
    S.melody('vln',TM,'f','ff',harm=h); S.melody('tpt',TM,'f','ff',oct=-1); S.melody('hrn',TM,'f','ff',oct=-1); S.below('vla',TM,h,'f'); S.melody('picc',TM,'mf','f',oct=1); S.held(['choir']*3,S.voices(h,57,76,3),'mf','ff'); S.held(['tbn','tbn','hrn'],S.voices(h,46,65,3),'mf','f'); S.bass(h,'f','ff'); deep(S,h,'mf','f','tuba',33); S.figure('harp',h,WIDE,.25,'mf','f'); S.hits('clash','c4',(0,16,28),'f',4); S.hits('timp','d3',(0,2,16,28),'f',1.5); S.hits('timp','a2',(12,14,26,27),'f',1); S.hits('bd','c4',(0,8,16,28),'f',2); S.hits('bell','d5',(0,16,28),'mf',4); S.out.append('snr/r: '+f'@{fmt(S.t)} mf ( c4!:1 mp c4:.5 c4 mf c4!:1 mp c4:.5 c4:.25 c4 )x7'); S.go(h); a=S.t
    S.speed(80); S.mark('proud','Looking back over the park'); h=H(HP5); x='e5:1 g5 c6:2 | b5:1 g5 d5:2 | c5:1 e5 a5:2 | f5:1 a5 c6:2 | e6:1 d6 c6 g5 | a5:1 f5 g5:2 | d5:1 f5 e5:2 | c5:4'
    for k in (0,1): S.melody(('fl','vln')[k],x,'mp','mf',harm=h); S.figure('harp',h,(UP,WIDE)[k],(.5,.25)[k],'p','mp'); S.pad(h,'pp','p',('vla','vln','vln'),57,76); S.bass(h,'pp','mp'); S.below('cl',x,h,'p','mp') if k else None; S.held(['hrn'],[(t,l,(near(c.fifth,53),)) for t,l,c in h.items],'pp','p') if k else None; S.go(h)
    h=H(HTM,4,-2); S.melody('hrn',TM,'mp','mf',harm=h,tr=-14); S.figure('harp',h,UP,.5,'p','mp'); S.pad(h,'pp','p',('vla','vln','choir'),57,76); S.bass(h,'pp','p'); S.go(h); S.write(OUT+'/won.orc',loop=(a,S.t))
def lost():
    S=score('Dino Haven, island closed','An island had to close.',.85); S.speed(58); h=H('Dm Bb/D'); S.held(['vla','vln','vln'],S.voices(h,57,74,3),'pp','p'); S.figure('harp',h,(0,'-',2,'-',3,'-','-','-'),.5,'p'); deep(S,h,'pp'); S.go(h)
    h=H(HTA); S.melody('vc',TA,'mf','',harm=h,oct=-1); S.pad(h,'pp','p',('vla','vln','vln'),57,76); S.figure('harp',h,(0,'-',2,'-',3,'-',4,'-'),.5,'p'); deep(S,h,'pp','p'); S.hits('timp','d3',(0,16),'pp',2); S.go(h)
    h=H(HT2.replace('A D','A Dm')); S.melody('ob',T2,'mp','mf',harm=h); S.melody('hrn','r:12 | c4:1 e4 g4:2 | r:8 | a4:2 g4 | f4:4','p','mp'); S.held(['vla','vln','choir'],S.voices(h,57,74,3),'pp','p'); S.bass(h,'pp','p'); S.go(h); S.write(OUT+'/lost.orc')
if __name__=='__main__': title(); park(); storm(); escape(); relief(); won(); lost()
