/* WK Skate: motor 3D (WebGL 2 puro), ladeira e cenário. Sem bibliotecas nem internet. */
const $=i=>document.getElementById(i),cv=$('c');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('aviso').textContent='Este navegador não tem WebGL 2, que o jogo usa para desenhar em 3D.';$('aviso').hidden=false;$('go').disabled=true;throw new Error('sem WebGL2')}
const {sin,cos,PI,abs,min,max,hypot,floor,sqrt,tan,exp,round,sign}=Math;
const touch_=matchMedia('(pointer:coarse)').matches,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,a,n,z)=>{const t=1/tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const ortho=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
const view=(e,t)=>{const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])};
let seed=7;const rnd=(a=1,b)=>{seed=seed*16807%2147483647;const r=seed/2147483647;return b==null?r*a:a+(b-a)*r},pick=a=>a[floor(rnd()*a.length)];
const hex=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);

/* ---------- pistas ---------- */
const PISTAS=[
 {id:'sol',nome:'Ladeira do Sol',txt:'Fim de tarde na cidade à beira-mar. A melhor para aprender.',semente:71,L:1500,grade:.105,curva:1,rural:0,denso:1,risco:.1,med:[8000,20000,40000],
  sun:[-.50,.30,.81],sc:[9.2,5.9,3.2],amb:[.62,.62,.76],hz:[1.25,.76,.46],mi:[.52,.46,.56],to:[.10,.20,.46],fog:.0020,noite:0,exp:1.0,vm:15.5},
 {id:'lua',nome:'Morro da Lua',txt:'De noite, com a rua iluminada pelos postes. Mais obstáculos.',semente:313,L:1650,grade:.12,curva:1.25,rural:0,denso:1.25,risco:.35,med:[10000,26000,55000],
  sun:[.55,.52,.60],sc:[.42,.55,.95],amb:[.085,.10,.19],hz:[.085,.10,.20],mi:[.030,.042,.11],to:[.008,.013,.045],fog:.0034,noite:1,exp:1.7,vm:17},
 {id:'serra',nome:'Serra da Neblina',txt:'Manhã fria na serra. Íngreme, rápida e cheia de curvas.',semente:929,L:1800,grade:.15,curva:1.6,rural:1,denso:1.1,risco:.35,med:[12000,32000,65000],
  sun:[.50,.42,.66],sc:[4.6,4.0,3.2],amb:[.66,.72,.80],hz:[.92,.92,.88],mi:[.62,.72,.80],to:[.28,.44,.66],fog:.0068,noite:0,exp:.98,vm:19.5}];
let PT=PISTAS[0];
const RUA=5,CALC=7.6; /* meia largura da rua e linha das fachadas */
let Tk=[],FIN=0,cruz=[];
const buildTrack=()=>{Tk=[];const n=PT.L+260;let x=0,y=0,z=0;const f=[rnd(6),rnd(6),rnd(6)];
 cruz=[];for(let s=210;s<PT.L-120;s+=round(rnd(190,250)))cruz.push(s);
 for(let i=0;i<n;i++){const k=smooth(20,120,i)*(1-smooth(PT.L-40,PT.L+30,i));
  const a=PT.curva*k*(.34*sin(i*.0105+f[0])+.20*sin(i*.0215+f[1]));let g=PT.grade*(1+.40*sin(i*.021+f[2])+.22*sin(i*.047+f[0]))*mix(.35,1,smooth(0,60,i))*(1-smooth(PT.L-60,PT.L+10,i));
  for(const c of cruz)g*=mix(.12,1,smooth(8,24,abs(i-c)));
  Tk.push({x,y,z,a,g});x+=sin(a);z+=cos(a);y-=g}
 FIN=PT.L};
const at=s=>{s=clamp(s+30,0,Tk.length-1.001);const i=floor(s),t=s-i,p=Tk[i],q=Tk[i+1];return{x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),z:mix(p.z,q.z,t),a:mix(p.a,q.a,t),g:mix(p.g,q.g,t)}};
const P=(s,l,h=0)=>{const p=at(s);return[p.x-cos(p.a)*l,p.y+h,p.z+sin(p.a)*l]};
const ruido=(x,y)=>{const h=(i,j)=>{const s=sin(i*127.1+j*311.7)*43758.5453;return s-floor(s)},i=floor(x),j=floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)};
/* altura do terreno ao lado: sobe à direita, desce para o mar à esquerda */
const lado=(s,l)=>{const d=abs(l);if(d<=17)return d>RUA?.13:0;const e=d-17,n=(ruido(s*.03,l*.05)-.4)*min(9,e*.35);return l>0?.13+e*.48*smooth(0,14,e)+n:.13-e*.42*smooth(0,14,e)+n*.6};

