/* EXEUNT engine: original powers drawn with WebGL2, driven live by your face and hands.
   Used unchanged by the extension (inside the meeting page) and by the website. */
(() => {
if (globalThis.Exeunt) return;

const POWERS = [
  { id: 'beam',  name: 'Floodlight',  how: 'Hold an OK sign, then look around',              dur: 3.0, line: 'Your eyes do the talking' },
  { id: 'lift',  name: 'Lift Off',    how: 'Raise a fist above your head and hold it',       dur: 2.4, line: 'Mind the ceiling' },
  { id: 'slip',  name: 'Slipstream',  how: 'Swipe an open hand sideways, fast',              dur: 2.0, line: 'Gone before the frame catches up' },
  { id: 'nova',  name: 'Nova',        how: 'Hold both palms up and let it charge',           dur: 2.6, line: 'Charged, then let go' },
  { id: 'quake', name: 'Mind Quake',  how: 'Put a hand on each side of your head',           dur: 3.4, line: 'The room comes loose' },
  { id: 'door',  name: 'Side Door',   how: 'Point one finger up, then draw a line straight down', dur: 3.4, line: 'Opens onto somewhere better' },
  { id: 'split', name: 'Split',       how: 'Hold a peace sign',                              dur: 2.8, line: 'Five of you, then none' },
  { id: 'ink',   name: 'Ink Fist',    how: 'Throw three quick punches',                      dur: 2.8, line: 'Three strokes and you are painted out' },
];
const K = Object.fromEntries(POWERS.map((p, i) => [p.id, i]));
const PART = { [K.beam]: [170, 96], [K.lift]: [120, 40], [K.nova]: [180, 100], [K.quake]: [120, 68], [K.ink]: [150, 84] };
const GX = 11, GY = 7;

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uCam,uMask,uPlate; uniform vec2 uRes,uO; uniform vec4 uBox; uniform float uT,uDur; uniform int uK; uniform ivec2 uGrid; uniform float uC,uW,uDir,uX,uPass,uSoftOn; uniform sampler2D uSoft; uniform vec4 uEye,uH; uniform vec2 uLook; uniform vec4 uS[3]; uniform float uSt[3];
#define PI 3.14159265
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+37.7));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}
float asp(){return uRes.x/uRes.y;}
float msk(vec2 u){if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;return smoothstep(.3,.72,textureLod(uMask,u,0.).r);}
vec3 cam(vec2 u){return textureLod(uCam,clamp(u,0.,1.),0.).rgb;}
vec4 per(vec2 u){return vec4(cam(u),msk(u));}
vec3 plate(vec2 u){u=clamp(u,0.,1.);vec3 r=textureLod(uPlate,u,0.).rgb;if(uSoftOn>.5)r=mix(r,textureLod(uSoft,u,0.).rgb,smoothstep(.0,.42,uT));return uK>=0&&uT<.30?mix(cam(u),r,smoothstep(0.,.30,uT)):r;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec2 bq(vec2 u){return (u-uBox.xy)/max(uBox.zw-uBox.xy,vec2(.05));}
vec2 A(vec2 u){return vec2(u.x*asp(),u.y);}
vec2 hm(){return (A(uH.xy)+A(uH.zw))*.5;}
// when does this bit of the body let go? (seconds)
float rel(vec2 u){vec2 p=A(u),q=bq(u);
 if(uK==${K.beam})return min(2.0,1.25+length(p-(A(uEye.xy)+A(uEye.zw))*.5)*.62+(fbm(p*8.)-.5)*.4);
 if(uK==${K.nova})return .42+length(p-hm())*.55+(fbm(p*9.)-.5)*.22;
 if(uK==${K.quake})return 1.25+(1.-q.y)*.55+(fbm(p*7.)-.5)*.6;
 if(uK==${K.ink})return .75+fbm(p*vec2(9.,4.))*1.2+(q.y-.5)*.35;
 return 99.;}
`;

const VS = `#version 300 es
out vec2 uv;uniform float uFlip;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=uFlip>.5?vec2(p.x,1.-p.y):p;gl_Position=vec4(p*2.-1.,0,1);}`;

const SCENE = COMMON + `in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
float bolt(vec2 p,vec2 a,vec2 b,float sd,float am){vec2 d=b-a;float L=length(d)+1e-4;d/=L;float t=clamp(dot(p-a,d),0.,L);float n=((fbm(vec2(t*9.,sd))-.5)*.24+(fbm(vec2(t*34.,sd+9.))-.5)*.08)*am;n*=smoothstep(0.,.05,t)*smoothstep(L,L-.05,t);float x=dot(p-a,vec2(-d.y,d.x))-n;float e=max(0.,max(-dot(p-a,d),dot(p-a,d)-L));return .0016/(abs(x)+e*2.+.0012);}
float rimm(vec2 u,float r){return clamp(abs(msk(u+vec2(r,0))-msk(u-vec2(r,0)))+abs(msk(u+vec2(0,r*1.7))-msk(u-vec2(0,r*1.7))),0.,1.);}
vec3 beam(vec2 p,vec2 e,vec2 l,float s){vec2 d=normalize(l+vec2(1e-4,0));vec2 v=p-e;float al=dot(v,d),x=abs(dot(v,vec2(-d.y,d.x)));float face=1.-smoothstep(.10,.42,length(l));float w=(.0085+.020*max(al,0.)*(1.+face*4.))*s;
 float on=smoothstep(-.012,.01,al)*(1.-face*.75);float wob=.86+.14*ns(vec2(al*26.-uW*30.,uW*9.));vec3 c=vec3(exp(-pow(x/(w*1.25),2.)),exp(-pow(x/(w*1.02),2.)),exp(-pow(x/(w*1.5),2.)))*vec3(.10,.80,.72)+vec3(.9)*exp(-pow(x/(w*.36),2.));
 float r=length(v);vec3 fl=vec3(.5,1.,.92)*exp(-r*mix(38.,8.,face*s))*.8+vec3(1.)*exp(-r*mix(95.,20.,face*s));return (c*on*wob+fl*(.6+face*.9))*s;}
float stroke(vec2 p,vec2 a,vec2 b,float age,float w,float sd){vec2 d=b-a;float L=length(d)+1e-4;d/=L;vec2 nn=vec2(-d.y,d.x);float t=dot(p-a,d)/L;float pr=smoothstep(0.,.16,age)*1.12;if(t<-.05||t>pr)return 0.;float bend=.09*sin(clamp(t,0.,1.)*PI)*L;float x=dot(p-a,nn)-bend;float tp=smoothstep(-.05,.10,t)*(1.-.62*smoothstep(.35,1.1,t));float rr=x/(w*max(tp,.03));
 float b2=smoothstep(1.,.84,abs(rr)+.2*ns(vec2(t*16.,sd)));return b2*smoothstep(.05+.7*t,.28+.7*t,ns(vec2(rr*12.+sd,t*3.+sd))+.45);}
vec3 world(vec2 q){ // q: x -1..1 across the door, y 0 top..1 floor
 float h=.60;vec3 c=mix(vec3(.05,.05,.20),vec3(.98,.55,.42),pow(clamp(q.y/h,0.,1.),2.2));float au=pow(max(0.,1.-abs(q.y-.22-.07*sin(q.x*3.+uW*.7)-.08*fbm(vec2(q.x*3.,uW*.3)))*7.),2.);c+=vec3(.15,.85,.6)*au*(.5+.5*ns(vec2(q.x*22.,uW)));
 vec2 g=vec2(q.x*9.,q.y*26.);vec2 r=h22(floor(g));c+=step(.86,r.x)*smoothstep(.12,.0,length((fract(g)-.5)*vec2(1.,.8)))*(1.-smoothstep(.1,.45,q.y));
 float m=length((q-vec2(.42,.17))*vec2(.36,1.));c=mix(c,vec3(1.,.93,.8),smoothstep(.062,.056,m));m=length((q-vec2(-.35,.33))*vec2(.36,1.));c=mix(c,vec3(.95,.72,.66),smoothstep(.030,.026,m));
 float d1=h+.05*sin(q.x*2.4+.6),d2=h+.12+.05*sin(q.x*1.7+2.6),d3=h+.24+.04*sin(q.x*2.2+4.4);c=mix(c,vec3(.55,.25,.38),smoothstep(0.,.006,q.y-d1));c=mix(c,vec3(.36,.15,.33),smoothstep(0.,.006,q.y-d2));c=mix(c,vec3(.17,.08,.24),smoothstep(0.,.006,q.y-d3));return c;}
