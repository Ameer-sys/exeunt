/* EXEUNT engine: original exit effects drawn with WebGL2.
   Used unchanged by the extension (inside the meeting page) and by the website. */
(() => {
if (globalThis.Exeunt) return;

const POWERS = [
  { id: 'ink',     name: 'Ink Fist',      sign: 'fist',     how: 'Hold up a fist',                          dur: 3.2, line: 'Struck once, painted out' },
  { id: 'crane',   name: 'Paper Crane',   sign: 'triangle', how: 'Make a triangle with both hands',         dur: 3.6, line: 'Folded up and flown off' },
  { id: 'well',    name: 'Gravity Well',  sign: 'ok',       how: 'OK sign: pinch, three fingers up',        dur: 2.9, line: 'Pulled through a pinhole' },
  { id: 'dead',    name: 'Dead Channel',  sign: 'dislike',  how: 'Thumbs down',                             dur: 2.0, line: 'Switched off at the set' },
  { id: 'glass',   name: 'Breakaway',     sign: 'one',      how: 'Point one finger up',                     dur: 2.8, line: 'One tap and it all falls' },
  { id: 'storm',   name: 'Stormcall',     sign: 'palm',     how: 'Hold up one open palm',                   dur: 2.8, line: 'Hit three times, gone on the third' },
  { id: 'tide',    name: 'High Tide',     sign: 'palms',    how: 'Hold up both open palms',                 dur: 3.8, line: 'The sea comes in and takes you' },
  { id: 'swarm',   name: 'Kaleidoscope',  sign: 'shaka',    how: 'Shaka: thumb and little finger out',      dur: 3.6, line: 'A few hundred butterflies' },
  { id: 'ember',   name: 'Cinder',        sign: 'rock',     how: 'Rock sign: index and little finger up',   dur: 3.2, line: 'Burns from the feet up' },
  { id: 'block',   name: 'Block Drop',    sign: 'v',        how: 'Peace sign',                              dur: 3.0, line: 'Down to blocks, then down' },
  { id: 'star',    name: 'Constellation', sign: 'three',    how: 'Three fingers up',                        dur: 3.8, line: 'Rearranged into the sky' },
  { id: 'frost',   name: 'Cold Snap',     sign: 'fists',    how: 'Hold up both fists',                      dur: 3.2, line: 'Frozen solid, then not' },
];
const K = Object.fromEntries(POWERS.map((p, i) => [p.id, i]));
const MESH = new Set([K.crane, K.glass, K.frost]);
const PART = { [K.ink]: [150, 84], [K.storm]: [150, 84], [K.swarm]: [46, 26], [K.ember]: [190, 106], [K.block]: [64, 36], [K.star]: [170, 96] };
const GX = 30, GY = 17;

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uCam,uMask,uPlate; uniform vec2 uRes,uO; uniform vec4 uBox; uniform float uT,uDur; uniform int uK; uniform ivec2 uGrid;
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
vec3 plate(vec2 u){u=clamp(u,0.,1.);vec4 a=textureLod(uPlate,u,0.);for(int l=1;l<12;l++){if(a.a>.97)break;a+=(1.-a.a)*textureLod(uPlate,u,float(l));}return a.a<.02?cam(u):a.rgb/a.a;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec2 bq(vec2 u){return (u-uBox.xy)/max(uBox.zw-uBox.xy,vec2(.05));}
// when does this bit of the body let go? (seconds)
float rel(vec2 u){vec2 p=vec2(u.x*asp(),u.y),q=bq(u);
 if(uK==${K.swarm})return .25+q.y*1.1+h2(floor(u*vec2(46,26)))*.35;
 if(uK==${K.ember})return .25+(1.-q.y)*1.5+(fbm(p*7.)-.5)*.75;
 if(uK==${K.block}){vec2 c=floor(u*vec2(64,36));return .75+q.y*-.0+(1.-clamp(q.y,0.,1.))*.75+h2(c)*.22;}
 if(uK==${K.star})return .9+fbm(p*5.)*.9;
 if(uK==${K.ink})return 1.15+fbm(p*vec2(9.,4.))*1.25+(q.y-.5)*.35;
 if(uK==${K.storm})return 1.32;
 return 99.;}
`;

const VS = `#version 300 es
out vec2 uv;uniform float uFlip;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=uFlip>.5?vec2(p.x,1.-p.y):p;gl_Position=vec4(p*2.-1.,0,1);}`;

const SCENE = COMMON + `in vec2 uv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
float brush(vec2 p,vec2 c,float R,float a0,float len,float pr,float w,float sd){vec2 d=p-c;float a=mod(atan(d.y,d.x)-a0,2.*PI),u=a/len;if(u>pr||u>1.)return 0.;
 float tp=smoothstep(0.,.08,u)*(1.-.75*u)*smoothstep(0.,.04,pr-u+.01);float rr=(length(d)-R-.035*sin(a*1.7+sd))/(w*max(tp,.02));
 float b=smoothstep(1.,.86,abs(rr)+.16*ns(vec2(a*18.,sd)));float dry=smoothstep(.12+.75*u,.32+.75*u,ns(vec2(rr*13.+sd,a*2.2))+.42);return b*dry;}
float bolt(vec2 p,vec2 a,vec2 b,float sd){vec2 d=b-a;float L=length(d);d/=L;float t=clamp(dot(p-a,d),0.,L);float n=(fbm(vec2(t*7.,sd))-.5)*.22+(fbm(vec2(t*28.,sd+9.))-.5)*.07;n*=smoothstep(0.,.1,t)*smoothstep(L,L-.08,t);
 float x=dot(p-a,vec2(-d.y,d.x))-n;float e=max(0.,max(-dot(p-a,d),dot(p-a,d)-L));return .0022/(abs(x)+e*2.+.0012);}
float stars(vec2 p){float s=0.;for(int i=0;i<3;i++){float k=26.+float(i)*22.;vec2 g=p*k,c=floor(g),r=h22(c+float(i)*7.);float d=length(fract(g)-.2-.6*r);s+=step(.72,r.x)*smoothstep(.11,.0,d)*(.4+.6*sin(uT*5.+r.y*40.));}return max(s,0.);}
void main(){
 float a=asp(),t=uT;vec2 p=vec2(uv.x*a,uv.y),o=vec2(uO.x*a,uO.y);vec2 bc=vec2((uBox.x+uBox.z)*.5*a,(uBox.y+uBox.w)*.5);
 vec3 bg=plate(uv);vec4 P=per(uv);vec3 c=bg,g=vec3(0);
 if(uK<0){c=uT<0.?cam(uv):bg;}
 else if(uK==${K.ink}){
  float d=length(p-o),r=t*1.7;float w=exp(-abs(d-r)*16.)*.035*exp(-t*1.6);vec2 u=uv+normalize(p-o+1e-4)*w/vec2(a,1.);
  float run=max(0.,t-1.1);u.y-=run*run*.10*(.25+ns(vec2(p.x*46.,3.)));
  P=per(u);bg=plate(uv+normalize(p-o+1e-4)*w/vec2(a,1.));
  float k=smoothstep(0.,.22,t*1.5-d+(fbm(p*8.)-.5)*.3);float l=lum(P.rgb);
  float ed=abs(lum(cam(u+vec2(.0025,0)))-lum(cam(u-vec2(.0025,0))))+abs(lum(cam(u+vec2(0,.004)))-lum(cam(u-vec2(0,.004))));
  float wash=smoothstep(.08,.62,l+(fbm(p*11.)-.5)*.3)-smoothstep(.05,.3,ed)*.8;vec3 ik=mix(vec3(.035,.04,.06),vec3(.93,.92,.88),clamp(wash,0.,1.));
  float al=P.a*(1.-smoothstep(-.12,.05,t-rel(u)));c=mix(bg,mix(P.rgb,ik,k),al);
  float f=1.-smoothstep(1.7,2.7,t+fbm(p*6.)*.6);
  float s=max(max(brush(p,bc+vec2(0,-.05),.47,2.5,5.0,smoothstep(.05,.55,t),.075,1.3),brush(p,bc+vec2(.05,.05),.33,-.6,4.2,smoothstep(.3,.75,t),.055,4.1)),brush(p,bc+vec2(-.04,.1),.60,-2.4,3.4,smoothstep(.5,1.,t),.05,8.7));
  c=mix(c,vec3(.03,.035,.055),s*f*.96);
  vec2 sp=(p-bc-vec2(.52,.27))/.055;float st=smoothstep(1.28,1.4,t);sp/=mix(1.9,1.,st);float sq=smoothstep(1.04,.96,max(abs(sp.x),abs(sp.y))+.09*ns(sp*7.));
  float mt=max(smoothstep(.13,.07,abs(sp.x+sp.y*.45-.1)),smoothstep(.13,.07,abs(length(sp-vec2(-.05,.05))-.55)));c=mix(c,mix(vec3(.80,.13,.10),vec3(.97,.93,.88),mt*.95),sq*st*(1.-smoothstep(2.5,3.,t)));
 }
 else if(uK==${K.well}){
  vec2 v=p-o;float r=length(v)+1e-4,s=smoothstep(0.,1.3,t),end=smoothstep(1.95,2.2,t);s*=1.-end;
  float an=atan(v.y,v.x);float ln=s*.018/(r+.06);vec2 bu=o+v*(1.-ln/r*.9);bg=plate(vec2(bu.x/a,bu.y));
  float k=pow(max(0.,t)/1.15,3.4);float R=1.7,sr=pow(r/R,1./(1.+k))*R,sa=an+k*.45*(1.2-min(r,1.2));vec2 su=o+sr*vec2(cos(sa),sin(sa));
  P=per(vec2(su.x/a,su.y));float ht=smoothstep(.35,.05,r)*s;c=mix(bg,P.rgb*(1.+ht*1.4)+vec3(.5,.28,.1)*ht*P.a,P.a*(1.-end));
  float rc=.055*s;vec2 e=v*mat2(.94,.34,-.34,.94);float er=length(e*vec2(1.,2.9));float ring=exp(-abs(er-rc*2.7)*34.)*s,ha=exp(-abs(r-rc*1.12)*150.)*s;
  float tw=.55+.45*ns(vec2(atan(e.y*2.9,e.x)*3.+t*9.,er*30.));c*=1.-smoothstep(rc*1.05,rc*.9,r)*step(.001,rc);
  g+=vec3(1.,.62,.28)*ring*tw*1.3*(1.-step(r,rc)*step(e.y,0.))+vec3(1.,.9,.75)*ha*1.2;
  float fl=exp(-pow((t-2.12)*9.,2.));g+=vec3(1.,.93,.82)*fl*(exp(-r*9.)*2.2+exp(-abs(v.y)*70.)*exp(-abs(v.x)*3.));c+=g*.7;
 }
 else if(uK==${K.dead}){
  vec2 q=vec2((uBox.x+uBox.z)*.5,(uBox.y+min(uBox.w,1.))*.5);float gl=smoothstep(0.,.5,t);float sy=mix(1.,.006,smoothstep(.75,.98,t)),sx=mix(1.12-.12*step(t,.75),.004,smoothstep(1.08,1.3,t));if(t<.75)sx=1.;
  vec2 u=q+(uv-q)/vec2(sx,sy);float ln=floor(uv.y*90.);float tr=(h2(vec2(ln,floor(t*24.)))-.5)*step(.72,h2(vec2(floor(uv.y*14.),floor(t*15.))))*.12*gl;u.x+=tr;
  float sh=.012*gl;float m=max(msk(u),max(msk(u+vec2(sh,0)),msk(u-vec2(sh,0))));vec3 q3=vec3(cam(u+vec2(sh,0)).r,cam(u).g,cam(u-vec2(sh,0)).b);
  float st=h2(floor(uv*uRes/2.)+floor(t*30.)*13.);q3=mix(q3,vec3(st),gl*.42);q3*=.8+.2*sin(uv.y*uRes.y*1.5);q3=mix(q3,vec3(.92,.97,1.),smoothstep(.75,.95,t));
  float on=1.-smoothstep(1.35,1.6,t);c=mix(bg,q3,m*on*(1.-smoothstep(1.3,1.36,t)));
  float li=smoothstep(.85,.98,t)*on;vec2 z=(uv-q)*vec2(a,1.);float hw=(uBox.z-uBox.x)*.5*a*sx;g+=vec3(.75,.9,1.)*li*exp(-abs(z.y)*260.)*smoothstep(hw+.02,hw-.02,abs(z.x))*1.3+vec3(.8,.92,1.)*li*exp(-length(z)*42.)*smoothstep(1.05,1.25,t)*1.6;c+=g*.8;
 }
 else if(uK==${K.storm}){
  float dk=smoothstep(0.,.3,t)*(1.-smoothstep(1.6,2.7,t))*.62;vec2 hp=o,top=vec2(o.x+.25*(h1(3.)-.5),-.06);
  float f1=exp(-max(0.,t-.35)*9.)*step(.35,t),f2=exp(-max(0.,t-.8)*8.)*step(.8,t),f3=exp(-max(0.,t-1.25)*4.5)*step(1.25,t);
  float fk=.7+.3*step(.4,h1(floor(t*40.)));float gone=step(1.3,t);c=mix(bg,P.rgb,P.a*(1.-gone));
  float cl=fbm(p*vec2(2.2,5.)+vec2(t*.5,0.))*smoothstep(.42,.0,uv.y);c*=1.-dk*(.75+.25*uv.y);c=mix(c,vec3(.10,.12,.18),cl*dk*1.3);
  float b=bolt(p,vec2(top.x-.35,-.05),hp,1.7)*f1+bolt(p,vec2(top.x+.42,-.05),hp,5.2)*f2+(bolt(p,top,hp,8.8)+bolt(p,vec2(top.x-.6,-.05),bc,11.)+bolt(p,hp,bc+vec2(0,.35),14.5))*f3;
  g+=vec3(.62,.74,1.)*b*fk;float m1=msk(uv+vec2(.006,0)),m2=msk(uv-vec2(.006,0)),m3=msk(uv+vec2(0,.01)),m4=msk(uv-vec2(0,.01));float rim=clamp(abs(m1-m2)+abs(m3-m4),0.,1.);
  float cr=smoothstep(.55,.8,fbm(p*14.+vec2(floor(t*22.)*3.1,0.)));g+=vec3(.55,.7,1.)*rim*(f1+f2)*1.1+vec3(.5,.66,1.)*P.a*cr*(f1+f2)*1.4*(1.-gone);
  float af=gone*exp(-(t-1.3)*2.4);g+=vec3(.55,.7,1.)*(rim*1.3+P.a*.22*fbm(p*9.-vec2(0.,t*2.)))*af;
  vec2 su=uv+vec2((fbm(p*4.+t)-.5)*.12,(t-1.3)*.16);float smk=msk(su)*gone*smoothstep(1.3,1.6,t)*(1.-smoothstep(1.6,2.7,t))*fbm(p*5.-vec2(0.,t*1.2));c=mix(c,vec3(.34,.37,.43),smk*.8);
  c+=vec3(.7,.8,1.)*(f1*.16+f2*.2+f3*.62)*fk+g*.6;
 }
 else if(uK==${K.tide}){
  float hi=max(uBox.y-.10,.03);float lv=mix(1.08,hi,smoothstep(0.,1.35,t));lv=mix(lv,1.12,smoothstep(1.95,3.6,t));
  float wv=.016*sin(p.x*5.5+t*4.2)+.009*sin(p.x*13.-t*6.)+.012*(fbm(vec2(p.x*4.,t*1.6))-.5);float y=uv.y-lv-wv;float dp=clamp(y*2.2,0.,1.);
  vec2 rf=vec2(sin(uv.y*34.+t*5.)+sin(uv.y*17.-t*3.),cos(p.x*26.+t*4.))*.0045*step(0.,y);vec2 u=uv+rf;P=per(u);
  float ds=smoothstep(1.05,1.75,t+(fbm(p*6.+t*.3)-.5)*.7);u.x+=(fbm(p*5.+t)-.5)*.2*ds;P=per(u);P.a*=1.-ds;vec3 un=mix(plate(uv+rf),P.rgb,P.a);
  if(y>0.){float ca=pow(1.-abs(sin(fbm(p*5.+vec2(t*.5,-t*.3))*9.)),5.);vec3 dw=vec3(.02,.20,.27);c=mix(un*vec3(.50,.86,.92),dw,.28+dp*.42);c+=vec3(.45,.8,.78)*ca*(.24-.16*dp);
   vec2 bz=vec2(p.x*16.,uv.y*16.+t*7.),bi=floor(bz);vec2 br=h22(bi);float bd=length(fract(bz)-.2-.6*br);float rb=.05+.13*br.y;c+=vec3(.7,.95,.95)*step(.80,br.x)*smoothstep(rb,rb*.75,bd)*smoothstep(rb*.45,rb*.95,bd)*.6;
   float fo=smoothstep(.055,.0,y-(fbm(p*vec2(16.,20.)+vec2(t*2.,0.))-.35)*.07);c=mix(c,vec3(.90,.97,.96),fo*.9);g+=vec3(.5,.75,.75)*fo*.12;}
  else{P=per(uv);P.a*=1.-ds;c=mix(bg,P.rgb,P.a);float wt=smoothstep(1.95,3.2,t)*(1.-smoothstep(3.1,3.8,t));c*=1.-.16*wt*ns(p*vec2(60.,5.)+vec2(0.,-t*3.));}
 }
 else if(uK==${K.swarm}){float r=rel(uv),q=t-r;float al=P.a*(1.-step(0.,q));float sh=smoothstep(-.35,0.,q);vec2 cl=fract(uv*vec2(46,26))-.5;float wing=smoothstep(.06,.0,abs(abs(cl.x)-.5*abs(cl.y)-.18));vec3 pc=mix(P.rgb,P.rgb*(.75+.5*wing),sh);c=mix(bg,pc,al);}
 else if(uK==${K.ember}){float q=t-rel(uv);float al=P.a*(1.-smoothstep(-.02,.02,q));vec3 ch=P.rgb*mix(1.,.12,smoothstep(-.3,-.05,q));float cr=smoothstep(.52,.75,fbm(p*22.))*smoothstep(-.35,-.05,q);c=mix(bg,ch,al);
  float e=exp(-abs(q)*26.)*P.a;g+=vec3(1.,.42,.08)*e*1.7+vec3(1.,.85,.4)*exp(-abs(q)*80.)*P.a+vec3(1.,.3,.04)*cr*al*1.1;c+=g*.75;
  vec2 fu=uv+vec2((fbm(p*7.-vec2(0.,t*3.))-.5)*.05,.0);float fl=0.;for(int i=1;i<7;i++){vec2 s=fu+vec2(0.,float(i)*.022);float qq=t-rel(s);fl+=msk(s)*exp(-abs(qq)*13.)*(1.-float(i)/7.);}fl*=smoothstep(.25,.75,fbm(p*vec2(13.,6.)+vec2(0.,t*4.5)));vec3 fc=mix(vec3(1.,.25,.03),vec3(1.,.78,.3),clamp(fl*.7,0.,1.))*fl;g+=fc*.55;c+=fc*.65;}
 else if(uK==${K.block}){float s=smoothstep(0.,.55,t);float n=s<.3?256.:(s<.6?160.:(s<.95?96.:64.));vec2 gd=vec2(n,floor(n*36./64.)),cl=floor(uv*gd),cu=(cl+.5)/gd;vec4 q=per(cu);if(t<.03){q=P;}
  vec3 qc=mix(q.rgb,floor(q.rgb*7.+.5)/7.,s);vec2 f=fract(uv*gd);float bv=(step(f.y,.12)+step(f.x,.10))*.13-(step(.88,f.y)+step(.9,f.x))*.16;qc+=bv*smoothstep(.8,1.,s);
  float al=step(.5,q.a);if(t<.03)al=q.a;al*=step(t,rel((floor(uv*vec2(64,36))+.5)/vec2(64,36)));c=mix(bg,qc,al);}
 else if(uK==${K.star}){float d=length(p-bc);float k=smoothstep(0.,.3,t*1.2-d+(fbm(p*6.)-.5)*.4);float q=t-rel(uv);float al=P.a*(1.-smoothstep(-.1,.1,q));float nb=fbm(p*3.5+t*.12);
  vec3 sk=mix(vec3(.015,.02,.07),vec3(.17,.10,.34),nb)+vec3(.05,.2,.32)*pow(nb,3.);float sr=stars(p);c=mix(bg*(1.-.45*smoothstep(0.,.8,t)*(1.-smoothstep(3.,3.8,t))),mix(P.rgb,sk+sr,k),al);
  float rm=clamp(abs(msk(uv+vec2(.004,0))-msk(uv-vec2(.004,0)))+abs(msk(uv+vec2(0,.007))-msk(uv-vec2(0,.007))),0.,1.);g+=vec3(.55,.7,1.)*(rm*k*(1.-smoothstep(-.1,.1,q))*.6)+vec3(.8,.9,1.)*sr*al*k*.7;
  vec2 N[9];N[0]=vec2(-.42,.02);N[1]=vec2(-.24,-.20);N[2]=vec2(-.10,.04);N[3]=vec2(.03,-.27);N[4]=vec2(.17,-.05);N[5]=vec2(.36,-.24);N[6]=vec2(.46,.06);N[7]=vec2(.10,.22);N[8]=vec2(-.16,.27);
  float li=0.;vec2 cc=vec2(bc.x,.44);for(int i=0;i<8;i++){vec2 A=cc+N[i],B=cc+N[i+1];vec2 ab=B-A;float pr=smoothstep(2.05+float(i)*.06,2.3+float(i)*.06,t);float h=clamp(dot(p-A,ab)/dot(ab,ab),0.,pr);li+=exp(-length(p-A-ab*h)*520.)*step(.01,pr);}
  float fo=1.-smoothstep(3.,3.6,t);g+=vec3(.6,.78,1.)*li*fo*.7;c+=g*.8;}
 o0=vec4(c,1.);o1=vec4(g,1.);
}`;

const MESHV = COMMON + `out vec2 vU;out vec3 vB;out vec4 vI;flat out float vR;flat out vec3 vN;
vec2 node(ivec2 g){vec2 r=h22(vec2(g)+3.1)-.5;if(g.x==0||g.x==${GX})r.x=0.;if(g.y==0||g.y==${GY})r.y=0.;return (vec2(g)+r*.72)/vec2(${GX},${GY});}
mat3 rot(vec3 k,float a){float c=cos(a),s=sin(a);return mat3(c+k.x*k.x*(1.-c),k.x*k.y*(1.-c)+k.z*s,k.x*k.z*(1.-c)-k.y*s,k.x*k.y*(1.-c)-k.z*s,c+k.y*k.y*(1.-c),k.y*k.z*(1.-c)+k.x*s,k.x*k.z*(1.-c)+k.y*s,k.y*k.z*(1.-c)-k.x*s,c+k.z*k.z*(1.-c));}
vec3 crane(int i,float f){vec3 w=vec3(-.05,.1+sin(f)*.62,cos(f)*.95),x=vec3(w.xy,-w.z);
 vec3 v[27]=vec3[27](vec3(.15,.05,0),vec3(-.02,.12,0),vec3(.62,.52,0),vec3(.62,.52,0),vec3(.5,.41,0),vec3(.84,.36,0),vec3(-.15,.05,0),vec3(.02,.12,0),vec3(-.78,.46,0),
 vec3(.24,.08,0),vec3(-.24,.08,0),vec3(0,-.24,0),vec3(.24,.08,0),vec3(-.24,.08,0),vec3(0,.24,0),vec3(.24,.07,0),vec3(0,.12,0),w,vec3(-.24,.07,0),vec3(0,.12,0),w,vec3(.24,.07,0),vec3(0,.12,0),x,vec3(-.24,.07,0),vec3(0,.12,0),x);return v[i];}
void main(){int tri=gl_VertexID/3,cr=gl_VertexID%3;float a=asp();vB=vec3(cr==0,cr==1,cr==2);vec2 o=vec2(uO.x*a,uO.y);int total=${GX * GY * 2};
 if(tri>=total){ // the crane itself
  int b=(tri-total)*3;float t=uT;float s=smoothstep(1.35,1.75,t)*.27;float fl=max(0.,t-1.85);float f=sin(t*9.)*.75*smoothstep(1.6,2.,t)+.35;
  mat3 R=rot(vec3(1,0,0),.62)*rot(vec3(0,1,0),-.55)*rot(vec3(0,0,1),.12*sin(t*4.)+.28*smoothstep(1.8,2.4,t));
  vec3 A=R*crane(b,f),B=R*crane(b+1,f),C=R*crane(b+2,f);vec3 q=cr==0?A:(cr==1?B:C);vN=normalize(cross(B-A,C-A));vec2 c=vec2((uBox.x+uBox.z)*.5*a,.47);
  c+=vec2(fl*fl*.72,-fl*fl*.30-.06*sin(fl*6.));float per_=1./(1.-q.z*.25);vec2 w=c+vec2(q.x,-q.y)*s*per_;vU=vec2(0);vI=vec4(2.,0,0,1);vR=h1(float(tri));gl_Position=vec4(w.x/a*2.-1.,1.-w.y*2.,-.5-q.z*.2,1);return;}
 int cell=tri/2;ivec2 g=ivec2(cell%${GX},cell/${GX});bool up=(g.x+g.y)%2==0;ivec2 I[3];
 if(tri%2==0){I[0]=g;I[1]=g+ivec2(1,0);I[2]=up?g+1:g+ivec2(0,1);}else{I[0]=up?g:g+ivec2(1,0);I[1]=g+1;I[2]=g+ivec2(0,1);}
 vec2 A=node(I[0]),B=node(I[1]),C=node(I[2]),u=cr==0?A:(cr==1?B:C),c=(A+B+C)/3.;vU=u;float r=h1(float(tri)+.5);vR=r;vN=vec3(0,0,1);
 vec2 cp=vec2(c.x*a,c.y);vec3 q=vec3((u.x-c.x)*a,u.y-c.y,0);float t=uT,d=length(cp-o);vec3 ax=normalize(vec3(h1(r*91.)-.5,h1(r*57.)-.5,(h1(r*33.)-.5)*.5)+.001);float side=0.,st=0.;
 if(uK==${K.glass}){float t0=.62+d*.42+r*.12;float k=max(0.,t-t0);vec2 dir=normalize(cp-o+.001);cp+=dir*k*(.10+.22*r)+vec2(0,1)*(k*k*1.55-k*.18);q=rot(ax,k*(3.+7.*r))*q;st=k;}
 else if(uK==${K.frost}){float t0=1.55+r*.4+(1.-c.y)*.12;float k=max(0.,t-t0);cp+=vec2((r-.5)*k*.35,k*k*1.9);q=rot(ax,k*(2.+9.*r))*q*(1.-.35*smoothstep(0.,.8,k));st=k;}
 else{float t0=.08+d*.55+r*.08;float k=smoothstep(t0,t0+.36,t);vec3 e=normalize(vec3((B.x-A.x)*a,B.y-A.y,0));q=rot(e,k*PI)*q;side=k;vN=rot(e,k*PI)*vec3(0,0,1);
  float gth=smoothstep(1.02+r*.2,1.5+r*.12,t);vec2 tg=vec2((uBox.x+uBox.z)*.5*a,.47);float an=gth*2.6*(r-.2);vec2 z=cp-tg;z=mat2(cos(an),sin(an),-sin(an),cos(an))*z;cp=tg+z*(1.-gth);q*=1.-gth*.85;st=gth;}
 float ps=1./(1.-q.z*1.6);vec2 w=cp+q.xy*ps;vI=vec4(side>.5?1.:0.,st,d,side);gl_Position=vec4(w.x/a*2.-1.,1.-w.y*2.,-q.z*.5-r*.01-st*.02,1);}`;

const MESHF = COMMON + `in vec2 vU;in vec3 vB;in vec4 vI;flat in float vR;flat in vec3 vN;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){float e=min(vB.x,min(vB.y,vB.z)),fw=fwidth(e)+1e-4;float t=uT;
 if(vI.x>1.5){float l=.62+.38*abs(dot(vN,normalize(vec3(.4,.75,.6))));vec3 c=mix(vec3(.80,.24,.18),vec3(.97,.95,.91),step(.12,l-.55))*l;c=vec3(.98,.96,.92)*l;c=mix(c*.72,c,smoothstep(0.,fw*1.4,e));o0=vec4(c,1);o1=vec4(0);return;}
 vec4 P=per(vU);if(P.a<.02)discard;vec3 c=P.rgb,g=vec3(0);float al=P.a;vec2 p=vec2(vU.x*asp(),vU.y);
 if(uK==${K.glass}){float ck=smoothstep(0.,.05,t*2.6-vI.z);float ln=1.-smoothstep(fw*.2,fw*1.3,e);float wk=.18+.82*smoothstep(.45,.7,ns(p*7.));ln*=wk;c=mix(c,vec3(.93,.98,1.),ln*ck*.8);c=mix(c,c*.55,(1.-smoothstep(fw*2.,fw*4.,e))*wk*ck*.35);c+=vec3(.8,.92,1.)*step(.72,vR)*ck*.10;float fa=smoothstep(0.,.05,vI.y);c+=fa*(vR-.35)*.28;g+=vec3(.8,.93,1.)*(ln*.25*ck+fa*step(.86,fract(vR*7.+vI.y*2.3))*.5);al*=1.-smoothstep(1.2,1.6,vI.y);}
 else if(uK==${K.frost}){vec2 q=bq(vU);float k=smoothstep(-.10,.10,t*1.05-(1.-q.y)-(fbm(p*9.)-.5)*.35);float l=lum(c);
  vec2 G=p*15.,ic=floor(G);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=ic+vec2(x,y);float d=length(n+h22(n)-G);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  float cr=smoothstep(.10,.0,d2-d1);vec3 ice=mix(vec3(.10,.27,.42),vec3(.84,.95,1.),smoothstep(.05,.9,l*.75+.25*fbm(p*20.)));ice+=cr*.32+.10*(h2(ic)-.5);c=mix(c,ice,k*.88);float ed=exp(-pow((t*1.05-(1.-q.y)-(fbm(p*9.)-.5)*.35)*9.,2.));g+=vec3(.6,.88,1.)*ed*.55+vec3(.7,.9,1.)*cr*k*.07;
  float sh=smoothstep(1.4,1.55,t);float ln=1.-smoothstep(fw*.6,fw*2.,e);c=mix(c,vec3(.95,.99,1.),ln*sh*.7);c+=smoothstep(0.,.05,vI.y)*(vR-.4)*.3;al*=1.-smoothstep(.8,1.15,vI.y);}
 else{float l=.70+.30*abs(vN.z);if(vI.x>.5){vec3 pa=vec3(.97,.95,.91)*(.86+.14*vR);c=mix(pa,pa*(.6+.6*P.rgb),.35*(1.-vI.y));}c*=l;c=mix(c*.8,c,smoothstep(0.,fw*1.4,e+(1.-smoothstep(0.,.1,vI.w))));al=vI.x>.5?step(.4,P.a):al;al*=1.-smoothstep(.93,1.,vI.y);}
 c+=g*.6;o0=vec4(c*al,al);o1=vec4(g*al,0);}`;

const PARTV = COMMON + `out vec4 vC;flat out vec4 vD;
void main(){ivec2 g=ivec2(gl_VertexID%uGrid.x,gl_VertexID/uGrid.x);vec2 id=vec2(g);vec2 r=h22(id+1.7),r2=h22(id*1.3+91.);vec2 h=(id+.5+((uK==${K.block}||uK==${K.swarm})?vec2(0):(r-.5)))/vec2(uGrid);float a=asp();
 gl_Position=vec4(3,3,3,1);gl_PointSize=1.;vC=vec4(0);vD=vec4(0);if(msk(h)<.5)return;float t0=rel(h),k=uT-t0;if(k<0.)return;vec2 p=vec2(h.x*a,h.y);vec3 c=cam(h);float sz=3.,al=1.,gl=0.,px=uRes.y/720.;vec2 bc=vec2((uBox.x+uBox.z)*.5*a,(uBox.y+uBox.w)*.5);
 if(uK==${K.swarm}){float an=(r.x-.5)*2.6;p+=vec2(sin(an)*k*(.35+.4*r.y)+.05*sin(k*5.+r.x*30.)*min(k,1.),-k*k*.38-k*.16*r.y+.03*sin(k*8.+r.y*20.)*min(k,1.));sz=mix(26.,26.+22.*r2.x*r2.x,min(k*3.,1.));c=mix(c,c*1.25+.05,.6);c=mix(c,vec3(.98,.55,.15),step(.86,r2.y)*.75);vD=vec4(abs(cos(k*(15.+8.*r.x)+r.y*6.)),an*.6+.3*sin(k*4.+r.x*9.),r2);al=1.-smoothstep(1.9,2.4,k);}
 else if(uK==${K.ember}){if(r2.x>.5)return;float n=ns(p*4.+uT*.8);p+=vec2((n-.42)*k*.55+.02*sin(k*9.+r.x*40.),-k*(.18+.5*r.y)-k*k*.12);float L=.5+1.1*r2.y;al=1.-smoothstep(L*.5,L,k);bool hot=r.x>.45;sz=hot?1.6+3.*r.y:2.5+3.5*r.y;c=hot?mix(vec3(1.,.82,.42),vec3(1.,.25,.03),k/L):vec3(.10,.09,.09);gl=hot?1.2:0.;}
 else if(uK==${K.block}){float vy=1.9,fl=min(uBox.w,1.)+.0;float y=p.y+vy*k*k*.9;float bt=sqrt(max(.0,(.985-p.y)/(vy*.9)));if(k>bt&&fl>.9){float z=k-bt;y=.985-abs(sin(min(z*6.,3.14159)))*.07*r.x;al=1.-smoothstep(.12,.4+.3*r.y,z);}p.x+=(r.x-.5)*k*.10;p.y=y;sz=uRes.x/64./px+.5;c=floor(c*7.+.5)/7.;}
 else if(uK==${K.star}){vec2 N[9]=vec2[9](vec2(-.42,.02),vec2(-.24,-.20),vec2(-.10,.04),vec2(.03,-.27),vec2(.17,-.05),vec2(.36,-.24),vec2(.46,.06),vec2(.10,.22),vec2(-.16,.27));int i=int(r2.x*9.);float u=smoothstep(0.,1.,k/(.75+.35*r.x));vec2 tg=vec2(bc.x,.44)+N[i]+vec2(cos(r.x*6.283),sin(r.x*6.283))*.045*r.y*r.y*r.y;vec2 m=(p+tg)*.5+vec2(sin(r.y*6.3),cos(r.x*6.3))*.2;p=mix(mix(p,m,u),mix(m,tg,u),u);float fo=smoothstep(3.05,3.65,uT-r.x*.15);p+=vec2(fo*.35,-fo*fo*1.1);sz=mix(1.6+2.2*r2.y,1.4+1.2*r2.y,u);c=mix(mix(c,vec3(1),.45),mix(vec3(.65,.8,1.),vec3(1.,.95,.8),r.x),u);gl=.8*mix(.6,.22,u);al=(1.-smoothstep(.4,1.,fo))*(.55+.45*sin(uT*9.+r.x*50.));}
 else if(uK==${K.ink}){if(r2.x>.22)return;p+=vec2((r.x-.5)*.05*k,k*k*(.35+.9*r.y));sz=2.+5.*r2.y*r2.y;c=vec3(.04,.045,.07);al=1.-smoothstep(.5,1.1,k);}
 else{if(r2.x>.3)return;vec2 d=normalize(p-vec2(uO.x*a,uO.y)+.001);p+=d*(.5*(1.-exp(-k*3.)))*r.x*.8+vec2((ns(p*9.+uT*3.)-.5)*.2*k,k*k*.12-.1*k*r.y);float L=.35+.9*r.y;al=1.-smoothstep(L*.4,L,k);sz=1.5+2.2*r2.y;c=mix(vec3(.92,.96,1.),vec3(.35,.5,1.),k/L);gl=1.;}
 if(al<=0.)return;gl_PointSize=sz*px*(uK==${K.swarm}?1.6:1.);vC=vec4(c,al);if(uK!=${K.swarm})vD=vec4(gl);gl_Position=vec4(p.x/a*2.-1.,1.-p.y*2.,0,1);}`;

const PARTF = COMMON + `in vec4 vC;flat in vec4 vD;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){vec2 q=gl_PointCoord*2.-1.;float al=vC.a;vec3 c=vC.rgb,g=vec3(0);
 if(uK==${K.swarm}){float s=sin(vD.y),k=cos(vD.y);q=mat2(k,s,-s,k)*q;float body=smoothstep(.07,.03,abs(q.x))*smoothstep(.55,.45,abs(q.y));q.x/=max(.16,vD.x);float x=abs(q.x);
  vec2 z=vec2(x,q.y);float th=atan(z.y+.02,z.x),R=length(z+vec2(0,.02));
  float fw_=.98*pow(max(0.,cos((th+.62)*1.55)),.42)*step(abs(th+.62),1.0),hw_=.70*pow(max(0.,cos((th-.80)*1.9)),.5)*step(abs(th-.80),.82);float lim=max(fw_,hw_);float d=R-lim;float w=smoothstep(.02,-.04,d)*step(.03,x);float ed=smoothstep(-.20,-.08,d);
  float vein=smoothstep(.05,.0,abs(fract(th*3.2)-.5)*R)*.45;c=mix(c*(.75+.45*vD.x)*1.15,vec3(.05,.045,.06),max(ed*.9,vein));c=mix(c,vec3(.97),smoothstep(.05,.02,abs(d+.09))*step(.72,sin(th*22.))*.9);c=mix(c,vec3(.04),body);al*=max(w,body);}
 else if(uK==${K.block}){vec2 f=gl_PointCoord;c+=(step(f.y,.12)+step(f.x,.10))*.13-(step(.88,f.y)+step(.9,f.x))*.16;}
 else{al*=smoothstep(1.,.45,length(q));g=c*vD.x*al;}
 if(al<.01)discard;o0=vec4(c*al,al);o1=vec4(g,0);}`;

const POST = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uA,uG;uniform vec2 uRes;out vec4 o;
void main(){vec3 c=texture(uA,uv).rgb;vec3 b=vec3(0);for(int l=2;l<7;l++){float s=exp2(float(l))*.6;vec2 e=s/uRes;float k=float(l);b+=(textureLod(uG,uv+e*vec2(1,.4),k).rgb+textureLod(uG,uv+e*vec2(-.4,1),k).rgb+textureLod(uG,uv+e*vec2(-1,-.4),k).rgb+textureLod(uG,uv+e*vec2(.4,-1),k).rgb)*.25*(l<4?.55:.8);}
 b*=1.15;c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b,0.,1.));o=vec4(c,1);}`;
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
    this.k = -1; this.box = [.3, .1, .7, 1]; this.o = [.5, .5]; this.phase = 'here'; this.w = this.h = 0; this.learned = 0;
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
    this.P = { scene: prog(VS, SCENE), mesh: prog(MESHV, MESHF), part: prog(PARTV, PARTF), post: prog(VS, POST), learn: prog(VS, LEARN) };
    this.vao = gl.createVertexArray();
    const tex = (min) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.T = { cam: tex(gl.LINEAR), mask: tex(gl.LINEAR), plate: tex(gl.LINEAR_MIPMAP_LINEAR), a: tex(gl.LINEAR), g: tex(gl.LINEAR_MIPMAP_LINEAR) };
    this.F = { plate: gl.createFramebuffer(), scene: gl.createFramebuffer() }; this.depth = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, this.T.mask); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  }
  size(w, h) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl; this.w = this.canvas.width = w; this.h = this.canvas.height = h; this.learned = 0;
    for (const n of ['plate', 'a', 'g']) { gl.bindTexture(gl.TEXTURE_2D, this.T[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.plate); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.T.plate, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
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
      if (this.phase === 'here') this.box = boxOf(mask) || this.box;
    }
  }
  /** Fold whatever is not a person into the empty-room plate. force = the room is empty right now. */
  learn(force = false, rate = .25) {
    if (this.lost || !this.w || this.phase !== 'here') return; const gl = this.gl, { p, u } = this.P.learn;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.plate); gl.viewport(0, 0, this.w, this.h); gl.useProgram(p); this.tex(u, 'uCam', 0, 'cam'); this.tex(u, 'uMask', 1, 'mask');
    gl.uniform1f(u.uForce, force ? 1 : 0); gl.uniform1f(u.uRate, force ? 1 : rate); gl.uniform1f(u.uFlip, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.T.plate); gl.generateMipmap(gl.TEXTURE_2D); this.learned++;
  }
  tex(u, n, i, t) { if (!u[n]) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.T[t]); gl.uniform1i(u[n], i); gl.activeTexture(gl.TEXTURE0); }
  /** phase: here -> leaving -> gone -> (entering) -> here */
  exit(k, origin, now) { if (this.phase !== 'here') return false; this.k = k; this.o = origin || [(this.box[0] + this.box[2]) / 2, .45]; this.phase = 'leaving'; this.t0 = now; return true; }
  enter(k, now) { if (this.phase === 'leaving' || this.phase === 'entering') return false; this.k = k; this.o = [(this.box[0] + this.box[2]) / 2, .45]; this.phase = 'entering'; this.t0 = now; return true; }
  reset() { this.phase = 'here'; this.k = -1; }
  render(now) {
    if (this.lost || !this.w) return this.phase;
    const d = this.k >= 0 ? POWERS[this.k].dur : 0; let el = (now - this.t0) / 1000;
    if (this.phase === 'leaving' && el >= d) this.phase = 'gone';
    if (this.phase === 'entering' && el >= d) this.reset();
    if (this.phase === 'here') this.draw(-1, -1); else if (this.phase === 'gone') this.draw(-1, 1); else this.draw(this.k, this.phase === 'entering' ? d - el : el);
    return this.phase;
  }
  draw(k, t) {
    const gl = this.gl; gl.bindVertexArray(this.vao); gl.viewport(0, 0, this.w, this.h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.F.scene);
    const use = n => { const { p, u } = this.P[n]; gl.useProgram(p); this.tex(u, 'uCam', 0, 'cam'); this.tex(u, 'uMask', 1, 'mask'); this.tex(u, 'uPlate', 2, 'plate'); if (u.uRes) gl.uniform2f(u.uRes, this.w, this.h); if (u.uO) gl.uniform2f(u.uO, ...this.o); if (u.uBox) gl.uniform4f(u.uBox, ...this.box); if (u.uT) gl.uniform1f(u.uT, t); if (u.uK) gl.uniform1i(u.uK, k); if (u.uFlip) gl.uniform1f(u.uFlip, 1); return u; };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); use('scene'); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (k >= 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (MESH.has(k)) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); use('mesh'); gl.drawArrays(gl.TRIANGLES, 0, (GX * GY * 2 + (k === K.crane && t > 1.35 ? 9 : 0)) * 3); gl.disable(gl.DEPTH_TEST); }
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

