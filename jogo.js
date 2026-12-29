{
const $=i=>document.getElementById(i),cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const touch=matchMedia('(pointer:coarse)').matches;if(touch)$('hud').classList.add('touch');
const fail=t=>{$('aviso').textContent=t;$('aviso').hidden=false;$('go').disabled=true;$('go').textContent='Indisponível'};
if(!gl){fail('Este navegador não tem WebGL 2, que o jogo usa para desenhar em 3D. Tente abrir em outro navegador.');throw new Error('sem WebGL2')}
const HDR=!!gl.getExtension('EXT_color_buffer_float')|!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
const AN=gl.getExtension('EXT_texture_filter_anisotropic');

/* ---------- matemática ---------- */
const {sin,cos,PI,abs,min,max,hypot,atan2,floor,sqrt,tan,exp}=Math;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const look=(e,t)=>{const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])};
const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),MIR=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);
let seed=11;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
const hash=(x,z)=>{const s=sin(x*127.1+z*311.7)*43758.5453;return s-floor(s)},noise=(x,z)=>{const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};

/* ---------- pista escolhida ---------- */
let HALF=6.6,WALL=9.75; /* meia largura da pista e limite até o guard-rail */
const T=[];let TN=0,PT=null;const at=i=>T[(i%TN+TN)%TN];
const buildTrack=def=>{PT=def;HALF=def.meia;WALL=def.muro;T.length=0;const CP=def.pts.map(p=>[p[0]*def.esc,p[1]*def.esc,p[2]]),raw=[],n=CP.length;
 for(let i=0;i<n;i++)for(let k=0;k<60;k++){const t=k/60,p=[-1,0,1,2].map(d=>CP[(i+d+n)%n]);raw.push([0,1,2].map(a=>.5*(2*p[1][a]+(p[2][a]-p[0][a])*t+(2*p[0][a]-5*p[1][a]+4*p[2][a]-p[3][a])*t*t+(3*p[1][a]-p[0][a]-3*p[2][a]+p[3][a])*t*t*t)))}
 let L=0;const d=raw.map((p,i)=>{const q=raw[(i+1)%raw.length],l=hypot(q[0]-p[0],q[1]-p[1]);L+=l;return l}),N=Math.round(L/3),st=L/N;let i=0,acc=0;
 for(let k=0;k<N;k++){const s=k*st;while(acc+d[i]<s){acc+=d[i];i++}const t=(s-acc)/d[i],p=raw[i],q=raw[(i+1)%raw.length];T.push({x:mix(p[0],q[0],t),z:mix(p[1],q[1],t),y:mix(p[2],q[2],t)})}
 T.len=L;T.st=st;TN=N;T.forEach((p,i)=>{const a=at(i-1),b=at(i+1),l=hypot(b.x-a.x,b.z-a.z);p.tx=(b.x-a.x)/l;p.tz=(b.z-a.z)/l;p.sl=(b.y-a.y)/l});ideal();fitLand()};
/* traçado ideal: abre a curva ao máximo dentro da faixa e calcula a velocidade possível em cada ponto */
const ideal=()=>{const o=new Float32Array(TN),lim=HALF-1.75,P=i=>{i=(i%TN+TN)%TN;const p=T[i];return[p.x-p.tz*o[i],p.z+p.tx*o[i]]};
 for(const[k,n]of[[14,140],[8,140],[4,160],[2,160],[1,60]])for(let it=0;it<n*min(1,900/TN);it++)for(let i=0;i<TN;i++){const a=P(i-2*k),b=P(i-k),c=P(i+k),d=P(i+2*k),p=T[i],x=(-a[0]+4*b[0]+4*c[0]-d[0])/6-p.x,z=(-a[1]+4*b[1]+4*c[1]-d[1])/6-p.z;o[i]=clamp(mix(o[i],-x*p.tz+z*p.tx,.7),-lim,lim)}
 T.forEach((p,i)=>{p.o=o[i];[p.lx,p.lz]=P(i)});T.forEach((p,i)=>{const a=at(i-3),b=at(i+3),u=[p.lx-a.lx,p.lz-a.lz],w=[b.lx-p.lx,b.lz-p.lz];p.k=atan2(u[0]*w[1]-u[1]*w[0],u[0]*w[0]+u[1]*w[1])/((hypot(...u)+hypot(...w))/2)});
 T.forEach((p,i)=>{let m=0;for(let k=-2;k<3;k++)m+=at(i+k).k/5;p.kk=m})};
const pace=car=>{const mu=(car.gf+car.gr)*.5*.80*PT.mu,v=T.map(p=>min(car.vm*.93,sqrt(mu/max(.0008,abs(p.kk)))));for(let r=0;r<2;r++)for(let i=TN-1;i>=0;i--)v[i]=min(v[i],sqrt(v[(i+1)%TN]**2+2*7.6*min(1.15,PT.mu)*T.st));
 const h=T.map((p,i)=>{for(let k=0;k<5;k++){const q=at(i+k);if(abs(q.kk)>.0265&&abs(at(i-2).kk)<abs(q.kk))return true}return false}),t=[];let u=0,q=0;for(let i=0;i<TN;i++){u=min(v[i],sqrt(u*u+2*car.pw*.8*max(.05,1-u/car.vm)*T.st));q+=T.st/max(4,u);t.push(q)}return{v,h,t}};
/* posição na pista: índice, deslocamento lateral, altura */
const locate=(x,z,h)=>{let bi=0,bd=1e9;const a=h==null?0:h-14,b=h==null?TN:h+15;
 for(let i=a;i<b;i++){const p=at(i),d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bi=i}}
 bi=(bi%TN+TN)%TN;const p=T[bi],f=(x-p.x)*p.tx+(z-p.z)*p.tz,q=at(bi+(f>0?1:-1)),t=min(1,abs(f)/T.st);
 let tx=mix(p.tx,q.tx,t),tz=mix(p.tz,q.tz,t);const l=hypot(tx,tz);tx/=l;tz/=l;
 return{i:bi,s:bi*T.st+f,lat:-(x-p.x)*tz+(z-p.z)*tx,y:p.y+p.sl*f,tx,tz,sl:mix(p.sl,q.sl,t)}};

/* ---------- terreno ---------- */
const G={n:180,c:5.4,x0:-440,z0:-330},GN=G.n+1,H=new Float32Array(GN*GN),D=new Float32Array(GN*GN);
const fitLand=()=>{const x=T.map(p=>p.x),z=T.map(p=>p.z),a=min(...x),b=max(...x),c=min(...z),d=max(...z),m=PT.predios?560:PT.piso==1?330:300,w=max(b-a,d-c)+2*m;G.c=w/G.n;G.x0=(a+b)/2-w/2;G.z0=(c+d)/2-w/2};
const buildLand=()=>{const kk=TN>1000?4:2,fl=PT.perfil.at(-1)[0]+1,dr=PT.piso==1?1.3:.8;for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=G.x0+i*G.c,z=G.z0+j*G.c;let w=0,h=0,md=1e9;
 for(let k=0;k<TN;k+=kk){const p=T[k],d=(p.x-x)**2+(p.z-z)**2;if(d<md)md=d;const q=1/(d+4)**3;w+=q;h+=q*p.y}
 md=sqrt(md);const rl=PT.rel,base=(PT.lago?6+max(0,z)*.09-10:h/w-rl*.35)+noise(x*.012,z*.012)*rl+noise(x*.05,z*.05)*7;let y=mix(h/w-dr,base,smooth(fl,fl+66,md));
 if(PT.lago){const sh=smooth(-26,-74,z+noise(x*.02,3)*22)*smooth(fl+1,fl+21,md);y=mix(y,-9,sh)}H[j*GN+i]=y;D[j*GN+i]=md}};
const grid=(A,x,z)=>{const u=clamp((x-G.x0)/G.c,0,G.n-.01),v=clamp((z-G.z0)/G.c,0,G.n-.01),i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*GN+i;return mix(mix(A[k],A[k+1],a),mix(A[k+GN],A[k+GN+1],a),b)};

const off=(p,o)=>[p.x-p.tz*o,p.z+p.tx*o];
/* ---------- malhas: posição 3, normal 3, uv 2 ---------- */
const V=(m,p,n,u,v)=>m.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v);
const quad=(m,a,b,c,d,n,u=[0,0,1,1])=>{V(m,a,n,u[0],u[1]);V(m,b,n,u[2],u[1]);V(m,c,n,u[2],u[3]);V(m,a,n,u[0],u[1]);V(m,c,n,u[2],u[3]);V(m,d,n,u[0],u[3])};
const boxm=(m,x,y,z,a,b,c,k,r=0)=>{const C=cos(r),S=sin(r),R=v=>[x+v[0]*C-v[2]*S,y+v[1],z+v[0]*S+v[2]*C],Q=n=>[n[0]*C-n[2]*S,n[1],n[0]*S+n[2]*C];for(const s of[-1,1]){quad(m,R([s*a,-b,-c]),R([s*a,b,-c]),R([s*a,b,c]),R([s*a,-b,c]),Q([s,0,0]),[k,0,k,1]);quad(m,R([-a,s*b,-c]),R([a,s*b,-c]),R([a,s*b,c]),R([-a,s*b,c]),[0,s,0],[k,0,k,1]);quad(m,R([-a,-b,s*c]),R([a,-b,s*c]),R([a,b,s*c]),R([-a,b,s*c]),Q([0,0,s]),[k,0,k,1])}};
const attr=(l,n,t,nz,st,o,div)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,nz,st,o);if(div)gl.vertexAttribDivisor(l,1)};
const upload=(m,ib)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m),gl.STATIC_DRAW);attr(0,3,gl.FLOAT,false,32,0);attr(1,3,gl.FLOAT,false,32,12);attr(2,2,gl.FLOAT,false,32,24);if(ib){gl.bindBuffer(gl.ARRAY_BUFFER,ib);attr(4,4,gl.FLOAT,false,24,0,1);attr(5,2,gl.FLOAT,false,24,16,1)}gl.bindVertexArray(null);return{vao,vb,n:m.length/8,k:0,inst:!!ib}};

/* abeto: tronco com casca e galhos em camadas */
const bark=[],leafN=[],leafF=[];
{const R=[[-.6,.36],[.4,.25],[2,.21],[6,.17],[11,.10],[16.6,.015]];for(let k=0;k<R.length-1;k++)for(let i=0;i<9;i++){const a=i/9*2*PI,b=(i+1)/9*2*PI,[y0,r0]=R[k],[y1,r1]=R[k+1],P=(t,r,y)=>[cos(t)*r,y,sin(t)*r],na=[cos(a),.05,sin(a)],nb=[cos(b),.05,sin(b)];const U=[i/9*2,(i+1)/9*2];
  for(const[p,n,u,v]of[[P(a,r0,y0),na,U[0],y0*.4],[P(b,r0,y0),nb,U[1],y0*.4],[P(a,r1,y1),na,U[0],y1*.4],[P(b,r0,y0),nb,U[1],y0*.4],[P(b,r1,y1),nb,U[1],y1*.4],[P(a,r1,y1),na,U[0],y1*.4]])V(bark,p,n,u,v)}
 const branch=(m,y,a,L,dr,seg)=>{const c=cos(a),s=sin(a),w=L*.30,o=[-s,0,c];let px=0,py=y;for(let k=0;k<seg;k++){const t0=k/seg,t1=(k+1)/seg,x1=t1*L,y1=y+L*(.12*t1-dr*t1*t1);const n=norm([c*.45+(rnd()-.5)*.3,.85,s*.45+(rnd()-.5)*.3]),tl=(rnd()-.5)*.5;
  const A=[c*px-o[0]*w,py-w*(.22+tl*.3),s*px-o[2]*w],B=[c*x1-o[0]*w,y1-w*(.22+tl*.3),s*x1-o[2]*w],C1=[c*x1,y1,s*x1],D1=[c*px,py,s*px],E1=[c*x1+o[0]*w,y1-w*(.22-tl*.3),s*x1+o[2]*w],F1=[c*px+o[0]*w,py-w*(.22-tl*.3),s*px+o[2]*w];
  quad(m,A,B,C1,D1,n,[t0,.498,t1,.25]);quad(m,D1,C1,E1,F1,n,[t0,.25,t1,.002]);px=x1;py=y1}};
 for(const[m,N,seg]of[[leafN,220,2],[leafF,84,1]])for(let k=0;k<N;k++){const t=k/N,y=2.1+14.2*t**.92,L=(2.95*(1-t)**.85+.32)*(.70+rnd()*.55)*(m==leafF?1.25:1);if(t<.12&&rnd()<.35)continue;branch(m,y,k*2.399+rnd()*.5,L,.38+.34*(1-t)*rnd(),seg)}
 for(const m of[leafN,leafF])for(let k=0;k<3;k++){const a=k*PI/3,c=cos(a)*.50,s=sin(a)*.50;quad(m,[-c,14.4,-s],[-c,18,-s],[c,18,s],[c,14.4,s],[.2,.8,.2],[.42,.44,1,.06])}}
const fern=[],grass=[];for(const[m,u0,u1,w,h,n]of[[fern,.004,.496,.75,.95,3],[grass,.51,.995,.55,.8,2]])for(let k=0;k<n;k++){const a=k*PI/n+.3,c=cos(a)*w,s=sin(a)*w;quad(m,[-c,-.05,-s],[c,-.05,s],[c+.05,h,s],[-c+.05,h,-s],norm([-s*.2,1,c*.2]),[u0,.997,u1,.502])}
/* rodas: 0 pneu, 1 liga leve, 2 disco de freio, 3 borda polida */
const wh=[];{const pf=[[.150,.030,1],[.215,.055,1],[.236,.108,3],[.246,.120,3],[.250,.114,0],[.292,.128,0],[.322,.120,0],[.337,.098,0],[.342,.05,0],[.342,-.05,0],[.335,-.10,0],[.30,-.125,0],[.24,-.12,0]],n=40;for(let k=0;k<pf.length-1;k++)for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,[r0,z0,m]=pf[k],[r1,z1]=pf[k+1],l=hypot(r1-r0,z1-z0),nr=(z0-z1)/l,nz=(r1-r0)/l,P=(t,r,z)=>[cos(t)*r,sin(t)*r,z],N=t=>[cos(t)*nr,sin(t)*nr,nz];if(k==0)continue;for(const[t,r,z]of[[a,r0,z0],[b,r0,z0],[a,r1,z1],[b,r0,z0],[b,r1,z1],[a,r1,z1]])V(wh,P(t,r,z),N(t),m,0)}
 for(let s=0;s<10;s++){const g=(s>>1)/5*2*PI,a=g+(s%2?.17:-.17),h=g+(s%2?.05:-.05),A=(r,t,z)=>[cos(t)*r,sin(t)*r,z],q=(r,t,o,z)=>{const c=A(r,t,z);return[c[0]-sin(t)*o,c[1]+cos(t)*o,z]},w0=.016,w1=.0125;const f=[q(.035,h,-w0,.098),q(.232,a,-w1,.108),q(.232,a,w1,.108),q(.035,h,w0,.098)];quad(wh,f[0],f[1],f[2],f[3],[cos(a)*.12,sin(a)*.12,.98],[1,0,1,1]);for(const o of[-1,1])quad(wh,q(.035,h,w0*o,.098),q(.232,a,w1*o,.108),q(.232,a,w1*o*1.6,.045),q(.035,h,w0*o*1.6,.045),[-sin(a)*o,cos(a)*o,.25],[1,0,1,1])}
 const disc=(r0,r1,z,m,nz=1)=>{for(let i=0;i<28;i++){const a=i/28*2*PI,b=(i+1)/28*2*PI,P=(t,r)=>[cos(t)*r,sin(t)*r,z];quad(wh,P(a,r0),P(a,r1),P(b,r1),P(b,r0),[0,0,nz],[m,0,m,1])}};disc(0,.044,.106,3);disc(.044,.060,.098,1);disc(.06,.205,.040,2);disc(0,.246,-.01,0)}