void main(){
 float a=asp(),t=max(uT,0.),C=uC;vec2 p=A(uv);vec2 bc=vec2((uBox.x+uBox.z)*.5*a,(uBox.y+uBox.w)*.5);float bw=(uBox.z-uBox.x)*a;
 vec3 bg=plate(uv);vec4 P=per(uv);vec3 c=bg,g=vec3(0);float outA=1.;
 if(uK<0){c=uT<0.?cam(uv):bg;}
 else if(uK==${K.beam}){
  vec2 e1=A(uEye.xy),e2=A(uEye.zw),em=(e1+e2)*.5;float s=C*.22*(1.-step(.001,t))+step(.001,t)*(.22+.72*smoothstep(0.,.3,t))*(1.-smoothstep(2.15,2.65,t));
  float q=t-rel(uv);float al=P.a*(1.-smoothstep(-.03,.03,q));float ov=smoothstep(-.75,0.,q);vec3 pc=mix(P.rgb,vec3(.80,1.,.96)*(.7+lum(P.rgb)),ov*.9);c=mix(bg,pc,al);
  vec3 b=beam(p,e1,uLook,s)+beam(p,e2,uLook,s);float hit=exp(-length(p-em)*2.2);c*=1.-.30*min(s,1.)*(1.-hit);g+=b+vec3(.4,1.,.9)*exp(-abs(q)*22.)*P.a*.7*step(.001,t);
  g+=vec3(.55,1.,.95)*exp(-abs(p.y-em.y)*150.)*exp(-abs(p.x-em.x)*2.6)*s*.55;c+=g*.75+vec3(.10,.24,.22)*s*exp(-length(p-em-uLook*.6)*1.6);
 }
 else if(uK==${K.lift}){
  float sh=(.0025*C*step(t,.0)+.011*exp(-max(0.,t-.42)*5.)*step(.42,t)+.003*smoothstep(0.,.42,t)*step(t,.42));vec2 sk=(vec2(ns(vec2(uW*31.,1.)),ns(vec2(uW*29.,7.)))-.5)*sh*2.;vec2 u=uv+sk;bg=plate(u);
  float v=max(0.,t-.42),off=2.3*v*v+.9*v,sp=(4.6*v+.9)*step(.0001,v)*.02;float sq=.12*smoothstep(0.,.3,t)*(1.-smoothstep(.34,.46,t));float fl=min(uBox.w,1.);vec2 pu=vec2(u.x,fl-(fl-u.y)/(1.-sq));
  vec4 S=vec4(0);for(int i=0;i<9;i++){float f=(float(i)/8.);vec2 x=vec2((pu.x-bc.x/a)*(1.+v*.25)+bc.x/a,pu.y+off+f*sp*1.6);vec4 z=per(x);S+=vec4(z.rgb*z.a,z.a);}S/=9.;c=bg*(1.-S.a)+S.rgb;
  float col=smoothstep(bw*.36,0.,abs(p.x-bc.x))*step(.0001,v)*exp(-v*3.6)*.6;float streak=ns(vec2(p.x*70.,p.y*2.5+t*16.));g+=mix(vec3(1.,.55,.2),vec3(1.,.93,.75),streak)*col*(.25+.9*streak)*smoothstep(-.1,.5,uv.y);
  vec2 rp=vec2(p.x-bc.x,(uv.y-.97)*3.4);float r=length(rp),R=v*2.6;float wv=exp(-abs(r-R)*13.)*exp(-v*3.)*step(.0001,v);g+=vec3(1.,.72,.42)*wv*.7;
  float du=fbm(vec2(p.x*5.-sign(p.x-bc.x)*v*1.5,uv.y*7.+v))*exp(-max(0.,1.-uv.y)*(7.-3.*min(v,1.)))*smoothstep(R+.15,R-.35,abs(p.x-bc.x))*step(.0001,v)*(1.-smoothstep(.7,1.5,v));c=mix(c,vec3(.80,.74,.67),clamp(du*1.1,0.,.6));
  vec2 f=A(uH.xy);float ch=C*(1.-smoothstep(0.,.5,v));g+=vec3(1.,.62,.25)*(exp(-length(p-f)*13.)*.9+rimm(uv,.004)*.55*(1.-step(.001,t))*smoothstep(1.,.0,length(p-f)))*ch;
  float up=ns(vec2(p.x*46.,uv.y*5.+uW*7.));g+=vec3(1.,.6,.25)*smoothstep(.72,1.,up)*ch*exp(-abs(p.x-bc.x)/bw*3.)*smoothstep(.25,1.,uv.y)*.5;c+=g*.7;
 }
 else if(uK==${K.slip}){
  float D=uDir;c=bg;float wind=smoothstep(.05,.25,t)*(1.-smoothstep(1.,1.8,t));vec3 T[4];T[0]=vec3(1.,.36,.52);T[1]=vec3(1.,.72,.28);T[2]=vec3(.35,.92,.75);T[3]=vec3(.35,.55,1.);
  for(int i=9;i>=0;i--){float d=float(i)*.045;float x=max(0.,t-.16-d);float mv=5.4*x*x+.35*x;float ln=-.05*smoothstep(0.,.14,t)*(1.-smoothstep(.14,.24,t));float sk=(1.-bq(uv).y)*.10*smoothstep(0.,.3,t);vec2 u=vec2(uv.x-D*(mv+ln+sk*smoothstep(.1,.3,t)),uv.y);
   float st=mv*.10*step(.001,x);vec4 z=vec4(0);for(int j=0;j<4;j++){vec4 w=per(u+vec2(D*st*float(j)/3.,0));z+=vec4(w.rgb*w.a,w.a);}z/=4.;float f=i==0?1.:.34*(1.-float(i)/10.)*step(.001,t-.16)*(1.-smoothstep(.32,.62,t-d));vec3 col=z.rgb/max(z.a,.01);if(i>0)col=mix(col,T[i%4]*(.35+lum(col)),.72);c=mix(c,col,z.a*f);}
  float head=bc.x/a+D*(5.4*pow(max(0.,t-.16),2.)+.35*max(0.,t-.16));float beh=smoothstep(.0,.16,D*(head-uv.x)-bw/a*.42)*smoothstep(uBox.x-.02,uBox.x+.1,D>0.?uv.x:1.-uv.x+uBox.x-(1.-uBox.z));float row=floor(uv.y*110.);float n=h1(row);float iny=smoothstep(uBox.y-.02,uBox.y+.05,uv.y);
  float s2=step(.62,n)*smoothstep(.0,.4,fract(uv.x*D*-1.3+n*9.+t*2.))*exp(-pow((fract(uv.y*110.)-.5)*3.2,2.));vec3 lc=T[int(mod(row,4.))];g+=lc*s2*beh*iny*exp(-max(0.,t-.22)*5.5)*step(.16,t)*.6;c+=g*.8;
 }
 else if(uK==${K.nova}){
  vec2 m=hm();float b=max(0.,t-.34);float R=b*1.75;vec2 v=p-m;float r=length(v)+1e-4;vec2 dir=v/r;float rip=exp(-abs(r-R)*9.)*.05*exp(-b*1.6)*step(.0001,b)-exp(-r*7.)*.02*C*step(t,.34);vec2 u=uv-dir*rip/vec2(a,1.);bg=plate(u);P=per(u);
  float q=t-rel(uv);float al=P.a*(1.-smoothstep(-.03,.03,q));vec3 pc=mix(P.rgb,vec3(.10,.03,.12),smoothstep(-.35,-.05,q)*.8);c=mix(bg,pc,al);c*=1.-.32*C*(1.-smoothstep(.34,.9,t))*smoothstep(.1,.9,r);
  float rad=(.018+.085*C)*(1.-.45*smoothstep(0.,.30,t))*step(t,.34);float n=fbm(v*16.+vec2(uW*1.4,-uW))+fbm(v*28.-vec2(uW*2.,uW*1.3));float pl=smoothstep(rad*1.25,rad*.55,r+(n-1.)*rad*.35);
  g+=mix(vec3(.95,.22,.55),vec3(1.,.93,.85),smoothstep(.75,1.25,n))*pl*step(.001,rad)*1.2+vec3(1.,.38,.55)*exp(-r/max(rad,.001)*.95)*step(.001,rad)*.9;
  if(t<.34&&C>.15){g+=vec3(1.,.6,.75)*(bolt(p,m,A(uH.xy),floor(uW*17.),1.)+bolt(p,m,A(uH.zw),floor(uW*17.)+5.,1.))*C*.75;}
  g+=rimm(uv,.004)*vec3(1.,.45,.6)*smoothstep(1.1,.1,r)*C*(1.-smoothstep(-.1,.0,q))*.6;
  float sh=exp(-abs(r-R)*15.)*exp(-b*1.5)*step(.0001,b);g+=mix(vec3(1.,.3,.55),vec3(1.,.85,.6),sh)*sh*.85;g+=vec3(1.,.90,.82)*exp(-r*2.2)*exp(-b*6.)*step(.0001,b)*1.2;g+=vec3(1.,.42,.6)*exp(-abs(q)*24.)*P.a*step(.0001,b)*1.3;
  float ray=pow(ns(vec2(atan(v.y,v.x)*7.,3.)),3.);g+=vec3(1.,.55,.6)*ray*exp(-r*1.4)*exp(-b*5.)*step(.0001,b)*.7;c+=g*.75;
 }
 else if(uK==${K.quake}){
  if(uPass<.5){float vo=fbm(p*3.+uW*.15);c=mix(vec3(.03,.02,.09),vec3(.22,.10,.34),vo)+vec3(1.,.62,.35)*.35*exp(-length(p-bc)*1.7);}
  else{float r=smoothstep(.15,1.7,t);float k=1.-.16*r;vec2 pc=vec2(bc.x/a,.55);vec2 u=pc+(uv-pc-vec2(0,-.20*r-.012*sin(uW*3.)*r))/k;P=per(u);float q=t-rel(u);float al=P.a*(1.-smoothstep(-.04,.04,q));float rm=rimm(u,.004);
   c=mix(P.rgb,P.rgb*1.1+vec3(.16,.08,.02),r);g+=vec3(1.,.66,.36)*(rm*(.35*C+.8*r)*(1.-smoothstep(-.1,.05,q))+exp(-abs(q)*22.)*P.a*.7);
   vec2 hc=(A(uEye.xy)+A(uEye.zw))*.5;float hr=length(p-hc);float w=pow(.5+.5*sin(hr*46.-uW*13.),8.)*exp(-hr*3.4)*C*(1.-smoothstep(0.,.8,t));g+=vec3(1.,.7,.42)*w*.30;outA=al;c=c*al+g*.6;}
 }
 else if(uK==${K.door}){
  float ln=C*(1.-step(.001,t))+step(.001,t);float w=.20*smoothstep(.12,.62,t)*(1.-smoothstep(2.45,2.85,t));float h0=.07,h1_=.985;float hgt=h0+(h1_-h0)*ln;float x0=uX*a;float dx=p.x-x0;c=mix(bg,P.rgb,P.a);
  float sp=smoothstep(0.,.5,t)*(1.-smoothstep(2.4,2.95,t));c+=vec3(1.,.62,.5)*exp(-max(0.,abs(dx)-w)*3.)*.20*sp;
  float dr=smoothstep(.55,1.75,t);float s=mix(1.,.30,dr);vec2 to=vec2(uX,.70);vec2 fr=vec2(bc.x/a,1.);vec2 an=mix(fr,to,dr);vec2 u=fr+(uv-an)/vec2(s*mix(1.,.72,sin(dr*PI)),s);vec4 Z=per(u);float cut=step(u.y,1.);Z.a*=cut;
  bool ins=abs(dx)<w&&uv.y<hgt&&uv.y>h0;vec3 W=world(vec2(dx/.20,(uv.y-h0)/(h1_-h0)));float gone=smoothstep(1.85,2.4,t);
  if(t>.001){c=bg;c+=vec3(1.,.62,.5)*exp(-max(0.,abs(dx)-w)*3.)*.20*sp;if(ins)c=W;float vis=Z.a*(1.-gone);float clipIn=smoothstep(.75,1.15,dr+.35);if(!ins)vis*=1.-smoothstep(.55,.8,dr);vec3 zc=mix(Z.rgb,vec3(.16,.07,.18)+Z.rgb*vec3(1.,.72,.68)*.55,smoothstep(.45,1.,dr));c=mix(c,zc,vis);}
  float ed=exp(-abs(abs(dx)-w)*190.)*step(uv.y,hgt)*step(h0,uv.y)+exp(-abs(uv.y-h0)*190.)*step(abs(dx),w);float fd=1.-smoothstep(2.85,3.2,t);g+=vec3(1.,.84,.66)*ed*fd*1.25*step(.01,ln);
  g+=vec3(1.,.8,.6)*exp(-length(vec2(dx,uv.y-hgt))*34.)*(1.-step(.001,t))*step(.02,C)*1.4;c+=g*.8;
 }
 else if(uK==${K.split}){
  float s=smoothstep(0.,.55,t);s=s*(1.+.12*sin(s*PI));c=bg;vec3 tn[5];tn[0]=vec3(1);tn[1]=vec3(.35,.80,1.);tn[2]=vec3(1.,.82,.30);tn[3]=vec3(1.,.48,.62);tn[4]=vec3(.50,.92,.62);
  for(int i=4;i>=0;i--){float sd=i%2==0?1.:-1.;float rk=float((i+1)/2);float x=sd*rk*.22*s;float sc=1.-rk*.13*s;float tp=i==0?2.02:(1.92-float(i)*.21);float k=t-tp;float pop=1.+.10*smoothstep(-.14,-.02,k)-1.1*smoothstep(-.02,.09,k);if(i>0&&t<=.001&&C<.01)continue;
   float jit=i>0&&t<=.001?C*.022*sd*rk*(.6+.4*sin(uW*21.+rk*3.)):0.;vec2 cn=vec2(bc.x/a,min(uBox.w,1.));vec2 md=vec2(cn.x+x,bc.y*.5+.5*cn.y);vec2 u=cn+(uv-cn-vec2(x+jit,0))/sc;if(k>-.14){vec2 mm=vec2(cn.x,(uBox.y+cn.y)*.5);u=mm+(u-mm)/max(pop,.02);}
   vec4 Z=per(u);float al=Z.a*step(.03,pop);vec3 z=Z.rgb;if(i>0)z=mix(z,tn[i]*(.18+1.05*lum(z)),.78*(t>.001?1.:1.));if(i>0&&t<=.001)al*=.5*C;c=mix(c,z,al);
   vec2 pc=vec2((cn.x+x)*a,(uBox.y+cn.y)*.5);float rr=length((p-pc)*vec2(1.,.8));float rg=exp(-abs(rr-max(k,0.)*1.5)*42.)*exp(-max(k,0.)*7.)*step(0.,k);float an=atan(p.y-pc.y,p.x-pc.x);rg*=.35+.65*step(.45,fract(an*14./(2.*PI)));g+=(i==0?vec3(1.):tn[i])*rg*.8;}
  c+=g*.75;
 }
 else if(uK==${K.ink}){
  float run=max(0.,t-.7);vec2 u=uv;u.y-=run*run*.12*(.25+ns(vec2(p.x*46.,3.)));float kk=0.,s=0.;vec2 sh=vec2(0);
  for(int i=0;i<3;i++){if(uSt[i]<0.)continue;float ag=uSt[i];vec2 A1=A(uS[i].xy),B1=A(uS[i].zw);s=max(s,stroke(p,A1,B1,ag,.056+.008*float(i),float(i)*3.7+1.));float d=length(p-B1);kk=max(kk,smoothstep(0.,.2,ag*1.5-d+(fbm(p*8.)-.5)*.3)*(.38+.31*float(i)));sh+=normalize(p-B1+1e-4)*exp(-abs(d-ag*1.7)*16.)*.032*exp(-ag*3.);}
  u-=sh/vec2(a,1.);P=per(u);bg=plate(uv-sh/vec2(a,1.));float l=lum(P.rgb);float ed=abs(lum(cam(u+vec2(.0025,0)))-lum(cam(u-vec2(.0025,0))))+abs(lum(cam(u+vec2(0,.004)))-lum(cam(u-vec2(0,.004))));
  float wash=smoothstep(.08,.62,l+(fbm(p*11.)-.5)*.3)-smoothstep(.05,.3,ed)*.8;vec3 ik=mix(vec3(.035,.04,.06),vec3(.93,.92,.88),clamp(wash,0.,1.));float al=P.a*(1.-smoothstep(-.12,.05,t-rel(u)));c=mix(bg,mix(P.rgb,ik,kk),al);
  float f=1.-smoothstep(1.2,1.95,t+fbm(p*6.)*.5);vec2 sd=floor(p*34.);float spl=0.;for(int i=0;i<3;i++){if(uSt[i]<0.)continue;vec2 B1=A(uS[i].zw);float dd=length((sd+.5)/34.-B1);spl=max(spl,step(.90,h2(sd+float(i)*9.))*step(dd,.26)*step(dd,uSt[i]*2.2)*smoothstep(.34,.26,length(fract(p*34.)-.5)/(.35+h2(sd+4.))));}
  c=mix(c,vec3(.03,.035,.055),max(s,spl)*f*.96);
 }
 if(uPass>.5){o0=vec4(c,outA);o1=vec4(g*max(outA,.0)+g*(1.-outA)*.4,0);}else{o0=vec4(c,1.);o1=vec4(g,1.);}
}`;

const MESHV = COMMON + `out vec2 vU;out vec3 vB;out vec2 vI;
mat3 rot(vec3 k,float a){float c=cos(a),s=sin(a);return mat3(c+k.x*k.x*(1.-c),k.x*k.y*(1.-c)+k.z*s,k.x*k.z*(1.-c)-k.y*s,k.x*k.y*(1.-c)-k.z*s,c+k.y*k.y*(1.-c),k.y*k.z*(1.-c)+k.x*s,k.x*k.z*(1.-c)+k.y*s,k.y*k.z*(1.-c)-k.x*s,c+k.z*k.z*(1.-c));}
vec2 node(ivec2 g){vec2 r=h22(vec2(g)+5.3)-.5;if(g.x==0||g.x==${GX})r.x=0.;if(g.y==0||g.y==${GY})r.y=0.;return (vec2(g)+r*.62)/vec2(${GX},${GY});}
void main(){int n=${GX * GY};int face=gl_VertexID/6,vi=gl_VertexID%6;int cell=face%n;float back=face<n?1.:0.;ivec2 g=ivec2(cell%${GX},cell/${GX});ivec2 of[6]=ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1));ivec2 o=of[vi];float a=asp();
 vec2 u=node(g+o),c=(node(g)+node(g+ivec2(1,0))+node(g+1)+node(g+ivec2(0,1)))*.25;vU=u;vec2 b=vec2(o);vB=vec3(b,0);float r=h1(float(cell)+.5),r2=h1(float(cell)*3.1+7.);
 float t=max(uT,0.);float del=length((c-vec2((uEye.x+uEye.z)*.5,(uEye.y+uEye.w)*.5))*vec2(a,1.))*.28;float k=smoothstep(.02+del,.75+del,t)*(1.-smoothstep(2.3+r*.2,3.15+r*.15,t));float tr=uC*(1.-smoothstep(0.,.3,t));
 vec3 q=vec3((u.x-c.x)*a,u.y-c.y,-back*.05);vec3 ax=normalize(vec3(r-.5,r2-.5,.35*(r-r2))+.01);q=rot(ax,k*(.38+.45*r)*sin(uW*.55+r*6.3+1.2)+tr*.012*sin(uW*47.+r*40.))*q;
 vec2 cp=vec2(c.x*a,c.y)+vec2((r-.5)*.10,-.06-.16*r2+.02*sin(uW*1.4+r*9.))*k+(vec2(h1(floor(uW*30.)+r*9.),h1(floor(uW*30.)+r2*7.))-.5)*.007*tr;q*=1.-.10*k;float z=q.z-(.25+.5*r)*k*.35;float ps=1./(1.-z*.8);vec2 w=vec2(.5*a,.5)+(cp+q.xy-vec2(.5*a,.5))*ps;vI=vec2(back,k);gl_Position=vec4(w.x/a*2.-1.,1.-w.y*2.,-z*.6+back*.004,1);}`;
const MESHF = COMMON + `in vec2 vU;in vec3 vB;in vec2 vI;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){if(vI.x>.5&&vI.y<.004)discard;vec3 c=plate(vU);float e=min(min(vB.x,1.-vB.x),min(vB.y,1.-vB.y));float cr=(1.-smoothstep(.0,.035,e))*max(vI.y,uC*.55*(1.-smoothstep(0.,.3,max(uT,0.)))*smoothstep(.3,.6,ns(vU*vec2(26.,15.))));vec3 g=vec3(1.,.58,.28)*cr*.55;if(vI.x>.5){c=c*.32+vec3(.10,.05,.10);g*=.3;}c*=1.+.12*vI.y;o0=vec4(c+g*.5,1);o1=vec4(g,0);}`;

const PARTV = COMMON + `out vec4 vC;flat out vec4 vD;
void main(){ivec2 g=ivec2(gl_VertexID%uGrid.x,gl_VertexID/uGrid.x);vec2 id=vec2(g);vec2 r=h22(id+1.7),r2=h22(id*1.3+91.);vec2 h=(id+r)/vec2(uGrid);float a=asp(),px=uRes.y/720.;gl_Position=vec4(3,3,3,1);gl_PointSize=1.;vC=vec4(0);vD=vec4(0);float t=max(uT,0.);
 vec2 bc=vec2((uBox.x+uBox.z)*.5*a,(uBox.y+uBox.w)*.5);vec2 p;vec3 c;float sz,al,gl=0.,k;
 if(uK==${K.lift}){k=t-.42-r2.x*.1;if(k<0.||r2.y>.55)return;float an=(r.x-.5)*2.8;float v=.5+1.3*r.y;p=vec2(bc.x+sin(an)*k*v*(1.2-.4*k)+(r2.x-.5)*.3,.98-cos(an)*k*v*.75+k*k*1.35);sz=1.5+5.*r2.x*r2.x;c=r.x>.7?vec3(1.,.72,.38):vec3(.46,.40,.35);gl=r.x>.7?.8:0.;al=1.-smoothstep(.6,1.4,k);}
 else if(uK==${K.nova}&&uT<.34){if(r2.x>.14||uC<.03)return;vec2 m=hm();float f=fract(uW*(.5+r.y)+r.x);float an=r2.y*6.283+uW*1.5;p=m+vec2(cos(an),sin(an))*(1.-f)*(.42+.2*r.x);sz=1.2+1.8*r.y;c=vec3(1.,.6,.72);gl=1.;al=f*uC*.8;}
 else{if(msk(h)<.5)return;float t0=rel(h);k=t-t0;if(k<0.||uT<=0.)return;p=A(h);c=cam(h);
  if(uK==${K.beam}){if(r2.x>.55)return;vec2 d=normalize(uLook+vec2(.001,-.12));p+=d*k*(.2+1.1*r.y)*(.4+k)+(vec2(ns(p*7.+uW),ns(p*7.-uW+9.))-.5)*.35*k;sz=1.4+2.8*r2.y;c=mix(vec3(1.),vec3(.4,1.,.88),smoothstep(0.,.5,k));gl=.8;al=(1.-smoothstep(.25,.4+.4*r.x,k))*(1.-smoothstep(2.4,2.8,uT));}
  else if(uK==${K.nova}){vec2 d=normalize(p-hm()+.001);p+=d*(1.-exp(-k*3.2))*(.3+.9*r.x)+(vec2(ns(p*8.+uW*2.),ns(p*8.-uW*2.))-.5)*.3*k;sz=1.6+3.2*r2.y;c=mix(vec3(1.,.95,.85),mix(vec3(1.,.35,.5),vec3(.55,.2,.7),r.y),smoothstep(0.,.6,k));gl=.9;al=1.-smoothstep(.35,.7+.8*r.y,k);}
  else if(uK==${K.quake}){float rr=smoothstep(.15,1.7,t0);vec2 pc=vec2(bc.x,.55);p=pc+(p-pc)*(1.-.16*rr)+vec2(0,-.20*rr);p+=vec2(sin(k*3.+r.x*9.)*.07*k,-k*(.15+.55*r.y)-k*k*.2);sz=2.+3.*r2.y;c=mix(c,vec3(1.,.72,.42),smoothstep(0.,.4,k));gl=.7*smoothstep(0.,.4,k);al=1.-smoothstep(.6,1.4,k);}
  else{if(r2.x>.22)return;p+=vec2((r.x-.5)*.05*k,k*k*(.35+.9*r.y));sz=2.+5.*r2.y*r2.y;c=vec3(.04,.045,.07);al=1.-smoothstep(.5,1.1,k);}}
 if(al<=0.)return;gl_PointSize=sz*px;vC=vec4(c,al);vD=vec4(gl);gl_Position=vec4(p.x/a*2.-1.,1.-p.y*2.,0,1);}`;
const PARTF = COMMON + `in vec4 vC;flat in vec4 vD;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){vec2 q=gl_PointCoord*2.-1.;float al=vC.a*smoothstep(1.,.45,length(q));if(al<.01)discard;o0=vec4(vC.rgb*al,al);o1=vec4(vC.rgb*vD.x*al,0);}`;

const POST = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uA,uG;uniform vec2 uRes;out vec4 o;
void main(){vec3 c=texture(uA,uv).rgb;vec3 b=vec3(0);for(int l=2;l<7;l++){float s=exp2(float(l))*.6;vec2 e=s/uRes;float k=float(l);b+=(textureLod(uG,uv+e*vec2(1,.4),k).rgb+textureLod(uG,uv+e*vec2(-.4,1),k).rgb+textureLod(uG,uv+e*vec2(-1,-.4),k).rgb+textureLod(uG,uv+e*vec2(.4,-1),k).rgb)*.25*(l<4?.55:.8);}
 b*=.85;c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b,0.,1.));o=vec4(c,1);}`;