/* ---------- hand signs ---------- */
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
/** hands: array of 21-point landmark lists. Returns {sign, at} or null. */
function readSign(hands, asp) {
  const H = hands.map(h => shape(h, asp));
  if (H.length > 1) {
    const [a, b] = H, D = (i, j) => Math.hypot(a.P[i][0] - b.P[j][0], a.P[i][1] - b.P[j][1]), pm = (a.palm + b.palm) / 2, mid = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2];
    if (D(8, 8) < pm * .75 && D(4, 4) < pm * .75 && Math.hypot(a.P[8][0] - a.P[4][0], a.P[8][1] - a.P[4][1]) > pm * .75) return { sign: 'triangle', at: mid };
    if (a.s === 'palm' && b.s === 'palm') return { sign: 'palms', at: mid };
    if (a.s === 'fist' && b.s === 'fist') return { sign: 'fists', at: mid };
    H.sort((x, y) => x.y - y.y);
    if (H[1].y - H[0].y < .12) return null; // two raised hands that disagree: wait
  }
  return H.length && H[0].s ? { sign: H[0].s, at: H[0].at } : null;
}
/** Requires a steady hold before anything fires. */
class Hold {
  constructor(ms = 800) { this.ms = ms; this.clear(); }
  clear() { this.sign = null; this.p = 0; this.last = 0; this.wait = false; }
  step(r, now) {
    const dt = Math.min(200, now - (this.last || now)); this.last = now;
    if (this.wait) { if (!r || r.sign !== this.sign) this.clear(); return null; }
    if (r && r.sign === this.sign) { this.p += dt / this.ms; this.at = r.at; }
    else { this.p -= dt / 260; if (this.p <= 0) { this.sign = r ? r.sign : null; this.at = r && r.at; this.p = 0; } }
    if (this.sign && this.p >= 1) { this.wait = true; this.p = 0; return { k: POWERS.findIndex(q => q.sign === this.sign), at: this.at }; }
    return null;
  }
  get k() { return this.sign && !this.wait ? POWERS.findIndex(q => q.sign === this.sign) : -1; }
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
    [() => { tone(0, .7, 'sine', 130, 42, .9); noise(0, .16, 'lowpass', 1800, 300, .7); [.05, .3, .5].forEach(a => noise(a, .45, 'bandpass', 900, 4200, .35, .12)); },
     () => { for (let i = 0; i < 9; i++) noise(i * .13, .09, 'highpass', 2500 + i * 200, 5000, .35, .005); for (let i = 0; i < 5; i++) noise(1.7 + i * .33, .22, 'bandpass', 700, 300, .3, .06); },
     () => { tone(0, 2.1, 'sine', 180, 26, .8, .3); noise(0, 2.1, 'bandpass', 2400, 90, .5, 1.2, 3); tone(2.1, .6, 'sine', 70, 30, .9); },
     () => { noise(0, .8, 'highpass', 1500, 6000, .3); tone(.75, .5, 'sawtooth', 9000, 60, .18); tone(.95, .5, 'sine', 90, 40, .6); },
     () => { noise(0, .12, 'highpass', 3000, 7000, .6, .002); for (let i = 0; i < 16; i++) tone(.6 + Math.random() * .9, .28, 'sine', 2200 + Math.random() * 4200, 2000 + Math.random() * 3000, .10, .003); noise(.6, .9, 'highpass', 5000, 2500, .35, .01); },
     () => { [.35, .8, 1.25].forEach((a, i) => { noise(a, .25, 'highpass', 1200, 3500, .6, .003); noise(a + .03, 1.3, 'lowpass', 500, 60, .5 + i * .3, .02); }); },
     () => { noise(0, 2, 'lowpass', 250, 1500, .6, 1.2); noise(1.7, 2, 'lowpass', 1400, 200, .5, .3); for (let i = 0; i < 10; i++) tone(1 + Math.random() * 1.3, .12, 'sine', 300 + Math.random() * 300, 800, .10); },
     () => { for (let i = 0; i < 26; i++) noise(.2 + i * .1, .07, 'bandpass', 1300 + Math.random() * 1500, 900, .22, .015); [523, 659, 784, 988].forEach((f, i) => tone(.4 + i * .3, 1.3, 'sine', f, f, .09, .1)); },
     () => { noise(0, 2.9, 'lowpass', 500, 1500, .5, .5); for (let i = 0; i < 30; i++) noise(Math.random() * 2.6, .04, 'highpass', 2500, 4500, .4, .002); },
     () => { for (let i = 0; i < 6; i++) tone(i * .09, .08, 'square', 660 - i * 70, 660 - i * 70, .13); for (let i = 0; i < 14; i++) tone(.9 + i * .1, .07, 'square', 240 + Math.random() * 200, 90, .10); },
     () => { [392, 494, 587, 740, 880, 1175].forEach((f, i) => { tone(i * .28, 2, 'sine', f, f, .12, .05); tone(i * .28, 1.2, 'sine', f * 2, f * 2, .04, .05); }); noise(3, .8, 'bandpass', 900, 5000, .2, .3); },
     () => { noise(0, 1.3, 'highpass', 5500, 2800, .25, .6); for (let i = 0; i < 8; i++) noise(.2 + i * .14, .03, 'highpass', 3500, 5000, .4, .002); noise(1.55, .25, 'highpass', 1500, 3500, .8, .003); for (let i = 0; i < 12; i++) tone(1.6 + Math.random() * .7, .2, 'triangle', 1500 + Math.random() * 2500, 1200, .10, .003); },
    ][k]?.();
  } catch (e) { /* sound is optional */ }
}

