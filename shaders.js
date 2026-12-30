/* Luz de fim de tarde, materiais e pós-processamento. Tudo em HDR; o tom de filme é aplicado em POST. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uEye;uniform float uT;
uniform vec3 uSun0,uSC,uHa,uHb,uMi,uTo;uniform vec4 uAt; /* névoa, nuvem, Fuji, ambiente */
#define SUN uSun0
#define SC uSC
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,s=.5;for(int i=0;i<5;i++){a+=s*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;s*=.5;}return a;}
float fb3(vec2 p){float a=.03,s=.52;for(int i=0;i<3;i++){a+=s*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;s*=.5;}return a;}
vec3 haze(vec3 d){float s=max(dot(normalize(d.xz+1e-5),normalize(SUN.xz)),0.);return mix(uHa,uHb,pow(s,3.));}
vec3 fog(vec3 c,vec3 d,float t){float s=pow(max(dot(d,SUN),0.),5.);return mix(c,haze(d)*.80+SC*.05*s,1.-exp(-t*(uAt.x*(1.+1.15*s))));}
`;
const SKYT=`uniform sampler2D uSky;vec3 sky(vec3 d){float e=max(d.y,0.);return textureLod(uSky,vec2(atan(d.z,d.x)*.1591549+.5,max(pow(asin(min(e,1.))/1.5707963,.6),.0006)),0.).rgb;}`;
/* o céu é calculado uma vez por pista e guardado numa textura */
const BAKEF=COMMON+`vec3 sky(vec3 d){float e=max(d.y,0.)/max(length(d.xz),.001);vec2 c=normalize(d.xz+1e-5);float mu=max(dot(d,SUN),0.);
 vec3 col=mix(haze(d),uMi,smoothstep(0.,.36,e));col=mix(col,uTo,smoothstep(.25,1.9,e));
 vec2 q=d.xz/(d.y+.16);float cl=fbm(q*vec2(1.1,2.3)+vec2(uT*.004,0.)+fbm(q*2.)*.8);float cv=smoothstep(uAt.y,uAt.y+.33,cl)*smoothstep(.03,.22,e);
 col=mix(col,mix(uHa*.84,uHa*.35+SC*.17,smoothstep(.45,.95,cl+mu*.35)),cv*.78);
 float a=atan(c.y,c.x)+.36,m=abs(a);
 if(m<.95&&uAt.z>.5){float r=fbm(vec2(a*9.,e*5.)),g=fbm(vec2(a*26./(.25+(.36-min(e,.33))*3.),e*8.));float f=.355*pow(max(0.,1.-m/.90),2.15)+(r-.5)*.012;f=min(f,.262+.010*(vn(vec2(a*55.,2.))-.3)+.006*smoothstep(.03,.0,abs(a+.02)));
  float k=smoothstep(.0012,-.0012,e-f);if(k>0.){float li=smoothstep(.22,-.20,a+(g-.5)*.55);vec3 rock=mix(vec3(.11,.12,.18),vec3(.44,.30,.25),li);float sn=smoothstep(-.012,.02,e-.158-(g-.5)*.11-(r-.5)*.03);
   vec3 b=mix(rock,mix(vec3(.26,.33,.54),vec3(1.22,.90,.74),li),sn);b=mix(b,haze(d)*.80,mix(.66,.10,smoothstep(0.,.24,e)));col=mix(col,b,k);}}
 float r1=.026+.052*vn(c*4.+3.)+.018*vn(c*17.)+.006*vn(c*60.),k1=smoothstep(.0015,-.0015,e-r1);col=mix(col,mix(haze(d)*.86,vec3(.27,.31,.42),.50+.3*e/r1),k1);
 float r2=.008+.040*vn(c*7.+11.)+.010*vn(c*41.)+.005*vn(c*130.),k2=smoothstep(.0015,-.0015,e-r2);col=mix(col,mix(haze(d)*.62,vec3(.10,.14,.17),.62+.2*e/r2),k2);
 return col+SC*(pow(mu,1800.)*9.+pow(mu,90.)*.10+pow(mu,9.)*.035);}