// builds the finished room: what was seen, plus copied texture where you were
const COMPOSE = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;uniform sampler2D uPlate,uMap,uLow;uniform vec3 uGain;uniform float uHas;out vec4 o;
vec3 pl(vec2 u){vec4 a=textureLod(uPlate,clamp(u,0.,1.),0.);return a.rgb/max(a.a,.004);}
void main(){vec4 a=textureLod(uPlate,uv,0.);vec3 c=a.rgb/max(a.a,.004);
 if(uHas>.5){vec2 sz=vec2(textureSize(uMap,0)),g=uv*sz-.5,f=fract(g);ivec2 b=ivec2(floor(g)),mx=ivec2(sz)-1;vec3 s=vec3(0);float hole=0.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){ivec2 q=clamp(b+ivec2(i,j),ivec2(0),mx);vec4 m=texelFetch(uMap,q,0);vec2 wv=mix(1.-f,f,vec2(i,j));float w=wv.x*wv.y;vec2 su=uv+m.xy;vec3 k=pl(su);if(m.z>.5){vec3 want=textureLod(uLow,uv,0.).rgb,have=vec3(0);for(int n=0;n<4;n++)have+=pl(su+(vec2(n&1,n>>1)-.5)/sz*1.2)*.25;k+=clamp(want-have,-.16,.16)*.85;}s+=k*w;hole+=m.z*w;}
  c=mix(c,s,smoothstep(0.,.6,hole));}
 else{vec4 z=a;for(int l=1;l<12;l++){if(z.a>.97)break;z+=(1.-z.a)*textureLod(uPlate,uv,float(l));}c=z.rgb/max(z.a,.02);}
 o=vec4(clamp(c*uGain,0.,1.),1.);}`;
// no clean room yet: blur everything evenly, so nothing marks where you were
const BLUR = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uPlate;uniform vec2 uRes;out vec4 o;
void main(){vec3 s=vec3(0);float w=0.;for(int i=0;i<56;i++){float r=sqrt((float(i)+.5)/56.),a=float(i)*2.39996;vec2 u=uv+vec2(cos(a),sin(a))*r*vec2(uRes.y/uRes.x,1.)*.105;u=abs(u);u=1.-abs(1.-u);float k=exp(-r*r*2.);s+=textureLod(uPlate,u,4.).rgb*k;w+=k;}o=vec4(s/w,1.);}`;
const SMALL = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uCam,uMask,uPlate;uniform float uWhat;out vec4 o;
void main(){if(uWhat<.5){float m=0.;for(int i=0;i<12;i++){float a=float(i)*.5236,r=i%2==0?.03:.06;m=max(m,texture(uMask,uv+vec2(cos(a)*r,sin(a)*r*1.6)).r);}m=max(m,texture(uMask,uv).r);vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(uCam,uv+(vec2(i&1,i>>1)-.5)*.003).rgb*.25;o=vec4(c,m<.08?1.:0.);}
 else{vec4 c=vec4(0);float k=1.;for(int i=0;i<4;i++){vec4 z=texture(uPlate,uv+(vec2(i&1,i>>1)-.5)*.003);c+=z*.25;k=min(k,z.a);}o=vec4(c.rgb*(k/max(c.a,.004)),k);}}`;
const SW = 160, SH = 90;
const LEARN = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uCam,uMask;uniform float uForce,uRate;out vec4 o;
void main(){float m=0.;if(uForce<.5){for(int i=0;i<12;i++){float a=float(i)*.5236,r=i%2==0?.022:.045;m=max(m,texture(uMask,uv+vec2(cos(a)*r,sin(a)*r*1.6)).r);}m=max(m,texture(uMask,uv).r);}
 float k=(1.-smoothstep(.04,.16,m))*uRate;if(k<.004)discard;o=vec4(texture(uCam,uv).rgb*k,k);}`;

