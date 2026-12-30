/* WK Skate: luz, materiais, cabeça-aos-pés do skatista e acabamento de cinema (WebGL 2 puro) */
const touch=matchMedia('(pointer:coarse)').matches,HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')),AN=gl.getExtension('EXT_texture_filter_anisotropic');
const CAB=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;precision mediump sampler2DArray;
uniform vec3 uEye,uSun,uSC,uAmb,uHz,uMi,uTo;uniform float uFog,uNt,uT;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,s=.5;for(int i=0;i<5;i++){a+=s*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;s*=.5;}return a;}
vec3 hz(vec3 d){float s=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),0.);return uHz*(1.+(1.-uNt)*.75*pow(s,3.));}
vec3 ceu(vec3 d){float e=max(d.y,0.);vec3 c=mix(hz(d),uMi,smoothstep(0.,.26,e));c=mix(c,uTo,smoothstep(.18,.85,e));float mu=max(dot(d,uSun),0.);return c+uSC*(pow(mu,9.)*.030+pow(mu,90.)*.07);}
vec3 nevoa(vec3 c,vec3 v,float D){float f=1.-exp(-D*uFog),mu=max(dot(-v,uSun),0.);return mix(c,hz(-v)*.92+uSC*.05*pow(mu,5.),f);}
`;
const SAI='out vec3 vP,vN,vC,vS,vO;out vec2 vU;flat out float vM;';
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;layout(location=4)in vec2 u;
uniform mat4 uVP,uM,uS;uniform float uT;uniform vec4 uCor;${SAI}
void main(){vec3 q=p;if(m>=14.&&m<17.&&uCor.a==0.)q+=vec3(sin(uT*1.6+p.x*.7+p.y),sin(uT*2.1+p.z)*.4,cos(uT*1.3+p.z*.6))*.045;vO=p;vec4 w=uM*vec4(q,1);mat3 b=mat3(uM);vP=w.xyz;vN=b*(n/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2])));vC=mix(c,uCor.rgb*c,step(.5,uCor.a));vU=u;vM=m;vS=(uS*vec4(w.xyz+normalize(vN)*.03,1)).xyz*.5+.5;gl_Position=uVP*w;}`;
/* corpo: cada ponto segue até quatro ossos */
const VSC=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in float m;layout(location=3)in vec4 b;layout(location=4)in vec4 w;
uniform mat4 uVP,uS,uB[15];uniform vec3 uCa,uCb;${SAI}
void main(){vec3 o=p/16000.;mat4 M=uB[int(b.x)]*w.x+uB[int(b.y)]*w.y+uB[int(b.z)]*w.z+uB[int(b.w)]*w.w;vec4 q=M*vec4(o,1);vP=q.xyz;vN=mat3(M)*n.xyz;vO=o;vU=vec2(n.w,b.x);vM=20.+m;vC=m<.5?uCa:m<3.5&&m>2.5?uCb:vec3(1.);vS=(uS*vec4(q.xyz+normalize(vN)*.02,1)).xyz*.5+.5;gl_Position=uVP*q;}`;
const FS=CAB+`in vec3 vP,vN,vC,vS,vO;in vec2 vU;flat in float vM;out vec4 o;uniform sampler2DShadow uSh;uniform sampler2D uLt,uAs,uGr,uFo,uFl;uniform sampler2DArray uMt;uniform vec3 uL[6];
vec3 N,V,A;float ro,f0,D;
float sombra(int n){float e=max(abs(vS.x-.5),abs(vS.y-.5))*2.;if(e>1.||vS.z>1.)return .8;float a=0.;vec2 c=vec2(1.,0.);for(int i=0;i<n;i++){float k=sqrt((float(i)+.5)/float(n))*2.;a+=texture(uSh,vec3(vS.xy+c*k/2048.,vS.z-.0010));c=mat2(-.737,.675,-.675,-.737)*c;}return mix(a/float(n),.8,smoothstep(.8,1.,e));}
/* textura por camada, projetada na parede ou no chão; devolve o tom e inclina a normal */
float mat_(float m,vec3 q,vec3 n,float t,float k){vec3 a=abs(n);vec3 T=a.y>.8?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x)+1e-5),B=normalize(cross(T,n));vec2 v=vec2(dot(q,T),a.y>.8?q.z:-dot(q,B)*sign(B.y+1e-6))/t;vec3 s=texture(uMt,vec3(v,m)).rgb;N=normalize(N+(T*(s.g-.5)+B*(s.b-.5))*k);return s.r*2.;}
float ggx(float h,float a){float k=h*h*(a*a-1.)+1.;return a*a/(3.1416*k*k);}
vec3 amb(vec3 n){return uAmb*mix(vec3(.60,.50,.42),vec3(1.06,1.04,1.10),n.y*.5+.5)+uSC*.030*max(dot(n,normalize(vec3(uSun.x,.2,uSun.z))),0.)*(1.-uNt);}
vec3 env(vec3 r){vec3 s=ceu(normalize(vec3(r.x,abs(r.y)+.02,r.z)));float a=atan(r.z,r.x),t=.16+.22*vn(vec2(a*5.,1.))+.10*vn(vec2(a*19.,3.));return mix(vec3(.10,.085,.075)*(uAmb*2.+.1),s,smoothstep(t-.04,t+.04,abs(r.y)));}
void main(){const int m=MAT;V=uEye-vP;D=length(V);V/=D;N=normalize(vN);vec3 n0=N;if(dot(N,V)<0.&&m>=14&&m<17)N=-N;n0=N;A=vC;ro=.8;f0=.04;float ao=1.,tr=0.,cl=0.;vec3 e=vec3(0.);
 if(m==0){A*=.9+.2*vn(vO.xz*7.+vO.y*5.);}
 else if(m==1){vec3 t=texture(uAs,vP.xz*.40).rgb,t2=texture(uAs,vP.zx*.105+.4).rgb;float b=fbm(vP.xz*.16);A=vec3(1.,.985,.96)*max(.055+.050*b+.060*(t.r-.4)+.035*(t2.r-.5),.012);float pt=step(.80,h2(floor(vec2(vU.y/8.,vU.x/2.6+4.))));A*=mix(1.,.68,pt);float cr=abs(fbm(vP.xz*.55+7.)-.5);A*=mix(.45,1.,smoothstep(0.,.0045+fwidth(cr)*1.1,cr)+smoothstep(.5,.35,b));
  float px=fwidth(vU.x)+.002,w=smoothstep(.18,.50,t.r*.62+t2.r*.55),aw=abs(vU.x);if(aw<5.02){float f=smoothstep(.075+px,.075,aw)*step(.45,fract(vU.y/7.));A=mix(A,vec3(.62,.34,.04)*(.65+.45*t.r),f*w*.92);f=smoothstep(.05+px,.05,abs(aw-3.05))*step(.2,fract(vU.y/2.6));A=mix(A,vec3(.60,.58,.54)*(.65+.45*t.r),f*w*.8);float sj=smoothstep(4.35,5.,aw);A=mix(A,vec3(.10,.085,.065)*(.5+t.r),sj*.65);}
  N=normalize(N+vec3(t.g-.5,0.,t.b-.5)*1.25/(1.+D*.035));ro=mix(.62,.50,b);f0=.04;cl=.16;}
 else if(m==2){vec2 w=vU;float z=sin(w.y*2.1+sin(w.x*2.4)*.9)*.5+.5,k=smoothstep(.47,.53,z);vec3 s=texture(uMt,vec3(w*1.9,6.)).rgb;A=mix(vec3(.50,.48,.43),vec3(.045,.045,.05),k)*(.30+.85*s.r*2.*.8);A*=.72+.45*fbm(vP.xz*.35);N=normalize(N+vec3(s.g-.5,0.,s.b-.5)*1.3/(1.+D*.08));ro=.6;}
 else if(m==3){float t=mat_(3.,vP,n0,4.2,1.);float p=smoothstep(.67,.74,fbm(vec2(dot(vP.xz,vec2(.7,.7)),vP.y*1.3)*.55+3.)+.14*smoothstep(1.2,0.,vO.y*0.+fract(vP.y*.0)));A*=.45+.55*t;A=mix(A,vec3(.42,.17,.09)*mat_(1.,vP,n0,1.5,1.4*p),p*step(abs(n0.y),.5));A*=.80+.32*fbm(vP.xz*.4+vP.y*.5);ro=.85;}
 else if(m==4){vec3 r=reflect(-V,N);float f=.07+.85*pow(1.-max(dot(N,V),0.),5.);float l=step(.45,h2(floor(vU*.37)+3.));A=vec3(.02,.025,.03);cl=1.;f0=f;ro=.12;if(uNt>.5&&vC.r>.05)e=vec3(1.5,.80,.30)*l*.9;}
 else if(m==5){float t=vn(vP.xz*3.+vP.y*4.);A*=.9+.15*t;ro=.24;cl=1.;}
 else if(m==7){vec3 g=texture(uGr,vP.xz*.24).rgb,g2=texture(uGr,vP.zx*.061+.3).rgb;A=g*g*(.5+g2.g*1.9)*1.1;A=mix(A,vC*vC*2.2*(.45+1.4*g.g),.60);A=mix(A,vec3(.30,.20,.12)*(.4+1.2*g.r),smoothstep(.52,.72,fbm(vP.xz*.09+4.))*.8);A*=.7+.6*fbm(vP.xz*.05);N=normalize(N+vec3(g.r-g2.g,0.,g.b-g2.r)*.6);ro=.9;}
 else if(m==8){e=vC*mix(.6,7.,uNt);}
 else if(m==9){vec3 s=texture(uMt,vec3(vU.x*.42,vU.y*.42,2.)).rgb;A*=.25+.85*s.r*2.;N=normalize(N+vec3(s.g-.5,0.,s.b-.5)*1.1);ro=.7;}
 else if(m==11){A=pow(texture(uLt,vU).rgb,vec3(2.2));A*=.75+.35*fbm(vP.xz*.8+vP.y);e=A*.9*uNt;ro=.35;cl=.25;}
 else if(m==12){vec2 q=vec2(vO.x/.206+.5,vO.z/.62+.5);float k=texture(uLt,vec2(q.y,mix(.4922,.3828,q.x))).b;A=mix(vC,vec3(.92),step(0.,q.y)*step(q.y,1.)*smoothstep(.5,.75,k));A*=.75+.4*vn(vO.xz*vec2(160.,14.));ro=.35;cl=.3;}
 else if(m==14){float s=abs(vU.y-.5)*2.,c=fract(vU.x*34.+s*2.6);
#if MAT==14
 if(s>.10&&abs(c-.5)>.40-.30*s*s&&D<60.)discard;
#endif
A*=(.55+.6*vn(vec2(vU.x*34.,s*2.)))*mix(1.,.8,s);tr=.5;ro=.45;cl=.12;}
 else if(m==15||m==16){vec4 t=m==15?texture(uFo,vU):texture(uFl,vU);float a=clamp((t.a-.42)/max(fwidth(t.a),.02)+.5,0.,1.);
#if MAT==15||MAT==16
 if(a<.5)discard;
#endif
A=t.rgb*t.rgb*vC*2.4;tr=.6;ro=.6;ao=.75+.25*h2(floor(vU*3.));}
 else if(m>=20){ao=vU.x;vec3 q=vO;ro=.9;
  if(m==20){float s=texture(uMt,vec3(q.zy*7.+q.x*5.,7.)).r*2.,rib=q.y<.915?1.:0.;A*=(.72+.30*s)*(.92+.12*vn(q.zy*26.+q.x*18.));A*=1.-.22*rib*step(.5,fract(atan(q.z,q.x)*34.));vec2 l=vec2((q.x<0.?q.z:-q.z)/.27+.5,(q.y-1.275)/.052+.5);if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.){float k=texture(uLt,vec2(l.x,mix(.4922,.3828,l.y))).b,w=dot(vC,vec3(.33));if(q.x<-.02)A=mix(A,vec3(w>.45?.03:.85),smoothstep(.5,.75,k)*.95);}tr=.15;}
  else if(m==21){float w=sin((q.y*1.+q.z*.9+q.x*.9)*1500.)*.5+.5,fd=exp(-D*.35);A=vec3(.055,.085,.16)*(.80+.35*w*fd)*(.78+.45*vn(q.xy*30.+q.z*22.));A=mix(A,vec3(.17,.22,.32),smoothstep(.03,.10,q.x)*smoothstep(.35,.62,q.y)*smoothstep(.92,.75,q.y)*.55);A*=1.-.35*smoothstep(.004,.0015,abs(abs(q.z)-.185));}
  else if(m==22){A=vec3(.46,.245,.155);if(vU.y<2.5){float ax=abs(q.x);float b=smoothstep(.007,.0035,abs(q.y-.0315-.10*(ax-.032)*step(ax,.032)*0.)+max(0.,abs(ax-.034)-.014)*.6);A=mix(A,vec3(.05,.03,.02),b*.8*step(.05,q.z));A=mix(A,vec3(.42,.15,.12),smoothstep(.014,.004,abs(q.y+.059))*smoothstep(.028,.012,ax)*step(.05,q.z)*.45);A=mix(A,vec3(.20,.13,.10),smoothstep(-.030,-.075,q.y)*smoothstep(-.02,.05,q.z)*smoothstep(-.135,-.10,q.y)*.42*(.7+.6*vn(q.xy*900.)));}A*=.90+.2*vn(q.xy*140.+q.z*90.);ro=.48;tr=.25;}
  else if(m==23){float s=texture(uMt,vec3(q.xy*11.+q.z*6.,7.)).r*2.;A*=.72+.32*s;ro=.8;}
  else if(m==24){A=vec3(.022,.014,.010)*(.6+.9*vn(vec2(q.x*520.,q.y*40.+q.z*30.)));ro=.4;}
  else if(m==25){A=vec3(.035,.036,.042)*(.75+.5*vn(q.xz*300.+q.y*200.));if(abs(q.x)>.030&&q.z<.05&&q.z>-.07&&abs(q.y-.045-.10*(q.z+.05))<.006)A=vec3(.75);}
  else if(m==26){A=vec3(.72,.70,.65)*(.75+.3*vn(q.xz*60.+q.y*50.));if(abs(q.y-.022)<.0022)A=vec3(.45,.04,.02);ro=.6;}
  else if(m==27){vec2 c=q.xy-vec2(sign(q.x)*.0335,.0105);float r=length(c);A=mix(vec3(.34,.31,.29),vec3(.05,.026,.013),smoothstep(.0080,.0070,r));A=mix(A,vec3(.004),smoothstep(.0038,.0030,r));ro=.1;cl=.6;}
  else if(m==29)A=vec3(.75);}
 float nl0=dot(N,uSun),nl=max(nl0,0.),sh=nl0>-.35?sombra(m>=20?9:7):0.;
 if(m==10){vec2 q=vP.xz*.35;float t=uT*.6;vec3 n=normalize(vec3((vn(q+t)-.5)*.35+(vn(q*3.7-t*1.6)-.5)*.14,1.,(vn(q.yx*1.3-t)-.5)*.35+(vn(q.yx*4.1+t)-.5)*.14));n=normalize(mix(vec3(0,1,0),n,.20+.80*exp(-D*.002)));vec3 r=reflect(-V,n);r.y=abs(r.y)+.02;float f=.03+.97*pow(1.-max(dot(n,V),0.),5.);vec3 c=mix(vC*(uAmb+uSC*.12),ceu(normalize(r)),clamp(f,0.,.92));c+=uSC*ggx(max(dot(n,normalize(uSun+V)),0.),.10)*f*.10;float D2=D*.42;o=vec4(nevoa(c,V,D2),1);return;}
 vec3 h=normalize(uSun+V);float a=ro*ro,F=f0+(1.-f0)*pow(1.-max(dot(V,h),0.),5.),k=a*.5+.02,vis=.25/((nl*(1.-k)+k)*(max(dot(N,V),0.)*(1.-k)+k)),df=tr>0.?max((nl0+tr)/(1.+tr),0.):nl;
 vec3 c=A*amb(N)*ao+uSC*sh*(A*.318*df*mix(1.,ao,.5)+min(ggx(max(dot(N,h),0.),a)*vis*F,18.)*nl);
 if(tr>.4)c+=A*vec3(1.3,1.25,.45)*uSC*sh*.10*pow(max(dot(-V,uSun),0.),3.);if(m==22)c+=vec3(.30,.05,.02)*A*uSC*sh*.10*smoothstep(-.3,.1,nl0)*smoothstep(.45,.1,nl0);
 if(cl>0.){float f=.04+.96*pow(1.-max(dot(n0,V),0.),5.);c+=env(reflect(-V,mix(n0,N,.25)))*(m==4?f0*1.4+.10:f)*cl*(m==1?.55*max(sh,.35):1.);}
 if(m>=20)c+=(uHz*.5+uMi*.5)*A*pow(1.-max(dot(N,V),0.),3.)*.8*ao;
 if(uNt>.5)for(int i=0;i<6;i++){vec3 q=uL[i]-vP;float d2=dot(q,q);vec3 l=q*inversesqrt(d2);float w=max(dot(N,l),0.)*.85+.15*max(tr,.3),cn=smoothstep(.10,.75,l.y);vec3 hh=normalize(l+V);c+=vec3(1.,.60,.26)*cn*170./(d2+14.)*(A*.318*w*1.6+ggx(max(dot(N,hh),0.),max(a,.05))*.045*w);}
 c+=e;o=vec4(nevoa(c,V,D),1);}`;
const CVS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,1,1);}`;
const CFS=CAB+`in vec2 u;out vec4 o;uniform vec3 uX,uY,uF;void main(){vec2 k0=u*2.-1.;vec3 d=normalize(uX*k0.x+uY*k0.y+uF);vec3 c=ceu(d);float e=d.y,mu=max(dot(d,uSun),0.);
 if(e>.01){vec2 q=d.xz/(e+.16);float w=fbm(q*2.)*.8,k=fbm(q*vec2(1.1,2.1)+uT*.004+w),k2=fbm((q+normalize(uSun.xz)*.10)*vec2(1.1,2.1)+uT*.004+w);float a=smoothstep(.46,.80,k)*smoothstep(.02,.22,e);vec3 lz=mix(uMi*.75,uHz*1.05+uSC*.13,clamp(.55+(k-k2)*3.2+.35*pow(mu,4.),0.,1.));c=mix(c,lz,a*(uNt>.5?.30:.85));}
 if(uNt<.5)c+=uSC*pow(mu,2200.)*14.;else{float r=length(cross(d,uSun)),l=dot(d,uSun)>0.?smoothstep(.034,.032,r):0.;c=mix(c,vec3(1.9,1.85,1.6)*(.7+.4*fbm(d.xy*42.)),l);c+=vec3(.10,.12,.2)*pow(mu,60.);vec2 s=vec2(atan(d.z,d.x)*90.,d.y*110.);float z=h2(floor(s));c+=.8*step(.985,z)*smoothstep(.20,.04,length(fract(s)-.5))*smoothstep(.05,.3,e)*(.5+.5*sin(uT*2.+z*900.));}
 float t=atan(d.z,d.x);for(int i=0;i<2;i++){float f=float(i),mt=(i==0?.045:.012)+(i==0?.10:.055)*vn(vec2(t*(3.+f*4.)+2.+f*7.,1.))+.035*vn(vec2(t*(11.+f*9.),4.+f))+.010*vn(vec2(t*43.,7.+f));mt*=smoothstep(-.2,.5,sin(t*1.+.6+f*.3));c=mix(c,mix(hz(d)*.85,uMi*.38+vec3(.01,.02,.02),i==0?.35:.62),smoothstep(.0022,-.0022,e-mt)*step(-.02,e));}o=vec4(c,1);}`;