in vec2 u;out vec4 o;void main(){float a=(u.x-.5)*6.2831853,e=pow(u.y,1./.6)*1.5707963;o=vec4(sky(vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a))),1);}`;
const VS=`#version 300 es
precision highp int;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=4)in vec4 ip;layout(location=5)in vec2 ir;
uniform mat4 uVP,uM,uS;uniform float uT,uQ;uniform int uK;out vec3 vP,vN,vO,vOn;out vec2 vU;out float vI;out vec3 vS;
void main(){vec3 o=p*uQ;vO=o;vOn=n;float s=sin(ir.x),k=cos(ir.x);vec3 q=o*ip.w;if(uK==5||uK==8)q.xz+=(sin(uT*1.7+ip.x+o.x*1.3)*vec2(.02,.013)*min(3.,abs(o.x)+abs(o.z))+sin(uT*.8+ip.z)*.0012*o.y*o.y*vec2(.5,.3))*step(.01,abs(ip.x));
 q=vec3(q.x*k-q.z*s,q.y,q.x*s+q.z*k)+ip.xyz;vec4 w=uM*vec4(q,1);vP=w.xyz;vN=mat3(uM)*vec3(n.x*k-n.z*s,n.y,n.x*s+n.z*k);vU=u;vI=ir.y;vS=(uS*vec4(w.xyz+normalize(vN)*(uK==5?.10:.03),1)).xyz*.5+.5;gl_Position=uVP*w;}`;
const FS=COMMON+SKYT+`
in vec3 vP,vN,vO,vOn,vS;in vec2 vU;in float vI;out vec4 o;uniform int uK;uniform float uClip,uBr,uPx,uRO,uAc;uniform sampler2D uTx,uTg,uRf;uniform sampler2DShadow uSh;uniform mediump sampler2DArray uMt;uniform vec2 uR;uniform vec4 uCar,uCar2,uB[9];uniform vec3 uPa,uGr,uZ1,uZ2;uniform vec4 uLv,uGe,uGa,uRo;uniform float uGb;uniform float uNo,uPv;uniform mat4 uM;uniform vec3 uCy;
float LODf(vec2 u){vec2 a=dFdx(u)*1024.,b=dFdy(u)*1024.;return max(0.,.5*log2(max(dot(a,a),dot(b,b))+1e-6));}
float PX;
float shadow(int n){float e=max(abs(vS.x-.5),abs(vS.y-.5))*2.;float far=.72;if(e>1.||vS.z>1.)return far;float a=0.;vec2 c=vec2(1.,0.);for(int i=0;i<n;i++){float k=sqrt((float(i)+.5)/float(n))*2.1;a+=texture(uSh,vec3(vS.xy+c*k*uPx,vS.z-.0009));c=mat2(-.737,.675,-.675,-.737)*c;}return mix(a/float(n),far,smoothstep(.82,1.,e));}
vec3 alb,N,Vw;float ro,f0;
vec3 amb(vec3 n){vec3 s=mix(vec3(.62,.60,.70),uTo*1.1+uMi*.75+vec3(.22,.22,.18),n.y*.5+.5)*.62*uAt.w;return mix(vec3(.24,.20,.14),s,smoothstep(-1.,.4,n.y))+SC*.035*max(dot(n,normalize(vec3(SUN.x,0.,SUN.z))),0.);}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.14159*d*d);}
vec3 sun(float sh){float nl=max(dot(N,SUN),0.),a=ro*ro;vec3 h=normalize(SUN+Vw);float F=f0+(1.-f0)*pow(1.-max(dot(Vw,h),0.),5.),k=a*.5+.02,vis=.25/((nl*(1.-k)+k)*(max(dot(N,Vw),0.)*(1.-k)+k));return SC*sh*nl*(alb*.318+min(ggx(max(dot(N,h),0.),a)*vis*F,24.));}
/* material: camada m, tamanho t em metros, força do relevo k; devolve o tom e inclina a normal */
float mat_(float m,vec3 q,vec3 n,float t,float k){vec3 a=abs(n);vec3 T=a.y>.8?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x)+1e-5),B=normalize(cross(T,n));vec2 v=vec2(dot(q,T),a.y>.8?q.z:dot(q,B)*sign(B.y+1e-6)*-1.)/t;vec3 s=texture(uMt,vec3(v,m)).rgb;vec2 g=(s.gb-.5)*k;N=normalize(N+(T*g.x+B*g.y));return s.r*2.;}
vec3 bump(float hh,float k){vec3 a=normalize(dFdx(vP)),b=normalize(dFdy(vP));return normalize(N+(cross(b,N)*dFdx(hh)+cross(N,a)*dFdy(hh))*k);}
vec3 env(vec3 r){vec3 s=sky(vec3(r.x,abs(r.y)+.01,r.z));float a=atan(r.z,r.x),tr=.10+.26*vn(vec2(a*7.,1.))+.10*vn(vec2(a*29.,4.));vec3 g=mix(vec3(.030,.040,.022),vec3(.10,.075,.04),max(dot(r,SUN),0.));s=mix(g,s,smoothstep(tr-.05,tr+.05,r.y));return r.y<0.?mix(s,vec3(.085,.075,.075),smoothstep(0.,-.12,r.y)):s;}
float ln(float d,float w){return smoothstep(w+PX,w,abs(d));}
float inn(float d){return smoothstep(PX,-PX,d);}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* textos da marca: r = retângulo na textura (px), p de 0 a 1, w = largura em metros */
float tt(vec4 r,vec2 p,float w){if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 0.;return textureLod(uTx,vec2(mix(r.x,r.z,p.x),mix(r.w,r.y,p.y))/1024.,max(0.,log2(PX*(r.z-r.x)/w)-.6)).r;}
const vec4 MWK=vec4(4,6,764,122),MPL=vec4(40,134,728,250),MEM=vec4(770,2,1022,254);
float dig(int n,vec2 p){p=p/vec2(.045,.054)+vec2(1.5,2.5);if(p.x<0.||p.y<0.||p.x>=3.||p.y>=5.)return 0.;int m[10]=int[10](31599,9362,29671,29647,23497,31183,31215,29257,31727,31695);int b=int(p.y)*3+(2-int(p.x));return float((m[n]>>b)&1);}
void main(){
#if CLIP==1
 if(vP.y<-.02)discard;
#endif
vec3 d=vP-uEye;float D=length(d);d/=D;Vw=-d;N=normalize(vN);PX=uK==0?length(fwidth(vO))*.6+.0005:fwidth(vU.y)+.0008;f0=.04;ro=.7;alb=vec3(.1);vec3 e=vec3(0),c;float ao=1.;

#if uK==12
 if(uK==12){float y=abs(vU.y),f=fract(vU.x/3.2+y*.42);float a=smoothstep(.0,.10,f)*smoothstep(.62,.50,f)*smoothstep(1.,.86,y)*smoothstep(4.5,9.,D)*smoothstep(120.,70.,D);o=vec4(vOn*.92,1.)*a*.86;return;}
#endif


#if uK==10
 if(uK==10){o=vec4(vec3(.012,.011,.012)*vU.x,vU.x);return;}
#endif


#if uK==5||uK==8||uK==11
 if(uK==5||uK==8||uK==11){ /* folhagem: luz atravessa a folha */
  vec4 t=texture(uTx,vU);float a=t.a*(1.+LODf(vU)*(uK==8?.10:.22));if(uK==8)a*=smoothstep(.0,.02,vU.x)*smoothstep(1.,.98,vU.x);a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.);if(uK==5&&!(vU.y>.5&&vO.y<1.3)){vec3 fn=normalize(cross(dFdx(vP),dFdy(vP)));a*=smoothstep(.10,.34,abs(dot(fn,Vw)));}if(a<uAc)discard;
  bool flor=t.r>t.g*1.02&&t.b>t.g*.9;alb=t.rgb*t.rgb*vI*(flor?.92:.85);if(uK==8&&!flor)alb*=1.15;if(uK==5&&vU.y>.5&&vO.y<1.3)alb*=clamp(uGr/vec3(.115,.135,.034),.35,3.2);alb=mix(alb,vec3(.72,.76,.82),uGe.z*(uK==8?.42:smoothstep(-.1,.75,N.y)*.62));if(dot(N,Vw)<0.&&N.y<.3)N=reflect(N,Vw);
  if(uK==11)ao=1.;else if(vU.y>.5&&!flor&&uK==5&&vO.y<1.3)ao=clamp(.30+(1.-vU.y)*1.7,.25,1.);else ao=flor?clamp(.55+vN.y*.35,.4,1.):clamp(.30+(abs(vO.x)+abs(vO.z))*.28,.30,1.);
  float sh=uClip>.5?.8:shadow(5),nl=dot(N,SUN),df=max((nl+.35)/1.35,0.),tr=pow(max(dot(d,SUN),0.),3.)*1.3+.22*max(-nl,0.);vec3 tc=flor?alb*vec3(1.1,.85,.85):alb*vec3(1.5,1.35,.45);
  c=SC*sh*(alb*.318*df+tc*.318*tr)*mix(.6,1.,ao)+alb*amb(N)*ao+SC*sh*.012*pow(max(dot(N,normalize(SUN+Vw)),0.),18.)*(flor?0.:1.);o=vec4(fog(c,d,D),a);return;}
#endif


#if uK==4
 if(uK==4){vec3 t=texture(uTx,vU).rgb;alb=t*t*.62*vI;N=bump(t.g,2.2);ao=smoothstep(-.3,1.5,vO.y)*.65+.35;}
#endif


#if uK==1
 if(uK==1){vec3 t=texture(uTg,vP.xz*.21).rgb,t2=texture(uTg,vP.zx*.057+.3).rgb;float g=vn(vP.xz*.09),st=N.y;alb=t*t*(.45+t2.g*1.8)*1.05;
  alb=mix(alb,uGr*(.45+1.3*t.g),max(smoothstep(.30,.75,g)*.75,step(.5,uGe.w)*.80));vec3 rk=texture(uTx,vP.xy*.31+vP.zz*.23).rrr;alb=mix(alb,vec3(.17,.155,.14)*(.3+1.3*rk),smoothstep(.86,.74,st+(t.g-.4)*.2)*(uGe.w>.5&&uGe.w<1.5?.18:1.));
  if(uGe.w>3.5){float ly=fbm(vec2(vP.y*.9,3.)+vP.xz*.02);alb=mix(alb,vec3(.40,.20,.095)*(.5+1.1*rk)*(.75+.5*ly),smoothstep(.93,.80,st));}float sand=uRO*smoothstep(1.5,.35,vP.y+(t2.g-.4)*1.2);alb=mix(alb,vec3(.24,.19,.135)*(.75+.5*rk),sand);alb*=mix(1.,.45,smoothstep(.42,.05,vP.y));alb*=.70+.60*fb3(vP.xz*.021);alb=mix(alb,vec3(.70,.745,.82)*(.86+.22*t.g)*(.90+.16*fb3(vP.xz*.05)),uGe.z*smoothstep(.55,.8,st));N=bump(mix(t.g,rk.r*.5,sand),D<60.?mix(1.5,.35,uGe.z):0.);ro=.8;}
#endif


#if uK==9
 if(uK==9){vec3 t=texture(uTx,vP.xz*.35+vP.y*.3).rgb,t2=texture(uTx,vP.zy*.8).rgb;alb=mix(vec3(.30,.20,.13),vec3(.36,.30,.24),t2.r)*(.35+1.1*t.r)*vI;N=bump(t.r+t2.r*.5,1.4);ao=smoothstep(-.7,.5,vO.y)*.6+.4;}
#endif


#if uK==2&&TERRA==1
 if(uK==2&&TERRA==1){ /* terra, lama, neve */
  float w=vU.y,aw=abs(w);vec3 t=texture(uTx,vP.xz*.33).rgb,t2=texture(uTx,vP.zx*.09+.4).rgb,g=texture(uTg,vP.xz*.24).rgb;float big=fb3(vP.xz*.22),wob=(vn(vP.xz*.10)-.5)*.7,rut=exp(-pow((aw-1.05+wob*.5)/.42,2.)),edge=smoothstep(uGe.y-.5,uGe.y+.5,aw+(t2.r-.5)*1.3);
  vec3 n0=N;float wet=0.,pud=0.;
  if(uGe.w<2.5){alb=mix(vec3(.115,.078,.047),vec3(.17,.125,.082),t2.r)*(.35+1.15*t.r);alb*=1.-.42*rut;wet=.6;pud=smoothstep(.50,.62,big+rut*.22-t.r*.16)*(1.-edge);alb*=1.-.55*pud;ro=mix(.42,.10,pud);}
  else if(uGe.w<3.5){float ice=rut*smoothstep(.35,.6,big+.2);alb=mix(vec3(.74,.78,.85)*(.86+.2*t.r),vec3(.40,.50,.60)*(.8+.3*t.r),ice*.75);alb=mix(alb,vec3(.30,.27,.24),smoothstep(.62,.85,t.r*t2.r+rut*.25)*.5);ro=mix(.7,.22,ice);wet=ice*.6;}
  else{alb=mix(vec3(.36,.185,.085),vec3(.47,.28,.15),t2.r)*(.42+1.05*t.r);alb*=1.-.20*rut;ro=.85;}
  vec3 vg=g*g*1.1;vg=mix(vg,uGr*(.45+1.3*g.g),.75);if(uGe.z>.5)vg=vec3(.70,.745,.82)*(.86+.22*g.g);alb=mix(alb,vg,edge);
  vec2 mn=(t.gb-.5)*2.4/(1.+D*.05)*(1.-pud*.95);N=normalize(N+vec3(mn.x,0.,mn.y));vec2 k=vP.xz-uCar.xy;float bx=rbox(vec2(dot(k,uCar.zw),dot(k,vec2(-uCar.w,uCar.z))),vec2(2.05,.82),.3);float oc=mix(.14,1.,smoothstep(-.45,.55,bx)),sh=shadow(9)*smoothstep(-.35,.1,bx);
  c=sun(sh)+alb*amb(n0)*oc;float F=.02+.98*pow(1.-max(dot(N,Vw),0.),5.);if(wet>0.){vec2 rp=pud>.2&&D<22.?vec2(vn(vP.xz*9.+uT*3.),vn(vP.zx*9.-uT*3.))-.5:vec2(0.);vec3 rn=normalize(n0+vec3(mn.x,0.,mn.y)*.35+vec3(rp.x,0.,rp.y)*.10);c=mix(c,env(reflect(d,rn)),min(.9,F*mix(.35,1.6,pud)*wet*1.5*(1.-edge)))*1.;}
  o=vec4(fog(c,d,D),1);return;}