/* ---------- cenário ---------- */
const uploadIx=(v,ix)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);attr(0,3,gl.FLOAT,false,32,0);attr(1,3,gl.FLOAT,false,32,12);attr(2,2,gl.FLOAT,false,32,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,ib,idx:ix.length,big:1}};
const pf=o=>{const P=PT.perfil;o=abs(o);if(o<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(o<=P[i][0])return mix(P[i-1][1],P[i][1],(o-P[i-1][0])/(P[i][0]-P[i-1][0]));return-99};
const ground=(o,i,p)=>max(grid(H,p[0],p[1]),at(i).y+pf(o));
const scene=()=>{const tv=new Float32Array(GN*GN*8),ti=new Uint32Array(G.n*G.n*6),cT=[],TB=15;let c=0;
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const k=j*GN+i,n=norm([H[j*GN+max(0,i-1)]-H[j*GN+min(G.n,i+1)],2*G.c,H[max(0,j-1)*GN+i]-H[min(G.n,j+1)*GN+i]]);tv.set([G.x0+i*G.c,H[k],G.z0+j*G.c,n[0],n[1],n[2],0,0],k*8)}
 for(let J=0;J<G.n;J+=TB)for(let I=0;I<G.n;I+=TB){cT.push([c,TB*TB*6,G.x0+(I+TB/2)*G.c,G.z0+(J+TB/2)*G.c,TB*G.c*.72]);for(let j=J;j<J+TB;j++)for(let i=I;i<I+TB;i++){const k=j*GN+i;ti.set([k,k+GN,k+1,k+1,k+GN,k+GN+1],c);c+=6}}
 const road=[],rail=[],cR=[],cG=[],PC=32,O3=(p,o,y)=>{const q=off(p,o);return[q[0],p.y+y,q[1]]},cen=T.map((p,i)=>{const u=at(i-4),w=at(i+4);return(u.tx*w.tz-u.tz*w.tx)/(8*T.st)});
 for(let i=0;i<TN;i++){if(i%PC==0){const m=at(min(i+PC/2,TN-1)),r=PC*T.st/2+30;for(const[c,l]of[[cR,road],[cG,rail]]){const n=l.length/8;if(c.length)c.at(-1)[1]=n-c.at(-1)[0];c.push([n,0,m.x,m.z,r])}}const a=T[i],b=at(i+1),s=i*T.st,e=s+T.st,up=p=>norm([-p.sl*p.tx,1,-p.sl*p.tz]),ua=up(a),ub=up(b),an=atan2(a.tz,a.tx);
  const st=(o1,y1,o2,y2)=>{for(const[p,o,y,u,n]of[[a,o1,y1,s,ua],[b,o1,y1,e,ub],[a,o2,y2,s,ua],[a,o2,y2,s,ua],[b,o1,y1,e,ub],[b,o2,y2,e,ub]])V(road,O3(p,o,y),n,u,o)};st(-HALF,0,HALF,0);
  for(const q of[-1,1]){const P=PT.perfil;for(let k=1;k<P.length;k++)st(q*P[k-1][0],P[k-1][1],q*P[k][0],P[k][1]);
   if(PT.piso==0){const pr=[[11.1,.42],[11,.48],[11,.54],[11.1,.59],[11.1,.63],[11,.68],[11,.74],[11.1,.80]];for(let k=0;k<7;k++){const[o1,y1]=pr[k],[o2,y2]=pr[k+1],dy=y2-y1,dv=o2-o1,l=hypot(dy,dv),n=[a.tz*q*dy/l,dv/l,-a.tx*q*dy/l];quad(rail,O3(a,q*o1,y1),O3(b,q*o1,y1),O3(b,q*o2,y2),O3(a,q*o2,y2),n,[0,0,0,1])}
    if(i%2==0){const p=O3(a,q*11.22,.34);boxm(rail,p[0],p[1],p[2],.05,.46,.07,1,an)}if(i%6==0){const p=O3(a,q*11.01,.61);boxm(rail,p[0],p[1],p[2],.045,.035,.012,2,an)}}
   if(PT.piso==1){const n=[a.tz*q,0,-a.tx*q],ex=cen[i]*q<-.009,m=ex?15:i%26<9?14:10,h=ex?1.15:.95,R=PT.rail-(ex?.5:0);quad(rail,O3(a,q*R,-.1),O3(b,q*R,-.1),O3(b,q*R,h),O3(a,q*R,h),n,[m,i%26/9,m,i%26/9+.111]);quad(rail,O3(a,q*R,h),O3(b,q*R,h),O3(b,q*(R+.3),h),O3(a,q*(R+.3),h),[0,1,0],[10,0,10,0]);
    if(i%3==0){const p=O3(a,q*(PT.rail+.45),1.9);boxm(rail,p[0],p[1],p[2],.03,1.4,.03,1,an)}if(abs(cen[i])>.0055)quad(rail,O3(a,q*6.55,.012),O3(a,q*7.5,.05),O3(b,q*7.5,.05),O3(b,q*6.55,.012),[0,1,0],[12,0,12,T.st/1.1])}}
  if(PT.piso!=1&&i%5==0&&abs(cen[i])*8*T.st>.40){const q=-Math.sign(cen[i]),so=PT.piso?8.6:12,c=O3(a,q*so,pf(so)),t=[a.tx,0,a.tz],n=[a.tz*q,0,-a.tx*q],P=(x,y,e=0)=>[c[0]+t[0]*x+n[0]*e,c[1]+1.5+y,c[2]+t[2]*x+n[2]*e];quad(rail,P(-.55,-.42),P(.55,-.42),P(.55,.42),P(-.55,.42),n,[5,0,5,1]);for(const y of[-1,1])quad(rail,P(-.34,.33*y,.02),P(-.04,.33*y,.02),P(.36,0,.02),P(.06,0,.02),n,[6,0,6,1]);boxm(rail,c[0]-n[0]*.05,c[1]+.7,c[2]-n[2]*.05,.035,.85,.035,1)}}
 cR.at(-1)[1]=road.length/8-cR.at(-1)[0];cG.at(-1)[1]=rail.length/8-cG.at(-1)[0];const fimG=rail.length/8;const p=T[0],an=atan2(p.tz,p.tx);
 if(PT.piso==0){for(const q of[-1,1]){const c=O3(p,q*12.1,0);const n=14;for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,P=(t,r,y)=>[c[0]+cos(t)*r,c[1]+y,c[2]+sin(t)*r];const f=(r0,y0,r1,y1,k)=>{const A=P(a,r0,y0),B=P(b,r0,y0),C=P(b,r1,y1),E=P(a,r1,y1),na=[cos(a),0,sin(a)],nb=[cos(b),0,sin(b)];for(const[v,m]of[[A,na],[B,nb],[C,nb],[A,na],[C,nb],[E,na]])V(rail,v,m,k,0)};f(.34,-.8,.28,6.6,7);f(.42,-.8,.42,.55,8)}}
  const c=O3(p,0,5.4);boxm(rail,c[0],c[1],c[2],.17,.24,13.1,7,an);for(let k=-6;k<6;k++){const f=o=>6.75+(abs(o)/13.8)**2.4*.7,o=(k+.5)*2.3,m=O3(p,o,f(o));boxm(rail,m[0],m[1],m[2],.24,.20,1.17,7,an);boxm(rail,m[0],m[1]+.27,m[2],.36,.085,1.19,8,an)}const d=O3(p,0,6.05);boxm(rail,d[0],d[1],d[2],.12,.42,.5,8,an)}
 else{const w=PT.piso==1?PT.rail+.7:7.6,arc=(i,m)=>{const p=at(i),an=atan2(p.tz,p.tx);for(const q of[-1,1]){const c=O3(p,q*w,2.8);boxm(rail,c[0],c[1],c[2],.35,3.6,.35,m,an)}const c=O3(p,0,6.4);boxm(rail,c[0],c[1],c[2],.35,.55,w,m,an);const d=O3(p,0,6.4);boxm(rail,d[0],d[1],d[2],.38,.40,w*.7,14,an)};arc(2,PT.piso==1?8:6);if(PT.fim)arc(floor(PT.fim*TN),5)}
 if(PT.piso==1){/* boxes, arquibancadas e prédios */
  const ins=(x,z)=>{let k=false;for(let i=0,j=TN-1;i<TN;j=i++){const a=T[i],b=T[j];if((a.z>z)!=(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)k=!k}return k},q0=ins(...off(T[0],40))?1:-1,free=(i,o)=>{const p=off(at(i),o);return grid(D,p[0],p[1])>abs(o)-6};
  const stand=(i,q)=>{const a=at(i),b=at(i+8),r=PT.rail+4;if(!free(i+4,q*(r+12)))return;const n=norm([a.tz*q*.55,.83,-a.tx*q*.55]),y0=1.2,P=(p,o,y)=>O3(p,q*o,y);quad(rail,P(a,r,y0),P(b,r,y0),P(b,r+11,y0+7.5),P(a,r+11,y0+7.5),n,[9,0,9,1]);const f=[a.tz*q,0,-a.tx*q];quad(rail,P(a,r,-2),P(b,r,-2),P(b,r,y0),P(a,r,y0),f,[10,0,10,0]);quad(rail,P(a,r+11,-3),P(b,r+11,-3),P(b,r+11,y0+11),P(a,r+11,y0+11),f,[10,0,10,0]);quad(rail,P(a,r+1.5,y0+11.6),P(b,r+1.5,y0+11.6),P(b,r+11.4,y0+10.8),P(a,r+11.4,y0+10.8),[0,1,0],[0,0,0,1]);for(const p of[a,b]){quad(rail,P(p,r,-2),P(p,r+11,-3),P(p,r+11,y0+7.5),P(p,r,y0),[p.tx,0,p.tz],[10,0,10,0]);}};
  for(let k=-6;k<5;k++)stand(k*9+4,-q0);for(let i=60;i<TN-60;i+=1)if(abs(cen[i])>.013&&(i-(stand.l||0))>150){stand.l=i;const q=-Math.sign(cen[i]);stand(i-9,q);stand(i,q)}
  for(let k=-5;k<5;k++){const i=k*9+4,a=at(i),b=at(i+9),r=PT.rail+7,q=q0;if(!free(i+4,q*(r+10)))continue;const n=[a.tz*q,0,-a.tx*q],P=(p,o,y)=>O3(p,q*o,y);quad(rail,P(a,r,-1),P(b,r,-1),P(b,r,3.6),P(a,r,3.6),n,[16,0,16,1]);quad(rail,P(a,r,3.6),P(b,r,3.6),P(b,r,7.6),P(a,r,7.6),n,[11,0,11,1]);quad(rail,P(a,r-2.4,7.8),P(b,r-2.4,7.8),P(b,r+10,7.8),P(a,r+10,7.8),[0,1,0],[10,0,10,0]);quad(rail,P(a,r-2.4,7.3),P(b,r-2.4,7.3),P(b,r-2.4,7.8),P(a,r-2.4,7.8),n,[14,k*.1,14,k*.1+.1]);for(const p of[a,b])quad(rail,P(p,r,-1),P(p,r+10,-1),P(p,r+10,7.8),P(p,r,7.8),[p.tx,0,p.tz],[10,0,10,0])}
  if(PT.predios)for(let k=0;k<170;k++){const x=G.x0+rnd()*G.n*G.c,z=G.z0+rnd()*G.n*G.c,d=grid(D,x,z);if(d<230)continue;const h=6+rnd()**3*34;boxm(rail,x,grid(H,x,z)+h-3,z,6+rnd()*9,h,6+rnd()*9,11,rnd()*3)}}
 cG.push([fimG,rail.length/8-fimG,0,0,-1]);const o={terr:uploadIx(tv,ti),road:upload(road),rail:upload(rail)};o.road.ch=cR;o.rail.ch=cG;o.terr.ch=cT;return o};
/* cerejeira: tronco, galhos e cachos de flores */
const barkS=[],florN=[],florF=[];
{const tube=(a,b,r0,r1)=>{const d=norm(sub(b,a)),u=norm(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),w=cross(d,u),n=7;for(let i=0;i<n;i++){const N=t=>[0,1,2].map(k=>u[k]*cos(t)+w[k]*sin(t)),A=i/n*2*PI,B=(i+1)/n*2*PI,na=N(A),nb=N(B),P=(c,m,r)=>c.map((v,k)=>v+m[k]*r),l=hypot(...sub(b,a));for(const[p,m,x,y]of[[P(a,na,r0),na,i/n,0],[P(a,nb,r0),nb,(i+1)/n,0],[P(b,na,r1),na,i/n,l*.5],[P(a,nb,r0),nb,(i+1)/n,0],[P(b,nb,r1),nb,(i+1)/n,l*.5],[P(b,na,r1),na,i/n,l*.5]])V(barkS,p,m,x,y)}};
 const tips=[];const grow=(p,d,l,r,k)=>{const q=p.map((v,i)=>v+d[i]*l);tube(p,q,r,r*.66);if(k==0){tips.push(q);return}const n=k==3?4:3;for(let i=0;i<n;i++){const a=(i+rnd()*.7)/n*2*PI,s=.62+rnd()*.28,m=norm([d[0]*.55+cos(a)*s,d[1]*.55+.30+rnd()*.2,d[2]*.55+sin(a)*s]);grow(q,m,l*(.66+rnd()*.16),r*.62,k-1)}if(k<3)tips.push(q)};grow([0,-.4,0],norm([.08,1,.04]),2.35,.24,3);
 const ce=[0,3.6,0],put=(m,c,s)=>{const o=norm(sub(c,ce)),z=norm([o[0]+(rnd()-.5)*1.5,o[1]+(rnd()-.5)*1.5,o[2]+(rnd()-.5)*1.5]),x=norm(cross([.1,1,.2],z)),y=cross(z,x),P=(a,b)=>c.map((v,k)=>v+(x[k]*a+y[k]*b)*s),n=norm([o[0],o[1]+.35,o[2]]);quad(m,P(-1,-1),P(1,-1),P(1,1),P(-1,1),n,[0,1,1,0])};
 const J=(p,r)=>p.map(v=>v+(rnd()-.5)*r);for(const t of tips){for(let k=0;k<4;k++)put(florN,J(t,1.0),.52+rnd()*.34);if(rnd()<.62)put(florF,J(t,.9),.95+rnd()*.4)}}