/* ---------- malhas: posição 3, normal 3, cor 3, material 1, uv 2 ---------- */
/* materiais: 0 fosco, 1 asfalto, 2 calçada, 3 reboco, 4 janela, 5 brilho, 6 folha, 7 mato, 8 luz, 9 telha, 10 mar, 11 letreiro */
let M=[],F=null; /* F: referencial local {o,r,u,f} */
const quadro=(s,l,h=0,ladeira=true,giro=0)=>{const p=at(s),a=p.a+giro,g=ladeira?p.g*cos(giro):0,c=sqrt(1+g*g),o=P(s,l,h),f=[sin(a)/c,-g/c,cos(a)/c],r=[-cos(a),0,sin(a)];return{o,r,f,u:ladeira?norm([sin(a)*g,1,cos(a)*g]):[0,1,0]}};
const W=p=>{const{o,r,u,f}=F;return[0,1,2].map(i=>o[i]+r[i]*p[0]+u[i]*p[1]+f[i]*p[2])},WN=p=>{const{r,u,f}=F;return[0,1,2].map(i=>r[i]*p[0]+u[i]*p[1]+f[i]*p[2])};
const vtx=(p,n,c,m,u,v)=>M.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,u,v);
const poly=(pts,c,m,ctr,uv)=>{let n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));const md=pts.reduce((a,p)=>add(a,p,1/pts.length),[0,0,0]);if(dot(n,sub(md,ctr))<0)n=n.map(v=>-v);
 const w=pts.map(W),nn=WN(n),t=uv||pts.map(p=>abs(n[1])>.7?[p[0],p[2]]:abs(n[0])>.7?[p[2],p[1]]:[p[0],p[1]]);for(let i=1;i<pts.length-1;i++)for(const k of[0,i,i+1])vtx(w[k],nn,c,m,t[k][0],t[k][1])};
const box=(x,y,z,a,b,c,col,m=0,topo)=>{const q=(...s)=>[x+s[0]*a,y+s[1]*b,z+s[2]*c],C=[x,y,z];
 for(const s of[-1,1]){poly([q(s,-1,-1),q(s,1,-1),q(s,1,1),q(s,-1,1)],col,m,C);poly([q(-1,-1,s),q(-1,1,s),q(1,1,s),q(1,-1,s)],col,m,C)}poly([q(-1,1,-1),q(1,1,-1),q(1,1,1),q(-1,1,1)],topo||col,m,C);poly([q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1)],col,m,C)};
/* perfil lateral (z,y) extrudado, com o topo mais estreito */
const extr=(pf,w,wt,ym,col,m)=>{const n=pf.length,mz=pf.reduce((a,p)=>a+p[0]/n,0),my=pf.reduce((a,p)=>a+p[1]/n,0),X=y=>mix(w,wt,smooth(ym,ym+.6,y));
 for(let i=0;i<n;i++){const[a,b]=[pf[i],pf[(i+1)%n]];poly([[-X(a[1]),a[1],a[0]],[X(a[1]),a[1],a[0]],[X(b[1]),b[1],b[0]],[-X(b[1]),b[1],b[0]]],col,m,[0,my,mz])}
 for(const s of[-1,1])for(let i=0;i<n;i++){const a=pf[i],b=pf[(i+1)%n];poly([[s*X(my),my,mz],[s*X(a[1]),a[1],a[0]],[s*X(b[1]),b[1],b[0]]],col,m,[0,my,mz])}};
const tubo=(a,b,r,r2,col,m=0,k=8)=>{const d=norm(sub(b,a)),x=norm(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x);for(let i=0;i<k;i++){const v=[];for(const j of[i,i+1]){const t=j/k*2*PI,n=[0,1,2].map(q=>x[q]*cos(t)+y[q]*sin(t));v.push([W(add(a,n,r)),WN(n),j/k],[W(add(b,n,r2)),WN(n),j/k])}for(const q of[0,1,2,1,2,3])vtx(v[q][0],v[q][1],col,m,v[q][2]*3,q%2)}};
const bola=(c,rx,ry,rz,col,m=0,k=9,dis=0)=>{const h=floor(k*.7),g=(i,j)=>{const t=(i%k)/k*2*PI,p=j/h*PI,n=[sin(p)*cos(t),cos(p),sin(p)*sin(t)],d=1+dis*(ruido(n[0]*3+c[0]*7+9,n[1]*3+n[2]*4+9)-.5);return[W([c[0]+n[0]*rx*d,c[1]+n[1]*ry*d,c[2]+n[2]*rz*d]),WN(norm([n[0]/rx,n[1]/ry,n[2]/rz])),col.map(v=>v*(.75+.45*(1-j/h)))]};
 for(let i=0;i<k;i++)for(let j=0;j<h;j++){const q=[g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)];for(const e of[0,1,2,0,2,3])vtx(q[e][0],q[e][1],q[e][2],m,i,j)}};