#endif


#if uK==2&&TERRA==0
 if(uK==2){ /* asfalto: brita, remendos, trinca, faixa gasta, pétalas */
  if(abs(vU.y)>50.){bool br=abs(vU.y)<150.;float aw=abs(vU.y)-(br?100.:200.);vec3 t=texture(uTx,vP.xz*.62).rgb,t2=texture(uTx,vP.zx*.21).rgb,n0=N;if(br){float rs=.5+.5*sin(vP.x*2.2+vP.z*1.3+t2.r*3.);alb=mix(vec3(.33,.28,.21),vec3(.50,.45,.36),t2.r)*(.40+1.1*t.r)*(.82+.25*rs)*(.8+.35*fb3(vP.xz*.3));N=normalize(N+vec3((t.g-.5)*3.,0.,(t.b-.5)*3.)/(1.+D*.05));ro=.85;}
   else{alb=vec3(.075,.074,.072)*(.6+.8*t.r)*(.85+.3*fb3(vP.xz*.2));float fx=fract((vU.x+aw*1.4)/16.);float k=step(fx,.22)*smoothstep(8.4,8.6,aw);alb=mix(alb,uZ1*.9*(.7+.5*t.r),k*.85);k=step(.5,fx)*step(fx,.72)*smoothstep(8.4,8.6,aw);alb=mix(alb,uZ2*.9*(.7+.5*t.r),k*.85);ro=.6;}
   vec3 g=texture(uTg,vP.xz*.27).rgb;alb=mix(alb,uGr*(.45+1.3*g.g),max(smoothstep(8.5,7.9,aw+(t2.r-.5)*.5),smoothstep(15.2,15.7,aw)));c=sun(shadow(7))+alb*amb(n0);o=vec4(fog(c,d,D),1);return;}
  float s=vU.x,w=vU.y,aw=abs(w);vec3 t=texture(uTx,vP.xz*.40).rgb,t2=texture(uTx,vP.zx*.105+.4).rgb;float big=fb3(vP.xz*.16),rut=exp(-pow((aw-3.3+1.0*sign(aw-3.3))/.42,2.));
  float edge=smoothstep(uGe.y,uGe.y+.5,aw+(t2.r-.5)*mix(.8,.15,step(.5,uGe.w)));float lum=.060+.050*big+.055*(t.r-.4)+.03*(t2.r-.5);alb=vec3(1.,.985,.96)*max(lum,.012);
  float pt=step(.80,h21(floor(vec2(s/9.,w/3.3+4.))));bool au=uGe.w>.5;if(au){alb*=.82;alb*=1.-.28*exp(-pow(aw/2.7,2.));}else alb*=mix(1.,.70,pt*.8);alb*=1.-.16*rut;float ac=au?0.:smoothstep(6.30,6.36,aw);alb=mix(alb,vec3(.118,.112,.104)*(.45+1.1*t.r),ac*.85);
  float cr=abs(fb3(vP.xz*.55+7.)-.5);if(!au)alb*=mix(.5,1.,smoothstep(.0,.0045+fwidth(cr)*1.1,cr)+smoothstep(.5,.35,big));
  float wr=smoothstep(.20,.52,t.r*.62+t2.r*.55);vec3 pw=vec3(.60,.58,.54)*(.65+.45*t.r),py=vec3(.62,.34,.055)*(.65+.45*t.r);float PL=inn(abs(aw-(au?6.42:6.05))-.075)*(au?1.:wr),PY=au?0.:inn(abs(aw-.13)-.055)*wr;alb=mix(alb,pw,PL*.85);alb=mix(alb,py,PY*.9);
  if(s<1.6)alb=mix(alb,mix(vec3(.02),vec3(.55),mod(floor(s/.4)+floor((w+20.)/.4),2.)),step(aw,5.95)*(.5+.5*wr));
  vec3 g=texture(uTg,vP.xz*.27).rgb;vec3 grv=vec3(.17,.145,.11)*(.35+1.2*t.r),gv=g*g*1.1;if(au)gv=mix(gv,uGr*(.45+1.3*g.g)*(.88+.24*step(.5,fract(s/12.))),.85);alb=mix(alb,mix(grv,gv,au?1.:smoothstep(11.,12.4,aw+(t2.g-.5))),edge);
  vec2 pc=floor(vP.xz/.075),pf=fract(vP.xz/.075)-.5;float ph=h21(pc);float pd=smoothstep(4.,10.5,aw)*.13*smoothstep(.35,.7,vn(vP.xz*.4));if(ph<pd&&D<30.&&uCy.z>.5){float r=length((pf+vec2(h21(pc+3.),h21(pc+5.))*.3-.15)*vec2(1.,1.6));alb=mix(alb,vec3(.80,.52,.58),smoothstep(.33,.24,r));}
  vec2 mn=(t.gb-.5)*1.25/(1.+D*.035);vec3 n0=N;N=normalize(N+vec3(mn.x,0.,mn.y)*(1.+edge));ro=mix(.52,.42,rut);f0=.04;
  vec2 k=vP.xz-uCar.xy;vec2 lc=vec2(dot(k,uCar.zw),dot(k,vec2(-uCar.w,uCar.z)));float bx=rbox(lc,vec2(2.05,.82),.3);{vec2 k2=vP.xz-uCar2.xy;bx=min(bx,rbox(vec2(dot(k2,uCar2.zw),dot(k2,vec2(-uCar2.w,uCar2.z))),vec2(2.05,.82),.3));}float oc=mix(.10,1.,smoothstep(-.45,.55,bx));float sh=shadow(9)*smoothstep(-.35,.1,bx);
  c=sun(sh)+alb*amb(n0)*oc;float F=.03+.97*pow(1.-max(dot(n0,Vw),0.),5.);c+=haze(reflect(d,n0))*F*.16*oc*(1.-edge);o=vec4(fog(c,d,D),1);return;}
#endif


#if uK==3
 if(uK==3){ /* lago */
  vec2 q=vP.xz;float t=uT;vec2 g=vec2(0);float am=1.;vec2 p=q*.22;for(int i=0;i<4;i++){float h=vn(p+t*.35*float(i+1)*.5);g+=(vec2(vn(p+vec2(.35,0.)+t*.35*float(i+1)*.5),vn(p+vec2(0.,.35)+t*.35*float(i+1)*.5))-h)*am;am*=.72;p=mat2(1.5,1.1,-1.1,1.5)*p;}
  g*=.30/(1.+D*.012);N=normalize(vec3(-g.x,1.,-g.y));float F=.02+.98*pow(1.-max(dot(N,Vw),0.),5.);vec3 r=reflect(d,N);r.y=abs(r.y)+.004;vec3 s=uRO>.5?textureLod(uRf,clamp(gl_FragCoord.xy/uR+vec2(g.x*.35,-abs(g.y)*.55-.002),.002,.998),1.2+min(2.,D*.01)).rgb:sky(r);
  c=mix(vec3(.018,.040,.042)+vec3(.02,.03,.02)*max(dot(N,SUN),0.),s,F*.94);vec3 h=normalize(SUN+Vw);c+=SC*ggx(max(dot(N,h),0.),.05)*F*.030*shadow(3);o=vec4(fog(c,d,D),1);return;}