/* oclusão de contato e luz no ar, em meia resolução */
const FXF=CAB+`in vec2 u;out vec4 o;uniform highp sampler2D uD;uniform sampler2DShadow uSh;uniform mat4 uS;uniform vec3 uX,uY,uF;uniform vec2 uZ;uniform float uPj;
float zv(vec2 p){return uZ.y/(textureLod(uD,p,0.).r*2.-1.+uZ.x);}vec3 pos(vec2 p,float z){vec2 q=p*2.-1.;return (uF+uX*q.x+uY*q.y)*z;}
void main(){vec2 R=vec2(textureSize(uD,0));float z=zv(u);vec3 P=pos(u,z);vec2 g=floor(mod(gl_FragCoord.xy,4.));float di=(mod(g.x*2.+mod(g.y,2.)*3.+floor(g.y*.5),4.)*4.+mod(g.y*2.+floor(g.x*.5)*3.,4.)+.5)/16.;
 float ao=1.;if(z<70.){vec2 e=1.5/R;float zr=zv(u+vec2(e.x,0.)),zl=zv(u-vec2(e.x,0.)),zu=zv(u+vec2(0.,e.y)),zd=zv(u-vec2(0.,e.y));vec3 dx=abs(zr-z)<abs(z-zl)?pos(u+vec2(e.x,0.),zr)-P:P-pos(u-vec2(e.x,0.),zl),dy=abs(zu-z)<abs(z-zd)?pos(u+vec2(0.,e.y),zu)-P:P-pos(u-vec2(0.,e.y),zd);vec3 n=normalize(cross(dx,dy));
  float rad=mix(.35,.8,smoothstep(4.,12.,z)),pr=min(rad*uPj/z,70.)*2.;float s=0.;vec2 c=vec2(cos(di*6.283),sin(di*6.283));for(int i=0;i<9;i++){vec2 p=u+c*pr*sqrt((float(i)+.4)/9.)/R;vec3 v=pos(p,zv(p))-P;float l=dot(v,v);s+=max(dot(v,n)-.008-z*.0022,0.)/(l+.02)*smoothstep(rad*rad*2.2,0.,l);c=mat2(-.737,.675,-.675,-.737)*c;}ao=mix(clamp(1.-s*.10*rad/.6,.25,1.),1.,smoothstep(35.,70.,z));}
 vec3 d=normalize(P);float D=min(length(P),42.),st=D/10.,sum=0.;for(int i=0;i<10;i++){float t=(float(i)+di)*st;vec3 w=uEye+d*t;vec3 h=(uS*vec4(w,1.)).xyz*.5+.5;float e=max(abs(h.x-.5),abs(h.y-.5))*2.;float l=e<1.?texture(uSh,vec3(h.xy,h.z-.0008)):.75;sum+=mix(l,.75,smoothstep(.8,1.,e))*(.55+.9*vn(w.xz*.10+vec2(uT*.12,w.y*.3)));}
 float mu=max(dot(d,uSun),0.),ph=.16+.85*pow(mu,4.);sum=max(sum-4.2,-1.8);o=vec4(uSC*sum*st*ph*(uFog*.35+.0009)*.55,ao);}`;