const envia=(m,div)=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m instanceof Float32Array?m:new Float32Array(m),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,3,24],[3,1,36],[4,2,40]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,48,o)});gl.bindVertexArray(null);return{v,b,n:m.length/12}};
const separa=m=>{const g=new Map(),n=m.length/36;for(let i=0;i<n;i++){const k=m[i*36+9];let a=g.get(k);if(!a)g.set(k,a=[]);a.push(i)}const o=new Float32Array(m.length),r=[];let q=0;for(const[k,a]of g){r.push([k,q*3,a.length*3]);for(const i of a){for(let e=0;e<36;e++)o[q*36+e]=m[i*36+e];q++}}const u=envia(o);u.r=r;return u};
const solta=o=>{if(o){gl.deleteVertexArray(o.v);gl.deleteBuffer(o.b)}};

/* ---------- letreiros ---------- */
const LET=['PADARIA DO ZÉ','MERCADINHO','BAR DA ESQUINA','WK GAMES','AÇAÍ GELADO','OFICINA','CHEGADA','BARBEARIA'];
const LC=[['#f6e7c1','#8a2b12'],['#0c5a3a','#fff'],['#ffd23b','#1c1c1c'],['#e5321f','#fff'],['#4b1a63','#f7d5ff'],['#1d3f8f','#fff'],['#f3efe8','#0b1013'],['#13181b','#ffc21a']];
const letreiros=()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');LET.forEach((t,i)=>{const y=i*128;g.fillStyle=LC[i][0];g.fillRect(0,y,1024,128);g.strokeStyle=LC[i][1];g.lineWidth=6;g.strokeRect(10,y+10,1004,108);g.fillStyle=LC[i][1];g.textAlign='center';g.textBaseline='middle';let f=96;do{g.font=`800 ${f}px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif`;f-=4}while(g.measureText(t).width>930);g.fillText(t,512,y+68)});
 const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)};
/* placa: a borda esquerda e a direita são dadas do ponto de vista de quem lê */
const placa=(i,esqB,dirB,dirT,esqT,ctr)=>{const v0=i/8,v1=(i+1)/8;poly([esqB,dirB,dirT,esqT],[1,1,1],11,ctr,[[0,v1],[1,v1],[1,v0],[0,v0]])};

/* ---------- peças do cenário ---------- */
const PAREDE=['#e8b04a','#d9694a','#5fa8a0','#e9dcc0','#7fb4d8','#c9586b','#9cbf6b','#f0c987','#dd8d5b','#b9a5cf','#f2ede2'].map(hex).map(c=>{const l=c[0]*.3+c[1]*.6+c[2]*.1;return c.map(v=>(l+(v-l)*.72)*.92)}),TELHA=hex('#b5532f'),MAD=hex('#6b4428'),BR=hex('#f2ede2'),CIN=hex('#8b8d90'),PRETO=hex('#17191b'),VERDE=[hex('#3f7a35'),hex('#567f2e'),hex('#2f6b3f')];
const janela=(x,y,z,w,h,sx,cor)=>{ /* na fachada x constante; sx aponta para a rua */
 box(x+sx*.03,y,z,.05,h/2+.08,w/2+.08,cor);poly([[x+sx*.10,y-h/2,z-w/2],[x+sx*.10,y+h/2,z-w/2],[x+sx*.10,y+h/2,z+w/2],[x+sx*.10,y-h/2,z+w/2]],[.10,.14,.18],4,[x,y,z],[[z,y],[z,y+1],[z+1,y+1],[z+1,y]]);box(x+sx*.12,y,z,.02,h/2,.03,cor);box(x+sx*.10,y-h/2-.08,z,.12,.04,w/2+.14,cor)};