#endif


#if uK==6
 if(uK==6){float m=floor(vU.x+.5);alb=vec3(.36,.36,.35)*(.6+.5*vn(vP.xz*2.+vP.y*9.));float rs=smoothstep(.62,.8,fbm(vP.xz*1.3+vP.y*2.));alb=mix(alb,vec3(.20,.085,.035),rs*.7);ro=.42;f0=mix(.45,.04,rs);
  if(m==1.){alb=vec3(.15,.145,.135);f0=.04;ro=.7;}if(m==2.){alb=vec3(.85,.30,.03);e=vec3(.35,.10,.01);f0=.04;}if(m==5.){alb=vec3(.72);f0=.04;ro=.4;}if(m==6.){alb=vec3(.62,.035,.02);f0=.04;ro=.4;}
  if(m==7.){alb=vec3(.52,.055,.025)*(.55+.6*fbm(vec2(vP.y*1.2,vP.x*5.+vP.z*5.)));f0=.04;ro=.55;}if(m==9.){vec2 k=vec2(dot(vP.xz,vec2(1.13,.87))*1.7,vP.y*2.05),id=floor(k),f=fract(k)-.5;float a=h21(id),b=h21(id+7.);vec3 cl=.5+.45*cos(6.283*(b+vec3(0.,.33,.67)));cl=mix(cl,vec3(dot(cl,vec3(.33))),.45)*(.25+.75*a);float bd=smoothstep(.42,.30,length(f*vec2(1.,.9)+vec2(0.,.12))),hd=smoothstep(.20,.13,length(f-vec2(0.,.27)));alb=mix(vec3(.16),cl*.7,bd*step(.16,a));alb=mix(alb,vec3(.42,.27,.19),hd*step(.16,a));alb=mix(alb,vec3(.17,.155,.15),smoothstep(.12,.45,max(fwidth(k.x),fwidth(k.y))));f0=.04;ro=.8;}if(m==10.){alb=vec3(.42,.41,.39)*(.75+.3*vn(vP.xz*.25+vP.y*.4))*mix(1.,mat_(0.,vP,normalize(vN),3.2,1.),.55)*mix(1.,mat_(0.,vP+7.3,normalize(vN),11.7,.3),.35);f0=.04;ro=.75;}if(m==11.){float u=dot(vP.xz,vec2(abs(N.z),abs(N.x)));vec2 k=vec2(u/2.6,vP.y/3.1),f=fract(k);float wn=step(.18,f.x)*step(f.x,.82)*step(.30,f.y)*step(f.y,.78)*step(abs(N.y),.5);alb=mix(mix(vec3(.55,.52,.47),vec3(.48,.36,.28),h21(floor(vP.xz*.03))),vec3(.03,.045,.06),wn);if(wn<.5)alb*=mat_(3.,vP,normalize(vN),7.,.8);f0=mix(.04,.25,wn);ro=mix(.8,.15,wn);}if(m==12.){alb=mix(uZ1,uZ2,step(.5,fract(vU.y*.5)))*(.75+.4*vn(vP.xz*3.));f0=.04;ro=.5;}if(m==14.){float ax=(vU.x-14.)/.9+.5,id=floor(vU.y*.5+.001),y=vU.y-id*2.;vec3 c1=id<1.?vec3(.015,.05,.20):id<2.?vec3(.50,.03,.02):id<3.?vec3(.012):id<4.?vec3(.62):id<5.?vec3(.60,.34,.01):vec3(.02,.20,.08);vec3 ink=id==3.||id==4.?vec3(.015):vec3(.70);PX=max(length(fwidth(vP))*.7,.002);float k=0.;for(int i=0;i<2;i++)k=max(k,tt(MWK,vec2((ax*2.-float(i)-.14)/.72,(y-.22)/.56),9.7));alb=mix(c1,ink,k);alb*=1.-.6*step(abs(y-.03),.03);alb*=.72+.28*mat_(3.,vP,normalize(vN),2.8,.5);f0=.04;ro=.4;}
  if(m==17.){float u=dot(vP.xz,vec2(abs(N.z),abs(N.x)));vec2 g=abs(fract(vec2(u+vP.y,u-vP.y)*9.)-.5);float w=fwidth(u*9.)+.001,ln=smoothstep(.06+w,.06,min(g.x,g.y)),cb=smoothstep(.02+w*.12,.012,abs(fract(vP.y*1.1)-.5)/1.1);float al=max(ln*.8,cb)*(1.-smoothstep(.12,.45,w));vec2 gp=mod(gl_FragCoord.xy,4.);float di=(mod(gp.x*2.+gp.y*3.+floor(gp.y*.5)*5.,8.)+.5)/8.;if(al<di*.9+.06)discard;alb=vec3(.045);f0=.3;ro=.5;}
  if(m==20.||m==21.||m==22.||m==26.||m==30.){float v=floor(vU.y+.5);vec3 k=vec3(floor(v/1024.),mod(floor(v/32.),32.),mod(v,32.))/31.;alb=k*k*(.82+.30*vn(vP.xz*.9+vP.y*1.3));f0=.04;ro=.75;
   if(m==21.){float tl=mat_(2.,vP,normalize(vN),2.3,1.5);alb*=.35+.75*tl;ro=.65;}if(m==-21.){float u=dot(vP.xz,normalize(vec2(-N.z,N.x)+1e-4)),l=length(fwidth(vP));alb*=mix(1.,.72+.42*smoothstep(-.2,.7,sin(u*20.)),smoothstep(.16,.04,l))*(.8+.4*h21(floor(vec2(u*1.6,vP.y*3.))));ro=.6;}
   if(m==22.){float u=dot(vP.xz,vec2(-N.z,N.x));vec2 q=vec2(u/2.3,vP.y/2.9),f=fract(q);bool tj=k.r>k.b*1.6&&k.r<.72;alb*=mix(1.,mat_(tj?1.:3.,vP,normalize(vN),tj?1.6:4.5,1.),step(abs(N.y),.5));float wn=step(.28,f.x)*step(f.x,.72)*step(.34,f.y)*step(f.y,.74)*step(abs(N.y),.5)*step(.25,h21(floor(q)));alb*=.85+.2*smoothstep(0.,.2,f.y);alb=mix(alb,vec3(.03,.04,.05),wn);f0=mix(.04,.22,wn);ro=mix(.8,.2,wn);}
   if(m==26.){float u=dot(vP.xz,normalize(vec2(-N.z,N.x)+1e-4));vec2 q=vec2(u/.95,vP.y/.48);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float gr=smoothstep(.40,.48,max(f.x,f.y)),b=h21(floor(q));alb=(vU.y<2.?vec3(.27,.262,.24):alb)*(.35+.75*mat_(6.,vP,normalize(vN),2.6,1.6));alb=mix(alb,vec3(.045,.075,.022),smoothstep(.50,.72,fbm(vP.xz*.5+vP.y*.9))*.75);ro=.85;}
   if(m==30.){alb*=.65+.6*vn(vec2(atan(N.z,N.x)*22.,vP.y*2.5));ro=.9;}}
  if(m==25.){vec2 g=vec2(vn(vP.xz*.9+uT*.5),vn(vP.zx*.9-uT*.45))-.5;N=normalize(vec3(g.x*.10,1.,g.y*.10));float F=.03+.97*pow(1.-max(dot(N,Vw),0.),5.);vec3 r=reflect(d,N);r.y=abs(r.y);c=mix(vec3(.030,.045,.032),env(r),F*.9)+SC*ggx(max(dot(N,normalize(SUN+Vw)),0.),.06)*F*.02;o=vec4(fog(c,d,D),1);return;}
  if(m==27.){c=env(reflect(d,normalize(N+vec3(0.,.25*sin(vP.y*3.),0.))))*.8;o=vec4(fog(c,d,D),1);return;}
  if(m==28.||m==29.){float ax=(vU.x-m)/.9+.5;PX=max(length(fwidth(vP))*.7,.002);if(m==28.){vec2 q=vec2(ax,vU.y);float k=max(tt(MWK,vec2((q.x-.08)/.84,(q.y-.40)/.24),8.4),0.);vec3 bg=mix(vec3(.01,.03,.12),vec3(.02,.16,.42),q.y+.25*sin(q.x*9.+uT*.7));alb=vec3(.02);e=mix(bg,vec3(.9),k)*1.1;f0=.04;ro=.3;}else{alb=mix(vec3(.018,.05,.16),vec3(.75),tt(MWK,vec2(ax,(vU.y-.12)/.76),14.));f0=.04;ro=.4;}}
if(m==15.){vec2 k=vec2(dot(vP.xz,vec2(.71,.71))/.62,vP.y/.24);float r=abs(fract(k.y)-.5)*2.;alb=mix(vec3(.022),vec3(.55),step(.72,h21(vec2(floor(k.x/3.),1.)))*.9)*(1.-.75*r*r);f0=.04;ro=.7;}if(m==16.){float u=dot(vP.xz,vec2(abs(N.z),abs(N.x)))/5.2,f=fract(u);alb=mix(vec3(.50,.49,.47),vec3(.045,.047,.052),step(.10,f)*step(f,.90)*step(vU.y,.86));f0=.04;ro=.5;}if(m==8.){alb=vec3(.025);f0=.04;ro=.5;}}
#endif