const DOWN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uP;uniform float uTh;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(textureLod(uA,u+uP*(vec2(i%2,i/2)*2.-1.),0.).rgb,20.);c*=.25;if(uTh>0.)c*=smoothstep(uTh,uTh*3.,max(c.r,max(c.g,c.b)));o=vec4(c,1);}`;
const UP=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec2 uP;void main(){vec3 c=vec3(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=textureLod(uA,u+uP*vec2(i,j),0.).rgb*float((2-abs(i))*(2-abs(j)));o=vec4(c/16.,1);}`;
const POST=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA,uB,uC;uniform highp sampler2D uD;uniform float uT,uE,uVi,uFx,uDf;uniform vec2 uR,uZ;uniform vec3 uX,uY,uF,uEye,uEu,uSun;uniform mat4 uPV;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float zv(vec2 p){return uZ.y/(textureLod(uD,p,0.).r*2.-1.+uZ.x);}
void main(){vec2 v=u-.5;vec3 c;if(uFx>.5){float z=zv(u);vec2 q=u*2.-1.;vec3 w=uEye+(uF+uX*q.x+uY*q.y)*z;vec4 p=uPV*vec4(w,1.);vec2 ve=(u-(p.xy/p.w*.5+.5))*.5;vec3 k=w-uEu;bool me=dot(k.xz,k.xz)<1.3&&k.y>-.25+0.*k.x&&k.y<2.2&&dot(k.xz,k.xz)+step(k.y,.02)*9.<1.3;
  float m=length(ve);ve*=min(1.,.030/max(m,1e-5));if(me)ve*=0.;float co=me?0.:uDf*max(abs(z-length(uEu-uEye))-1.2,0.)/max(z,1.);
  if(m<.0006&&co<.0006||me)c=textureLod(uA,u,0.).rgb;else{c=vec3(0);float W=0.;for(float i=0.;i<9.;i++){float a=i*2.4;vec2 t=u+ve*((i+h(u*uR))/9.-.5)+vec2(cos(a),sin(a)*uR.x/uR.y)*sqrt((i+.5)/9.)*co;float g=smoothstep(3.,1.2,z-zv(t))+.0005;c+=min(textureLod(uA,t,0.).rgb,14.)*g;W+=g;}c/=W;}
  vec2 e=1./vec2(textureSize(uC,0));vec4 f=.25*(textureLod(uC,u+e*vec2(-1.,-1.),0.)+textureLod(uC,u+e*vec2(1.,-1.),0.)+textureLod(uC,u+e*vec2(-1.,1.),0.)+textureLod(uC,u+e*vec2(1.,1.),0.));c=max(c*mix(1.,f.a,.9)+f.rgb,c*.5);}else c=textureLod(uA,u,0.).rgb;
 if(uVi>.5){vec2 x=1./uR;vec3 m=textureLod(uA,u,0.).rgb,k=vec3(.3,.6,.1),s=textureLod(uA,u+vec2(x.x,0.),0.).rgb+textureLod(uA,u-vec2(x.x,0.),0.).rgb+textureLod(uA,u+vec2(0.,x.y),0.).rgb+textureLod(uA,u-vec2(0.,x.y),0.).rgb;float M=dot(m,k)+.02,B=dot(s,k)*.25+.02;c*=clamp(1.+(M-B)/(M+B)*1.5,.72,1.35);}
 c+=textureLod(uB,u,0.).rgb*.040;if(uSun.z>0.){vec3 g=vec3(0);float j=h(u*uR);for(int i=0;i<12;i++)g+=min(textureLod(uB,mix(u,uSun.xy,(float(i)+j*.6)/12.*.75),0.).rgb,9.);c+=g/12.*uSun.z*.040*vec3(1.,.8,.55);}
 c*=uE*(1.-dot(v,v)*.60);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c*1.02-.006,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.32);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10+.24*uVi);c=mix(c,clamp(c*c*(3.-2.*c),0.,1.),.16*uVi);c=mix(c*vec3(.94,1.,1.06),c*vec3(1.035,1.,.94),smoothstep(.2,.8,l));c+=(h(u*uR+fract(uT)*91.)-.5)*.018;o=vec4(c,1);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}};