const casa=(s,sd,w)=>{F=quadro(s,sd*CALC,0,false);const cor=pick(PAREDE),and=rnd()<.42?1:rnd()<.75?2:3,h=and*3+.5,dp=9,x0=0,X=x=>sd*x,g=at(s).g*w/2,sx=-sd,cm=rnd()<.7?BR:pick(PAREDE);
 box(X(dp/2),(h-3)/2,0,dp/2,(h+3)/2,w/2,cor,3);box(X(dp/2-.02),.1,0,dp/2+.05,.55+g,w/2+.01,cor.map(v=>v*.45),3);
 const loja=rnd()<.34;let li=pick([0,1,2,4,5,7]);
 if(loja){const pw=w*.36;box(X(-.02),1.25+g*.3,0,.06,1.3,pw,[.05,.05,.06]);for(let i=0;i<9;i++)box(X(-.05),2.4+g*.3-i*.13-(rnd()<.5?0:0),0,.05,.05,pw-.05,CIN,5);
  const T=2.75+g*.3,B=2.45+g*.3;for(let i=0;i<8;i++){const a=-pw-.2+i*(2*pw+.4)/8,b=a+(2*pw+.4)/8;poly([[X(0),T+.35,a],[X(0),T+.35,b],[X(-1.15),B,b],[X(-1.15),B,a]],i%2?BR:LC[li]&&hex(LC[li][0]=='#f6e7c1'?'#b3261e':LC[li][0]),0,[X(0),0,0])}
  const e=sd*(w*.42),d=-e,py=T+.45;placa(li,[X(-.12),py,e],[X(-.12),py,d],[X(-.12),py+.72,d],[X(-.12),py+.72,e],[X(1),py,0])}
 else{const pz=rnd(-.2,.2)*w;box(X(-.02),1.05+g*.3,pz,.07,1.1,.5,pick([MAD,hex('#2e5d6b'),hex('#7a2f25')]));box(X(-.02),2.22+g*.3,pz,.12,.06,.62,cm);janela(X(-.02),1.6+g*.2,pz+(pz>0?-1:1)*w*.27,1.2,1.1,sx,cm)}
 for(let k=1;k<and;k++){const y=k*3+1.75;for(const z of[-.28,.28])janela(X(-.02),y,z*w,1.15,1.25,sx,cm);if(rnd()<.4){box(X(-.45),k*3+.62,0,.5,.07,w*.42,cm);for(let i=0;i<=10;i++)box(X(-.92),k*3+1.05,(-.42+i*.084)*w,.015,.4,.015,PRETO,5);box(X(-.92),k*3+1.47,0,.025,.025,w*.42,PRETO,5)}box(X(-.03),k*3+.3,0,.08,.07,w/2,cm)}
 if(rnd()<.55){const a=[[X(-.5),h-.05],[X(dp/2),h+1.7],[X(dp+.4),h-.05]];for(const[i,j]of[[0,1],[1,2]])poly([[...a[i],-w/2-.2],[...a[i],w/2+.2],[...a[j],w/2+.2],[...a[j],-w/2-.2]],TELHA.map(v=>v*rnd(.8,1.15)),9,[X(dp/2),0,0],[[0,0],[w,0],[w,5],[0,5]]);for(const z of[-w/2,w/2])poly([[X(0),h,z],[X(dp/2),h+1.6,z],[X(dp),h,z]],cor,3,[X(dp/2),h,0])}
 else{box(X(.08),h+.35,0,.09,.4,w/2,cor,3);for(const z of[-1,1])box(X(dp/2),h+.35,z*(w/2-.08),dp/2,.4,.08,cor,3);if(rnd()<.75){tubo([X(3),h,w*.2],[X(3),h+1.4,w*.2],.75,.85,hex('#2a6fb5'),5,12);bola([X(3),h+1.4,w*.2],.86,.3,.86,hex('#2a6fb5'),5,10)}}};
const palmeira=(s,l,h0)=>{F=quadro(s,l,h0,false,rnd(6));const h=rnd(5.5,8.5),bx=rnd(.4,1.3);let a=[0,-.6,0];for(let i=1;i<=6;i++){const t=i/6,b=[bx*t*t,h*t,0];tubo(a,b,.19-.09*(t-.16),.19-.09*t,hex('#8a745a').map(v=>v*(i%2?1:.8)),0,7);a=b}
 for(let i=0;i<15;i++){const t=i*2.4,L=rnd(2.4,3.3),up=rnd(-.1,1.25),d=[cos(t),sin(t)],c=pick(VERDE).map(v=>v*rnd(.8,1.2)),q=k=>{const u=k/6;return[a[0]+d[0]*L*u,a[1]+up*u*1.7-u*u*(up+1.9),d[1]*L*u]};for(let k=0;k<6;k++){const p=q(k),r=q(k+1),w=k=>.50*sin(PI*min(1,.14+k/6*.86))**.7+.02,n=[-d[1],0,d[0]];for(const e of[-1,1]){const A=[p,r,add(add(r,n,e*w(k+1)),[0,-.26*w(k+1)*2,0]),add(add(p,n,e*w(k)),[0,-.26*w(k)*2,0])],N=WN(norm([e*n[0]*.35,1,e*n[2]*.35])),T=[[k/6,.5],[(k+1)/6,.5],[(k+1)/6,.5+e*.5],[k/6,.5+e*.5]];for(const i of[0,1,2,0,2,3])vtx(W(A[i]),N,c,14,T[i][0],T[i][1])}}}
 bola([a[0],a[1]-.12,0],.22,.2,.22,hex('#6b5a3a'),0,7)};