/* ---------- plantas e pedras: listas completas; a cada instante só as próximas são enviadas ---------- */
let trees=[],saks=[],low=[[],[]],rocks=[];
const sow=()=>{seed=11;trees=[];saks=[];low=[[],[]];rocks=[];const edge=PT.perfil.at(-1)[0],near0=PT.piso>1?9.6:PT.piso==1?PT.rail+5:12.5,wet=y=>PT.lago&&y<.5;
 const along=(n,far,fn)=>{for(let k=0;k<n;k++){const i=floor(rnd()*TN),o=(rnd()<.5?-1:1)*(near0+rnd()**1.6*far),p=off(T[i],o);if(grid(D,p[0],p[1])<min(abs(o),edge+4)-3)continue;const y=ground(o,i,p);if(!wet(y))fn(p,y,i)}};
 if(PT.piso==0){const X=G.n*G.c-40;for(let k=0;k<30000&&trees.length<2300*min(1.25,PT.abeto);k++){const x=G.x0+20+rnd()*X,z=G.z0+20+rnd()*X,d=grid(D,x,z),h=grid(H,x,z);if(d<17.5||wet(h-1)||noise(x*.02+5,z*.02)<.36-.16*(PT.abeto-1)||(d>74&&rnd()<.45))continue;trees.push([x,h-.15,z,.62+rnd()*.75,rnd()*6.28,.75+rnd()*.5])}}
 else{along(PT.abeto*TN*1.9,90,(p,y)=>trees.push([p[0],y-.15,p[1],.62+rnd()*.75,rnd()*6.28,.75+rnd()*.5]));along(PT.copas*TN*.9,95,(p,y)=>saks.push([p[0],y-.1,p[1],1.15+rnd()*.85,rnd()*6.28,.75+rnd()*.45]))}
 for(let i=0;i<TN;i+=3)for(const q of[-1,1]){const o=q*(near0+2.4+rnd()*6),p=off(T[i],o),nr=i<TN*.22||i>TN*.88;if(grid(D,p[0],p[1])<near0+1||rnd()>PT.flor[nr?0:1])continue;const h=ground(o,i,p);if(!wet(h))saks.push([p[0],h-.1,p[1],.85+rnd()*.45,rnd()*6.28,.88+rnd()*.16])}
 if(PT.pedras)along(TN*1.6,70,(p,y)=>rocks.push([p[0],y-.1,p[1],.25+rnd()**4*2.6,rnd()*6.28,.7+rnd()*.5]));
 const g0=PT.piso==1?17.2:PT.piso>1?8.3:11.3;if(!PT.neve)for(let i=0;i<TN;i++)for(const q of[-1,1])for(let k=0;k<(touch?18:30);k++){const o=q*(g0+rnd()**1.8*13),p=off(T[i],o);if(grid(D,p[0],p[1])<g0-3)continue;const y=ground(o,i,p);if(PT.lago&&y<.35)continue;const f=noise(p[0]*.13,p[1]*.13)>.70&&abs(o)>g0+1.2&&PT.piso!=4?0:1;low[f].push([p[0],y-.04,p[1],f?.32+rnd()*.55+(abs(o)>g0+1.2?.25:0):.5+rnd()*.6,rnd()*6.28,1.0+rnd()*.9])}};
const rock=[];{const N=11,P=(i,j)=>{const a=i/N*2*PI,b=j/7*PI,d=[sin(b)*cos(a),cos(b),sin(b)*sin(a)],r=.72+.42*noise(d[0]*1.9+5+d[1],d[2]*1.9+d[1]*2.3+9);return[d.map((v,k)=>v*r*(k==1?.72:1)),d]};for(let j=0;j<7;j++)for(let i=0;i<N;i++){const A=P(i,j),B=P(i+1,j),C=P(i+1,j+1),E=P(i,j+1);for(const t of[[A,B,C],[A,C,E]]){let n=norm(cross(sub(t[1][0],t[0][0]),sub(t[2][0],t[0][0])));if(dot(n,t[0][1])<0)n=n.map(v=>-v);for(const[v,d]of t)V(rock,v,norm(n.map((k,q)=>k+d[q]*.5)),0,0)}}}
const mkI=()=>gl.createBuffer(),IB=Object.fromEntries('n f a fe g sn sf sa ia ib r'.split(' ').map(k=>[k,mkI()]));
const card=(w,h,y)=>{const m=[];for(let k=0;k<3;k++){const a=k*PI/3,c=cos(a)*w,s=sin(a)*w;quad(m,[-c,y,-s],[c,y,s],[c,y+h,s],[-c,y+h,-s],[0,1,0],[0,0,1,1])}return m};
const M={terr:null,road:null,rail:null,bark:upload(bark,IB.a),leafN:upload(leafN,IB.n),leafF:upload(leafF,IB.f),leafA:upload(leafF,IB.a),barkS:upload(barkS,IB.sa),florN:upload(florN,IB.sn),florF:upload(florF,IB.sf),florA:upload(florF,IB.sa),fern:upload(fern,IB.fe),rock:upload(rock,IB.r),grass:upload(grass,IB.g),impA:upload(card(4.5,18,-.5),IB.ia),impB:upload(card(5,8.5,-.5),IB.ib),wheel:upload(wh),one:upload(bark),oneL:upload(leafF),oneS:upload(barkS),oneF:upload(florN),
 lake:upload((()=>{const m=[];quad(m,[-4000,0,-4000],[4000,0,-4000],[4000,0,4000],[-4000,0,4000],[0,1,0]);return m})()),car:null};
/* o que está fora da vista não é desenhado: cone horizontal da câmera, com folga */
const vista={x:0,z:0,c:1,s:0,t:1e3,sx:0,sz:0,a:0};
const ve=(x,z,r)=>{const dx=x-vista.x,dz=z-vista.z,f=dx*vista.c+dz*vista.s;return f>-r&&abs(dz*vista.c-dx*vista.s)<max(0,f)*vista.t+r*1.15};
const mira=(eye,tg,fov,s0)=>{const dx=tg[0]-eye[0],dz=tg[2]-eye[2],h=hypot(dx,dz)||1e-6,pi=abs(tg[1]-eye[1])/h;vista.x=eye[0];vista.z=eye[2];vista.c=dx/h;vista.s=dz/h;vista.a=atan2(dz,dx);vista.t=!begun||pi>.36?1e3:Math.tan(Math.atan(Math.tan(fov/2)*W/Hh*1.3)+.11);vista.sx=s0[0];vista.sz=s0[2]};
/* trechos de pista, muretas e terreno: junta os vizinhos visíveis em poucas chamadas */
const trechos=m=>{const go=t=>{const o=[];for(const c of m.ch){if(!t(c))continue;const u=o.at(-1);if(u&&u[0]+u[1]==c[0])u[1]+=c[1];else o.push([c[0],c[1]])}return o};m.vs=go(c=>c[4]<0||ve(c[2],c[3],c[4]));m.ss=go(c=>c[4]<0||hypot(c[2]-vista.sx,c[3]-vista.sz)<c[4]+SR*1.42+14)};
let buf=new Float32Array(6*4096),bn=0;const poe=(a,i)=>{if(bn+6>buf.length){const b=new Float32Array(buf.length*2);b.set(buf);buf=b}for(let k=0;k<6;k++)buf[bn++]=a[i+k]};
const manda=(b,kv,...ms)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,buf.subarray(0,bn),gl.DYNAMIC_DRAW);for(const m of ms){m.k=bn/6;m.kv=kv??m.k}};
const LC=16;let cull=[1e9,0,0,0],PV={};
const prepara=()=>{PV.t=new Float32Array(trees.flat());PV.s=new Float32Array(saks.flat());PV.r=new Float32Array(rocks.flat());PV.l=low.map(L=>{const m=new Map();for(const t of L){const k=floor(t[0]/LC)*8192+floor(t[2]/LC);let c=m.get(k);if(!c)m.set(k,c=[]);c.push(...t)}for(const[k,c]of m)m.set(k,new Float32Array(c));return m});low=[[],[]]};
const niveis=(L,e,r1,r2,n,f,a,i,mn,mf,ma,mi)=>{const A=[],B=[],C=[];r1*=r1;r2*=r2;for(let k=0;k<L.length;k+=6){const x=L[k],z=L[k+2],d=(x-e[0])**2+(z-e[2])**2,v=ve(x,z,9);if(d>=r2){if(v)C.push(k)}else if(v)(d<r1?A:B).push(k);else if((x-vista.sx)**2+(z-vista.sz)**2<7000)C.x=(C.x||[]),C.x.push(k)}
 bn=0;for(const k of A)poe(L,k);manda(n,null,mn);bn=0;for(const k of B)poe(L,k);manda(f,null,mf);bn=0;for(const k of A)poe(L,k);for(const k of B)poe(L,k);const kv=bn/6;for(const k of C.x||[])poe(L,k);manda(a,kv,...ma);bn=0;for(const k of C)poe(L,k);manda(i,null,mi)};
const plantsNear=e=>{let da=abs(vista.a-cull[2]);if(da>PI)da=2*PI-da;if((e[0]-cull[0])**2+(e[2]-cull[1])**2<16&&da<.075&&cull[3]==vista.t)return;cull=[e[0],e[2],vista.a,vista.t];
 niveis(PV.t,e,touch?24:38,touch?62:85,IB.n,IB.f,IB.a,IB.ia,M.leafN,M.leafF,[M.bark,M.leafA],M.impA);niveis(PV.s,e,touch?34:50,touch?75:95,IB.sn,IB.sf,IB.sa,IB.ib,M.florN,M.florF,[M.barkS,M.florA],M.impB);
 bn=0;const R=PV.r;for(let k=0;k<R.length;k+=6)if((R[k]-e[0])**2+(R[k+2]-e[2])**2<(20+R[k+3]*70)**2)poe(R,k);manda(IB.r,null,M.rock);
 const q=touch?36:52,a=floor((e[0]-q)/LC),b=floor((e[0]+q)/LC),c=floor((e[2]-q)/LC),d=floor((e[2]+q)/LC);[[IB.fe,M.fern],[IB.g,M.grass]].forEach(([ib,m],w)=>{bn=0;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const C=PV.l[w].get(i*8192+j);if(!C||!ve((i+.5)*LC,(j+.5)*LC,LC*.71+5))continue;for(let k=0;k<C.length;k+=6)if((C[k]-e[0])**2+(C[k+2]-e[2])**2<q*q&&ve(C[k],C[k+2],5.5))poe(C,k)}manda(ib,null,m)})};
const world=id=>{buildTrack(PISTAS[id]);buildLand();seed=5;for(const k of['terr','road','rail'])if(M[k]){gl.deleteVertexArray(M[k].vao);gl.deleteBuffer(M[k].vb);M[k].ib&&gl.deleteBuffer(M[k].ib)}Object.assign(M,scene());sow();prepara();cull=[1e9,0,0,0];skN=skI=0;puffs.length=0;mapFit();bake()};
let skyO=null;const bake=()=>{if(!skyO){const w=min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),h=w>>2;skyO=fbT(tex(w,h),w,h);gl.bindTexture(gl.TEXTURE_2D,skyO.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)}setup(PB,ID,[0,0,0]);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,skyO.f);gl.viewport(0,0,skyO.w,skyO.h);full();gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}return{p,u}};
let fxOk=null,PF2,PR,PB,PM,PS,PZ,PI2,PP,PD,PU,PO;
const tex=(w,h,mip,hdr=HDR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?floor(Math.log2(max(w,h)))+1:1,hdr?gl.RGBA16F:gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of['WRAP_S','WRAP_T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl.CLAMP_TO_EDGE);return t};
const fbT=(t,w,h,z)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let r;if(z){r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}return{f,t,w,h,r}};
let W,Hh,q=1,A=null;
const size=()=>{const d=foto?.esc||min(devicePixelRatio||1,touch?1.6:1.75)*q;const w=max(64,Math.round(innerWidth*d)),h=max(64,Math.round(innerHeight*d));if(A&&w==W&&h==Hh)return;W=cv.width=w;Hh=cv.height=h;
 if(A){gl.deleteTexture(A.main.d);for(const o of[A.main,A.refl,A.fx,...A.bl]){gl.deleteFramebuffer(o.f);gl.deleteTexture(o.t);if(o.r)gl.deleteRenderbuffer(o.r)}gl.deleteFramebuffer(A.ms.f);A.ms.r.forEach(r=>gl.deleteRenderbuffer(r))}
 A={main:fbT(tex(w,h),w,h),bl:[]};{const t=A.main.d=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,w,h);for(const[k,v]of[['MIN_FILTER','NEAREST'],['MAG_FILTER','NEAREST'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);gl.bindFramebuffer(gl.FRAMEBUFFER,A.main.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0)}const fw=max(32,w>>1),fh=max(32,h>>1);A.fx=fbT(tex(fw,fh),fw,fh);const rw=max(32,w>>1),rh=max(32,h>>1);A.refl=fbT(tex(rw,rh,true),rw,rh,true);
 const fmt=HDR?gl.RGBA16F:gl.RGBA8,sm=min(touch?2:4,gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)[0]||0),f=gl.createFramebuffer(),c=gl.createRenderbuffer(),z=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);A.ms={f,r:[c,z],sm};
 let a=w,b=h;for(let i=0;i<6;i++){a=max(2,a>>1);b=max(2,b>>1);A.bl.push(fbT(tex(a,b),a,b))}};
addEventListener('resize',()=>A&&size());

/* ---------- física: modelo de bicicleta, 120 passos por segundo ---------- */
const mk=()=>({x:0,z:0,a:0,vx:0,vy:0,w:0,st:0,spin:0,loc:null,prog:0,lap:1,lt:0,tot:0,fin:0,score:0,dp:0,mult:1,dist:0,dir:0,grace:0,beta:0,gas:0,hand:0,last:[null,null],cam:0,br:0,roll:0,pitch:0,k:CARROS.kaze,id:'kaze',cor:0,rec:0});
const mkIn=()=>({left:0,right:0,gas:0,brake:0,hand:0,ax:0}),ME=mk(),IN=mkIn();let RV=[]; /* RV: adversários */
let S=ME,I=IN,vez=0,running=false,race=false,cd=0,done=false;
const as=(c,i,f)=>{S=c;I=i;try{return f()}finally{S=ME;I=IN}};
const place=(i,lat=0)=>{const p=at(i),q=off(p,lat);S.x=q[0];S.z=q[1];S.a=atan2(p.tz,p.tx);S.vx=S.vy=S.w=S.st=0;S.loc=locate(S.x,S.z,i);S.cam=S.a;S.last=[null,null];S.dp=0;S.mult=1;S.dist=0;S.dir=0};
const GAPR=4; /* segundos entre as largadas do rally */
const restart=()=>{const g=(c,i,l,o=0)=>as(c,c==ME?IN:c.in,()=>{place(i,l);S.prog=S.loc.s-(i<0?T.len:0);S.lap=1;S.lt=S.tot=S.fin=S.score=0;S.gas=0;S.espera=o;S.par=0;S.sp=[]}),n=RV.length,ral=opt.modo=='rally';
 if(ral&&race){vez=min(n,n<2?1:Math.round(n*.55));RV.forEach((c,k)=>{const o=k<vez?k:k+1;g(c,2-max(0,o-vez)*3,0,o*GAPR+(k<vez?0:3))});g(ME,2,0,vez*GAPR);const lim=max(0,vez*GAPR-1)*120;for(let k=0;k<lim;k++)rivais(1/120,true);for(const c of RV)if(c.espera>0)as(c,c.in,()=>{place(-6-RV.indexOf(c)%9*3,0);S.prog=S.loc.s-T.len})}
 else{RV.forEach((c,k)=>g(c,1-(k>>1)*4-(k%2)*2,k%2?2.6:-2.6));g(ME,race?1-(n>>1)*4-(n%2)*2:2,race?(n%2?2.6:-2.6):0)}
 done=false;cd=opt.modo=='drift'?0:3.6;if(!cd)say('Vai!',900);skN=skI=0;puffs.length=0};
/* move todos os adversários um passo */
const rivais=(dt,antes)=>{for(const c of RV){if(c.espera>0){c.espera-=dt;if(c.espera>0)continue;if(!antes&&opt.modo=='rally')as(c,c.in,()=>{place(2,0);S.prog=S.loc.s})}
  as(c,c.in,()=>{pilot(S.fin?.6:S.nv,S.pc,antes?RV:TODOS());step(dt,true);if(!S.fin){S.tot+=dt;if(opt.modo=='rally'){const k=floor(S.prog/60);if(S.sp[k]==null)S.sp[k]=S.tot}if(S.prog>=(PT.fim||PT.voltas)*T.len)S.fin=S.tot}S.par=S.vx<1.2?S.par+dt:0;if(S.par>3&&!TODOS().some(o=>o!=S&&!(o.espera>0)&&hypot(o.x-S.x,o.z-S.z)<6)){const p=S.prog;place(S.loc.i,clamp(S.loc.lat,-PT.meia+1.3,PT.meia-1.3));S.prog=p;S.vx=6;S.par=0}})}
 if(!antes){const t=TODOS();for(let z=0;z<2;z++)for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i],b=t[j];if(!(a.espera>0||b.espera>0)&&abs(a.x-b.x)<5&&abs(a.z-b.z)<5)bump(a,b)}}};