const DEP=`#version 300 es
precision highp float;in vec2 vU;flat in float vM;uniform sampler2D uFo;void main(){if((vM==15.||vM==16.)&&texture(uFo,vU).a<.42)discard;}`;
const define=(t,k)=>{const i=t.indexOf('\n')+1;return t.slice(0,i)+'#define MAT '+k+'\n'+t.slice(i)},PGM={},pgm=k=>PGM[k]??=prog(define(VS,k),define(FS,k)),PKM={},pkm=k=>PKM[k]??=prog(define(VSC,k),define(FS,k));
const pc=prog(CVS,CFS),ps=prog(VS,DEP),pks=prog(VSC,DEP),pf=prog(CVS,FXF),pd=prog(CVS,DOWN),pu=prog(CVS,UP),po=prog(CVS,POST);
const SM=touch?1536:2048,shT=gl.createTexture(),shF=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
for(const[k,v]of[[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);letreiros();
const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),NOV=gl.createVertexArray();
/* texturas: 2 materiais, 3 asfalto, 4 mato, 5 folha, 6 flor */
const url=u=>window.ARQ?.[u]||u,imagem=async u=>{const r=await fetch(url(u));if(!r.ok)throw new Error(u);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})};
const texturas=(async()=>{const U=[[3,'a/road.jpg',1],[4,'a/ground.jpg',1],[5,'a/folha.png',0],[6,'a/flor.png',0],[7,'a/marca.png',0]];const im=await Promise.all([...U.map(x=>imagem(x[1])),imagem('a/mat.jpg')]);
 U.forEach(([n,,rp],i)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im[i]);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(!rp)for(const w of['S','T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_WRAP_'+w],gl.CLAMP_TO_EDGE);if(AN)gl.texParameterf(gl.TEXTURE_2D,AN.TEXTURE_MAX_ANISOTROPY_EXT,rp?8:2)});
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());gl.texStorage3D(gl.TEXTURE_2D_ARRAY,10,gl.RGBA8,512,512,8);const k=document.createElement('canvas');k.width=k.height=512;const x=k.getContext('2d',{willReadFrequently:true});for(let i=0;i<8;i++){x.drawImage(im[5],0,-512*i);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(x.getImageData(0,0,512,512).data.buffer))}gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(AN)gl.texParameterf(gl.TEXTURE_2D_ARRAY,AN.TEXTURE_MAX_ANISOTROPY_EXT,4)})();
/* corpo */
const CORPO=(()=>{const b=Uint8Array.from(atob(window.CORPO),c=>c.charCodeAt(0)).buffer,[nv,ni]=new Uint32Array(b,0,2),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(b,8,nv*20),gl.STATIC_DRAW);[[0,3,gl.SHORT,false,0],[1,4,gl.BYTE,true,8],[2,1,gl.UNSIGNED_SHORT,false,6],[3,4,gl.UNSIGNED_BYTE,false,12],[4,4,gl.UNSIGNED_BYTE,true,16]].forEach(([l,n,t,z,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,z,20,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());const ix=new Uint16Array(b.slice(8+nv*20,8+nv*20+ni*2)),mt=new Uint16Array(b.slice(8,8+nv*20)),r=[];for(let i=0;i<ni;i+=3){const k=mt[ix[i]*10+3],u=r.at(-1);if(u&&u[0]==k)u[2]+=3;else r.push([k,i,3])}gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:ni,r}})();
/* alvos de desenho */
const DEG=[{q:1,ms:4,fx:1},{q:.88,ms:2,fx:1},{q:.80,ms:2,fx:0},{q:.70,ms:0,fx:0},{q:.60,ms:0,fx:0},{q:.50,ms:0,fx:0}];let deg=clamp(+(sv.deg??(touch?1:0)),0,5),Wd=0,Hd=0,TA=null;const tex=(w,h)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,HDR?gl.RGBA16F:gl.RGBA8,w,h);for(const[a,b]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+a],gl[b]);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const mede=()=>{const d=min(devicePixelRatio||1,touch?1.6:1.75)*DEG[deg].q,w=max(64,round(innerWidth*d)),h=max(64,round(innerHeight*d));if(TA&&w==Wd&&h==Hd&&TA.dg==deg)return;Wd=cv.width=w;Hd=cv.height=h;if(TA){for(const o of[TA.m,TA.fx,...TA.bl]){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}gl.deleteTexture(TA.d);gl.deleteFramebuffer(TA.ms);TA.r.forEach(r=>gl.deleteRenderbuffer(r))}
 TA={m:tex(w,h),bl:[],dg:deg};TA.d=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,TA.d);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,w,h);for(const[a,b]of[['MIN_FILTER','NEAREST'],['MAG_FILTER','NEAREST'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+a],gl[b]);gl.bindFramebuffer(gl.FRAMEBUFFER,TA.m.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,TA.d,0);TA.fx=tex(max(32,w>>1),max(32,h>>1));
 const fm=HDR?gl.RGBA16F:gl.RGBA8,sm=min(touch?2:4,DEG[deg].ms,gl.getInternalformatParameter(gl.RENDERBUFFER,fm,gl.SAMPLES)[0]||0);TA.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,TA.ms);TA.r=[[fm,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]].map(([f,a])=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r);return r});
 let a=w,b=h;for(let i=0;i<6;i++){a=max(2,a>>1);b=max(2,b>>1);TA.bl.push(tex(a,b))}};