const copa=(c,rx,ry,rz,n,t,cor,mt)=>{for(let i=0;i<n;i++){const a=rnd(6.283),b=Math.acos(rnd(-1,1)*.92),q=.62+.38*rnd(),d=[sin(b)*cos(a),cos(b),sin(b)*sin(a)],p=[c[0]+d[0]*rx*q,c[1]+d[1]*ry*q,c[2]+d[2]*rz*q],z=norm([d[0]+rnd(-.7,.7),d[1]+rnd(-.5,.8),d[2]+rnd(-.7,.7)]),x=norm(cross([.1,1,.2],z)),y=cross(z,x),s=t*rnd(.75,1.25),N=WN(norm([d[0],d[1]*.8+.35,d[2]])),k=.62+.38*(d[1]*.5+.5)*rnd(.85,1.1),Q=(u,v)=>W([0,1,2].map(i=>p[i]+(x[i]*u+y[i]*v)*s));for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])vtx(Q(u,v),N,cor.map(e=>e*k),mt,u*.5+.5,.5-v*.5)}};
const arvore=(s,l,h0,esc=1)=>{F=quadro(s,l,h0,false,rnd(6));const h=rnd(2.2,3)*esc,flor=!PT.rural&&rnd()<.4,lg=abs(l)>30;tubo([0,-.8,0],[.15,h,0],.19*esc,.12*esc,MAD);for(let i=0;i<4;i++){const t=i*1.6,r=1.05*esc;tubo([.1,h*.8,0],[cos(t)*r,h+.7*esc,sin(t)*r],.08*esc,.03,MAD,0,5)}copa([.1,h+1.0*esc,0],1.75*esc,1.15*esc,1.75*esc,lg?22:touch_?40:60,(lg?.95:.72)*esc,flor?pick([[1,.95,1],[1.25,.80,.95]]):pick([[1,1,.95],[1.1,1,.75],[.85,.95,.95]]),flor?16:15)};
const pinheiro=(s,l,h0)=>{F=quadro(s,l,h0,false,rnd(6));const h=rnd(7,12);tubo([0,-1,0],[0,h,0],.22,.05,MAD,0,6);const c=hex('#2c5a3c').map(v=>v*rnd(.7,1.2));for(let i=0;i<8;i++){const y=h*(.20+i*.10),r=(1-i*.112)*2.2,k=9;for(let j=0;j<k;j++){const a=j/k*2*PI,b=(j+1)/k*2*PI,e=1+.25*(j%2),d=1+.25*((j+1)%2);poly([[0,y+1.5,0],[cos(a)*r*e,y-.30*e,sin(a)*r*e],[cos(b)*r*d,y-.30*d,sin(b)*r*d]],c.map(v=>v*(.7+.3*(i/7))),6,[0,y-1,0])}}};
const carro=(cor)=>{extr([[-2.05,.32],[-2.08,.72],[-1.95,.9],[-.9,.96],[1.0,.95],[1.9,.78],[2.05,.6],[2.02,.32]],.86,.80,.5,cor,5);extr([[-1.75,.93],[-1.35,1.40],[.15,1.42],[.95,.93]],.78,.60,.9,[.03,.04,.05],4);extr([[-1.32,1.39],[-1.2,1.46],[.05,1.47],[.17,1.40]],.62,.58,1.2,cor,5);
 for(const z of[-.62,.0])for(const e of[-1,1])poly([[e*.80,.95,z-.05],[e*.80,.95,z+.05],[e*.635,1.42,z*.8+.04],[e*.635,1.42,z*.8-.06]],cor,5,[0,1,z]);
 for(const e of[-1,1]){for(const z of[-1.28,1.25]){tubo([e*.70,.32,z],[e*.89,.32,z],.33,.33,PRETO,0,14);for(const[r,c,x]of[[.33,PRETO,.89],[.2,CIN,.90]]){const p=[];for(let i=0;i<12;i++)p.push([e*x,.32+r*cos(i/6*PI),z+r*sin(i/6*PI)]);poly(p,c,r<.3?5:0,[0,.32,z])}}box(e*.58,.68,2.0,.17,.07,.05,[1,.95,.8],8);box(e*.62,.74,-2.05,.15,.07,.04,[.8,.03,.02],8);box(e*.92,.98,.55,.07,.06,.1,cor,5)}
 box(0,.42,2.03,.5,.08,.03,PRETO);box(0,.5,-2.08,.25,.07,.02,BR)};
const CARROS=['#f2f2f0','#c7ccd1','#24282c','#b8231b','#1f4e8c','#e0b23a','#4d6b57'].map(hex);
const poste=(s,sd)=>{F=quadro(s,sd*(RUA+.45),.13,false);tubo([0,-.5,0],[0,7.6,0],.14,.10,hex('#9a9890'),0,8);box(0,7.1,0,.06,.06,.7,MAD);tubo([0,6.3,0],[-sd*1.9,6.9,0],.04,.04,CIN,5,6);box(-sd*2.05,6.9,0,.32,.06,.13,CIN,5);box(-sd*2.05,6.83,0,.26,.03,.10,[1,.72,.38],8)};
const fio=(a,b,c=[.02,.02,.02],w=.018,q=.7)=>{F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};let p=a;for(let i=1;i<=6;i++){const t=i/6,n=[mix(a[0],b[0],t),mix(a[1],b[1],t)-q*4*t*(1-t),mix(a[2],b[2],t)];tubo(p,n,w,w,c,0,3);p=n}};
const bandeirinhas=s=>{const a=P(s,-CALC,5.4),b=P(s,CALC,5.4),C=['#e5321f','#ffc21a','#1f7ad1','#2fa35a','#f2ede2','#d4589a'].map(hex);fio(a,b,[.6,.6,.6],.012,.9);for(let i=1;i<26;i++){const t=i/26,p=[mix(a[0],b[0],t),mix(a[1],b[1],t)-.9*4*t*(1-t),mix(a[2],b[2],t)],r=norm(sub(b,a)),e=add(p,r,-.17),d=add(p,r,.17);poly([e,d,add(d,[0,-.44,0]),add(p,[0,-.30,0]),add(e,[0,-.44,0])],C[i%6],6,add(p,at(s).a?[0,0,3]:[0,0,3]))}};