class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL2.');
    this.build();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.build(); this.w = 0; this.lost = false; });
    this.k = -1; this.c = 0; this.box = [.3, .1, .7, 1]; this.rest(); this.phase = 'here'; this.w = this.h = 0; this.learned = 0;
  }
  build() {
    const gl = this.gl;
    const prog = (v, f) => {
      const p = gl.createProgram(), ss = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Shader: ' + ss.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.P = { scene: prog(VS, SCENE), mesh: prog(MESHV, MESHF), part: prog(PARTV, PARTF), post: prog(VS, POST), learn: prog(VS, LEARN), compose: prog(VS, COMPOSE), small: prog(VS, SMALL), blur: prog(VS, BLUR) };
    this.vao = gl.createVertexArray();
    const tex = (min) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.T = { cam: tex(gl.LINEAR), mask: tex(gl.LINEAR), plate: tex(gl.LINEAR_MIPMAP_LINEAR), a: tex(gl.LINEAR), g: tex(gl.LINEAR_MIPMAP_LINEAR), done: tex(gl.LINEAR_MIPMAP_LINEAR), soft: tex(gl.LINEAR), map: tex(gl.NEAREST), low: tex(gl.LINEAR), small: tex(gl.LINEAR) };
    this.F = { plate: gl.createFramebuffer(), scene: gl.createFramebuffer(), done: gl.createFramebuffer(), soft: gl.createFramebuffer(), small: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, this.T.map); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, this.T.small); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SW, SH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.small); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.small, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.depth = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, this.T.mask); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  }
  size(w, h) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl; this.w = this.canvas.width = w; this.h = this.canvas.height = h; this.learned = 0; this.clean = this.hasMap = this.met = false; this.gain = [1, 1, 1]; this.away = 0;
    for (const n of ['plate', 'a', 'g', 'done', 'soft']) { gl.bindTexture(gl.TEXTURE_2D, this.T[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.plate); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.plate, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.done); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.done, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.soft); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.soft, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.scene); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.T.g, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** A camera frame and the person mask that was measured on that same frame. */
  frame(src, w, h, mask) {
    if (this.lost) return; this.size(w, h); const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.T.cam); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mask) {
      gl.bindTexture(gl.TEXTURE_2D, this.T.mask); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, mask.w, mask.h, 0, gl.RED, gl.UNSIGNED_BYTE, mask.data);
      if (this.phase === 'here' || this.phase === 'charge') { let top = 0; for (let i = 0; i < mask.data.length; i += 3) if (mask.data[i] > top) top = mask.data[i]; if (top >= 70) this.away = 0; else this.away ||= performance.now(); if (top > 180) this.met = true; const b = boxOf(mask); if (b) this.box = this.learned ? this.box.map((v, i) => v + (b[i] - v) * .4) : b; }
    }
  }
  /** Call after every measured frame. Notices an empty room by itself, and then keeps that clean picture. */
  learn(force = false, rate = .25) {
    if ((force && this.away) || (this.met && this.away && performance.now() - this.away > 900)) { const first = !this.clean; this.fold(true, 1); this.clean = true; this.hasMap = false; this.gain = [1, 1, 1]; if (first) this.onclean?.(true); return; }
    if (!this.clean && !this.away) this.fold(false, rate);
  }
  small(what) {
    const gl = this.gl, { p, u } = this.P.small, px = new Uint8Array(SW * SH * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.small); gl.viewport(0, 0, SW, SH); gl.disable(gl.BLEND); gl.useProgram(p); this.tex(u, 'uCam', 0, 'cam'); this.tex(u, 'uMask', 1, 'mask'); this.tex(u, 'uPlate', 2, 'plate');
    gl.uniform1f(u.uWhat, what); gl.uniform1f(u.uFlip, 0); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, SW, SH, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return px;
  }
  /** About once a second. Matches the clean room to the current light, drops it if the camera moved. Returns a job for the inpainter, or null. */
  survey() {
    if (this.lost || !this.learned || (this.phase !== 'here' && this.phase !== 'charge')) return null; const plate = this.small(1);
    if (!this.clean) return { w: SW, h: SH, rgba: plate };
    const cam = this.small(0), A = [0, 0, 0], B = [0, 0, 0]; let n = 0; for (let i = 0; i < cam.length; i += 4) if (cam[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) { A[q] += cam[i + q]; B[q] += plate[i + q]; } }
    if (n > 600) {
      const g = A.map((v, q) => Math.max(.5, Math.min(2, (v + 1) / (B[q] + 1)))); let e = 0; for (let i = 0; i < cam.length; i += 4) if (cam[i + 3] > 200) for (let q = 0; q < 3; q++) e += Math.abs(cam[i + q] - Math.min(255, plate[i + q] * g[q]));
      if (e / n / 3 > 20) { this.clean = false; this.onclean?.(false); const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.plate); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.fold(false, 1); return null; }
      this.gain = this.gain.map((v, q) => v + (g[q] - v) * .6);
    }
    return null;
  }
  setMap(m) {
    if (!m?.map || this.clean || this.lost) return; const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, this.T.map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m.w, m.h, 0, gl.RGBA, gl.FLOAT, m.map); gl.bindTexture(gl.TEXTURE_2D, this.T.low); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.low); this.hasMap = true;
  }
  compose() {
    const gl = this.gl, { p, u } = this.P.compose; gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.done); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(p); this.tex(u, 'uPlate', 0, 'plate'); this.tex(u, 'uMap', 1, 'map'); this.tex(u, 'uLow', 2, 'low');
    gl.uniform3f(u.uGain, ...(this.clean ? this.gain : [1, 1, 1])); gl.uniform1f(u.uHas, this.hasMap && !this.clean ? 1 : 0); gl.uniform1f(u.uFlip, 0); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.clean) { const b = this.P.blur; gl.bindTexture(gl.TEXTURE_2D, this.T.done); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.soft); gl.useProgram(b.p); this.tex(b.u, 'uPlate', 0, 'done'); gl.uniform2f(b.u.uRes, this.w, this.h); gl.uniform1f(b.u.uFlip, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.bindTexture(gl.TEXTURE_2D, this.T.done); gl.generateMipmap(gl.TEXTURE_2D); }
    this.soft = !this.clean; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** The clean room as a small JPEG, to reuse next time. Resolves null if there is none. */
  async photo() {
    if (!this.clean || this.phase !== 'here') return null; this.gain = [1, 1, 1]; this.compose(); this.draw(-1, 1); const c = this.canvas;
    return c.convertToBlob ? c.convertToBlob({ type: 'image/jpeg', quality: .93 }) : new Promise(ok => c.toBlob(ok, 'image/jpeg', .93));
  }
  /** Put a saved room back. survey() throws it away if it no longer matches what the camera sees. */
  restore(img) {
    if (this.lost || this.clean || !this.w || img.width !== this.w || img.height !== this.h) return false; const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.T.plate); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); this.clean = true; this.learned++; this.gain = [1, 1, 1]; this.survey(); this.survey(); return this.clean;
  }
  /** Fold whatever is not a person into the empty-room plate. force = the room is empty right now. */
  fold(force, rate) {
    if (this.lost || !this.w || (this.phase !== 'here' && this.phase !== 'charge')) return; const gl = this.gl, { p, u } = this.P.learn;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.plate); gl.viewport(0, 0, this.w, this.h); gl.useProgram(p); this.tex(u, 'uCam', 0, 'cam'); this.tex(u, 'uMask', 1, 'mask');
    gl.uniform1f(u.uForce, force ? 1 : 0); gl.uniform1f(u.uRate, force ? 1 : rate); gl.uniform1f(u.uFlip, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.T.plate); gl.generateMipmap(gl.TEXTURE_2D); this.learned++;
  }
  tex(u, n, i, t) { if (!u[n]) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.T[t]); gl.uniform1i(u[n], i); gl.activeTexture(gl.TEXTURE0); }
  /** neutral pose, used when there is no tracking to follow */
  rest() {
    const b = this.box, x = (b[0] + b[2]) / 2, w = Math.min(.5, b[2] - b[0]), ey = b[1] + (b[3] - b[1]) * .24;
    this.live = { eyes: [x - w * .09, ey, x + w * .09, ey], look: [.45, .12], hands: [x - w * .3, .55, x + w * .3, .55], dir: 1, x: Math.min(.86, b[2] + .02), strokes: [[x + .30, .30, x - .16, .62, 0], [x - .30, .28, x + .18, .66, 0], [x + .02, .16, x + .04, .86, 0]] };
  }
  /** phase: here -> charge -> leaving -> gone -> (entering) -> here */
  follow(live) { Object.assign(this.live, live); }
  charge(k, c) { if (this.phase !== 'here' && this.phase !== 'charge') return; if (c <= .01) { if (this.phase === 'charge') this.reset(); return; } if (this.phase === 'here' || this.k !== k) this.rest(); this.k = k; this.c = Math.min(1, c); this.phase = 'charge'; }
  exit(k, now, live) {
    if (this.phase !== 'here' && this.phase !== 'charge') return false; if (this.phase === 'here') this.rest(); if (live) this.follow(live);
    this.compose(); this.k = k; this.c = 1; this.phase = 'leaving'; this.t0 = now; this.lead = this.live.strokes.map((s, i) => Math.max(live ? (now - s[4]) / 1000 : 0, 0) || (2 - i) * .12); return true;
  }
  enter(k, now, keep) { if (this.phase === 'leaving' || this.phase === 'entering') return false; if (!keep) { this.rest(); this.compose(); } this.k = k; this.c = 1; this.phase = 'entering'; this.t0 = now; this.lead ||= [.24, .12, 0]; return true; }
  reset() { this.phase = 'here'; this.k = -1; this.c = 0; }
  render(now) {
    if (this.lost || !this.w) return this.phase;
    const d = this.k >= 0 ? POWERS[this.k].dur : 0; let el = (now - this.t0) / 1000;
    if (this.phase === 'leaving' && el >= d) this.phase = 'gone';
    if (this.phase === 'entering' && el >= d) this.reset();
    this.now = now; if (this.phase === 'here') this.draw(-1, -1); else if (this.phase === 'charge') this.draw(this.k, 0); else if (this.phase === 'gone') this.draw(-1, 1); else this.draw(this.k, this.phase === 'entering' ? d - el : el);
    return this.phase;
  }
  draw(k, t) {
    const gl = this.gl, L = this.live, charging = this.phase === 'charge', ages = L.strokes.map((s, i) => charging ? (s[4] ? (this.now - s[4]) / 1000 : -1) : t + (this.lead?.[i] ?? 0)); while (ages.length < 3) ages.push(-1);
    const seg = new Float32Array(12); L.strokes.slice(0, 3).forEach((s, i) => seg.set(s.slice(0, 4), i * 4));
    gl.bindVertexArray(this.vao); gl.viewport(0, 0, this.w, this.h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.scene);
    const use = (n, pass = 0) => {
      const { p, u } = this.P[n]; gl.useProgram(p); this.tex(u, 'uCam', 0, 'cam'); this.tex(u, 'uMask', 1, 'mask'); this.tex(u, 'uPlate', 2, 'done'); this.tex(u, 'uSoft', 3, 'soft'); gl.uniform1f(u.uSoftOn, this.soft ? 1 : 0);
      gl.uniform2f(u.uRes, this.w, this.h); gl.uniform4f(u.uBox, ...this.box); gl.uniform1f(u.uT, t); gl.uniform1i(u.uK, k); gl.uniform1f(u.uFlip, 1); gl.uniform1f(u.uC, this.c); gl.uniform1f(u.uW, ((this.now || 0) / 1000) % 600); gl.uniform1f(u.uPass, pass);
      gl.uniform4f(u.uEye, ...L.eyes); gl.uniform2f(u.uLook, ...L.look); gl.uniform4f(u.uH, ...L.hands); gl.uniform1f(u.uDir, L.dir); gl.uniform1f(u.uX, L.x); gl.uniform4fv(u['uS[0]'], seg); gl.uniform1fv(u['uSt[0]'], ages.slice(0, 3)); return u;
    };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); use('scene'); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (k >= 0) {
      if (k === K.quake) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); use('mesh'); gl.drawArrays(gl.TRIANGLES, 0, GX * GY * 12); gl.disable(gl.DEPTH_TEST); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (k === K.quake) { use('scene', 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const g = PART[k]; if (g) { const u = use('part'); gl.uniform2i(u.uGrid, g[0], g[1]); gl.drawArrays(gl.POINTS, 0, g[0] * g[1]); }
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, this.T.g); gl.generateMipmap(gl.TEXTURE_2D);
    const { p, u } = this.P.post; gl.useProgram(p); this.tex(u, 'uA', 0, 'a'); this.tex(u, 'uG', 1, 'g'); gl.uniform2f(u.uRes, this.w, this.h); gl.uniform1f(u.uFlip, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

function boxOf(m) {
  let x0 = m.w, y0 = m.h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (m.data[y * m.w + x] > 140) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return n < 40 ? null : [x0 / m.w, y0 / m.h, (x1 + 1) / m.w, (y1 + 2) / m.h];
}

/* ---------- hand shapes ---------- */
function shape(L, asp) {
  const P = L.map(p => [p.x * asp, p.y, (p.z || 0) * asp]);
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]);
  const palm = Math.max(d(0, 9), d(5, 17) * 1.1, .001);
  const up = [[5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]].map(([m, p, t]) => {
    const a = P[p].map((v, i) => v - P[m][i]), b = P[t].map((v, i) => v - P[p][i]);
    const c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) + 1e-6);
    return c > .55 && d(t, 0) > d(p, 0) * 1.08;
  });
  const thumb = d(4, 17) > d(3, 17) * 1.06 && d(4, 5) > palm * .42;
  const n = up.filter(Boolean).length, [I, M, R, Q] = up;
  let s = null;
  if (d(4, 8) < palm * .5 && d(4, 8) < d(8, 12) * .8 && (M + R + Q) >= 2 && Q) s = 'ok';
  else if (n === 4) s = 'palm';
  else if (n === 0) { const dy = (P[4][1] - P[5][1]) / palm; s = thumb && dy > .5 && P[4][1] > P[17][1] ? 'dislike' : (thumb && dy < -.45 ? null : 'fist'); }
  else if (n === 1 && I && !(thumb && d(4, 5) > palm * .85)) s = 'one';
  else if (n === 1 && Q && thumb) s = 'shaka';
  else if (n === 2 && I && M) s = 'v';
  else if (n === 2 && I && Q) s = 'rock';
  else if (n === 3 && I && M && R) s = 'three';
  const at = s === 'one' ? 8 : s === 'ok' ? 8 : 9;
  return { s, P, palm, at: [L[at].x, L[at].y], y: L[0].y, I, n };
}
/* ---------- moves: turns face and hands into a power, a charge level and live positions ---------- */
/** face landmarks (478) -> eyes, look direction, centre, width */
function readFace(f, asp) {
  if (!f || f.length < 478) return null; const e = [f[468], f[473]], n = f[1], l = f[234], r = f[454], t = f[10], b = f[152], w = Math.hypot((r.x - l.x) * asp, r.y - l.y);
  const cx = (l.x + r.x) / 2, cy = (t.y + b.y) / 2, yaw = (n.x - cx) * asp / (w * .5), pit = (n.y - cy) / Math.max(.01, (b.y - t.y) * .5) - .10;
  return { eyes: [e[0].x, e[0].y, e[1].x, e[1].y], look: [Math.max(-1.2, Math.min(1.2, yaw * 1.5)), Math.max(-1, Math.min(1, pit * 1.6))], c: [cx, cy], w, top: t.y };
}
const HOLD = { quake: 900, nova: 1300, lift: 700, beam: 800, split: 800 };
class Moves {
  constructor() { this.only = -1; this.clear(); }
  clear() { this.id = null; this.p = 0; this.last = 0; this.hist = []; this.trace = null; this.hits = []; this.lastHit = 0; this.cool = 0; }
  step(hands, face, asp, now) {
    const dt = Math.min(150, now - (this.last || now)); this.last = now; if (now < this.cool) return { k: -1, c: 0 };
    const H = hands.map(h => shape(h, asp)).map(h => ({ ...h, c: [(h.P[0][0] + h.P[5][0] + h.P[17][0]) / 3 / asp, (h.P[0][1] + h.P[5][1] + h.P[17][1]) / 3] })).sort((a, b) => a.c[1] - b.c[1]);
    const can = id => this.only < 0 || K[id] === this.only, live = {}; if (face) { live.eyes = face.eyes; live.look = face.look; }
    let want = null; const A = H[0], B = H[1], two = B && [...H].sort((a, b) => a.c[0] - b.c[0]); if (two) live.hands = [...two[0].c, ...two[1].c]; else if (A) live.hands = [...A.c, ...A.c];
    if (two && face && can('quake')) { const [l, r] = two, dx = h => (h.c[0] - face.c[0]) * asp / face.w, ok = h => Math.abs(dx(h)) > .38 && Math.abs(dx(h)) < 1.35 && Math.abs(h.c[1] - face.c[1]) < face.w * 1.05; if (ok(l) && ok(r) && dx(l) < 0 && dx(r) > 0) want = 'quake'; }
    if (!want && two && can('nova') && two.every(h => h.n >= 3)) want = 'nova';
    const top = face ? face.top + face.w * .12 : .34;
    if (!want && A && can('lift') && A.s === 'fist' && A.c[1] < top) { want = 'lift'; live.hands = [...A.c, ...A.c]; }
    if (!want && A && !two && can('beam') && A.s === 'ok') want = 'beam';
    if (!want && A && can('split') && A.s === 'v') want = 'split';
    // steady holds
    if (want && want === this.id) this.p += dt / HOLD[want]; else { this.p -= dt / 250; if (this.p <= 0) { this.id = want; this.p = 0; } }
    if (this.id && this.p >= 1) return this.done(this.id, live, now);
    if (this.id && this.p > .06) return { k: K[this.id], c: this.p, live };
    // motions, read from the raised hand
    if (A) { const q = this.hist.at(-1); if (q && Math.hypot((q.x - A.c[0]) * asp, q.y - A.c[1]) > .75) this.hist = []; this.hist.push({ t: now, x: A.c[0], y: A.c[1], palm: A.palm, s: A.s, n: A.n, tip: A.at }); }
    this.hist = this.hist.filter(q => now - q.t < 1800);
    const ago = ms => this.hist.find(q => now - q.t <= ms);
    if (A && !want) {
      const s0 = ago(330);
      if (can('slip') && s0 && now - s0.t > 60) { const dx = A.c[0] - s0.x, dy = A.c[1] - s0.y, open = this.hist.filter(q => now - q.t <= 330 && q.n >= 3).length; if (Math.abs(dx) > .24 && Math.abs(dx) * asp > Math.abs(dy) * 1.8 && open >= 2) return this.done('slip', { ...live, dir: Math.sign(dx) }, now); }
      const f0 = ago(170);
      if (can('ink') && A.s === 'fist' && f0 && f0.s === 'fist' && now - f0.t > 30 && now - this.lastHit > 320) {
        const d = Math.hypot((A.c[0] - f0.x) * asp, A.c[1] - f0.y) / A.palm, grow = A.palm / f0.palm;
        if (d > .85 || grow > 1.28) { let vx = (A.c[0] - f0.x) * asp, vy = A.c[1] - f0.y, L = Math.hypot(vx, vy); if (L < .03) { vx = A.c[0] < .5 ? 1 : -1; vy = -.4; L = Math.hypot(vx, vy); } vx /= L; vy /= L; this.hits = this.hits.filter(h => now - h[4] < 3500); this.hits.push([A.c[0] - vx * .30 / asp, A.c[1] - vy * .30, A.c[0] + vx * .34 / asp, A.c[1] + vy * .34, now]); this.lastHit = now; }
      }
    }
    if (can('door')) {
      const tr = this.trace;
      if (A && A.s === 'one') { const [x, y] = A.at; if (!tr || Math.abs(x - tr.x) > .10 || y < tr.y0) this.trace = { x: tr && Math.abs(x - tr.x) < .10 ? tr.x : x, y0: y, y, t: now }; else { tr.y = Math.max(tr.y, y); tr.t = now; } }
      else if (tr && now - tr.t > 350) this.trace = null;
      if (this.trace) { const c = (this.trace.y - this.trace.y0) / .30, lv = { ...live, x: Math.max(.14, Math.min(.86, this.trace.x)) }; if (c >= 1) return this.done('door', lv, now); if (c > .12) return { k: K.door, c, live: lv }; }
    }
    this.hits = this.hits.filter(h => now - h[4] < 3500);
    if (this.hits.length >= 3) return this.done('ink', { ...live, strokes: this.hits.slice(-3) }, now);
    if (this.hits.length) return { k: K.ink, c: this.hits.length / 3, live: { ...live, strokes: this.hits.slice() } };
    return { k: -1, c: 0, live };
  }
  done(id, live, now) { this.clear(); this.cool = now + 600; return { k: K[id], c: 1, live, fire: true }; }
}