const cheio=()=>{gl.bindVertexArray(NOV);gl.drawArrays(gl.TRIANGLES,0,3)},poeT=(n,t,k)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(k,n)};
let fxOk=null,pvA=null,pvW=0;
const acaba_=(P,V,S,eye,eu,corte)=>{/* resolve, contato, brilho e tom */
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,TA.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,TA.m.f);gl.blitFramebuffer(0,0,Wd,Hd,0,0,Wd,Hd,gl.COLOR_BUFFER_BIT,gl.NEAREST);let fino=DEG[deg].fx&&fxOk!==false;if(fino){if(fxOk==null)while(gl.getError());gl.blitFramebuffer(0,0,Wd,Hd,0,0,Wd,Hd,gl.DEPTH_BUFFER_BIT,gl.NEAREST);if(fxOk==null)fino=fxOk=gl.getError()==0}
 const X=[V[0]/P[0],V[4]/P[0],V[8]/P[0]],Y=[V[1]/P[5],V[5]/P[5],V[9]/P[5]],F_=[-V[2],-V[6],-V[10]],raio=u=>{gl.uniform3fv(u.uX,X);gl.uniform3fv(u.uY,Y);gl.uniform3fv(u.uF,F_);gl.uniform2f(u.uZ,P[10],P[14]);gl.uniform3fv(u.uEye,eye)};gl.disable(gl.DEPTH_TEST);
 if(fino){gl.useProgram(pf.p);ambiente(pf.u);raio(pf.u);gl.bindFramebuffer(gl.FRAMEBUFFER,TA.fx.f);gl.viewport(0,0,TA.fx.w,TA.fx.h);gl.uniformMatrix4fv(pf.u.uS,false,S);gl.uniform1f(pf.u.uPj,P[5]*TA.fx.h*.5);gl.uniform1i(pf.u.uSh,0);poeT(9,TA.d,pf.u.uD);cheio()}
 gl.useProgram(pd.p);let s=TA.m;TA.bl.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);poeT(8,s.t,pd.u.uA);gl.uniform2f(pd.u.uP,.75/s.w,.75/s.h);gl.uniform1f(pd.u.uTh,i?0:1.15);cheio();s=b});
 gl.useProgram(pu.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=5;i;i--){const a=TA.bl[i],b=TA.bl[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);poeT(8,a.t,pu.u.uA);gl.uniform2f(pu.u.uP,1/a.w,1/a.h);cheio()}gl.disable(gl.BLEND);
 const VP=mul(P,V),n=norm(PT.sun),q=[0,1,3].map(r=>VP[r]*n[0]+VP[4+r]*n[1]+VP[8+r]*n[2]),ss=!PT.noite&&q[2]>0?max(0,1-max(abs(q[0]/q[2]),abs(q[1]/q[2]))/1.7):0,u=po.u;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,Wd,Hd);gl.useProgram(po.p);poeT(8,TA.m.t,u.uA);poeT(10,TA.bl[0].t,u.uB);poeT(11,TA.fx.t,u.uC);poeT(9,TA.d,u.uD);raio(u);gl.uniform1f(u.uFx,fino?1:0);gl.uniformMatrix4fv(u.uPV,false,pvA&&pvW==Wd&&!corte?pvA:VP);pvA=VP;pvW=Wd;gl.uniform3fv(u.uEu,eu);gl.uniform1f(u.uT,performance.now()/1000%100);gl.uniform2f(u.uR,Wd,Hd);gl.uniform1f(u.uVi,sv.viva?1:0);gl.uniform1f(u.uDf,estado=='menu'?.020:0);gl.uniform1f(u.uE,(PT.exp||.95)*(1-.28*min(1,ss*1.5)));gl.uniform3f(u.uSun,ss?q[0]/q[2]*.5+.5:0,ss?q[1]/q[2]*.5+.5:0,min(1,ss*2));cheio();gl.enable(gl.DEPTH_TEST)};