/* ---------- obstáculos ---------- */
/* rampa {s,l,L,w,H,mesa}  trilho {s,l,L,H}  caixa {s,l,L,w,H}  todos em coordenadas da ladeira */
let itens=[],cones=[],baldes={},autos=[];
const poe=o=>{o.e=o.s+o.L;itens.push(o);return o};
const alturaRampa=(o,s)=>{const d=s-o.s;if(d<0||d>o.L)return 0;if(o.mesa){const r=3.2;return d<r?o.H*smooth(-r*.25,r,d)*1:d>o.L-r?o.H*(o.L-d)/r:o.H}const t=d/o.L;return o.H*(.45*t+.55*t*t)};
const planeja=()=>{itens=[];cones=[];baldes={};const livre=s=>cruz.every(c=>abs(s-c)>17);let s=64,k=0,ult=-1;const seq=[0,1,2,0];
 while(s<PT.L-70){if(!livre(s)||!livre(s+18)){s+=6;continue}let t=k<seq.length?seq[k]:floor(rnd()*7);if(t==ult&&k>4)t=(t+1)%7;ult=t;const l=k<3?(k==1?1.6:0):rnd(-3,3);
  if(t==0){poe({t:'rampa',s,l,L:3.4,w:1.5,H:1.0})}
  else if(t==1){poe({t:'trilho',s,l,L:rnd(9,14),H:.52})}
  else if(t==2){poe({t:'muro',s,l:l>0?3.2:-3.2,L:rnd(7,11),w:.42,H:.46});}
  else if(t==3){poe({t:'rampa',s,l,L:3.4,w:1.6,H:1.1});poe({t:'trilho',s:s+8,l,L:12,H:1.15})}
  else if(t==4){poe({t:'rampa',s,l,L:13,w:1.7,H:1.15,mesa:1})}
  else if(t==5){for(let i=0;i<5;i++)cones.push({s:s+i*3.2,l:clamp(l+(i%2?1.3:-1.3),-4.2,4.2)})}
  else{const g=l>0?1:-1;poe({t:'cacamba',s,l:g*1.6,L:3.4,w:.95,H:1.25})}
  s+=(t==4?34:t==3?40:t==1?34:28)/PT.denso+rnd(8);k++}
 for(let q=48;q<PT.L-30;q+=rnd(9,26)/PT.denso)for(const sd of[-1,1]){if(rnd()>.36||!livre(q)||!livre(q+4.2))continue;const l=sd*4.05;if(itens.some(o=>o.e>q-7&&o.s<q+7&&abs(o.l-l)<(o.w||.3)+1.3)||cones.some(c=>abs(c.s-q)<5&&abs(c.l-l)<1.5))continue;poe({t:'carro',s:q,l,L:4.1,w:.88,H:1.42})}
 for(const o of itens)for(let b=floor((o.s-2)/40);b<=floor((o.e+2)/40);b++)(baldes[b]??=[]).push(o)};