#if uK==7
 if(uK==7){float r=length(vO.xy),m=floor(vU.x+.5);alb=vec3(.016,.016,.017);ro=.72;if(m==0.){float g=abs(vO.z)<.105&&r>.33?step(.72,fract(vO.z*22.))*.6+step(.8,fract(atan(vO.y,vO.x)*14.+vO.z*9.))*step(.05,abs(vO.z))*.5:0.;alb*=1.-g;alb+=vec3(.012)*smoothstep(.003,.0,abs(r-.300));}
  if(m==1.){alb=uRo.rgb;f0=uRo.w;ro=.27;}if(m==3.){alb=vec3(.34,.34,.35);f0=.72;ro=.16;}if(m==2.){float an=atan(vO.y,vO.x);alb=vec3(.23,.225,.22)*(1.-.75*step(.80,fract(an*4.45+r*22.))*step(.10,r)*step(r,.19));f0=.6;ro=.34;if(r>.198)alb=vec3(.05);}
  ao=m==2.?.55:m==1.?.55+.45*smoothstep(.05,.10,vO.z):.55+.45*smoothstep(.2,.33,r);}
#endif


#if uK==13
 if(uK==13){ /* cabine */
  float m=floor(vU.x+.5),ax=(vU.x-m)/.9+.5;vec3 q=vO;if(dot(N,Vw)<0.)N=-N;ao=.75;alb=vec3(.052,.052,.056);if(m<.5)alb*=mat_(7.,q,normalize(vOn),.16,.8);ro=.75;float br=0.;
  if(m==1.){alb=vec3(.075)*mat_(5.,q,normalize(vOn),.10,.5);f0=.10;ro=.28;br=.25;}
  if(m==2.){alb=vec3(.040)*(.6+.8*vn(q.yz*420.));ro=.6;}
  if(m==3.){alb=vec3(.20,.20,.21);f0=.55;ro=.3;br=.5;}
  if(m==4.){float st=vn(q.yz*300.+q.x*200.);alb=mix(vec3(.085,.085,.095),vec3(.50,.04,.02),smoothstep(.0,.004,abs(q.z)-.196))*(.6+.7*st);ro=.8;}
  if(m==5.){float f=sin(q.x*26.+vn(q.yz*30.)*3.);alb=mix(vec3(.05,.055,.065),uPa*.75,.55)*(.72+.25*f);ro=.85;}
  if(m==9.){alb=vec3(.42,.43,.45);f0=.05;ro=.35;br=.1;}if(m==10.){alb=vec3(.60,.05,.02);ro=.5;}
  if(m==11.){alb=vec3(.10,.10,.105)*mat_(7.,q,normalize(vOn),.12,.5);ro=.95;}
  if(m==12.){alb=mix(vec3(.018),vec3(.75),texture(uTx,vec2(mix(772.,1022.,ax),mix(252.,4.,vU.y))/1024.).r);ro=.35;br=.1;}
  if(m==8.){vec3 r=reflect(d,N);c=env(normalize(vec3(-SUN.z*.3+r.x,.06+vU.y*.42,r.z)))*.75;o=vec4(c,1);return;}
  if(m==7.){PX=.004;float k=tt(MWK,vec2((ax-.08)/.84,(vU.y-.62)/.20),.18);vec2 p=vec2(ax-.5,vU.y-.32);float b=step(abs(p.y+.02),.07)*step(abs(p.x),.36),g=step(p.x,-.36+.72*uLv.x);e=mix(vec3(.004,.010,.020),vec3(.5),k)+b*mix(vec3(.02,.03,.04),mix(vec3(.02,.35,.15),vec3(.6,.05,.02),smoothstep(.6,.95,uLv.x)),g);alb=vec3(.01);ro=.2;}
  if(m==6.){vec2 p=vec2((ax-.5)*2.66,vU.y);PX=max(fwidth(p.x),.004);e=vec3(.003,.005,.008);float n=15.,x=(p.x+1.25)/2.5*n,i=floor(x),on=step((i+.5)/n,(uLv.x-.30)/.66),fl=uLv.x>.96?step(.5,fract(uT*9.)):1.;vec3 lc=i<5.?vec3(.05,1.,.15):i<10.?vec3(1.,.55,.02):vec3(1.,.04,.03);if(uLv.x>.96)lc=vec3(.15,.35,1.);e+=step(0.,x)*step(x,n)*smoothstep(.42,.30,abs(fract(x)-.5))*smoothstep(.07,.045,abs(p.y-.90))*mix(vec3(.02),lc*1.6*fl,on);
   vec2 a=p-vec2(0.,.36);float gr=dig(int(uLv.z+.5),a*.42);e+=gr*vec3(1.,.95,.85)*1.1;int v=int(uLv.y+.5);vec2 s=(p-vec2(-.82,.38))*.60;float sp=dig(v-(v/10)*10,s-vec2(.20,0.));if(v>9)sp=max(sp,dig((v/10)-(v/100)*10,s));if(v>99)sp=max(sp,dig(v/100,s+vec2(.20,0.)));e+=sp*vec3(.85,.92,1.);
   float r=length((p-vec2(.84,.36))*vec2(1.,1.)),an=atan(p.x-.84,p.y-.36),t=(an+2.2)/4.4;e+=smoothstep(.05,.035,abs(r-.30))*step(0.,t)*step(t,1.)*mix(vec3(.05,.06,.07),mix(vec3(.6,.7,.8),vec3(1.,.08,.04),step(.82,t)),step(t,uLv.x));alb=vec3(.008);ro=.15;}
  float s0=max(dot(N,SUN),0.);c=alb*amb(normalize(N+vec3(0.,.35,0.)))*1.25+alb*SC*(.085+.22*s0*smoothstep(-.2,.6,N.y))+e*1.1;if(f0>.05||br>0.)c+=env(reflect(d,N))*max(f0,br*.35)*.42;c+=SC*ggx(max(dot(N,normalize(SUN+Vw)),0.),ro*ro)*.0025;o=vec4(c,1);return;}
#endif