/* carros do WK Racing, estacionados na ladeira */
const VSA=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;uniform mat4 uVP,uM,uS;out vec3 vP,vN,vO,vOn,vS;out vec2 vU;flat out float vM;
void main(){vO=p/8000.;vOn=n;vU=u;vM=0.;vec4 w=uM*vec4(vO,1);vP=w.xyz;vN=mat3(uM)*n;vS=(uS*vec4(vP+normalize(vN)*.03,1)).xyz*.5+.5;gl_Position=uVP*w;}`;
const FSA=CAB+`in vec3 vP,vN,vO,vOn,vS;in vec2 vU;flat in float vM;out vec4 o;uniform sampler2DShadow uSh;uniform sampler2D uTx;uniform sampler2DArray uMt;uniform vec4 uB[9];uniform vec3 uPa,uL[6];uniform mat4 uM;uniform float uBr;
#define SC uSC
#define SUN uSun
vec3 N,Vw,alb;float ro,f0,PX;
float ggx(float h,float a){float k=h*h*(a*a-1.)+1.;return a*a/(3.1416*k*k);}
float inn(float d){return smoothstep(PX,-PX,d);}
float ln(float d,float w){return smoothstep(w+PX,w,abs(d));}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float tt(vec4 r,vec2 p,float w){if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 0.;return textureLod(uTx,vec2(mix(r.x,r.z,p.x),mix(r.w,r.y,p.y))/1024.,max(0.,log2(PX*(r.z-r.x)/w)-.6)).r;}
const vec4 MWK=vec4(4,6,764,122),MPL=vec4(40,134,728,250),MEM=vec4(770,2,1022,254);
float sombra(int n){float e=max(abs(vS.x-.5),abs(vS.y-.5))*2.;if(e>1.||vS.z>1.)return .8;float a=0.;vec2 c=vec2(1.,0.);for(int i=0;i<n;i++){float k=sqrt((float(i)+.5)/float(n))*2.;a+=texture(uSh,vec3(vS.xy+c*k/2048.,vS.z-.0010));c=mat2(-.737,.675,-.675,-.737)*c;}return mix(a/float(n),.8,smoothstep(.8,1.,e));}
float mat_(float m,vec3 q,vec3 n,float t,float k){vec3 a=abs(n);vec2 v=(a.y>.6?q.xz:a.x>.6?q.zy:q.xy)/t;return texture(uMt,vec3(v,m)).r*2.;}
vec3 amb(vec3 n){return uAmb*mix(vec3(.60,.50,.42),vec3(1.06,1.04,1.10),n.y*.5+.5);}
vec3 env(vec3 r){vec3 s=ceu(normalize(vec3(r.x,abs(r.y)+.02,r.z)));float a=atan(r.z,r.x),t=.16+.22*vn(vec2(a*5.,1.))+.10*vn(vec2(a*19.,3.));return mix(vec3(.10,.085,.075)*(uAmb*2.+.1),s,smoothstep(t-.04,t+.04,abs(r.y)));}
vec3 sun(float sh){float nl=max(dot(N,SUN),0.),a=ro*ro;vec3 h=normalize(SUN+Vw);float F=f0+(1.-f0)*pow(1.-max(dot(Vw,h),0.),5.),k=a*.5+.02,vis=.25/((nl*(1.-k)+k)*(max(dot(N,Vw),0.)*(1.-k)+k));return SC*sh*nl*(alb*.318+min(ggx(max(dot(N,h),0.),a)*vis*F,24.));}
void main(){vec3 d=vP-uEye;float D=length(d);d/=D;Vw=-d;N=normalize(vN);PX=length(fwidth(vO))*.6+.0005;f0=.04;ro=.7;alb=vec3(.1);vec3 e=vec3(0.),c;float ao=1.;
 {/* carro: vidros, lanternas e frestas são desenhados na superfície */
  vec3 q=vO,n=normalize(vOn);ao=vU.x;float az=abs(q.z);float coat=1.;alb=uPa;ro=.27+.17*vn(q.xz*3.1+q.y*4.);float fl=h2(floor(q.xz*900.)+floor(q.y*900.));alb*=.94+.18*fl*exp(-D*.6);
  float mt=floor(vU.y*255.+.5);
  
  float su=step(1.5,1.)*step(.5,0.),mud=smoothstep(mix(.48,.95,su),.12,q.y+vn(q.xz*7.+q.y*5.)*.30-su*smoothstep(-1.2,-2.1,q.x)*.18)*mix(.40,.85,su);vec3 mc=1.>3.5?vec3(.36,.20,.10):1.>2.5?vec3(.62,.66,.72):vec3(.13,.09,.06);alb=mix(alb,mc,mud);
  float hood=0.;if(n.y>.5&&q.x>.95){hood=ln(az-.70+(q.x-1.)*.05,.0035);hood=max(hood,ln(q.x-1.0,.004)*step(az,.72));}if(n.y>.5&&q.x<-1.5&&q.y<1.05)hood=max(ln(az-.70,.0035),ln(q.x+1.62,.004)*step(az,.7));
  float belt=uB[7].w,rx=uB[8].x,fx=uB[8].y,side=step(.42,abs(n.z));float gap=side*step(.27,q.y)*(ln(q.x-uB[7].x-smoothstep(.6,.3,q.y)*.06,.0035)+ln(q.x-uB[7].y+smoothstep(.75,.45,q.y)*.10,.0035))*step(q.y,belt);
  gap+=side*ln(q.y-.29,.004)*step(abs(q.x),.95);gap+=ln(q.y-.635,.004)*step(-rx+.02,-q.x)*step(az,.93);gap+=side*(1.-step(.0,rbox(vec2(q.x-uB[7].y-.18,q.y-belt+.155),vec2(.085,.016),.012)))*.7;alb*=1.-.94*clamp(gap+hood*step(belt,.98),0.,1.);
  if(q.y<.265){alb=vec3(.016);coat=.15;ro=.6;if(1.<1.5&&D<26.){alb=vec3(.030)*mat_(5.,q,n,.13,.35);coat=.7;ro=.3;}}
  float fr=dot(q.xy-uB[0].xy,uB[0].zw),rr=dot(q.xy-uB[1].xy,uB[1].zw);float win=max(max(uB[2].x-q.y,q.y-uB[2].y),max(fr+.045,rr+.05));float gl=0.,rim=0.;
  if(q.y>uB[2].x-.045&&abs(n.z)>.45&&az>.45&&az<.82){gl=inn(win);rim=inn(win-.018);gl*=1.-ln(q.x-uB[7].z,.026);}
  float ww=uB[2].z-(q.y-uB[3].w)*uB[2].w;if(q.y>uB[3].y-.035&&n.x>.18&&q.x>uB[3].x&&az<.74){float w=max(az-ww,max(uB[3].y-q.y,q.y-uB[3].z));gl=inn(w);rim=inn(w-.02);}
  if(q.y>uB[4].x-.03&&n.x<-.13&&q.x<uB[4].w&&q.x>uB[4].z&&az<.72){float w=max(az-ww+.015,max(uB[4].x-q.y,q.y-uB[4].y));gl=inn(w);rim=inn(w-.02);}
  alb=mix(alb,vec3(.010),rim);if(gl>.5){alb=vec3(.004);ro=.06;coat=1.30;
   /* interior visto através do vidro */
   vec3 od=normalize(transpose(mat3(uM))*d),ok=refract(od,n,.86);if(dot(ok,ok)<.1)ok=od;float top=uB[2].y,lo=uB[2].x;vec3 in_=vec3(.012);float tb=9.;
   for(int i=0;i<2;i++){float X0=i==0?uB[7].z+.10:uB[7].x-.38;float tq=(X0-q.x)/ok.x;if(tq>0.&&tq<tb){vec3 h=q+ok*tq;float z=abs(h.z)-.35;float k;if(i==0){k=min(rbox(vec2(z,h.y-(top-.42)),vec2(.235,.27),.09),rbox(vec2(z,h.y-(top-.10)),vec2(.115,.075),.045));if(k<0.){tb=tq;in_=mix(vec3(.030,.030,.034),uPa*.35,smoothstep(-.035,-.045,k)*step(.5,0.))*(.6+.8*smoothstep(lo-.3,top,h.y));}}
     else{k=min(h.y-(lo+.02),abs(length(vec2(h.z+.35,h.y-(lo+.03)))-.155)-.016);if(k<0.){tb=tq;in_=vec3(.020,.020,.022)*(.7+.6*smoothstep(lo-.2,lo+.05,h.y));}}}}
   if(tb>8.){float tx=ok.x>0.?(uB[3].x+.55-q.x)/ok.x:(uB[4].x*0.+uB[4].z+.55-q.x)/ok.x,tz=((ok.z>0.?.64:-.64)-q.z)/ok.z;float te=min(tx>0.?tx:9.,tz>0.?tz:9.);vec3 h=q+ok*te;if(te<9.&&h.y>lo+.03&&h.y<top-.03)in_=env(d)*.34;}
   e+=in_*vec3(.80,.95,.92);}
  /* faixa no para-brisa */
  if(0.>.5&&q.y>uB[3].y&&n.x>.18&&q.x>uB[3].x-.12&&q.y>uB[3].z-.105&&az<ww+.05&&q.y<uB[3].z+.02){alb=vec3(.012);e=vec3(0);alb=mix(alb,vec3(.75),tt(MWK,vec2(-q.z/.80+.5,(q.y-uB[3].z+.082)/.058),.80));ro=.3;coat=.6;}
  if(q.x<rx&&n.x<-.25&&gl<.5){vec2 z=vec2(az-uB[5].x,q.y-uB[5].y);float b=rbox(z,uB[5].zw,min(.022,uB[5].w*.7)),k=inn(b);if(k>0.){float ring=smoothstep(.012,.004,abs(b+min(.022,uB[5].w*.5)));float pat=.65+.35*sin(z.x*420.)*sin(z.y*420.);alb=mix(alb,vec3(.10,.004,.003),k);e+=vec3(1.,.045,.02)*k*(ring*(2.6+uBr*9.)+.28+uBr*2.4*pat);ro=.15;}
   if(uB[8].w>0.)alb=mix(alb,vec3(.015),inn(rbox(vec2(q.z,q.y-uB[5].y),vec2(uB[8].w,.066),.01)));float pl=inn(rbox(vec2(q.z,q.y-uB[8].z),vec2(.20,.052),.008));alb=mix(alb,vec3(.64,.64,.61),pl);float pz=smoothstep(.166,.162,-q.z);alb=mix(alb,vec3(.02,.06,.30),pl*(1.-pz));alb=mix(alb,vec3(.02),pl*pz*tt(MPL,vec2((q.z+.155)/.335,(q.y-uB[8].z+.034)/.068),.335));coat*=1.-pl*.7;
   /* letreiro WK GAMES, nome e emblema */
   float ty=uB[5].x-uB[5].z>.27?uB[5].y:uB[5].y-max(uB[5].w,.03)-.050,wd=uB[5].x-uB[5].z>.27?min((uB[5].x-uB[5].z)*1.62,uB[8].w>0.?uB[8].w*1.72:9.):.62,hh=wd*.072;float me=tt(MWK,vec2(q.z/wd+.5,(q.y-ty)/(hh*2.)+.5),wd);
   float ny=min(uB[8].z+.075,ty-.055);me=max(me,tt(vec4(8.,260.+0.*64.,376.,316.+0.*64.),vec2((q.z-.40)/.25,(q.y-ny+.019)/.038),.25));bool cl=dot(uPa,vec3(.33))>.42&&uB[8].w<.05;alb=mix(alb,cl?vec3(.02):vec3(.62,.63,.65),me);if(me>.4&&!cl){f0=.6;ro=.2;}
   if(q.y<.375){alb=vec3(.016);coat=.2;ro=.55;if(length(vec2(q.z-.52,q.y-.30))<.045){alb=vec3(.35);f0=.6;}}}
  if(q.x>fx&&n.x>.12&&az<.09){vec2 k=vec2(-q.z,q.y-uB[6].y-.035);float em=step(length(k),.043);alb=mix(alb,vec3(.03),em);float me=tt(MEM,k/.086+.5,.086);alb=mix(alb,vec3(.7),me);if(me>.4){f0=.6;ro=.2;}}
  if(q.x>fx&&n.x>.12){vec2 z=vec2(az-uB[6].x,q.y-uB[6].y);float k=inn(rbox(z,uB[6].zw,min(.02,uB[6].w*.7)));vec3 od=normalize(transpose(mat3(uM))*d);vec2 zp=z+od.zy*vec2(sign(q.z),1.)*.07/max(.35,-od.x);float pr=length(vec2(abs(zp.x)-uB[6].z*.45,zp.y*1.05)),R0=min(.046,uB[6].w*.86);alb=mix(alb,vec3(.03)+vec3(.35)*smoothstep(.004,.0,abs(pr-R0)),k);e+=vec3(1.,.95,.88)*k*(9.*smoothstep(R0*.75,R0*.35,pr)+.05+2.2*smoothstep(.007,.003,abs(z.y-uB[6].w+.012)));if(k>.5){ro=.08;coat=1.3;}if(q.y<.44&&az<.80&&q.y>.23&&n.x>.25){vec2 k=vec2(q.z,q.y)*34.;k.x+=.5*mod(floor(k.y),2.);vec2 f2=abs(fract(k)-.5);alb=vec3(mix(.004,.045,smoothstep(.30,.42,max(f2.x,f2.y))));coat=.15;ro=.5;}}
  if(mt>.5){e=vec3(0);coat=.3;ro=.5;f0=.04;alb=mix(vec3(.016,.016,.018),mc,mud*.7);if(mt<1.5&&1.<1.5&&D<26.){alb=vec3(.032)*mat_(5.,q,n,.13,.35);coat=.7;ro=.3;}if(mt>1.5&&mt<2.5){alb=vec3(.30,.29,.28);f0=.6;ro=.25;coat=.6;if(n.x<-.5)alb=vec3(.02);}if(mt>2.5){alb=vec3(.05);if(n.x>.5){e=vec3(1.,.90,.70)*4.;}}}
  float sh=sombra(7);c=sun(sh)*mix(.55,1.,ao)+alb*amb(N)*ao;vec3 r=reflect(d,N);float F=.04+.96*pow(1.-max(dot(N,Vw),0.),5.);c+=env(r)*(F+.018)*coat*mix(.2,1.,ao);
  c+=SC*sh*min(ggx(max(dot(N,normalize(SUN+Vw)),0.),.012)*F*.25,14.)*coat;if(uNt>.5)for(int i=0;i<6;i++){vec3 q=uL[i]-vP;float d2=dot(q,q);vec3 l=q*inversesqrt(d2);float w=max(dot(N,l),0.);c+=vec3(1.,.60,.26)*smoothstep(.10,.75,l.y)*170./(d2+14.)*(alb*.318*w*1.6+ggx(max(dot(N,normalize(l+Vw)),0.),.12)*.05*w*coat);}
  o=vec4(nevoa(c+e,-d,D),1);}}`;
let pa_,pas_;const AUTOS={},carregaAutos=()=>{pa_=prog(VSA,FSA);pas_=prog(VSA,DEP);for(const k in AUTO){const b=Uint8Array.from(atob(AUTO[k].m),c=>c.charCodeAt(0)).buffer,[nv,ni]=new Uint32Array(b,0,2),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(b,8,nv*12),gl.STATIC_DRAW);[[0,3,gl.SHORT,false,0],[1,3,gl.BYTE,true,6],[2,2,gl.UNSIGNED_BYTE,true,9]].forEach(([l,n,t,z,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,z,12,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(b,8+nv*12,ni*2),gl.STATIC_DRAW);gl.bindVertexArray(null);AUTOS[k]={v,n:ni,f:new Float32Array(AUTO[k].f)}}delete window.AUTO};
/* peças móveis, desenhadas com matriz própria */
const LOC={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]},peca=f=>{M=[];F=LOC;f();const r=separa(M);M=[];return r};
const U=[1,1,1];
const PEC={esf:peca(()=>bola([0,0,0],1,1,1,U,0,16)),cil:peca(()=>tubo([0,0,0],[0,1,0],1,.8,U,0,12)),
 tronco:peca(()=>{const pf=[[0,.80],[.06,1.0],[.3,.98],[.65,1.02],[.85,.98],[.95,.72],[1,.4]],k=16;for(let i=0;i<pf.length-1;i++)for(let j=0;j<k;j++){const q=(a,b)=>{const[t,r]=pf[a],w=b/k*2*PI,c=cos(w),s=sin(w);return[sign(c)*abs(c)**.75*r,t,sign(s)*abs(s)**.75*r]},n=(p)=>norm([p[0],i>3?.7:0,p[2]]);const v=[q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j)];for(const e of[0,1,2,0,2,3])vtx(v[e],n(v[e]),U,0,0,0)}}),
 tenis:peca(()=>{extr([[-.13,0],[-.14,.045],[.17,.045],[.17,0]],.052,.052,1,BR,0);extr([[-.125,.045],[-.12,.13],[-.02,.13],[.07,.085],[.15,.07],[.165,.045]],.048,.040,.05,PRETO,0)}),
 bone:peca(()=>{const k=14,h=5;for(let i=0;i<k;i++)for(let j=0;j<h;j++){const g=(a,b)=>{const t=a/k*2*PI,p=b/h*PI*.5;return[sin(p)*cos(t),cos(p)*.95,sin(p)*sin(t)]},v=[g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)];for(const e of[0,1,2,0,2,3])vtx(v[e],v[e],U,0,0,0)}for(let i=0;i<8;i++){const a=(i/8-.5)*1.9,b=((i+1)/8-.5)*1.9;poly([[sin(a)*.95,.02,cos(a)*.95],[sin(b)*.95,.02,cos(b)*.95],[sin(b)*.85,-.05,.75+cos(b)*.95],[sin(a)*.85,-.05,.75+cos(a)*.95]],[.7,.7,.7],0,[0,-5,0])}}),
 shape:peca(()=>{const n=18,Y=z=>.055*smooth(.27,.42,abs(z))*1.5,X=z=>.103*sqrt(max(0,1-max(0,(abs(z)-.31)/.105)**2))+.002;for(let i=0;i<n;i++){const a=-.413+i*.826/n,b=a+.826/n;for(const[y,c,ct]of[[.012,[.06,.06,.065],-1],[-.004,[1,1,1],1]])poly([[-X(a),Y(a)+y,a],[X(a),Y(a)+y,a],[X(b),Y(b)+y,b],[-X(b),Y(b)+y,b]],c,y>0?0:12,[0,ct,a]);for(const e of[-1,1])poly([[e*X(a),Y(a)-.004,a],[e*X(a),Y(a)+.012,a],[e*X(b),Y(b)+.012,b],[e*X(b),Y(b)-.004,b]],hex('#d9a066'),0,[0,0,0])}}),
 rodas:peca(()=>{for(const z of[-.22,.22]){box(0,-.025,z,.05,.018,.03,CIN,5);tubo([-.085,-.045,z],[.085,-.045,z],.011,.011,CIN,5,6);for(const e of[-1,1]){tubo([e*.062,-.045,z],[e*.098,-.045,z],.029,.029,BR,0,12);const p=[];for(let i=0;i<10;i++)p.push([e*.098,-.045+.029*cos(i/5*PI),z+.029*sin(i/5*PI)]);poly(p,hex('#ffc21a'),0,[0,-.045,z])}}}),
 cone:peca(()=>{box(0,.02,0,.2,.02,.2,PRETO);tubo([0,.03,0],[0,.62,0],.14,.03,hex('#f0531c'),0,12);tubo([0,.27,0],[0,.42,0],.093,.068,BR,0,12)}),
roda:peca(()=>{const z=[0,0,0];tubo([0,0,-.10],[0,0,.10],.335,.335,[.035,.035,.037],0,22);for(const e of[-1,1]){tubo([0,0,e*.10],[0,0,e*.118],.335,.285,[.03,.03,.032],0,22);tubo([0,0,e*.118],[0,0,e*.085],.285,.225,[.03,.03,.032],0,22);tubo([0,0,e*.112],[0,0,e*.06],.236,.215,[.42,.43,.45],5,22);const p=[];for(let i=0;i<18;i++)p.push([cos(i/9*PI)*.22,sin(i/9*PI)*.22,e*.055]);poly(p,[.03,.03,.032],0,z);for(let i=0;i<5;i++){const a=i/5*2*PI,q=(r,w,d)=>[cos(a)*r-sin(a)*w,sin(a)*r+cos(a)*w,e*d];for(const s of[-1,1])poly([q(.03,s*.012,.108),q(.225,s*.040,.100),q(.225,s*.018,.100),q(.03,s*.002,.108)],[.46,.47,.49],5,z)}tubo([0,0,e*.05],[0,0,e*.112],.045,.040,[.40,.41,.43],5,12)}}),disco:peca(()=>bola([0,0,0],1,1,1,U,8,6))};