const perto=s=>baldes[floor(s/40)]||[];
const desenhaItem=o=>{const m=o.s+o.L/2,CONC=hex('#b9b4a9');
 if(o.t=='rampa'){const n=o.mesa?14:7,pts=[];for(let i=0;i<=n;i++){const d=o.L*i/n;pts.push([d,alturaRampa(o,o.s+d-.001)])}F=quadro(o.s,o.l,0);const c=hex('#c98f4e');for(let i=0;i<n;i++){const[a,b]=[pts[i],pts[i+1]];poly([[-o.w,a[1]+.03,a[0]],[o.w,a[1]+.03,a[0]],[o.w,b[1]+.03,b[0]],[-o.w,b[1]+.03,b[0]]],c.map(v=>v*(i%2?.93:1)),0,[0,-5,a[0]]);for(const e of[-1,1])poly([[e*o.w,-.3,a[0]],[e*o.w,-.3,b[0]],[e*o.w,b[1]+.03,b[0]],[e*o.w,a[1]+.03,a[0]]],hex('#e5321f'),0,[0,0,a[0]])}
  if(!o.mesa){poly([[-o.w,-.3,o.L],[o.w,-.3,o.L],[o.w,o.H+.03,o.L],[-o.w,o.H+.03,o.L]],MAD,0,[0,0,0]);tubo([-o.w,o.H+.02,o.L],[o.w,o.H+.02,o.L],.03,.03,CIN,5,6)}
  for(const z of[.7,1.5])poly([[-.45,alturaRampa(o,o.s+z)+.05,z],[0,alturaRampa(o,o.s+z+.45)+.05,z+.45],[0,alturaRampa(o,o.s+z+.8)+.05,z+.8],[-.45,alturaRampa(o,o.s+z+.35)+.05,z+.35]],BR,0,[0,-9,z]),poly([[.45,alturaRampa(o,o.s+z)+.05,z],[0,alturaRampa(o,o.s+z+.45)+.05,z+.45],[0,alturaRampa(o,o.s+z+.8)+.05,z+.8],[.45,alturaRampa(o,o.s+z+.35)+.05,z+.35]],BR,0,[0,-9,z])}
 else if(o.t=='trilho'){const n=max(2,round(o.L/2.2));for(let i=0;i<n;i++){const a=o.s+o.L*i/n,b=o.s+o.L*(i+1)/n;F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};tubo(P(a,o.l,o.H-.04),P(b,o.l,o.H-.04),.045,.045,hex('#ffc21a'),5,8);tubo(P(a+.3,o.l,-.1),P(a+.3,o.l,o.H-.05),.035,.035,CIN,5,6)}F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};tubo(P(o.e,o.l,-.1),P(o.e,o.l,o.H-.04),.035,.035,CIN,5,6)}
 else if(o.t=='muro'){const n=5;for(let i=0;i<n;i++){const L=o.L/n;F=quadro(o.s+L*(i+.5),o.l,0);box(0,o.H/2-.15,0,o.w,o.H/2+.15,L/2+.02,i%2?CONC:CONC.map(v=>v*.92),3);for(const e of[-1,1])box(e*o.w,o.H-.02,0,.03,.03,L/2+.02,hex('#e5321f'),5)}}
 else if(o.t=='cacamba'){F=quadro(m,o.l,0);const c=hex('#d9a514');extr([[-1.3,0],[-1.7,1.22],[1.7,1.22],[1.3,0]],.80,.95,.2,c,5);for(const z of[-.8,0,.8])for(const e of[-1,1])box(e*.93,.65,z,.05,.5,.06,c.map(v=>v*.8),5);poly([[-.85,1.24,-1.6],[.85,1.24,-1.6],[.85,1.24,1.6],[-.85,1.24,1.6]],hex('#6d5a48'),7,[0,0,0])}
 else if(o.t=='carro'){F=quadro(m,o.l,0,true,o.l<0?PI:0);const k=floor(rnd()*5);autos.push({s:m,M:[F.f,F.u,F.r,F.o],k,c:pick(CARROS)})}};