#if uK==0
 if(uK==0){
#if POV==1
 if(vO.x<uPv&&!(abs(vO.z)>.85&&vO.y<1.06&&vO.x>uPv-.75))discard;
#endif
/* carro: vidros, lanternas e frestas são desenhados na superfície */
  vec3 q=vO,n=normalize(vOn);ao=vU.x;float az=abs(q.z);float coat=1.;alb=uPa;ro=.27+.17*vn(q.xz*3.1+q.y*4.);float fl=h21(floor(q.xz*900.)+floor(q.y*900.));int ac=int(uGa.x+.5);float met=0.,co0=1.;
  if(ac==1){alb*=.80+.95*fl*fl*exp(-D*.45);alb*=mix(.62,1.35,pow(max(dot(N,Vw),0.),2.));f0=.16;ro=.34;}
  else if(ac==2){ro=.62;coat=co0=.10;alb*=1.06;}
  else if(ac==3){float g=1.-max(dot(N,Vw),0.);alb=mix(alb,alb.gbr*1.15+vec3(.02),smoothstep(.15,.85,g)*.75)*(.92+.25*fl*exp(-D*.6));f0=.10;}
  else if(ac==4){met=1.;alb*=.22;ro=.12;f0=.6;}
  else alb*=.94+.18*fl*exp(-D*.6);
  float mt=floor(vU.y*255.+.5);
  int fx_=int(uGa.y+.5);vec3 lc=uLv.rgb;
  if(mt<.5&&fx_>1){float k=0.,sd=step(.42,abs(n.z));
   if(fx_==2)k=(inn(abs(az-.24)-.115)+ln(az-.085,.010))*step(abs(n.z),.72)*step(.30,q.y);
   if(fx_==3)k=sd*(inn(abs(q.y-.47-.018*q.x)-.040)+ln(q.y-.555-.018*q.x,.009));
   if(fx_==4)k=inn(q.y-.60-.02*q.x);
   if(fx_==5)k=max(sd*max(inn(abs(q.x+.55-(q.y-.5)*1.5)-.26),inn(abs(q.x+.02-(q.y-.5)*1.5)-.07)),step(.5,n.y)*inn(abs(q.x*.55+q.z*sign(q.x+3.)*.9+.05)-.20)*step(q.y,uB[7].w+.02));
   if(fx_==6){vec2 g=vec2(q.x+q.y*.35,q.y)/.105,f=fract(g)-.5;float c1=step(0.,f.x*f.y),fd=smoothstep(.55,-1.5,q.x+.35*h21(floor(g*2.)));k=sd*c1*step(h21(floor(g*2.)+3.),fd*1.5)*step(q.x,.35);}
   k=clamp(k,0.,1.);alb=mix(alb,ac==4?lc*.8:lc,k);met*=1.-k;}
  if(fx_==1){float bd=q.x+.95-(q.y-.5)*.8;float sd=smoothstep(.35,.6,abs(n.z)),k1=inn(abs(bd)-.17)+inn(abs(bd-.30)-.035),tp=inn(abs(az-.24)-.085)*step(.5,n.y);alb=mix(alb,uLv.rgb,clamp(k1*sd*step(q.y,.98)+tp,0.,1.));}
  if(uLv.w>.5){
   if(abs(n.z)>.45&&mt<.5){vec2 p=vec2((q.x+.02)*sign(q.z),q.y-.64);float pl=inn(rbox(p,vec2(.215,.185),.03));alb=mix(alb,vec3(.72),pl);float nu=uLv.w;int d1=int(nu/10.),d2=int(mod(nu,10.));float ink=0.;if(d1>0)ink=max(dig(d1,p+vec2(.095,0.)),dig(d2,p-vec2(.095,0.)));else ink=dig(d2,p);alb=mix(alb,vec3(.015),ink*pl);}
   if(abs(n.z)>.4&&mt<.5){float lt=tt(MWK,vec2((q.x+.02)*sign(q.z)/.98+.5,(q.y-.345)/.085),.98);alb=mix(alb,dot(uPa,vec3(.33))>.3?vec3(.02):vec3(.72),lt);}}
  float su=step(1.5,uGe.w)*step(.5,uAt.w),mud=smoothstep(mix(.48,.95,su),.12,q.y+vn(q.xz*7.+q.y*5.)*.30-su*smoothstep(-1.2,-2.1,q.x)*.18)*mix(.40,.85,su);vec3 mc=uGe.w>3.5?vec3(.36,.20,.10):uGe.w>2.5?vec3(.62,.66,.72):vec3(.13,.09,.06);alb=mix(alb,mc,mud);
  float hood=0.;if(n.y>.5&&q.x>.95){hood=ln(az-.70+(q.x-1.)*.05,.0035);hood=max(hood,ln(q.x-1.0,.004)*step(az,.72));}if(n.y>.5&&q.x<-1.5&&q.y<1.05)hood=max(ln(az-.70,.0035),ln(q.x+1.62,.004)*step(az,.7));
  float belt=uB[7].w,rx=uB[8].x,fx=uB[8].y,side=step(.42,abs(n.z));float gap=side*step(.27,q.y)*(ln(q.x-uB[7].x-smoothstep(.6,.3,q.y)*.06,.0035)+ln(q.x-uB[7].y+smoothstep(.75,.45,q.y)*.10,.0035))*step(q.y,belt);
  gap+=side*ln(q.y-.29,.004)*step(abs(q.x),.95);gap+=ln(q.y-.635,.004)*step(-rx+.02,-q.x)*step(az,.93);gap+=side*(1.-step(.0,rbox(vec2(q.x-uB[7].y-.18,q.y-belt+.155),vec2(.085,.016),.012)))*.7;alb*=1.-.94*clamp(gap+hood*step(belt,.98),0.,1.);
  if(q.y<.265){alb=vec3(.016);coat=.15;ro=.6;if(uGe.w<1.5&&D<26.){alb=vec3(.030)*mat_(5.,q,n,.13,.35);coat=.7;ro=.3;}}
  float fr=dot(q.xy-uB[0].xy,uB[0].zw),rr=dot(q.xy-uB[1].xy,uB[1].zw);float win=max(max(uB[2].x-q.y,q.y-uB[2].y),max(fr+.045,rr+.05));float gl=0.,rim=0.;
  if(q.y>uB[2].x-.045&&abs(n.z)>.45&&az>.45&&az<.82){gl=inn(win);rim=inn(win-.018);gl*=1.-ln(q.x-uB[7].z,.026);}
  float ww=uB[2].z-(q.y-uB[3].w)*uB[2].w;if(q.y>uB[3].y-.035&&n.x>.18&&q.x>uB[3].x&&az<.74){float w=max(az-ww,max(uB[3].y-q.y,q.y-uB[3].z));gl=inn(w);rim=inn(w-.02);}
  if(q.y>uB[4].x-.03&&n.x<-.13&&q.x<uB[4].w&&q.x>uB[4].z&&az<.72){float w=max(az-ww+.015,max(uB[4].x-q.y,q.y-uB[4].y));gl=inn(w);rim=inn(w-.02);}
  alb=mix(alb,vec3(.010),rim);if(gl>.5){alb=vec3(.004);ro=.06;coat=1.30;
   /* interior visto através do vidro */
   vec3 od=normalize(transpose(mat3(uM))*d),ok=refract(od,n,.86);if(dot(ok,ok)<.1)ok=od;float top=uB[2].y,lo=uB[2].x;vec3 in_=vec3(.012);float tb=9.;
   for(int i=0;i<2;i++){float X0=i==0?uB[7].z+.10:uB[7].x-.38;float tq=(X0-q.x)/ok.x;if(tq>0.&&tq<tb){vec3 h=q+ok*tq;float z=abs(h.z)-.35;float k;if(i==0){k=min(rbox(vec2(z,h.y-(top-.42)),vec2(.235,.27),.09),rbox(vec2(z,h.y-(top-.10)),vec2(.115,.075),.045));if(k<0.){tb=tq;in_=mix(vec3(.030,.030,.034),uPa*.35,smoothstep(-.035,-.045,k)*step(.5,uLv.w))*(.6+.8*smoothstep(lo-.3,top,h.y));}}
     else{k=min(h.y-(lo+.02),abs(length(vec2(h.z+.35,h.y-(lo+.03)))-.155)-.016);if(k<0.){tb=tq;in_=vec3(.020,.020,.022)*(.7+.6*smoothstep(lo-.2,lo+.05,h.y));}}}}
   if(tb>8.){float tx=ok.x>0.?(uB[3].x+.55-q.x)/ok.x:(uB[4].x*0.+uB[4].z+.55-q.x)/ok.x,tz=((ok.z>0.?.64:-.64)-q.z)/ok.z;float te=min(tx>0.?tx:9.,tz>0.?tz:9.);vec3 h=q+ok*te;if(te<9.&&h.y>lo+.03&&h.y<top-.03)in_=env(d)*.34;}
   e+=in_*mix(vec3(.80,.95,.92),vec3(.05,.055,.06),min(uGa.z,1.));if(uGa.z>1.5){coat=2.6;e+=env(reflect(d,N))*vec3(.50,.34,.10)*.55;}}
  /* faixa no para-brisa */
  if(uLv.w>.5&&q.y>uB[3].y&&n.x>.18&&q.x>uB[3].x-.12&&q.y>uB[3].z-.105&&az<ww+.05&&q.y<uB[3].z+.02){alb=vec3(.012);e=vec3(0);alb=mix(alb,vec3(.75),tt(MWK,vec2(-q.z/.80+.5,(q.y-uB[3].z+.082)/.058),.80));ro=.3;coat=.6;}
  if(q.x<rx&&n.x<-.25&&gl<.5){vec2 z=vec2(az-uB[5].x,q.y-uB[5].y);float b=rbox(z,uB[5].zw,min(.022,uB[5].w*.7)),k=inn(b);if(k>0.){float ring=smoothstep(.012,.004,abs(b+min(.022,uB[5].w*.5)));float pat=.65+.35*sin(z.x*420.)*sin(z.y*420.);alb=mix(alb,vec3(.10,.004,.003),k);e+=vec3(1.,.045,.02)*k*(ring*(2.6+uBr*9.)+.28+uBr*2.4*pat);ro=.15;}
   if(uB[8].w>0.)alb=mix(alb,vec3(.015),inn(rbox(vec2(q.z,q.y-uB[5].y),vec2(uB[8].w,.066),.01)));float pl=inn(rbox(vec2(q.z,q.y-uB[8].z),vec2(.20,.052),.008));alb=mix(alb,vec3(.64,.64,.61),pl);float pz=smoothstep(.166,.162,-q.z);alb=mix(alb,vec3(.02,.06,.30),pl*(1.-pz));alb=mix(alb,vec3(.02),pl*pz*tt(MPL+vec4(0.,726.,0.,726.)*uGb,vec2((q.z+.155)/.335,(q.y-uB[8].z+.034)/.068),.335));coat*=1.-pl*.7;
   /* letreiro WK GAMES, nome e emblema */
   float ty=uB[5].x-uB[5].z>.27?uB[5].y:uB[5].y-max(uB[5].w,.03)-.050,wd=uB[5].x-uB[5].z>.27?min((uB[5].x-uB[5].z)*1.62,uB[8].w>0.?uB[8].w*1.72:9.):.62,hh=wd*.072;float me=tt(MWK,vec2(q.z/wd+.5,(q.y-ty)/(hh*2.)+.5),wd);
   float ny=min(uB[8].z+.075,ty-.055);me=max(me,tt(vec4(8.,260.+uNo*64.,376.,316.+uNo*64.),vec2((q.z-.40)/.25,(q.y-ny+.019)/.038),.25));bool cl=dot(uPa,vec3(.33))>.42&&uB[8].w<.05;alb=mix(alb,cl?vec3(.02):vec3(.62,.63,.65),me);if(me>.4&&!cl){f0=.6;ro=.2;}
   if(q.y<.375){alb=vec3(.016);coat=.2;ro=.55;if(length(vec2(q.z-.52,q.y-.30))<.045){alb=vec3(.35);f0=.6;}}}
  if(q.x>fx&&n.x>.12&&az<.09){vec2 k=vec2(-q.z,q.y-uB[6].y-.035);float em=step(length(k),.043);alb=mix(alb,vec3(.03),em);float me=tt(MEM,k/.086+.5,.086);alb=mix(alb,vec3(.7),me);if(me>.4){f0=.6;ro=.2;}}
  if(q.x>fx&&n.x>.12){vec2 z=vec2(az-uB[6].x,q.y-uB[6].y);float k=inn(rbox(z,uB[6].zw,min(.02,uB[6].w*.7)));vec3 od=normalize(transpose(mat3(uM))*d);vec2 zp=z+od.zy*vec2(sign(q.z),1.)*.07/max(.35,-od.x);float pr=length(vec2(abs(zp.x)-uB[6].z*.45,zp.y*1.05)),R0=min(.046,uB[6].w*.86);alb=mix(alb,vec3(.03)+vec3(.35)*smoothstep(.004,.0,abs(pr-R0)),k);e+=(uGa.w<.5?vec3(1.,.95,.88):uGa.w<1.5?vec3(1.,.62,.05):vec3(.45,.70,1.30))*k*(9.*smoothstep(R0*.75,R0*.35,pr)+.05+2.2*smoothstep(.007,.003,abs(z.y-uB[6].w+.012)));if(k>.5){ro=.08;coat=1.3;}if(q.y<.44&&az<.80&&q.y>.23&&n.x>.25){vec2 k=vec2(q.z,q.y)*34.;k.x+=.5*mod(floor(k.y),2.);vec2 f2=abs(fract(k)-.5);alb=vec3(mix(.004,.045,smoothstep(.30,.42,max(f2.x,f2.y))));coat=.15;ro=.5;}}
  if(mt>.5){e=vec3(0);coat=.3;ro=.5;f0=.04;alb=mix(vec3(.016,.016,.018),mc,mud*.7);if(mt<1.5&&uGe.w<1.5&&D<26.){alb=vec3(.032)*mat_(5.,q,n,.13,.35);coat=.7;ro=.3;}if(mt>1.5&&mt<2.5){alb=vec3(.30,.29,.28);f0=.6;ro=.25;coat=.6;if(n.x<-.5)alb=vec3(.02);}if(mt>2.5){alb=vec3(.05);if(n.x>.5){e=vec3(1.,.90,.70)*4.;}}}
  float sh=uClip>.5?1.:shadow(9);c=sun(sh)*mix(.55,1.,ao)+alb*amb(N)*ao;vec3 r=reflect(d,N);float F=.04+.96*pow(1.-max(dot(N,Vw),0.),5.);c+=env(r)*(F+.018)*coat*mix(.2,1.,ao);if(met>.5&&mt<.5&&abs(coat-co0)<.001)c+=env(r)*(uPa*.85+.10)*mix(.35,1.,ao)*.9;
  c+=SC*sh*min(ggx(max(dot(N,normalize(SUN+Vw)),0.),.012)*F*.25,14.)*coat;o=vec4(fog(c+e,d,D),1);return;}