const TODOS=()=>TODOS.l||=[ME,...RV];
/* classificação: na corrida vale a posição na pista; no rally, o tempo no mesmo ponto da etapa */
const tempoEm=(c,p)=>{const k=max(0,floor(p/60));return c.sp[k]??(c.pc.t[min(TN-1,floor(p/T.st))]/c.nv+1.5)};
const lugar=()=>{if(opt.modo!='rally')return 1+RV.filter(c=>c.fin&&!ME.fin||(!!c.fin==!!ME.fin&&(c.fin?c.fin<ME.fin:c.prog>ME.prog))).length;const p=max(0,floor(ME.prog/60)*60);return 1+RV.filter(c=>c.fin&&ME.fin?c.fin<ME.fin:tempoEm(c,p)<(ME.sp[floor(p/60)]??ME.tot)).length};
const say=(t,ms=1800)=>{const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>m.classList.remove('on'),ms)};
let rec={};try{rec=JSON.parse(localStorage.getItem('touge-lago')||'{}')||{}}catch{}
const saveRec=()=>{try{localStorage.setItem('touge-lago',JSON.stringify(rec))}catch{}};
const recOf=()=>cur().pista=='lago'?rec:((rec.pistas??={})[cur().pista]??={});
const fmt=t=>floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0'),num=v=>Math.round(v).toLocaleString('pt-BR');
const bank=()=>{if(S.dp>40){const v=S.dp*S.mult;S.score+=v;if(v>600&&opt.modo=='drift')say('+'+num(v),1100)}S.dp=0;S.mult=1;S.dist=0;S.dir=0};
const step=(dt,film)=>{const fora=abs(S.loc.lat)>PT.sup,G9=PT.mu*(fora?mix(1,PT.fora,.7):1),GR=G9*(opt.modo=='drift'&&!film?.95:1);
 const inp=clamp(I.right-I.left+I.ax,-1,1),v=hypot(S.vx,S.vy);
 S.beta=v>2?atan2(S.vy,abs(S.vx)):0;S.gas=mix(S.gas,I.gas,dt*10);S.hand=I.hand;S.br=mix(S.br,I.brake||I.hand?1:0,dt*14);
 const lim=mix(.58,.24,smooth(4,40,v));let tgt=inp*lim;if(S.vx>5)tgt+=S.beta*.78;
 S.st+=clamp(clamp(tgt,-.78,.78)-S.st,-dt*5,dt*5);
 const slide=smooth(.12,.45,abs(S.beta));
 let ax=S.gas*S.k.pw*(1-S.vx/S.k.vm)*(fora?PT.fora:1)*min(1,PT.mu+.16)-S.vx*abs(S.vx)*.0009-S.vx*.03-S.loc.sl*7*(cos(S.a)*S.loc.tx+sin(S.a)*S.loc.tz);
 if(I.brake)ax+=S.vx>.4?-11*min(1.2,PT.mu):(S.vx>-7?-5:0);else if(S.vx<0)ax+=3;if(I.hand)ax-=Math.sign(S.vx)*3.4;
 if(abs(S.vx)>3.5&&S.vx>0){
  const tyre=(s,B,C,Dd)=>-Dd*sin(C*Math.atan(B*s));
  const sf=atan2(S.vy+1.25*S.w,S.vx)-S.st,sr=atan2(S.vy-1.35*S.w,S.vx);
  const cap=S.k.gr*GR*(I.hand?.42:1)*(1-.30*S.gas*smooth(.05,.3,abs(sr)));
  const Ff=tyre(sf,9,1.35,S.k.gf*G9),Fr=tyre(sr,10,1.35,cap);
  const ay=.5*(Ff*cos(S.st)+Fr);let dw=(1.25*Ff*cos(S.st)-1.35*Fr)*.5/1.55;
  dw-=S.w*(.8+2.6*slide);if(abs(S.beta)>.75)dw+=Math.sign(S.beta)*(abs(S.beta)-.75)*22; /* evita rodar */
  ax-=.5*Ff*sin(S.st)*.55;ax+=slide*S.gas*4.2*min(1,G9);if(fora&&PT.piso==1)ax-=S.vx*.10;
  const a=S.vx+(ax+S.w*S.vy)*dt,b=S.vy+(ay-S.w*S.vx)*dt;S.vx=a;S.vy=b;S.w+=dw*dt;
 }else{S.vx+=ax*dt;S.vy*=exp(-dt*7);S.w=mix(S.w,S.vx*tan(S.st)/2.6,dt*12);if(!I.gas&&!I.brake)S.vx*=exp(-dt*1.2)}
 S.a+=S.w*dt;let c=cos(S.a),s=sin(S.a);S.x+=(S.vx*c-S.vy*s)*dt;S.z+=(S.vx*s+S.vy*c)*dt;
 const o=S.loc;let L=locate(S.x,S.z,o.i);
 if(abs(L.lat)>WALL){const q=Math.sign(L.lat),nx=-L.tz*q,nz=L.tx*q,over=abs(L.lat)-WALL;S.x-=nx*over;S.z-=nz*over;
  let X=S.vx*c-S.vy*s,Z=S.vx*s+S.vy*c;const vn=X*nx+Z*nz;
  if(vn>0){X-=nx*vn*1.25;Z-=nz*vn*1.25;const k=1-min(.35,vn*.03);X*=k;Z*=k;S.vx=X*c+Z*s;S.vy=-X*s+Z*c;const al=c*nx+s*nz;S.w+=(-al*(c*-nz+s*nx)>0?1:-1)*min(1.2,vn*.12)*(abs(al)>.12?1:0)*(1);
   if(vn>2.5&&!film){if(S.dp>60&&opt.modo=='drift')say('Combo perdido',1100);S.dp=0;S.mult=1;S.dist=0;S.dir=0;thud(vn);if(S==ME){abalo=min(1,max(abalo,vn*.06));if(PT.piso<2)faisca(S.x+nx*1,L.y+.6,S.z+nz*1,min(30,6+vn*3|0),X,Z)}}}
  L=locate(S.x,S.z,L.i)}
 S.loc=L;S.spin+=S.vx/.34*dt;let ds=L.s-(S.prog%T.len+T.len)%T.len;if(ds>T.len/2)ds-=T.len;if(ds<-T.len/2)ds+=T.len;S.prog+=ds;if(film)return;S.lt+=dt;S.tot+=dt;if(opt.modo=='rally'){const k=floor(S.prog/60);if(k>=0&&S.sp[k]==null)S.sp[k]=S.tot}
 if(PT.fim){if(!S.fin&&S.prog>=PT.fim*T.len){bank();S.fin=S.tot;const R=recOf();if(!R.time||S.fin<R.time){R.time=S.fin;saveRec()}say(fmt(S.fin),1500);finish()}}
 else if(S.prog>=S.lap*T.len){bank();const R=recOf(),nt=!R.time||S.lt<R.time,ns=S.score>(R.score||0),dr=opt.modo=='drift',m=dr?medal(S.score):-1;say(dr?num(S.score)+' pontos'+(m>=0?' · '+MED[m]:'')+(ns&&m<0?' · recorde':''):fmt(S.lt)+(nt?' · recorde':''),3600);
  if(nt)R.time=S.lt;if(ns)R.score=S.score;S.best=min(S.best||1e9,S.lt);saveRec();S.lap++;S.lt=0;S.score=0;if(race&&S.lap>PT.voltas){S.fin=S.tot;finish()}}
 /* pontuação */
 const an=abs(S.beta);if(an>.157&&S.vx>6){const d=Math.sign(S.beta);if(S.dir&&d!=S.dir&&S.dist>8){S.mult=min(3,S.mult+.5);S.dist=0}S.dir=d;S.dist+=v*dt;S.dp+=v*min(an,.9)*dt*26;S.grace=1.3}
 else if(S.dp&&(S.grace-=dt)<0)bank();
};

/* piloto automático: segue o traçado ideal; nv é o ritmo */
const pilot=(nv,pc,outros)=>{const v=S.vx,i=S.loc.i,p=at(i+Math.round((5+v*.36)/T.st));let tx=p.lx,tz=p.lz,lim=1e9;const cs=cos(S.a),sn=sin(S.a);
 /* escolhe a faixa: segue o traçado, mas guarda distância lateral de quem está ao lado ou logo à frente */
 if(outros){const me=S.loc.lat,livre=PT.piso==1?PT.meia+.2:PT.meia-1;let q=p.o+(S.faixa||0);const v2=[];for(const o of outros){if(o==S||o.espera>0)continue;const dx=o.x-S.x,dz=o.z-S.z;if(abs(dx)>45||abs(dz)>45)continue;const f=dx*cs+dz*sn,dv=v-o.vx;if(f>-5.4&&f<9+max(0,dv)*1.3+v*.12)v2.push([f,o,o.loc.lat])}
  v2.sort((a,b)=>abs(a[0])-abs(b[0]));for(const[f,o,l]of v2){if(abs(q-l)<2.55){const d=me-l,lado=abs(d)>1.1?Math.sign(d):abs(l)>1.6?-Math.sign(l):(q>=l?1:-1),n=l+lado*2.65;q=abs(n)<=livre?n:abs(l-lado*2.65)<=livre&&abs(d)<1.8?l-lado*2.65:clamp(n,-livre,livre)}
   if(f>3&&f<9.5&&abs(me-l)<1.9)lim=min(lim,max(4,o.vx+(f-5)*1.9))}
  const u=at(i+Math.round((v2.length?4+v*.42:5+v*.36)/T.st));q=clamp(q,-livre,livre);tx=u.x-u.tz*q;tz=u.z+u.tx*q}
 const e0=atan2(tz-S.z,tx-S.x)-S.a-S.beta,e=atan2(sin(e0),cos(e0));let vt=1e9;for(let k=0;k<4;k++)vt=min(vt,pc.v[(i+k+Math.round(v*.05))%TN]);vt=min(vt*nv,lim);I.ax=clamp(e*3.4,-1,1);I.gas=v<vt-.4?1:v<vt?.5:0;I.brake=v>vt*1.05+.5?1:0;I.hand=0;if(S.tonto>0){S.tonto-=1/120;I.gas*=.25;I.ax*=.45}};
/* batida: cada carro é um retângulo com massa; o choque muda a velocidade e faz girar */
let abalo=0;const CL=2.1,CW=.9,CI=1.75;
const bump=(A,B)=>{if(abs(A.loc.y-B.loc.y)>2.5)return;const dx=A.x-B.x,dz=A.z-B.z;if(dx*dx+dz*dz>21)return;
 const ca=cos(A.a),sa=sin(A.a),cb=cos(B.a),sb=sin(B.a),R=(c,s,x,z)=>CL*abs(c*x+s*z)+CW*abs(-s*x+c*z);let best=1e9,n=null;
 for(const[x,z]of[[ca,sa],[-sa,ca],[cb,sb],[-sb,cb]]){const d=dx*x+dz*z,o=R(ca,sa,x,z)+R(cb,sb,x,z)-abs(d);if(o<=0)return;if(o<best){best=o;const g=d<0?-1:1;n=[x*g,z*g]}}
 /* ponto de contato: média dos cantos que entraram no outro carro */
 let px=0,pz=0,k=0;for(const[P,c,s,Q,c2,s2]of[[A,ca,sa,B,cb,sb],[B,cb,sb,A,ca,sa]])for(const u of[-1,1])for(const v of[-1,1]){const x=P.x+c*u*CL-s*v*CW,z=P.z+s*u*CL+c*v*CW,ex=x-Q.x,ez=z-Q.z;if(abs(ex*c2+ez*s2)<=CL+.03&&abs(-ex*s2+ez*c2)<=CW+.03){px+=x;pz+=z;k++}}
 if(k){px/=k;pz/=k}else{px=(A.x+B.x)/2;pz=(A.z+B.z)/2}
 const h=best/2+.003;A.x+=n[0]*h;A.z+=n[1]*h;B.x-=n[0]*h;B.z-=n[1]*h;
 const W=(c,co,si)=>[c.vx*co-c.vy*si,c.vx*si+c.vy*co],va=W(A,ca,sa),vb=W(B,cb,sb),ra=[px-A.x,pz-A.z],rb=[px-B.x,pz-B.z],X=(r,n)=>r[0]*n[1]-r[1]*n[0],rel=()=>[va[0]-A.w*ra[1]-vb[0]+B.w*rb[1],va[1]+A.w*ra[0]-vb[1]-B.w*rb[0]];
 const push=(n,j)=>{va[0]+=n[0]*j;va[1]+=n[1]*j;vb[0]-=n[0]*j;vb[1]-=n[1]*j;A.w+=X(ra,n)*j/CI;B.w-=X(rb,n)*j/CI},mass=n=>1/(2+X(ra,n)**2/CI+X(rb,n)**2/CI);
 let v=rel(),vn=v[0]*n[0]+v[1]*n[1];if(vn<0){const j=-(1+(vn<-2?.24:0))*vn*mass(n);push(n,j);v=rel();const t=[-n[1],n[0]],vt=v[0]*t[0]+v[1]*t[1];push(t,clamp(-vt*mass(t),-j*.32,j*.32));
  for(const[c,w,co,si]of[[A,va,ca,sa],[B,vb,cb,sb]]){c.w=clamp(c.w,-3.6,3.6);c.vx=w[0]*co+w[1]*si;c.vy=-w[0]*si+w[1]*co;if(j>3.5&&c!=ME)c.tonto=min(1.1,max(c.tonto||0,.18+j*.055))}
  if(A==ME||B==ME){if(j>.9){thud(j*1.5);abalo=min(1,max(abalo,j*.075))}if(j>1.6)faisca(px,A.loc.y+.45,pz,min(26,4+j*3|0),(va[0]+vb[0])/2,(va[1]+vb[1])/2);if(j>2.2)for(let q=0;q<min(9,j);q++)puffs.length<215&&puffs.push({x:px,y:A.loc.y+.5,z:pz,vx:(Math.random()-.5)*4+vb[0]*.4,vz:(Math.random()-.5)*4+vb[1]*.4,l:0,m:.35+Math.random()*.5,a:.34,r:Math.random()*6.3})}}};

/* ---------- som: motor, pneus, chuva ---------- */
let AC,E,snd=true;
const audio=()=>{if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();const m=AC.createGain();m.gain.value=.5;m.connect(AC.destination);const N=(t)=>{const g=AC.createGain();g.gain.value=0;g.connect(m);return g},f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=500;f.Q.value=1.2;const sh=AC.createWaveShaper(),cu=new Float32Array(257);for(let i=0;i<257;i++)cu[i]=Math.tanh((i/128-1)*2.4);sh.curve=cu;const g=N();sh.connect(f);f.connect(g);
 const os=[[1,'sawtooth',.34],[.5,'sawtooth',.30],[.25,'triangle',.22],[1.505,'square',.08],[2.01,'sawtooth',.08]].map(([k,t,v])=>{const o=AC.createOscillator(),a=AC.createGain();o.type=t;a.gain.value=v;o.connect(a);a.connect(sh);o.start();return[o,k]});
 const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let pk=0;for(let i=0;i<d.length;i++){pk=pk*.86+(Math.random()*2-1)*.14;d[i]=(Math.random()*2-1)*.55+pk*1.6}const src=(ty,fr,Q)=>{const n=AC.createBufferSource(),fl=AC.createBiquadFilter(),ga=N();n.buffer=b;n.loop=true;fl.type=ty;fl.frequency.value=fr;fl.Q.value=Q;n.connect(fl);fl.connect(ga);n.start(0,Math.random());return[fl,ga]};
 E={m,f,g,os,b,skid:src('bandpass',900,2.4),rain:src('lowpass',420,.4),wet:src('bandpass',2600,.6),turbo:src('bandpass',3400,9)}}catch{AC=null}};