/* ---------- sound: synthesised, no samples ---------- */
let ac;
function sound(k, reverse) {
  try {
    ac ||= new AudioContext(); ac.resume(); const t = ac.currentTime, out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    const nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const env = (g, a, at, len, v) => { g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + a); g.gain.exponentialRampToValueAtTime(.0001, t + at + len); };
    const noise = (at, len, type, f0, f1, v, a = .02, q = 1) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + len); env(g, a, at, len, v); s.connect(f).connect(g).connect(out); s.start(t + at); s.stop(t + at + len + .05); };
    const tone = (at, len, type, f0, f1, v, a = .01) => { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t + at); s.frequency.exponentialRampToValueAtTime(f1, t + at + len); env(g, a, at, len, v); s.connect(g).connect(out); s.start(t + at); s.stop(t + at + len + .05); };
    if (reverse) { noise(0, 1.6, 'bandpass', 300, 3200, .3, 1.3); tone(1.3, .8, 'sine', 520, 780, .25); return; }
    [() => { tone(0, .3, 'sine', 300, 1200, .3); for (const f of [110, 165, 221]) tone(.15, 2.2, 'sawtooth', f, f * 1.02, .11, .15); noise(.1, 2.1, 'bandpass', 1800, 4200, .3, .2, 2); noise(2, .8, 'highpass', 3000, 7000, .2, .1); },
     () => { noise(0, .4, 'lowpass', 120, 500, .5, .3); tone(.42, .9, 'sine', 120, 32, 1); noise(.42, .25, 'lowpass', 2500, 300, .9, .004); noise(.45, 1.5, 'bandpass', 500, 3800, .5, .08); },
     () => { noise(.05, .35, 'bandpass', 500, 5200, .7, .2, 2); noise(.35, .9, 'bandpass', 4500, 400, .45, .02, 2); tone(.12, .4, 'sawtooth', 90, 900, .14, .1); },
     () => { tone(0, .34, 'sine', 200, 900, .4, .2); tone(.34, 1.3, 'sine', 150, 28, 1, .005); noise(.34, .3, 'lowpass', 4000, 500, 1, .003); noise(.4, 1.8, 'lowpass', 1200, 90, .5, .05); [880, 1318, 1760].forEach(f => tone(.36, 1.4, 'sine', f, f * .98, .06)); },
     () => { tone(0, 3, 'sine', 48, 62, .7, .6); noise(0, 2.4, 'lowpass', 180, 420, .6, .8); [196, 294, 392].forEach((f, i) => tone(.3 + i * .15, 2.2, 'triangle', f, f * 1.5, .10, .6)); for (let i = 0; i < 9; i++) noise(2.4 + i * .08, .07, 'lowpass', 900, 200, .5, .004); },
     () => { tone(0, .7, 'sine', 330, 990, .2, .2); [523, 659, 784, 1047].forEach((f, i) => tone(.2 + i * .1, 2, 'sine', f, f, .10, .2)); noise(.2, 2.2, 'bandpass', 600, 1400, .25, .5); tone(2.75, .25, 'sine', 160, 60, .8, .004); },
     () => { [0, .08, .16, .24].forEach((a, i) => tone(a, .14, 'triangle', 330 + i * 110, 480 + i * 130, .28)); [1.08, 1.29, 1.5, 1.71, 2.02].forEach((a, i) => { tone(a, .10, 'sine', 420 + i * 90, 1300 + i * 160, .5, .004); noise(a, .05, 'highpass', 2500, 4500, .35, .002); }); },
     () => { tone(0, .7, 'sine', 130, 42, .9); noise(0, .16, 'lowpass', 1800, 300, .7); noise(.02, .5, 'bandpass', 900, 4200, .35, .12); noise(.8, 1.4, 'lowpass', 700, 200, .25, .3); },
    ][k]?.();
  } catch (e) { /* sound is optional */ }
}