/* ---------- hand-sign drawings (48x48) ---------- */
function glyph(sign) {
  const hand = (up, thumb) => { const o = [{ d: 'M19 29h10v9H19z', w: 9 }], X = [17.2, 22, 26.8, 31.4], Y = [9, 6, 8, 13]; up.forEach((u, i) => o.push({ d: `M${X[i]} 27V${u ? Y[i] : 21.5}`, w: 4.2 })); if (thumb) o.push({ d: 'M17 36L8 26', w: 4.4 }); return o; };
  const two = h => [[0, 0], [24, 0]].flatMap(([x]) => h.map(s => ({ ...s, t: x ? 'translate(48 11) scale(-.54 .54)' : 'translate(0 11) scale(.54)' })));
  switch (sign) {
    case 'fist': return hand([0, 0, 0, 0], 0);
    case 'one': return hand([1, 0, 0, 0], 0);
    case 'v': return [...hand([0, 0, 0, 0], 0), { d: 'M18 27L12.5 8M22.5 27L27.5 6', w: 4.2 }];
    case 'three': return hand([1, 1, 1, 0], 0);
    case 'rock': return hand([1, 0, 0, 1], 0);
    case 'shaka': return hand([0, 0, 0, 1], 1);
    case 'palm': return hand([1, 1, 1, 1], 1);
    case 'palms': return two(hand([1, 1, 1, 1], 1));
    case 'fists': return [0, 24].flatMap(x => hand([0, 0, 0, 0], 0).map(s => ({ ...s, t: `translate(${x - 9.5} -3) scale(.9)` })));
    case 'ok': return [{ d: 'M22 29h8v9h-8z', w: 9 }, { d: 'M23.5 27V7M28 27V9M32.4 27V14', w: 4.2 }, { d: 'M19 32C10 32 7 26 10 21.5S19 18 19 25', w: 4 }];
    case 'dislike': return [{ d: 'M19 14h11v9H19z', w: 9 }, { d: 'M18 24V41', w: 5 }];
    case 'triangle': return [{ d: 'M24 9L10 33H38z', w: 4.4 }, { d: 'M8 38v3M40 38v3', w: 9 }];
  }
  return [];
}
function glyphSVG(sign, doc = document) {
  const N = 'http://www.w3.org/2000/svg', s = doc.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
  for (const g of glyph(sign)) { const p = doc.createElementNS(N, 'path'); for (const [k, v] of Object.entries({ d: g.d, 'stroke-width': g.w, stroke: 'currentColor', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v); if (g.t) p.setAttribute('transform', g.t); s.append(p); }
  return s;
}

globalThis.Exeunt = { POWERS, Engine, Hold, readSign, boxOf, sound, glyph, glyphSVG };
})();