const thud=v=>{if(!E)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=E.b;f.type='lowpass';f.frequency.value=260;g.gain.setValueAtTime(min(1.6,v*.15),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(f);f.connect(g);g.connect(E.m);s.start(t,0,.4)};
let gear=1,cut=0;const sound=dt=>{if(!E)return;const t=AC.currentTime,v=max(0,S.vx),gs=[0,11,18.5,27,37,56].map(g=>g*max(1,S.k.vm/62));if(gear<5&&v>gs[gear]){gear++;cut=.14}else if(gear>1&&v<gs[gear-1]*.82)gear--;cut-=dt;const r=clamp((v-gs[gear-1]*.5)/(gs[gear]-gs[gear-1]*.5),0,1),hz=(54+r*170)*S.k.tom,on=running&&snd?1:0,G2=(x,k)=>x.gain.setTargetAtTime(k,t,.06);
 for(const[o,k]of E.os)o.frequency.setTargetAtTime(hz*k,t,.035);E.f.frequency.setTargetAtTime(300+r*700+S.gas*1300,t,.05);G2(E.g,on*(cut>0?.03:.09+.15*S.gas));G2(E.skid[1],on*(PT.piso>1?.15:1)*(S.vx>4?smooth(.14,.5,abs(S.beta))*.22+S.hand*.10:0));G2(E.rain[1],on*min(1,v/38)*.30);G2(E.wet[1],on*(min(1,v/38)*(PT.piso>1?.13:.035)+(PT.chuva?.05:0)));G2(E.turbo[1],on*S.gas*r*.10);E.turbo[0].frequency.setTargetAtTime(2400+r*2600,t,.1);E.m.gain.value=snd?.55:0};

/* ---------- entrada ---------- */
const KEY={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'hand'};
addEventListener('keydown',e=>{if(KEY[e.code]){if(running){I[KEY[e.code]]=1;e.preventDefault()}}else if(foto){if(e.code=='Escape')$('fRes').hidden?fechaFoto():$('fRes').hidden=true;return}else if(e.repeat)return;else if(e.code=='KeyR'&&running)place(ME.loc.i);else if(e.code=='Escape'||e.code=='KeyP')running?pause():paused()&&resume();else if(e.code=='Enter'&&!running&&ready&&!begun&&!document.activeElement.closest('button'))play()});
addEventListener('keyup',e=>{if(KEY[e.code]&&running)I[KEY[e.code]]=0});
for(const b of document.querySelectorAll('[data-k]')){const k=b.dataset.k,s=v=>e=>{e.preventDefault();I[k]=v;b.classList.toggle('on',!!v)};b.addEventListener('pointerdown',s(1));for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,s(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
document.addEventListener('touchmove',e=>e.target.closest?.('#folha,#fimL,#fBase,#fRes')||e.preventDefault(),{passive:false});
let padOn=false;const pad=()=>{const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!g||!running)return;const x=abs(g.axes[0])>.12?g.axes[0]:0,b=i=>g.buttons[i]?.value||0,use=x||b(7)>.05||b(6)>.05||b(0);if(use||padOn){I.ax=x;I.gas=b(7);I.brake=b(6)>.2?1:0;I.hand=b(0)?1:0;padOn=!!use}};
let begun=false,ready=false;const clear=()=>{for(const k in I)I[k]=0;document.querySelectorAll('[data-k].on').forEach(b=>b.classList.remove('on'))};
/* ---------- opções e menu ---------- */
let opt={modo:'drift',sel:{},rival:'facil',qtd:15,guia:true,fx:true};try{const o=JSON.parse(localStorage.getItem('touge-opcoes')||'{}');opt={...opt,...o,sel:o.sel||{}}}catch{}
if(!MODOS[opt.modo])opt.modo='drift';if(opt.rival!='nao'&&!NIVEL[opt.rival])opt.rival='nao';
const of=(o,m)=>Object.keys(o).filter(k=>o[k].modo==m);
for(const m in MODOS){const s=opt.sel[m]??={};if(CARROS[s.carro]?.modo!=m)s.carro=of(CARROS,m)[0];if(PISTAS[s.pista]?.modo!=m)s.pista=of(PISTAS,m)[0];s.cor=CARROS[s.carro].cores[s.cor]?s.cor:0}
const cur=()=>opt.sel[opt.modo],saveOpt=()=>{try{localStorage.setItem('touge-opcoes',JSON.stringify(opt))}catch{}};
if(![1,5,15].includes(+opt.qtd))opt.qtd=15;let pcMe,aba='modo',lift=.4,meta=[0,0,0];const paused=()=>!$('pausa').hidden,MED=['Bronze','Prata','Ouro'];
/* aplica carro, cor e rival escolhidos */
const pick=keep=>{const c=cur();ME.id=c.carro;ME.k=CARROS[c.carro];ME.cor=c.cor;pcMe=pace(ME.k);need(c.carro);if(!keep&&!begun){place(16);cy=null}setMeta()};
/* monta o grid: os mais rápidos largam na frente */
const NOMES=['Mori','Costa','Weber','Rossi','Virta','Lind','Otieno','Dubois','Novak','Silva','Tanaka','Meyer','Santos','Berg','Kimura'];
const grid16=()=>{RV=[];TODOS.l=null;if(!race)return;const ks=of(CARROS,opt.modo),n=+opt.qtd,b=NIVEL[opt.rival],pcs=Object.fromEntries(ks.map(k=>[k,pace(CARROS[k])])),base=ks.indexOf(ME.id);for(let k=0;k<n;k++){const id=ks[(base+1+k)%ks.length],c=mk();c.in=mkIn();c.id=id;c.k=CARROS[id];c.pc=pcs[id];c.cor=(k*2+(k/3|0)+1)%c.k.cores.length;c.nome=NOMES[k];c.num=2+(k*7+3)%96;c.nv=n<2?b:b+.04-.10*k/(n-1);c.faixa=((k*5)%7-3)*.35;RV.push(c);needL(id)}};
/* metas: pontos no drift, tempo no rally */
const setMeta=()=>{const km=T.len/1000;if(opt.modo=='drift')meta=[700,1800,3600].map(v=>Math.round(v*km/50)*50);else if(opt.modo=='rally'){let v=0,t=0;const n=floor(PT.fim*TN);for(let i=2;i<n;i++){v=min(pcMe.v[i],sqrt(v*v+2*ME.k.pw*.8*max(.05,1-v/ME.k.vm)*T.st));t+=T.st/max(4,v)}meta=[t*1.55,t*1.28,t*1.10]}};
const medal=v=>opt.modo=='drift'?(v>=meta[2]?2:v>=meta[1]?1:v>=meta[0]?0:-1):(v<=meta[2]?2:v<=meta[1]?1:v<=meta[0]?0:-1);
const TAGS={nao:['Sozinho','Voltas livres, valendo o melhor tempo'],facil:['Fácil','Bom para aprender'],medio:['Médio','Corrida disputada'],dificil:['Difícil','Quase sem erro']};
const mini=p=>{const x=p.pts.map(a=>a[0]),z=p.pts.map(a=>a[1]),a=min(...x),b=max(...x),c=min(...z),d=max(...z),k=min(56/(b-a),41/(d-c)),P=p.pts.map(q=>[((q[0]-(a+b)/2)*k+32).toFixed(1),((q[1]-(c+d)/2)*k+24).toFixed(1)]);return`<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M${P.join('L')}Z"/></svg>`};
const drawMenu=()=>{const c=cur(),b=(g,k,on,h)=>`<button data-g="${g}" data-v="${k}" aria-pressed="${on}">${h}</button>`,bs=(g,o,v,h)=>of(o,opt.modo).map(k=>b(g,k,v==k,h(o[k],k))).join('');
 $('oModo').innerHTML=Object.entries(MODOS).map(([k,m])=>b('modo',k,opt.modo==k,`<b>${m[0]}</b>`)).join('');$('nModo').textContent=MODOS[opt.modo][1]+'.';$('oPista').innerHTML=bs('pista',PISTAS,c.pista,p=>mini(p)+`<b>${p.nome}</b>`);$('oCarro').innerHTML=bs('carro',CARROS,c.carro,p=>`<b>${p.nome}</b>`);
 $('oCor').innerHTML=CARROS[c.carro].cores.map((x,i)=>`<button data-g="cor" data-v="${i}" aria-pressed="${c.cor==i}" aria-label="Cor ${i+1}" style="--c:rgb(${x.map(v=>Math.round(255*min(1,v*1.25)**(1/2.2)))})"></button>`).join('');$('oRival').innerHTML=Object.entries(TAGS).map(([k,t])=>b('rival',k,opt.rival==k,`<b>${t[0]}</b>`)).join('');
 const cr=opt.modo!='drift';$('oRival').hidden=!cr;$('oQtd').hidden=!cr||opt.rival=='nao';$('oQtd').innerHTML=[1,5,15].map(k=>b('qtd',k,opt.qtd==k,`<b>${k} ${k>1?'rivais':'rival'}</b>`)).join('');$('nRival').hidden=cr&&opt.rival!='nao';$('nRival').textContent=!cr?'No drift não há adversário: vale a sua pontuação.':opt.modo=='rally'?'Você contra o relógio, pelas medalhas.':'Voltas livres, valendo o melhor tempo.';
 $('oGuia').setAttribute('aria-pressed',opt.guia);$('oGuia').querySelector('span').textContent=opt.guia?'Ligado':'Desligado';$('oFx').setAttribute('aria-pressed',opt.fx);$('oFx').querySelector('span').textContent=opt.fx?'Ligados':'Desligados';const R=recOf(),m=opt.modo=='drift'?R.score:R.time,md=m&&opt.modo!='corrida'?medal(m):-1;
 $('best').textContent=!m?(opt.modo=='drift'?`Bronze com ${num(meta[0])} pontos`:opt.modo=='rally'?`Bronze abaixo de ${fmt(meta[0])}`:'Sem recorde nesta pista'):`Recorde: ${opt.modo=='drift'?num(m)+' pontos':fmt(m)}${md>=0?', '+MED[md].toLowerCase():''}`;tabs()};
const tabs=()=>{for(const k of['modo','carro','pista','rival']){$('p-'+k).hidden=aba!=k;$('t-'+k).setAttribute('aria-selected',aba==k)}const c=CARROS[cur().carro],p=PISTAS[cur().pista],t=aba=='modo'?[MODOS[opt.modo][0],p.nome+' com '+c.nome]:aba=='pista'?[p.nome,p.nota]:[c.nome,c.nota];$('nome').textContent=t[0];$('nCarro').textContent=t[1];$('selo').hidden=aba!='carro'&&aba!='rival';
 $('fichas').innerHTML=[['Força',(c.pw-7)/6.6],['Velocidade',(c.vm-48)/38],['Aderência',(c.gr-11.2)/3.7]].map(([n,v])=>`<div><span>${n}</span><i><u style="width:${Math.round(100*clamp(v,.08,1))}%"></u></i></div>`).join('');fit()};
/* centraliza o carro no espaço livre acima (ou ao lado) do painel */
const fit=()=>{const b=$('folha').getBoundingClientRect();if(!b.height)return;lift=tall()?1-(96+b.top)/innerHeight:b.width/innerWidth};addEventListener('resize',()=>begun||foto||fit());
for(const k of['modo','carro','pista','rival'])$('t-'+k).onclick=()=>{aba=k;tabs()};
const menuReady=()=>{$('go').textContent='Correr';$('go').disabled=false;drawMenu()};
const load=()=>{$('go').disabled=true;$('go').textContent='Preparando pista';ready=false;setTimeout(()=>{world(cur().pista);pick();settle();tP=performance.now();ready=true;menuReady()},60)};
$('menu').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b||!ready)return;const g=b.dataset.g,v=b.dataset.v,c=cur();if(g=='guia')opt.guia=!opt.guia;else if(g=='fx'){opt.fx=!opt.fx;settle()}else if(g=='cor')c.cor=+v;else if(g=='modo'){if(opt.modo==v)return;opt.modo=v}else if(g=='rival')opt.rival=v;else if(g=='qtd')opt.qtd=+v;else if(c[g]==v)return;else{c[g]=v;if(g=='carro')c.cor=0}
 saveOpt();if(g=='pista'||g=='modo'){drawMenu();load()}else{pick(true);drawMenu()}$('menu').querySelector(`[data-g="${g}"][aria-pressed=true],[data-g="${g}"]`)?.focus({preventScroll:true})});
const beep=f=>{if(!E||!snd)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);g.connect(E.m);o.start(t);o.stop(t+.3)};
const show=(...on)=>{for(const k of['menu','hud','pausa','fim','foto'])$(k).hidden=!on.includes(k)};
const start=()=>{audio();needL(opt.modo&&ME.id);const falta=opt.modo!='drift'&&opt.rival!='nao'?of(CARROS,opt.modo).filter(k=>!CARL[k]):[];if(falta.length&&(start.n=(start.n||0)+1)<4){$('go').disabled=true;$('go').textContent='Carregando adversários';Promise.all(falta.map(needL)).then(()=>{menuReady();start()});return}start.n=0;hud.t=-9;clear();race=opt.modo!='drift'&&opt.rival!='nao';pick(true);grid16();begun=true;restart();cy=null;ME.best=0;running=true;show('hud');$('lscore').textContent=opt.modo=='drift'?'Pontos na volta':race?'Posição':opt.modo=='rally'?'Etapa':'Melhor volta';$('nota').hidden=true;notes();document.activeElement?.blur()},play=start;
const resume=()=>{audio();clear();running=true;show('hud')},pause=()=>{running=false;clear();show('pausa');try{speechSynthesis.cancel()}catch{}},toMenu=()=>{running=false;begun=false;race=false;RV=[];TODOS.l=null;done=false;clear();pick();show('menu');drawMenu()};
const finish=()=>{done=true;clear();$('nota').hidden=true;setTimeout(()=>{if(!done)return;const ra=opt.modo=='rally',L=(PT.fim||PT.voltas)*T.len,ol=$('fimL');ol.innerHTML='';ol.hidden=!race;
 if(race){if(ra)for(const c of RV)if(!c.fin){let g=0;if(c.espera>0){c.espera=0;as(c,c.in,()=>{place(2,0);S.prog=S.loc.s})}as(c,c.in,()=>{while(S.prog<L&&g++<120*300){pilot(S.nv,S.pc);step(1/120,true);S.tot+=1/120}S.fin=S.tot})}
  const l=[ME,...RV].sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog),p=l.indexOf(ME)+1,t0=l[0].fin;$('fimT').textContent=p==1?'Você venceu':`Você chegou em ${p}º`;const m=ra?medal(ME.fin):-1;$('fimD').textContent=`Tempo: ${fmt(ME.fin)}.`+(m>=0?` Medalha de ${MED[m].toLowerCase()}.`:'');
  l.forEach((c,i)=>{const e=document.createElement('li'),a=document.createElement('span'),b=document.createElement('b');a.textContent=`${i+1}. ${c==ME?'Você':c.nome}, WK ${c.k.nome}`;b.textContent=!c.fin?'na pista':i?'+'+(c.fin-t0).toFixed(1).replace('.',','):fmt(c.fin);if(c==ME)e.className='eu';e.append(a,b);ol.append(e)})}
 else{const m=medal(ME.fin);$('fimT').textContent=m>=0?'Medalha de '+MED[m].toLowerCase():'Etapa completa';$('fimD').textContent=`Tempo: ${fmt(ME.fin)}.`+(m<2?` ${MED[m+1]} abaixo de ${fmt(meta[m+1])}.`:' Tempo de campeão.')}show('fim');ol.querySelector('.eu')?.scrollIntoView({block:'center'})},1600)};