/* ---------- monta a cidade em pedaços de 40 m ---------- */
let pedacos=[],postes=[],marMalha=null,yMar=0;const PC=40;
const faixa=(s0,s1,ls,cor,m,hf)=>{F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};for(let s=s0;s<s1;s+=4)for(let i=0;i<ls.length-1;i++){const e=min(s1,s+4),q=[[s,ls[i]],[s,ls[i+1]],[e,ls[i+1]],[e,ls[i]]].map(([a,l])=>P(a,l,hf(a,l)));const uv=[[ls[i],s],[ls[i+1],s],[ls[i+1],e],[ls[i],e]];for(const t of[[0,1,2],[0,2,3]]){let n=norm(cross(sub(q[t[1]],q[t[0]]),sub(q[t[2]],q[t[0]])));if(n[1]<0)n=n.map(v=>-v);for(const k of t)vtx(q[k],n,cor,m,uv[k][0],uv[k][1])}}};
const constroi=i=>{PT=PISTAS[i];seed=PT.semente;autos=[];pedacos.forEach(solta);solta(marMalha);pedacos=[];postes=[];buildTrack();planeja();yMar=at(PT.L+200).y-1.1;
 const nC=Math.ceil((PT.L+225)/PC);const casas=[];if(1)for(const sd of[-1,1]){let s=-24;while(s<PT.L-20){const w=rnd(6.5,9.5),c=cruz.find(c=>s+w>c-6.2&&s<c+6.2);if(c){s=c+6.2;continue}if(PT.rural?rnd()<.22:rnd()<(sd<0?.80:.94))casas.push([s+w/2,sd,w]);else casas.push([s+w/2,sd,w,1]);s+=w+.05}}
 for(let c=-1;c<nC;c++){M=[];const a=c*PC,b=a+PC,meu=s=>s>=a&&s<b;
  faixa(a,b,[-RUA,-2.5,0,2.5,RUA],[.13,.13,.14],1,()=>0);
  const cz=cruz.filter(q=>q>a-40&&q<b+40),noC=(s)=>cz.some(q=>abs(s-q)<5.2);
  for(const sd of[-1,1]){const co=hex('#b8b2a5');for(let s=a;s<b;s+=4){if(noC(s+2))continue;faixa(s,s+4,sd>0?[RUA,CALC+.3]:[-CALC-.3,-RUA],co,2,()=>.13);F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};const p=P(s,sd*RUA,0),q=P(s+4,sd*RUA,0);poly([p,q,add(q,[0,.13,0]),add(p,[0,.13,0])],co.map(v=>v*1.1),0,P(s,sd*9,0))}
   const g=PT.rural?hex('#4d7a35'):hex('#6b8a3f');faixa(a,b,sd>0?[7.6,17,24,34,50,75,110]:[-150,-100,-70,-50,-34,-24,-17,-7.6],g,7,(s,l)=>{let h=lado(s,l)-(noC(s)?.12:.02);if(PT.L-s<40)h=mix(h,min(h,.1),smooth(PT.L-40,PT.L+30,s));return max(h,yMar-3-at(s).y)})}
  for(const q of cz)if(meu(q)){F={o:[0,0,0],r:[1,0,0],u:[0,1,0],f:[0,0,1]};for(const sd of[-1,1]){const ls=sd>0?[5,17,24,34,50]:[-50,-34,-24,-17,-5];for(let s=q-5;s<q+5;s+=2)faixa(s,s+2,ls,[.13,.13,.14],1,(s,l)=>lado(q,l)-(abs(l)>RUA?.13:0)+.05+at(q).y*0)}
   for(const e of[-7.2,7.2])for(let l=-4.4;l<4.6;l+=1.1){F=quadro(q+e,l,.02);poly([[-.32,0,-1],[.32,0,-1],[.32,0,1],[-.32,0,1]],BR,0,[0,-1,0])}}
  for(const[s,sd,w,vz]of casas)if(meu(s)){if(vz){if(PT.rural){for(let i=0;i<3;i++)pinheiro(s+rnd(-3,3),sd*rnd(9.5,17),.1);if(rnd()<.5){F=quadro(s,sd*(CALC+.3),.13);box(0,.45,0,.12,.45,w/2,hex('#8f8a80'),3)}}else{F=quadro(s,sd*(CALC+.1),.13);box(0,.42,0,.12,.45,w/2,pick(PAREDE),3);rnd()<.5?arvore(s,sd*11,.1,1.2):palmeira(s,sd*10.5,.1)}}else casa(s,sd,w)}
  for(let i=0;i<(PT.rural?16:13);i++){const s=rnd(a,b),l=rnd(23,72)*(PT.rural&&rnd()<.4?-1:1);if(noC(s)||s>PT.L-10)continue;const h=lado(s,l);if(PT.rural)pinheiro(s,l,h);else if(rnd()<.72){F=quadro(s,l,h-1,false,rnd(-.3,.3));const w=rnd(2.2,3.8),H=rnd(2.2,4.5),co=pick(PAREDE);box(0,H/2,0,w*.8,H/2+1.5,w,co,3,rnd()<.5?TELHA:co.map(v=>v*.7));for(const z of[-.45,.45])poly([[-w*.8-.03,H-1.9,z*w-.5],[-w*.8-.03,H-.9,z*w-.5],[-w*.8-.03,H-.9,z*w+.5],[-w*.8-.03,H-1.9,z*w+.5]],[.1,.14,.18],4,[0,H,0],[[s+z*9,1],[s+z*9,2],[s+z*9+1,2],[s+z*9+1,1]])}else arvore(s,l,h,1.5)}
  for(let s=-20;s<PT.L;s+=26){const sd=(round((s+20)/26)%2)?1:-1;if(cruz.some(q=>abs(s-q)<8))continue;if(meu(s)){poste(s,sd);postes.push(P(s,sd*2.9,6.7))}}
  for(let s=-20;s<PT.L-26;s+=52)if(meu(s)&&!PT.rural)for(const o of[-.55,0,.55])fio(add(P(s,-RUA-.45,7.3),[o,0,0]),add(P(s+52,-RUA-.45,7.3),[o,0,0]));
  if(!PT.rural)for(let s=90;s<PT.L-60;s+=137)if(meu(s))for(let j=0;j<3;j++)bandeirinhas(s+j*5);
  for(const o of itens)if(meu(o.s))desenhaItem(o);
  if(meu(FIN)){F=quadro(FIN,0,0,false);for(const e of[-1,1])box(e*5.3,2.6,0,.18,2.8,.18,hex('#e5321f'),5);box(0,5,0,5.5,.62,.12,hex('#0b1013'));/* visto por quem chega: a direita da pista é a direita da tela */placa(6,[-4.6,4.5,-.14],[4.6,4.5,-.14],[4.6,5.5,-.14],[-4.6,5.5,-.14],[0,5,2]);for(let i=0;i<20;i++)for(let j=0;j<2;j++)poly([[-5+i*.5,.015,j*.5],[-4.5+i*.5,.015,j*.5],[-4.5+i*.5,.015,.5+j*.5],[-5+i*.5,.015,.5+j*.5]],(i+j)%2?BR:PRETO,0,[0,-2,0])}
  if(a>PT.L-30)for(let i=0;i<4;i++)palmeira(a+i*10+3,(i%2?1:-1)*rnd(9,20),0);
  const m=separa(M);m.a=a;pedacos.push(m)}
 M=[];const c=at(PT.L);F={o:[c.x,yMar,c.z],r:[1,0,0],u:[0,1,0],f:[0,0,1]};poly([[-5000,0,-5000],[5000,0,-5000],[5000,0,5000],[-5000,0,5000]],[.03,.14,.19],10,[0,-9,0]);marMalha=separa(M);M=[]};