#endif

 float sh=uClip>.5?1.:shadow(5);c=sun(sh)+alb*amb(N)*ao+e;if(uK==1&&uGe.z>.5)c+=SC*vec3(.018,.032,.055)*(1.-max(dot(N,SUN),0.))*mix(.6,1.,sh);if(f0>.1)c+=env(reflect(d,N))*f0*.45*ao;o=vec4(fog(c,d,D),1);}`;
const VFULL=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const SKYF=COMMON+SKYT+`in vec2 u;out vec4 o;uniform vec3 uX,uY,uF;void main(){vec2 q=u*2.-1.;o=vec4(sky(normalize(uF+uX*q.x+uY*q.y)),1);}`;
const DEPF=`#version 300 es
precision mediump float;in vec2 vU;uniform sampler2D uTx;uniform float uCut;out vec4 o;void main(){if(uCut>0.&&texture(uTx,vU).a<uCut||uCut==0.&&abs(vU.x-17.)<.4)discard;o=vec4(0);}`;
/* foto de cada árvore, usada nas que estão longe */
const IMPF=`#version 300 es
precision highp float;in vec2 vU;in vec3 vO;uniform sampler2D uTx;uniform float uCut;out vec4 o;void main(){vec4 t=texture(uTx,vU);if(uCut>0.&&t.a<uCut)discard;float a=clamp(.45+(abs(vO.x)+abs(vO.z))*.22,.45,1.);o=vec4(t.rgb*mix(1.,a,step(.01,uCut)),1.);}`;
/* fumaça dos pneus e pétalas */
const PUFV=COMMON+`layout(location=0)in vec4 a;layout(location=1)in vec4 c;uniform mat4 uVP;uniform vec3 uX,uY,uPc,uPt;out vec2 q;out vec4 k;
void main(){vec2 v=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;float r=c.y;if(c.x<-1.5){k=vec4(vec3(9.,4.2,1.1)*c.z,-1.);q=v;}else if(c.x<0.){k=vec4(uPt*c.z,-1.);q=v;v*=vec2(1.,.35+.65*abs(sin(r)));v=vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r));}else{q=vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r))*.5+.5;k=vec4(uPc,c.x);}
 gl_Position=uVP*vec4(a.xyz+(uX*v.x+uY*v.y)*a.w,1);}`;
const PUFF=`#version 300 es
precision mediump float;in vec2 q;in vec4 k;out vec4 o;uniform sampler2D uTx;void main(){if(k.a<0.){float a=smoothstep(1.,.75,dot(q,q));o=vec4(k.rgb*a,a);return;}float a=texture(uTx,q).r*k.a;o=vec4(k.rgb*a,a);}`;
const DOWN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uP;uniform float uTh;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(textureLod(uA,u+uP*(vec2(i%2,i/2)*2.-1.),0.).rgb,20.);c*=.25;if(uTh>0.)c*=smoothstep(uTh,uTh*3.,max(c.r,max(c.g,c.b)));o=vec4(c,1);}`;
const UP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uP;void main(){vec3 c=vec3(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=textureLod(uA,u+uP*vec2(i,j),0.).rgb*float((2-abs(i))*(2-abs(j)));o=vec4(c/16.,1);}`;
/* oclusão de contato (a) e luz do sol no ar, cortada pelas sombras (rgb) */
const FXF=COMMON+`in vec2 u;out vec4 o;uniform highp sampler2D uD;uniform sampler2DShadow uSh;uniform mat4 uS;uniform vec3 uX,uY,uF;uniform vec2 uZ;uniform float uPj,uAr;
float zv(vec2 p){return uZ.y/(textureLod(uD,p,0.).r*2.-1.+uZ.x);}
vec3 pos(vec2 p,float z){vec2 q=p*2.-1.;return (uF+uX*q.x+uY*q.y)*z;}
void main(){vec2 R=vec2(textureSize(uD,0));float z=zv(u);vec3 P=pos(u,z);vec2 g=floor(mod(gl_FragCoord.xy,4.));float di=(mod(g.x*2.+mod(g.y,2.)*3.+floor(g.y*.5),4.)*4.+mod(g.y*2.+floor(g.x*.5)*3.,4.)+.5)/16.;
 float ao=1.;if(z<70.){vec2 e=1.5/R;float zr=zv(u+vec2(e.x,0.)),zl=zv(u-vec2(e.x,0.)),zu=zv(u+vec2(0.,e.y)),zd=zv(u-vec2(0.,e.y));vec3 dx=abs(zr-z)<abs(z-zl)?pos(u+vec2(e.x,0.),zr)-P:P-pos(u-vec2(e.x,0.),zl),dy=abs(zu-z)<abs(z-zd)?pos(u+vec2(0.,e.y),zu)-P:P-pos(u-vec2(0.,e.y),zd);vec3 n=normalize(cross(dx,dy));
  float rad=.62,pr=min(rad*uPj/z,70.)*2.;float s=0.;vec2 c=vec2(cos(di*6.283),sin(di*6.283));for(int i=0;i<9;i++){vec2 p=u+c*pr*sqrt((float(i)+.4)/9.)/R;vec3 v=pos(p,zv(p))-P;float l=dot(v,v);s+=max(dot(v,n)-.012-z*.0022,0.)/(l+.03)*smoothstep(rad*rad*2.2,0.,l);c=mat2(-.737,.675,-.675,-.737)*c;}ao=mix(clamp(1.-s*.115,.25,1.),1.,smoothstep(35.,70.,z));}
 vec3 d=normalize(P);float D=min(length(P),58.),st=D/11.,sum=0.;for(int i=0;i<11;i++){float t=(float(i)+di)*st;vec3 w=uEye+d*t;vec3 h=(uS*vec4(w,1.)).xyz*.5+.5;float e=max(abs(h.x-.5),abs(h.y-.5))*2.;float l=e<1.?texture(uSh,vec3(h.xy,h.z-.0008)):.75;l=mix(l,.75,smoothstep(.8,1.,e));sum+=l*(.55+.9*vn(w.xz*.10+vec2(uT*.12,w.y*.3)));}
 float mu=max(dot(d,SUN),0.),ph=.16+.85*pow(mu,4.);sum=max(sum-11.*.42,-11.*.18);o=vec4(SC*sum*st*ph*(uAt.x*.6+.0009)*.62*uAr,ao);}`;
const POST=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA,uB,uC;uniform highp sampler2D uD;uniform float uT,uS,uE,uFx,uCy;uniform vec2 uR,uZ;uniform vec3 uSun,uX,uY,uF,uEye;uniform mat4 uPV;uniform vec4 uCar,uRv[8],uDf;uniform float uFl,uVi;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float zv(vec2 p){return uZ.y/(textureLod(uD,p,0.).r*2.-1.+uZ.x);}
void main(){vec2 v=u-.5;vec3 c=vec3(0);
 if(uFx>.5){ /* borrão pelo movimento real de cada ponto; o carro do jogador fica nítido */
  float z=zv(u);vec2 q=u*2.-1.;vec3 w=uEye+(uF+uX*q.x+uY*q.y)*z;vec4 p=uPV*vec4(w,1.);vec2 vel=(u-(p.xy/p.w*.5+.5))*.55;vec2 k=w.xz-uCar.xy;vec3 l=vec3(dot(k,uCar.zw),dot(k,vec2(-uCar.w,uCar.z)),w.y-uCy);bool me=abs(l.x)<2.7&&abs(l.y)<1.15&&l.z>.06&&l.z<2.;
  if(!me&&z<130.)for(int i=0;i<8;i++){vec2 r=w.xz-uRv[i].xy;if(dot(r,r)<7.8){float a=cos(uRv[i].z),b=sin(uRv[i].z);vec3 g=vec3(r.x*a+r.y*b,-r.x*b+r.y*a,w.y-uRv[i].w);if(abs(g.x)<2.7&&abs(g.y)<1.2&&g.z>.08&&g.z<2.){me=true;break;}}}
  float m=length(vel);vel*=min(1.,uDf.w/max(m,1e-5));if(me)vel*=0.;
  /* desfoque: círculo de confusão cresce com a lente, a abertura e a distância do foco */
  float coc=0.;if(uDf.x>0.&&!me){float dz=max(abs(z-uDf.y)-2.2,0.);coc=min(uDf.x*uDf.x*dz/max(z,.5)*uFl*.00095*(6./max(uDf.y,3.))*1.6,.036);}
  if((me||m<.0006)&&coc<.0004)c=textureLod(uA,u,0.).rgb;else{float W=0.,n=uDf.z,ra=h(u*uR)*step(8.,n);for(float i=0.;i<n;i++){float a=i*2.39996+ra*6.283,rr=sqrt((i+.5)/n);vec2 t=u+vel*(fract(i*.61803+.5/n+ra)-.5)*1.+vec2(cos(a),sin(a)*uR.x/uR.y)*rr*coc;float zt=zv(t),g=n>8.?(abs(zt-uDf.y)<2.3&&abs(z-uDf.y)>2.3?.0008:1.):smoothstep(3.,1.2,z-zt)+.0005;vec3 s=min(textureLod(uA,t,0.).rgb,14.);if(coc>0.)g*=1.+.5*dot(s,vec3(.2));c+=s*g;W+=g;}c/=W;}
  vec2 e=1./vec2(textureSize(uC,0));vec4 f=.25*(textureLod(uC,u+e*vec2(-1.,-1.),0.)+textureLod(uC,u+e*vec2(1.,-1.),0.)+textureLod(uC,u+e*vec2(-1.,1.),0.)+textureLod(uC,u+e*vec2(1.,1.),0.));c=max(c*mix(1.,f.a,.85)+f.rgb,c*.55);}
 else{float w=uS*dot(v,v);for(int i=0;i<5;i++)c+=textureLod(uA,.5+v*(1.-w*float(i)*.018),0.).rgb;c*=.2;}
 if(uVi>.5){vec2 x=1./uR;vec3 m=textureLod(uA,u,0.).rgb,a=textureLod(uA,u+vec2(x.x,0.),0.).rgb,b=textureLod(uA,u-vec2(x.x,0.),0.).rgb,d=textureLod(uA,u+vec2(0.,x.y),0.).rgb,f=textureLod(uA,u-vec2(0.,x.y),0.).rgb,k=vec3(.3,.6,.1);float M=dot(m,k)+.02,A=dot(a+b+d+f,k)*.25+.02;c*=clamp(1.+(M-A)/(M+A)*1.5,.72,1.35);}
 c+=textureLod(uB,u,0.).rgb*.036;
 if(uSun.z>0.){vec3 g=vec3(0);float j=h(u*uR);for(int i=0;i<16;i++)g+=min(textureLod(uB,mix(u,uSun.xy,(float(i)+j*.6)/16.*.75),0.).rgb,9.);c+=g/16.*uSun.z*.045*vec3(1.,.8,.55)*(1.-.45*uFx);}
 c*=uE*(1.-dot(v,v)*.62);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c*1.02-.006,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.34);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.08+.24*uVi);c=mix(c,clamp(c*c*(3.-2.*c),0.,1.),.16*uVi);c=mix(c*vec3(.94,1.,1.06),c*vec3(1.035,1.,.94),smoothstep(.2,.8,l));c+=(h(u*uR+fract(uT)*91.)-.5)*.020;o=vec4(c,1);}`;

/* chuva */
const RAINV=COMMON+`uniform mat4 uVP;uniform vec3 uV;out float vA;out vec2 q;out vec3 vC;
void main(){float i=float(gl_InstanceID);vec3 h=fract(sin(i*vec3(12.9898,78.233,37.719)+vec3(1.,2.,3.))*vec3(4375.85,2467.31,3571.93));vec3 B=vec3(22.,11.,22.),v=vec3(1.2,-10.5-h.x*2.,.6);vec3 p=mod(h*B*7.+v*uT-uEye+B*.5,B)-B*.5+uEye;
 vec3 s=normalize(v-uV*.35);float L=.22+.30*h.y;vec2 k=vec2(gl_VertexID%2,gl_VertexID/2);q=k;float D=distance(p,uEye);vec3 r=normalize(cross(s,p-uEye)),w=p+s*L*k.y+r*(k.x-.5)*(.0035+D*.0008);vC=vec3(.95,1.02,1.08);vA=smoothstep(.5,2.,D)*smoothstep(11.,7.,D);gl_Position=uVP*vec4(w,1);}`;
const RAINF=`#version 300 es
precision mediump float;in float vA;in vec2 q;in vec3 vC;out vec4 o;void main(){float a=vA*q.y*(1.-q.y)*4.*(1.-abs(q.x*2.-1.))*.42;o=vec4(vC*a,a*.4);}`;