/* aviso de curva do rally */
let NT=[];const notes=()=>{NT=[];if(opt.modo!='rally')return;const K=T.map((p,i)=>{const u=at(i-3),w=at(i+3);return(u.tx*w.tz-u.tz*w.tx)/(6*T.st)}),n=floor(PT.fim*TN);for(let i=4;i<n;){if(abs(K[i])<.0085){i++;continue}const s=Math.sign(K[i]);let j=i,m=0,a=0;while(j<n&&K[j]*s>.006){m=max(m,abs(K[j]));a+=abs(K[j])*T.st;j++}if(a>.28)NT.push({i,s,t:(s>0?'Direita ':'Esquerda ')+(m>.040&&a>1.7?'cotovelo':m>.030?'fechada':m>.017?'média':'aberta')+(a>1.9&&m<.030?' longa':''),said:false});i=max(j,i+1)}};
const note=()=>{const el=$('nota');if(opt.modo!='rally'||cd>0){el.hidden=true;return}const n=NT.find(n=>n.i>S.loc.i-2);const d=n?(n.i-S.loc.i)*T.st:1e9;if(d>max(55,S.vx*3)){el.hidden=true;return}if(!n.said){n.said=true;el.querySelector('span').textContent=n.t;el.querySelector('svg').style.transform=n.s<0?'scaleX(-1)':'';if(snd)try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(n.t);u.lang='pt-BR';u.rate=1.25;speechSynthesis.speak(u)}catch{}}el.hidden=false};
$('go').onclick=start;$('bpause').onclick=pause;$('pCont').onclick=resume;$('pRec').onclick=()=>{place(ME.loc.i);resume()};$('pRei').onclick=$('fRei').onclick=start;$('pMenu').onclick=$('fMenu').onclick=toMenu;
/* ---------- modo foto ---------- */
let foto=null;const FT={mm:50,des:45,mov:0,luz:0,marca:true};
const fotoCam=()=>{const f=foto,cp=cos(f.p),x=S.x+cos(f.y)*cp*f.d,z=S.z+sin(f.y)*cp*f.d,g=locate(x,z,S.loc.i),y0=max(g.y+pf(g.lat),abs(g.lat)>PT.perfil.at(-1)[0]?grid(H,x,z):-99);return[[x,max(S.loc.y+f.h+sin(f.p)*f.d,y0+.22),z],[S.x,S.loc.y+f.h,S.z],2*Math.atan(18/FT.mm)]};
const enq=mm=>clamp(2.95/(18/mm*min(1,innerWidth/innerHeight))+1.6,3.4,60);
const abreFoto=()=>{running=false;clear();foto={y:S.a+PI-.75,p:.10,d:enq(FT.mm),h:.62,de:$('pausa').hidden?'menu':'pausa',esc:0};show('foto');$('fDica').hidden=false;clearTimeout(abreFoto.t);abreFoto.t=setTimeout(()=>$('fDica').hidden=true,4500);for(const k of['mm','des','mov','luz'])$('f-'+k).value=FT[k];fotoTxt()};
const fechaFoto=()=>{const de=foto.de;foto=null;cy=null;$('fRes').hidden=true;show(de);if(de=='menu')drawMenu()};
const fotoTxt=()=>{$('v-mm').textContent=FT.mm+' mm';$('v-des').textContent=FT.des?'f/'+(16*(1.4/16)**(FT.des/100)).toFixed(1).replace('.',','):'Tudo nítido';$('v-mov').textContent=FT.mov?'1/'+Math.round(500*(12/500)**(FT.mov/100))+' s':'Parado';$('v-luz').textContent=(FT.luz>0?'+':FT.luz<0?'−':'')+(abs(FT.luz)/10).toFixed(1).replace('.',',')+' EV';$('fMarca').setAttribute('aria-pressed',FT.marca)};
for(const k of['mm','des','mov','luz'])$('f-'+k).addEventListener('input',e=>{const v=+e.target.value;if(k=='mm'&&foto)foto.d=clamp((foto.d-1.6)*v/FT.mm+1.6,2.6,60);FT[k]=v;fotoTxt()});
$('fMarca').onclick=()=>{FT.marca=!FT.marca;fotoTxt()};$('fSai').onclick=()=>fechaFoto();$('pFoto').onclick=$('mFoto').onclick=()=>ready&&abreFoto();
{const ps=new Map(),el=$('fArea');let pin=0;el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ps.set(e.pointerId,[e.clientX,e.clientY]);pin=0;$('fDica').hidden=true});
 el.addEventListener('pointermove',e=>{const o=ps.get(e.pointerId);if(!o||!foto)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ps.set(e.pointerId,[e.clientX,e.clientY]);if(ps.size==1){foto.y+=dx*.0065;foto.p=clamp(foto.p+dy*.005,-.12,1.35)}else if(ps.size==2){const[a,b]=[...ps.values()],d=hypot(a[0]-b[0],a[1]-b[1]);if(pin)foto.d=clamp(foto.d*pin/d,2.6,60);pin=d;foto.h=clamp(foto.h+dy*.0016*foto.d*.5,.1,2.6)}});
 for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>{ps.delete(e.pointerId);pin=0});el.addEventListener('wheel',e=>{if(foto){foto.d=clamp(foto.d*exp(e.deltaY*.001),2.6,60);e.preventDefault()}},{passive:false})}
let fUrl=null,fArq=null;$('fClique').onclick=()=>{if(!foto)return;$('fFlash').animate?.([{opacity:.9},{opacity:0}],{duration:320});foto.esc=min(touch?2.5:3,max(2,devicePixelRatio||1));render(0);const w=cv.width,h=cv.height,k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.drawImage(cv,0,0);
 if(FT.marca){const m=min(w,h);x.fillStyle='#fff';x.shadowColor='#000a';x.shadowBlur=m*.012;x.textAlign='right';x.font=`700 ${m*.034}px "Barlow Condensed","Arial Narrow",sans-serif`;x.fillText('WK GAMES',w-m*.045,h-m*.075);x.font=`500 ${m*.024}px "Barlow Condensed","Arial Narrow",sans-serif`;x.fillText(`${ME.k.nome}, ${PT.nome}  ·  ${$('v-mm').textContent}${FT.des?'  '+$('v-des').textContent:''}${FT.mov?'  '+$('v-mov').textContent:''}`,w-m*.045,h-m*.043)}
 foto.esc=0;rest=1;k.toBlob(b=>{if(!b)return;if(fUrl)URL.revokeObjectURL(fUrl);fUrl=URL.createObjectURL(b);const n=`wk-games-${ME.id}-${Date.now()}.jpg`;fArq=new File([b],n,{type:'image/jpeg'});$('fImg').src=fUrl;let s=false;try{s=!!navigator.canShare?.({files:[fArq]})}catch{}$('fSalva').hidden=!s&&touch;$('fSalva').textContent=s?'Salvar ou compartilhar':'Baixar foto';$('fSalva').onclick=async()=>{if(s){try{await navigator.share({files:[fArq]})}catch(e){if(e.name!='AbortError')$('fTxt').textContent='Não consegui abrir o compartilhamento. Toque e segure na foto para salvar.'}}else{const a=document.createElement('a');a.href=fUrl;a.download=n;a.click()}};$('fTxt').textContent=touch?'Ou toque e segure na foto para salvar.':`${w} × ${h} pixels. Se o botão não baixar, clique com o botão direito na foto.`;$('fRes').hidden=false},'image/jpeg',.95)};
$('fVolta').onclick=()=>{$('fRes').hidden=true};
$('bsnd').onclick=e=>{snd=!snd;e.target.textContent=snd?'Som':'Mudo';e.target.setAttribute('aria-pressed',snd);e.target.blur()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(running)pause();AC?.suspend()}else AC?.resume()});addEventListener('blur',()=>running&&clear());
const mc=$('map').getContext('2d');let bb,ms;const mapFit=()=>{bb=T.reduce((b,p)=>[min(b[0],p.x),max(b[1],p.x),min(b[2],p.z),max(b[3],p.z)],[1e9,-1e9,1e9,-1e9]);ms=148/max(bb[1]-bb[0],bb[3]-bb[2])},mp=(x,z)=>[84+(x-(bb[0]+bb[1])/2)*ms,84+(z-(bb[2]+bb[3])/2)*ms];
const minimap=()=>{mc.clearRect(0,0,168,168);mc.beginPath();T.forEach((p,i)=>i?mc.lineTo(...mp(p.x,p.z)):mc.moveTo(...mp(p.x,p.z)));mc.closePath();mc.lineJoin='round';mc.strokeStyle='#000a';mc.lineWidth=9;mc.stroke();mc.strokeStyle='#f3efe8';mc.lineWidth=3.5;mc.stroke();for(const[c,k]of [...RV.filter(c=>!(c.espera>0)).map(c=>[c,'#4aa8ff']),[ME,'#e5321f']]){mc.beginPath();mc.arc(...mp(c.x,c.z),c==ME?8:RV.length>1?4.5:8,0,7);mc.fillStyle=k;mc.fill()}};

/* ---------- fumaça, marcas de pneu e pétalas ---------- */
const PN=460,pA=new Float32Array(PN*8),pB=gl.createBuffer(),pV=gl.createVertexArray(),puffs=[];
gl.bindVertexArray(pV);gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferData(gl.ARRAY_BUFFER,pA.byteLength,gl.DYNAMIC_DRAW);attr(0,4,gl.FLOAT,false,32,0,1);attr(1,4,gl.FLOAT,false,32,16,1);
const SK=900,skB=gl.createBuffer(),skV=gl.createVertexArray();let skI=0,skN=0;gl.bindVertexArray(skV);gl.bindBuffer(gl.ARRAY_BUFFER,skB);gl.bufferData(gl.ARRAY_BUFFER,SK*192,gl.DYNAMIC_DRAW);attr(0,3,gl.FLOAT,false,32,0);attr(1,3,gl.FLOAT,false,32,12);attr(2,2,gl.FLOAT,false,32,24);gl.bindVertexArray(null);const NOV=gl.createVertexArray();
const petals=Array.from({length:touch?70:120},()=>({x:rnd()*44,y:rnd()*11,z:rnd()*44,f:rnd()*6.3}));
const faisca=(x,y,z,n,vx,vz)=>{if(PT.piso>1)n>>=1;for(let i=0;i<n&&sparks.length<90;i++){const a=Math.random()*6.283,v=1.5+Math.random()*5.5;sparks.push({x,y,z,vx:vx*.55+cos(a)*v,vz:vz*.55+sin(a)*v,vy:1+Math.random()*4,l:0,m:.25+Math.random()*.55})}},sparks=[];
const fx=dt=>{for(let i=sparks.length;i--;){const p=sparks[i];p.l+=dt;if(p.l>p.m){sparks[i]=sparks.at(-1);sparks.pop();continue}p.vy-=dt*9.8;const f=exp(-dt*.9);p.vx*=f;p.vz*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=S.loc.y+.03;if(p.y<g){p.y=g;p.vy*=-.4}}const v=hypot(S.vx,S.vy),k=v>4?smooth(.14,.4,abs(S.beta))+(S.hand?.4:0):0,c=cos(S.a),s=sin(S.a);
 [-1,1].forEach((q,i)=>{const wx=S.x-1.36*c-q*.8*s,wz=S.z-1.36*s+q*.8*c,o=S.last[i];if(PT.piso>1&&v>5&&puffs.length<190&&Math.random()<dt*(6+v*1.3)*(1+k))puffs.push({x:wx,y:S.loc.y+.12,z:wz,vx:(S.vx*c-S.vy*s)*.25+(Math.random()-.5)*2.2,vz:(S.vx*s+S.vy*c)*.25+(Math.random()-.5)*2.2,l:0,m:PT.piso==4?1.2+Math.random()*1.3:.5+Math.random()*.6,a:(PT.piso==4?.30:.24)*min(1,v/18),r:Math.random()*6.3});if(k<.15){S.last[i]=null;return}const y=locate(wx,wz,S.loc.i).y+.018;
  if(!o)S.last[i]=[wx,y,wz];else if(hypot(wx-o[0],wz-o[2])>.4){const d=norm([wx-o[0],0,wz-o[2]]),n=[-d[2]*.115,0,d[0]*.115],al=min(.62,k*.55),m=[];for(const p of[[o,-1],[o,1],[[wx,y,wz],1],[o,-1],[[wx,y,wz],1],[[wx,y,wz],-1]])V(m,[p[0][0]+n[0]*p[1],p[0][1],p[0][2]+n[2]*p[1]],[0,1,0],al,0);gl.bindBuffer(gl.ARRAY_BUFFER,skB);gl.bufferSubData(gl.ARRAY_BUFFER,skI*192,new Float32Array(m));skI=(skI+1)%SK;skN=min(SK,skN+1);S.last[i]=[wx,y,wz]}
  if(PT.piso<2&&puffs.length<190&&Math.random()<k*dt*52)puffs.push({x:wx,y:y+.2,z:wz,vx:(S.vx*c-S.vy*s)*.2+(Math.random()-.5)*1.5,vz:(S.vx*s+S.vy*c)*.2+(Math.random()-.5)*1.5,l:0,m:1.1+Math.random()*1.1,a:min(.42,k*.42),r:Math.random()*6.3})});
 for(let i=puffs.length;i--;){const p=puffs[i];p.l+=dt;if(p.l>p.m){puffs[i]=puffs.at(-1);puffs.pop();continue}const f=exp(-dt*1.3);p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*.85;p.vx*=f;p.vz*=f}};

/* ---------- guia de direção: cada trecho recebe a cor do que fazer nele na velocidade atual ---------- */
const GN2=44,gdB=gl.createBuffer(),gdV=gl.createVertexArray(),COL={gas:[.04,.80,.20],ease:[1,.62,.02],brake:[1,.05,.03],hand:[.05,.36,1]};
gl.bindVertexArray(gdV);gl.bindBuffer(gl.ARRAY_BUFFER,gdB);gl.bufferData(gl.ARRAY_BUFFER,GN2*6*32,gl.DYNAMIC_DRAW);attr(0,3,gl.FLOAT,false,32,0);attr(1,3,gl.FLOAT,false,32,12);attr(2,2,gl.FLOAT,false,32,24);gl.bindVertexArray(null);
const todo=i=>{const j=(i%TN+TN)%TN,v=S.vx,t=pcMe.v[j];return pcMe.h[j]&&v>11&&v<=t*1.24?'hand':v>t*1.10+.6?'brake':v>t*.985?'ease':'gas'};
const guide=()=>{const m=[],i0=S.loc.i+1,E2=i=>{const p=at(i),n=at(i+1),b=at(i-1);let tx=n.lx-b.lx,tz=n.lz-b.lz;const l=hypot(tx,tz);tx/=l;tz/=l;const w=.46,y=p.y+.045+min(.10,(i-i0)*.003);return[[p.lx+tz*w,y,p.lz-tx*w],[p.lx-tz*w,y,p.lz+tx*w]]};let a=E2(i0);
 const C=[];for(let k=0;k<=GN2;k++)C.push(COL[todo(i0+k)]);const sm=k=>{const A=C[max(0,k-1)],B=C[k],D2=C[min(GN2,k+1)];return B.map((v,i)=>(A[i]+2*v+D2[i])/4)};
 for(let k=0;k<GN2;k++){const b=E2(i0+k+1),c0=sm(k),c1=sm(k+1),s0=(i0+k)*T.st,s1=s0+T.st;for(const[p,c,s,u]of[[a[0],c0,s0,-1],[a[1],c0,s0,1],[b[0],c1,s1,-1],[a[1],c0,s0,1],[b[1],c1,s1,1],[b[0],c1,s1,-1]])V(m,p,c,s,u);a=b}
 gl.bindBuffer(gl.ARRAY_BUFFER,gdB);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(m));return GN2*6};