/* ---------- move drawings (48x48) ---------- */
function glyph(k) {
  const D = (d, w = 3.4) => ({ d, w }), head = (x, y, r = 6.5) => D(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, 3), body = D('M13 44c0-9 4-14 11-14s11 5 11 14', 3);
  return ({
    beam: [head(15, 19, 9), D('M12 17h.01M18 17h.01', 4), D('M27 14L45 8M27 20L45 24', 3), D('M7 43c0-7 3-10 8-10s8 3 8 10', 3)],
    lift: [head(24, 22), body, D('M35 40L39 14', 4), D('M39 9h.01', 9), D('M10 14L10 5M7 8l3-3 3 3', 2.6)],
    slip: [head(35, 13), D('M27 44c0-10 2-18 8-18s8 8 8 18', 3), D('M4 14h16M8 25h12M4 36h14', 3)],
    nova: [D('M24 17a7 7 0 1 0 .01 0', 3), D('M24 24h.01', 6), D('M7 12v22M41 12v22', 5), D('M24 5v5M24 38v5M14 11l2 3M34 11l-2 3', 2.4)],
    quake: [head(24, 22, 7), D('M11 16v12M37 16v12', 5), D('M4 6l8 2-2 5M36 7l8-3 1 7M18 5h8l-3 5z', 2.6), D('M13 45c0-7 4-10 11-10s11 3 11 10', 3)],
    door: [D('M20 5h22v38H20z', 3), D('M35 25h.01', 4.5), D('M9 6v30M5 31l4 5 4-5', 3)],
    split: [head(24, 17), D('M15 43c0-9 3-13 9-13s9 4 9 13', 3), D('M9 14a5 5 0 1 0 .01 0M39 14a5 5 0 1 0 .01 0M3 41c0-6 1-10 5-12M45 41c0-6-1-10-5-12', 2.4)],
    ink: [D('M27 22h9v9h-9z', 9), D('M4 38C10 30 14 28 20 27', 5), D('M5 22c5-3 9-3 13-2M12 10c4 1 7 3 9 6', 2.8)],
  })[POWERS[k].id];
}
function glyphSVG(k, doc = document) {
  const N = 'http://www.w3.org/2000/svg', s = doc.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
  for (const g of glyph(k)) { const p = doc.createElementNS(N, 'path'); for (const [a, v] of Object.entries({ d: g.d, 'stroke-width': g.w, stroke: 'currentColor', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(a, v); s.append(p); }
  return s;
}

globalThis.Exeunt = { POWERS, K, Engine, Moves, readFace, shape, boxOf, sound, glyph, glyphSVG };
})();