const TXT={gas:'Acelere',ease:'Alivie',brake:'Freie',hand:'Freio de mão'};let hk='',ht=0;
const hint=()=>{const el=$('hint');if(!opt.guia||cd>0){el.hidden=true;hk='';return}const a=Math.round((2+S.vx*.40)/T.st),i=S.loc.i;let k='gas';for(let j=0;j<=a;j++){const x=todo(i+j);if(x=='brake'||x=='hand'){k=x;break}if(x=='ease')k=x}
 if(k!=hk&&clock-ht>.22){hk=k;ht=clock;el.dataset.k=k;el.textContent=TXT[k];el.hidden=false}};

/* ---------- câmeras: cortes de cinema e perseguição ---------- */
let cy=null,clock=3;const tall=()=>innerWidth<innerHeight,gy=(x,z)=>locate(x,z,S.loc.i).y;
const show3d=()=>{const t=touge.vit??PI-1.25+clock*.20,a=S.a+t,z=tall(),w0=abs(sin(t))*4.5+abs(cos(t))*2,l0=abs(cos(t))*2.1,d=touge.vit?4.9:min(10.4,(z?w0*.60/(tan(.45)*innerWidth/innerHeight):w0*.62/(tan(.36)*innerWidth/innerHeight*.62))+l0),x=S.x+cos(a)*d,w=S.z+sin(a)*d,y=S.loc.y;return[[x,max(y+1.55,gy(x,w)+.5),w],[S.x,y+.62,S.z],z?.90:.72]};
const chase=dt=>{const L=S.loc,v=hypot(S.vx,S.vy),w=S.a+clamp(S.beta,-.8,.8)*.62;let d=(w-S.cam)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;S.cam+=d*(1-exp(-dt*5.5));const C=cos(S.cam),Z=sin(S.cam),R=(tall()?6.9:5.5)+v*.02,ex=S.x-C*R,ez=S.z-Z*R,ty=gy(ex,ez)+(tall()?2.15:1.7);cy=cy==null||abs(cy-ty)>8?ty:mix(cy,ty,1-exp(-dt*8));const j=v*.0003;
 abalo*=exp(-dt*5);const q=abalo*.16;return[[ex+sin(clock*61)*q,cy+sin(clock*23)*j+sin(clock*73)*q,ez+cos(clock*67)*q],[S.x+C*5,L.y+1.02+L.sl*4*(C*L.tx+Z*L.tz)+sin(clock*31+1)*j,S.z+Z*5],(tall()?1.08:.86)+min(.2,v*.0045)]};

/* ---------- quadro ---------- */
const TX={},SZ=touch?1536:2048,SR=52,shT=gl.createTexture(),shF=gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D,shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SZ,SZ,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['COMPARE_MODE','COMPARE_REF_TO_TEXTURE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);
gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
const ortho=(a,b,n,f,y0=0)=>new Float32Array([1/a,0,0,0,0,1/b,0,0,0,0,-2/(f-n),0,0,y0,-(f+n)/(f-n),1]);
const setup=(p,VP,eye)=>{gl.useProgram(p.p);const u=p.u;if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,VP);if(u.uEye)gl.uniform3fv(u.uEye,eye);if(u.uT)gl.uniform1f(u.uT,clock);if(u.uSky){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,skyO.t);gl.uniform1i(u.uSky,4)}if(u.uSun0){gl.uniform3fv(u.uSun0,PT.sol);gl.uniform3fv(u.uSC,PT.cor);gl.uniform3fv(u.uHa,PT.ha);gl.uniform3fv(u.uHb,PT.hb);gl.uniform3fv(u.uMi,PT.meio);gl.uniform3fv(u.uTo,PT.topo);gl.uniform4f(u.uAt,PT.nev,PT.nuv,PT.fuji,PT.amb)}if(u.uPc){const c={2:[.30,.25,.20],3:[.95,.97,1.02],4:[.95,.66,.40]}[PT.piso]||[.86,.78,.74];gl.uniform3fv(u.uPc,c);gl.uniform3fv(u.uPt,PT.neve?[1.05,1.08,1.15]:PT.copa=='outono'?[1.3,.42,.08]:[1.25,.80,.84])}};
const draw=(p,m,k,o={})=>{const u=p.u;if(u.uK)gl.uniform1i(u.uK,k);gl.uniformMatrix4fv(u.uM,false,o.M||ID);gl.uniform1f(u.uQ,o.q||1);if(u.uCut)gl.uniform1f(u.uCut,o.cut||0);gl.bindVertexArray(m.vao);if(o.tx){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.tx)}
 if(m.inst){const n=p==PZ?m.k:m.kv??m.k;if(n)gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,n)}else{gl.vertexAttrib4f(4,0,0,0,1);gl.vertexAttrib4f(5,0,1,0,0);if(m.ch){for(const[a,n]of p==PZ?m.ss:m.vs)m.idx?gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,a*4):gl.drawArrays(gl.TRIANGLES,a,n)}else if(m.idx)gl.drawElements(gl.TRIANGLES,m.idx,m.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);else gl.drawArrays(gl.TRIANGLES,0,m.n)}};
const full=()=>{gl.bindVertexArray(NOV);gl.drawArrays(gl.TRIANGLES,0,3)};
const makeFar=()=>{for(const[k,w,h,y,a,b,ta,tb,cl]of[['impA',4.5,18,-.5,M.one,M.oneL,TX.bark,TX.leaf,[.20,.33,.13]],['imp_flor',5,8.5,-.5,M.oneS,M.oneF,TX.bark,TX.flor,[.80,.60,.68]],['imp_folha',5,8.5,-.5,M.oneS,M.oneF,TX.bark,TX.folha,[.30,.40,.20]],['imp_outono',5,8.5,-.5,M.oneS,M.oneF,TX.bark,TX.outono,[.70,.32,.08]]]){const t=tex(512,1024,true,false),f=fbT(t,512,1024,true);gl.viewport(0,0,512,1024);gl.enable(gl.DEPTH_TEST);gl.clearColor(...cl,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.clearColor(0,0,0,0);
 setup(PI2,ortho(w,h/2,-20,20,-(y+h/2)/(h/2)),[0,0,0]);gl.uniform1i(PI2.u.uTx,0);draw(PI2,a,4,{tx:ta});draw(PI2,b,5,{tx:tb,cut:.35});gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);TX[k]=t}gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
const skyd=(V,P,eye,mir)=>{setup(PS,ID,eye);const m=mir?-1:1,a=[V[0]/P[0],m*V[4]/P[0],V[8]/P[0]],b=[V[1]/P[5],m*V[5]/P[5],V[9]/P[5]],f=[-V[2],-m*V[6],-V[10]].map((k,i)=>k+a[i]*P[8]+b[i]*P[9]);gl.uniform3fv(PS.u.uX,a);gl.uniform3fv(PS.u.uY,b);gl.uniform3fv(PS.u.uF,f);gl.depthFunc(gl.LEQUAL);full();gl.depthFunc(gl.LESS)};
const render=dt=>{size();const SUNV=PT.sol;const v=hypot(S.vx,S.vy),c=cos(S.a),s=sin(S.a),L=S.loc,[eye,tg,fov]=foto?fotoCam():begun?chase(dt):show3d();
 const V=look(eye,tg),P=persp(fov,W/Hh,.12,3000);if(!begun&&!foto){if(tall())P[9]=-lift;else P[8]=touge.vit?0:-lift}const corte=render.e&&hypot(render.e[0]-eye[0],render.e[2]-eye[2])>6;render.e=eye;const VP=mul(P,V),VR=mul(VP,MIR),fw=norm(sub(tg,eye));
 const sc=[S.x+fw[0]*(foto?14:30),L.y,S.z+fw[2]*(foto?14:30)],_v=(mira(eye,tg,fov,sc),plantsNear([mix(eye[0],S.x,.5),0,mix(eye[2],S.z,.5)]),[M.road,M.rail,M.terr].forEach(trechos)),LV=look([sc[0]+SUNV[0]*150,sc[1]+SUNV[1]*150,sc[2]+SUNV[2]*150],sc),tx=2*SR/SZ;LV[12]=Math.round(LV[12]/tx)*tx;LV[13]=Math.round(LV[13]/tx)*tx;const LVP=mul(ortho(SR,SR,10,300),LV);
 const pose=o=>{const c=cos(o.a),s=sin(o.a),L=o.loc;o.roll=mix(o.roll,clamp(o.w*o.vx*.0062,-.075,.075),min(1,dt*7));o.pitch=mix(o.pitch,(o.br>.5&&o.vx>1?-.028:0)+o.gas*.016,min(1,dt*6));const by=sin(clock*17+o.x*.1)*.002*min(1,hypot(o.vx,o.vy)/10);
  const basis=(pi,ro,y)=>{const X=norm([c,L.sl*(c*L.tx+s*L.tz)+pi,s]),Z0=norm([-s,L.sl*(-s*L.tx+c*L.tz)-ro,c]),Y=norm(cross(Z0,X)),Z=cross(X,Y);return new Float32Array([...X,0,...Y,0,...Z,0,o.x,L.y+y,o.z,1])},C0=basis(0,0,0);
  return{o,CM:basis(o.pitch,o.roll,by-.05),wm:[[1.36,-1],[1.36,1],[-1.36,-1],[-1.36,1]].map(([x,z])=>{const t=(x>0?-o.st:0)+(z<0?PI:0),C=cos(t),Q=sin(t),r=(z<0?1:-1)*(x<0&&o.hand?0:o.spin),k=cos(r),h=sin(r);return mul(C0,mul(new Float32Array([C,0,-Q,0,0,1,0,0,Q,0,C,0,x,.342,z*.80,1]),new Float32Array([k,h,0,0,-h,k,0,0,0,0,1,0,0,0,0,1])))})}};
 const cars=[pose(ME)];let perto=null;{const f=[tg[0]-eye[0],tg[2]-eye[2]],q=[];for(const c of RV){const dx=c.x-eye[0],dz=c.z-eye[2],d=hypot(dx,dz);if(d>260||c.espera>0&&d>40)continue;if(dx*f[0]+dz*f[1]<-6)continue;q.push([d,c])}q.sort((a,b)=>a[0]-b[0]);q.forEach(([d,c],i)=>{const o=pose(c);o.d=d;o.full=i==0&&d<(touch?14:30);cars.push(o)});perto=q[0]?.[1]}
 const drawCars=p=>{for(const{o,CM,wm,d=0,full}of cars){const z=p==PZ,lv=CARL[o.id];if(z&&o!=ME&&(d>70||hypot(o.x-sc[0],o.z-sc[2])>SR*1.42+4))continue;if(!z&&o!=ME&&!ve(o.x,o.z,3.2))continue;const m=z?(o==ME?lv||CARM[o.id]:lv?.longe):o==ME||full?CARM[o.id]||lv:d>(touch?48:90)?lv?.longe:lv;if(!m)continue;if(p.u.uB){const fx=o.k.faixa||[0,0,0];gl.uniform4f(p.u.uLv,...fx,o.num&&o.k.numero?o.num:o.k.numero||0);gl.uniform1f(p.u.uNo,NCAR[o.id]);gl.uniform4fv(p.u.uB,o.k.f);gl.uniform3fv(p.u.uPa,o.k.cores[o.cor]||o.k.cores[0]);gl.uniform1f(p.u.uBr,o.br)}draw(p,m,0,{M:CM,q:1/8000,tx:TX.marca});if(d<(p==PZ?22:touch?75:130))wm.forEach(m=>draw(p,M.wheel,7,{M:m}))}};
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
 /* 1. sombra do sol */
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SZ,SZ);gl.clear(gl.DEPTH_BUFFER_BIT);setup(PZ,LVP,eye);gl.uniform1i(PZ.u.uTx,0);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.2,2);
 drawCars(PZ);draw(PZ,M.rail,6);draw(PZ,M.bark,4);draw(PZ,M.barkS,4);if(PT.pedras)draw(PZ,M.rock,4);draw(PZ,M.leafA,5,{tx:TX.leaf,cut:.4});draw(PZ,M.florA,5,{tx:TX[PT.copa],cut:.4});gl.disable(gl.POLYGON_OFFSET_FILL);
 const u=PM.u,world=ref=>{gl.uniformMatrix4fv(u.uS,false,LVP);gl.uniform1f(u.uClip,ref?1:0);gl.uniform1f(u.uRO,lake?1:0);gl.uniform1f(u.uPx,1/SZ);gl.uniform1i(u.uTx,0);gl.uniform1i(u.uTg,1);gl.uniform1i(u.uRf,2);gl.uniform1i(u.uSh,3);gl.uniform2f(u.uR,W,Hh);gl.uniform4f(u.uCar,S.x,S.z,c,s);gl.uniform4f(u.uCar2,perto?perto.x:1e5,perto?perto.z:0,perto?cos(perto.a):1,perto?sin(perto.a):0);gl.uniform3f(u.uCy,0,0,PT.petala&&(PT.flor[1]>.4||L.i<TN*.26||L.i>TN*.84)?1:0);gl.uniform4f(u.uGe,PT.meia,PT.piso==0?10:PT.piso==1?7.35:PT.meia+.7,PT.neve?1:0,PT.piso);gl.uniform3fv(u.uGr,PT.grama||[.115,.135,.034]);gl.uniform3fv(u.uZ1,(PT.zebra||[[.6,0,0]])[0]);gl.uniform3fv(u.uZ2,(PT.zebra||[0,[.7,.7,.7]])[1]);
  [TX.ground,ref?TX.ground:A.refl.t,shT].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t)});const D2=(m,k,o)=>draw(PM,m,k,o);
  drawCars(PM);D2(M.rail,6);D2(M.bark,4,{tx:TX.bark});D2(M.barkS,4);if(PT.pedras)D2(M.rock,9,{tx:TX.road});if(!ref)D2(M.road,2,{tx:TX.road});D2(M.terr,1,{tx:TX.road});
  if(!ref){if(PT.lago)D2(M.lake,3);if(A.ms.sm>1)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
  if(ref){D2(M.leafA,5,{tx:TX.leaf});D2(M.florA,5,{tx:TX[PT.copa]})}else{D2(M.leafN,5,{tx:TX.leaf});D2(M.leafF,5);D2(M.fern,5);D2(M.grass,5);D2(M.florN,5,{tx:TX[PT.copa]});D2(M.florF,5)}D2(M.impA,8,{tx:TX.impA});D2(M.impB,8,{tx:TX['imp_'+PT.copa]});gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)};
 /* 2. reflexo no lago, só quando ele está perto */
 const lake=PT.lago&&eye[2]<(PT.piso?60:95)&&eye[1]<30;if(lake){gl.bindFramebuffer(gl.FRAMEBUFFER,A.refl.f);gl.viewport(0,0,A.refl.w,A.refl.h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);const em=[eye[0],-eye[1],eye[2]];setup(PM,VR,em);world(true);skyd(V,P,em,true);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.refl.t);gl.generateMipmap(gl.TEXTURE_2D)}
 /* 3. cena */
 gl.bindFramebuffer(gl.FRAMEBUFFER,A.ms.f);gl.viewport(0,0,W,Hh);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);setup(PM,VP,eye);world(false);skyd(V,P,eye,false);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(PM.p);if(skN)draw(PM,{vao:skV,n:skN*6},10);if(opt.guia&&begun&&!done&&!foto){const k=guide();if(k)draw(PM,{vao:gdV,n:k},12)}
 let n=0;const add=(...a)=>pA.set(a,n++*8),wr=(a,b,m)=>b+((a-b+m/2)%m+m)%m-m/2;if(PT.petala||PT.neve)for(const p of petals){const t=clock*.8+p.f;add(wr(p.x+clock*1.3+sin(t)*.8,eye[0],44),eye[1]-4+((p.y-clock*.65)%11+11)%11,wr(p.z+clock*.6+cos(t)*.6,eye[2],44),PT.neve?.030:.016,-1,PT.neve?1.57:t*2.3,1,0)}
 for(const p of sparks){if(n>=PN)break;const k=1-p.l/p.m;add(p.x,p.y,p.z,.026+.022*k,-2,0,k,0);add(p.x-p.vx*.012,p.y-p.vy*.012,p.z-p.vz*.012,.020,-2,0,k*.7,0)}
 for(const p of puffs){if(n>=PN)break;const k=p.l/p.m;add(p.x,p.y,p.z,.32+k*2.0,p.a*(1-k)**1.4*min(1,p.l*10),p.r+k*.7,0,0)}
 gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferSubData(gl.ARRAY_BUFFER,0,pA,0,n*8);setup(PP,VP,eye);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX.puff);gl.uniform1i(PP.u.uTx,0);gl.uniform3f(PP.u.uX,V[0],V[4],V[8]);gl.uniform3f(PP.u.uY,V[1],V[5],V[9]);gl.bindVertexArray(pV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);if(PT.chuva){setup(PR,VP,eye);gl.uniform3f(PR.u.uV,S.vx*c-S.vy*s,0,S.vx*s+S.vy*c);gl.bindVertexArray(NOV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,touch?1100:2200)}gl.depthMask(true);gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,A.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,A.main.f);gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 /* profundidade -> oclusão de contato e luz no ar, em meia resolução */
 let fino=(opt.fx||foto)&&fxOk!==false;if(fino){if(fxOk==null)while(gl.getError());gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.DEPTH_BUFFER_BIT,gl.NEAREST);if(fxOk==null){fxOk=gl.getError()==0;fino=fxOk}}
 const cx=[V[0]/P[0],V[4]/P[0],V[8]/P[0]],cyy=[V[1]/P[5],V[5]/P[5],V[9]/P[5]],cf=[-V[2],-V[6],-V[10]].map((k,i)=>k+cx[i]*P[8]+cyy[i]*P[9]),ray=p=>{gl.uniform3fv(p.u.uX,cx);gl.uniform3fv(p.u.uY,cyy);gl.uniform3fv(p.u.uF,cf);gl.uniform2f(p.u.uZ,P[10],P[14])};
 if(fino){gl.disable(gl.DEPTH_TEST);setup(PF2,ID,eye);ray(PF2);gl.bindFramebuffer(gl.FRAMEBUFFER,A.fx.f);gl.viewport(0,0,A.fx.w,A.fx.h);gl.uniform1i(PF2.u.uD,0);gl.uniform1i(PF2.u.uSh,3);gl.uniformMatrix4fv(PF2.u.uS,false,LVP);gl.uniform1f(PF2.u.uPj,P[5]*A.fx.h*.5);gl.uniform1f(PF2.u.uAr,PT.ar??1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.main.d);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shT);full()}
 /* 4. brilho, raios de sol e tom de filme */
 gl.disable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0);let sr=A.main;gl.useProgram(PD.p);gl.uniform1i(PD.u.uA,0);A.bl.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,sr.t);gl.uniform2f(PD.u.uP,.75/sr.w,.75/sr.h);gl.uniform1f(PD.u.uTh,i?0:1.25);full();sr=b});
 gl.useProgram(PU.p);gl.uniform1i(PU.u.uA,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=A.bl.length-1;i;i--){const a=A.bl[i],b=A.bl[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(PU.u.uP,1/a.w,1/a.h);full()}gl.disable(gl.BLEND);
 const sw=[0,1,3].map(r=>VP[r]*SUNV[0]+VP[4+r]*SUNV[1]+VP[8+r]*SUNV[2]),ss=sw[2]>0?max(0,1-max(abs(sw[0]/sw[2]),abs(sw[1]/sw[2]))/1.7):0;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.useProgram(PO.p);gl.bindTexture(gl.TEXTURE_2D,A.main.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,A.bl[0].t);gl.uniform1i(PO.u.uA,0);gl.uniform1i(PO.u.uB,1);gl.uniform1f(PO.u.uT,clock);gl.uniform1f(PO.u.uS,min(1.2,v/28));render.ex=mix(render.ex??1,1-.34*min(1,ss*1.5),corte?1:.06);gl.uniform1f(PO.u.uE,.92*render.ex*(foto?2**(FT.luz/10):1));gl.uniform1f(PO.u.uFx,fino?1:0);gl.uniform1i(PO.u.uD,2);gl.uniform1i(PO.u.uC,5);if(fino){ray(PO);gl.uniform3fv(PO.u.uEye,eye);let pv=render.pv&&render.pw==W&&!corte?render.pv:VP;if(foto){pv=VP;if(FT.mov){const v=max(9,hypot(S.vx,S.vy))/(500*(12/500)**(FT.mov/100)),X=c*v,Z=s*v;pv=mul(P,look([eye[0]-X,eye[1],eye[2]-Z],[tg[0]-X,tg[1],tg[2]-Z]))}}
 gl.uniformMatrix4fv(PO.u.uPV,false,pv);{const zf=(S.x-eye[0])*fw[0]+(L.y+.6-eye[1])*fw[1]+(S.z-eye[2])*fw[2];gl.uniform4f(PO.u.uDf,foto?FT.des/100:0,zf,foto?56:7,foto?.16:.035);gl.uniform1f(PO.u.uFl,FT.mm)}gl.uniform4f(PO.u.uCar,S.x,S.z,c,s);gl.uniform1f(PO.u.uCy,L.y);{const v=new Float32Array(32);for(let i=0;i<8;i++){const o=cars[i+1]?.o;v.set(o?[o.x,o.z,o.a,o.loc.y]:[1e6,0,0,0],i*4)}gl.uniform4fv(PO.u.uRv,v)}gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,A.main.d);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,A.fx.t)}render.pv=VP;render.pw=W;gl.uniform2f(PO.u.uR,W,Hh);gl.uniform3f(PO.u.uSun,ss?sw[0]/sw[2]*.5+.5:0,ss?sw[1]/sw[2]*.5+.5:0,min(1,ss*2));full();gl.bindVertexArray(null)};
let tP=0,acc=0;
const tick=dt=>{clock+=dt;pad();const fl=!begun;if(running||fl){
  if(cd>0){if(race&&opt.modo=='rally'){acc+=dt;while(acc>=1/120){for(const c of RV)if(!(c.espera>0))as(c,c.in,()=>{pilot(S.nv,S.pc,RV);step(1/120,true);S.tot+=1/120;const k=floor(S.prog/60);if(S.sp[k]==null)S.sp[k]=S.tot});acc-=1/120}}const a=Math.ceil(cd-.6);cd-=dt;const b=Math.ceil(cd-.6);if(a!=b||a==3&&!say.c){say.c=1;say(b>0?String(b):'Vai!',b>0?900:800);beep(b>0?440:880)}if(cd<.6)cd=0,say.c=0}
  else{acc+=dt;while(acc>=1/120){if(!fl){if(done)pilot(.6,pcMe);step(1/120,done);if(race)rivais(1/120)}acc-=1/120}if(!fl)fx(dt)}}sound(dt);render(dt)};
const hud=()=>{$('kmh').textContent=Math.round(abs(S.vx)*3.6);const dr=opt.modo=='drift',ra=opt.modo=='rally';$('time').textContent=fmt(ra?S.tot:S.lt);$('lapn').textContent=ra?'Tempo, '+Math.floor(100*clamp(S.prog/(PT.fim*T.len),0,1))+'%':race?`Volta ${min(S.lap,PT.voltas)} de ${PT.voltas}`:'Volta '+S.lap;$('drift').classList.toggle('on',dr&&S.dp>40);if(dr&&S.dp>40){$('dp').textContent=num(S.dp);$('dm').textContent='x'+String(S.mult).replace('.',',')}
 if(dr){$('score').textContent=num(S.score);const m=medal(S.score);$('gap').textContent=m<2?`${MED[m+1]}: ${num(meta[m+1])}`:'Ouro garantido'}else if(race){if(clock-(hud.t||0)>.25||clock<hud.t){hud.t=clock;const p=lugar();$('score').textContent=`${p}º de ${RV.length+1}`;if(ra){const x=ME.prog,d=tempoEm(RV.reduce((a,c)=>tempoEm(c,x)<tempoEm(a,x)?c:a),x),g=(ME.sp[floor(x/60)]??ME.tot)-d;$('gap').textContent=x<120?'':(g>0?'+':'−')+abs(g).toFixed(1).replace('.',',')+' s do líder'}else{const f=RV.filter(c=>c.prog>ME.prog).sort((a,b)=>a.prog-b.prog)[0],t=RV.filter(c=>c.prog<=ME.prog).sort((a,b)=>b.prog-a.prog)[0];$('gap').textContent=f?`${f.nome} a ${num(f.prog-ME.prog)} m`:t?`${t.nome} a ${num(ME.prog-t.prog)} m atrás`:''}}}
 else if(ra){$('score').textContent=Math.floor(100*clamp(S.prog/(PT.fim*T.len),0,1))+'%';const m=[2,1,0].find(k=>S.tot<meta[k]);$('gap').textContent=m==null?'Sem medalha':`${MED[m]} até ${fmt(meta[m])}`}
 else{const R=recOf();$('score').textContent=R.time?fmt(R.time):'--';$('gap').textContent=''}
 minimap();
 if(S.vx>4&&cos(S.a)*S.loc.tx+sin(S.a)*S.loc.tz<-.4)say('Contramão',400);hint();note()};
const frame=now=>{if(!touge.manual)requestAnimationFrame(frame);const raw=(now-tP)/1000;tP=now;tick(min(.05,max(0,raw)));if(running&&!done)hud();
 if(raw>.2||(rest-=raw)>0)return;ac+=raw;nf++;if(ac<1.6)return;const m=ac/nf;ac=nf=0;
 if(tryQ){const ok=m<tryQ.m*.93;if(!ok&&tryQ.q>q){q=tryQ.q;floorQ=q;size();rest=.4}tryQ=null;return}
 if(m>1/27&&q>floorQ||m>1/48&&q>max(floorQ,.8)){tryQ={q,m};teto=q*.97;q=max(floorQ,m>1/27?.62:.8,q*.88);size();rest=.4;calm=0}
 else if(m<1/52&&q*1.08<teto){if(++calm>3){calm=0;q=min(1,q*1.08);size();rest=.4}}else calm=0};
let ac=0,nf=0,rest=2,tryQ=null,floorQ=.62,teto=1.2,calm=0;const settle=()=>{rest=1.5;ac=nf=0;tryQ=null;floorQ=.62;teto=1.2};
/* ---------- carregamento ---------- */
const url=u=>window.ARQ?.[u]||u; /* ARQ existe na versão de arquivo único */
const FILES={flor:'a/flor.png',folha:'a/folha.png',outono:'a/outono.png',marca:'a/marca.png',road:'a/road.jpg',ground:'a/ground.jpg',bark:'a/bark.jpg',leaf:'a/leaf.png',puff:'a/puff.jpg'};
const NCAR=Object.fromEntries(Object.keys(CARROS).map((k,i)=>[k,i])),CARM={},CARL={},loadCar=(k,t,to=CARM)=>{const b=Uint8Array.from(atob(t.split('"')[1]),c=>c.charCodeAt(0)).buffer,[nv,ni]=new Uint32Array(b,0,2),vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(b,8,nv*12),gl.STATIC_DRAW);attr(0,3,gl.SHORT,false,12,0);attr(1,3,gl.BYTE,true,12,6);attr(2,2,gl.UNSIGNED_BYTE,true,12,9);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(b,8+nv*12,ni*2),gl.STATIC_DRAW);gl.bindVertexArray(null);to[k]={vao,idx:ni};
 if(to==CARL){/* versão de longe: junta vértices de uma grade de 12 cm */const p=new Int16Array(b,8,nv*6),ix=new Uint16Array(b.slice(8+nv*12,8+nv*12+ni*2)),m=new Map(),r=new Uint16Array(nv),g=960;for(let i=0;i<nv;i++){const q=(floor(p[i*6]/g)+64)*16384+(floor(p[i*6+1]/g)+64)*128+floor(p[i*6+2]/g)+64;let u=m.get(q);if(u==null)m.set(q,u=i);r[i]=u}
  const o=[];for(let i=0;i<ni;i+=3){const a=r[ix[i]],b=r[ix[i+1]],c=r[ix[i+2]];if(a!=b&&b!=c&&a!=c)o.push(a,b,c)}const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,vb);attr(0,3,gl.SHORT,false,12,0);attr(1,3,gl.BYTE,true,12,6);attr(2,2,gl.UNSIGNED_BYTE,true,12,9);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(o),gl.STATIC_DRAW);gl.bindVertexArray(null);to[k].longe={vao:v,idx:o.length}}};
const askL={},needL=k=>CARL[k]?0:askL[k]??=fetch(url('a/'+k+'_l.js')).then(x=>{if(!x.ok)throw 0;return x.text()}).then(t=>loadCar(k,t,CARL)).catch(()=>{delete askL[k]});
const ask={},need=k=>CARM[k]?0:ask[k]??=fetch(url('a/'+k+'.js')).then(x=>{if(!x.ok)throw 0;return x.text()}).then(t=>{loadCar(k,t);settle()}).catch(()=>{delete ask[k]});
(async()=>{const total=3.0e6;let got=0;const get=async u=>{const r=await fetch(url(u));if(!r.ok)throw new Error(u);const rd=r.body.getReader(),ch=[];for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;$('go').textContent='Carregando '+min(99,Math.round(got/total*100))+'%'}return new Blob(ch)};
 const bl=Object.fromEntries(await Promise.all(Object.entries(FILES).map(async([k,u])=>[k,await get(u)])));
 for(const k of['road','ground','bark','leaf','puff','flor','folha','outono','marca']){const im=await createImageBitmap(bl[k],{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=TX[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(!['road','ground','bark'].includes(k))for(const w of['S','T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_WRAP_'+w],gl.CLAMP_TO_EDGE);if(AN)gl.texParameterf(gl.TEXTURE_2D,AN.TEXTURE_MAX_ANISOTROPY_EXT,k=='road'||k=='ground'?8:2)}
 PM=prog(VS,FS);PS=prog(VFULL,SKYF);PZ=prog(VS,DEPF);PI2=prog(VS,IMPF);PP=prog(PUFV,PUFF);PD=prog(VFULL,DOWN);PU=prog(VFULL,UP);PO=prog(VFULL,POST);PB=prog(VFULL,BAKEF);PF2=prog(VFULL,FXF);PR=prog(RAINV,RAINF);makeFar();
 await need(cur().carro);world(cur().pista);pick();size();ready=true;touge.ready=true;menuReady();requestAnimationFrame(t=>{tP=t;frame(t)});
 for(const k of of(CARROS,opt.modo)){await need(k);await needL(k)}})().catch(e=>{console.error(e);fail('O jogo não carregou. Recarregue a página ou tente em outro navegador.')});
window.touge={S:ME,todo,cur,cars:()=>Object.keys(CARM),meta:()=>meta,notes:()=>NT,fps:()=>q,get RV(){return RV},I:IN,T,at,locate,step,tick,hud,play,opt,pick,pace,pilot,as,mk,mkIn,rivais,lugar,cars2:()=>Object.keys(CARL),start,setCd:v=>cd=v,manual:location.hash=='#manual',ready:false,info:()=>({W,Hh,q,TN,len:T.len,k:max(...T.map(p=>abs(p.k)))})};
}
