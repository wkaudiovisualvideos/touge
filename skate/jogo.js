/* WK Skate: física, manobras, câmera, som e telas. */
const salva=()=>{try{localStorage.setItem('wk-skate',JSON.stringify(sv))}catch{}};
const CAM=['#f0a81c','#d8352a','#2f7fc1','#3c9a63','#e9e4da','#7a4fb0'],SHP=['#e5321f','#1fb0a8','#ffc21a','#ff6fa8','#4a63e0','#f3efe8'];
const toque=matchMedia('(pointer:coarse)').matches;if(toque)$('hud').classList.add('touch');
const suave=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt)),fmt=n=>round(n).toLocaleString('pt-BR');

/* ---------- controles ---------- */
const K={l:0,r:0,u:0,d:0,f:0,g:0,j:0,ax:0,ay:0},ap={},sol={};
const aperta=k=>{if(!K[k]){K[k]=1;ap[k]=1;if(k=='l'||k=='r')K.ult=k}},larga=k=>{if(K[k]){K[k]=0;sol[k]=1}};
const TC={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'j',KeyJ:'f',KeyK:'g',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{if(e.code=='Escape'||e.code=='KeyP'){estado=='jogo'?pausa(1):estado=='pausa'&&pausa(0);return}if(estado!='jogo')return;const k=TC[e.code];if(k){e.preventDefault();if(!e.repeat)aperta(k)}});
addEventListener('keyup',e=>{const k=TC[e.code];if(k)larga(k)});
const dedos=new Map(),pinta=()=>document.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',!!K[b.dataset.k]));
const mexe=(id,k)=>{const a=dedos.get(id);if(a==k)return;if(a){dedos.delete(id);if(![...dedos.values()].includes(a))larga(a)}if(k){dedos.set(id,k);aperta(k)}pinta()};
for(const p of['pr']){$(p).addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(!b)return;e.preventDefault();try{e.target.releasePointerCapture(e.pointerId)}catch{}mexe(e.pointerId,b.dataset.k)})}
addEventListener('pointermove',e=>{if(!dedos.has(e.pointerId))return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-k]'),a=dedos.get(e.pointerId);if(b&&(a=='l'||a=='r')&&(b.dataset.k=='l'||b.dataset.k=='r'))mexe(e.pointerId,b.dataset.k)});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>mexe(e.pointerId,null));
/* joystick: nasce onde o polegar toca; x vira e gira, y inclina para a frente ou freia */
let jid=null,jo=[0,0];const RJ=52,bola_=(a,b)=>{$('jb').style.transform=`translate(${a*RJ}px,${b*RJ}px)`},solta_=()=>{jid=null;K.ax=K.ay=0;bola_(0,0);$('js').style.transform='';$('js').classList.remove('on')};
$('jz').addEventListener('pointerdown',e=>{e.preventDefault();if(jid!=null)return;jid=e.pointerId;try{$('jz').setPointerCapture(jid)}catch{}const b=$('js').getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2,dx=e.clientX-cx,dy=e.clientY-cy;jo=[e.clientX,e.clientY];$('js').style.transform=`translate(${dx}px,${dy}px)`;$('js').classList.add('on')});
$('jz').addEventListener('pointermove',e=>{if(e.pointerId!=jid)return;let a=(e.clientX-jo[0])/RJ,b=(e.clientY-jo[1])/RJ;const m=hypot(a,b);if(m>1){a/=m;b/=m}K.ax=a;K.ay=b;bola_(a,b)});
for(const t of['pointerup','pointercancel','lostpointercapture'])$('jz').addEventListener(t,e=>{if(e.pointerId==jid)solta_()});
/* leitura única: joystick ou teclado */
const lx=()=>{const a=K.ax||K.r-K.l,m=abs(a);return m<.14?0:sign(a)*((m-.14)/.86)**1.25},ly=()=>{const a=K.ay||K.d-K.u;return abs(a)<.14?0:a};
/* direção em oito setores: 0 centro, 1 cima, 2 cima-direita ... 8 cima-esquerda */
const setor=()=>{const a=K.ax||K.r-K.l,b=K.ay||K.d-K.u;return hypot(a,b)<.42?0:1+(round(Math.atan2(a,-b)/(PI/4))+8)%8};
const zeraK=()=>{dedos.clear();for(const k of'lrudfgj')K[k]=0;K.ax=K.ay=0;solta_();for(const o of[ap,sol])for(const k in o)delete o[k];pinta()};
for(const t of['contextmenu','gesturestart','dblclick'])addEventListener(t,e=>e.preventDefault());

/* ---------- som, todo sintetizado ---------- */
let AC,G={},pb,passo=0,prox=0;
const audio=()=>{if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();const m=AC.createGain();m.gain.value=.55;m.connect(AC.destination);const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;pb=b;
 const laco=(tipo,f,q)=>{const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;s.loop=true;l.type=tipo;l.frequency.value=f;l.Q.value=q;g.gain.value=0;s.connect(l).connect(g).connect(m);s.start();return{g,l}};
 G={m,roda:laco('bandpass',380,.7),vento:laco('lowpass',500,.3),metal:laco('bandpass',2600,5),mus:AC.createGain()};G.mus.gain.value=.34;G.mus.connect(m);prox=AC.currentTime+.1}catch{AC=null}};
const estalo=(f,t,v,tipo='bandpass',q=1,dest,ini)=>{if(!AC)return;const a=ini??AC.currentTime,s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain();s.buffer=pb;l.type=tipo;l.frequency.value=f;l.Q.value=q;g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.001,a+t);s.connect(l).connect(g).connect(dest||G.m);s.start(a,Math.random());s.stop(a+t)};
const nota=(f,f2,t,v,tipo='sine',dest,ini)=>{if(!AC)return;const a=ini??AC.currentTime,s=AC.createOscillator(),g=AC.createGain();s.type=tipo;s.frequency.setValueAtTime(f,a);s.frequency.exponentialRampToValueAtTime(f2,a+t);g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.001,a+t);s.connect(g).connect(dest||G.m);s.start(a);s.stop(a+t)};
const BAIXO=[55,0,55,65.4,0,55,49,0,43.65,0,43.65,49,0,65.4,73.4,0],ACO=[[220,261.6,329.6],[174.6,220,261.6]];
const musica=()=>{if(!AC||!sv.mus||estado!='jogo')return;const st=60/94/4;if(prox<AC.currentTime-.3)prox=AC.currentTime+.05;while(prox<AC.currentTime+.18){const t=prox+(passo%2?st*.16:0),i=passo%16,m=G.mus;if([0,3,6,10].includes(i))nota(130,42,.24,.95,'sine',m,t);if(i==4||i==12){estalo(1900,.17,.6,'highpass',.7,m,t);nota(210,130,.1,.35,'triangle',m,t)}estalo(8500,i%4==2?.09:.035,.20,'highpass',1,m,t);if(BAIXO[i])nota(BAIXO[i],BAIXO[i]*.995,.24,.55,'triangle',m,t);if(i==2||i==9)for(const f of ACO[floor(passo/16)%2])nota(f*2,f*2,.34,.10,'triangle',m,t);passo++;prox+=st}};
const somRola=()=>{if(!AC)return;const t=AC.currentTime,v=estado=='jogo'?J.v/18:0,ch=J.m=='chao';G.roda.g.gain.setTargetAtTime(ch?v*.55:0,t,.03);G.roda.l.frequency.setTargetAtTime(240+v*520,t,.05);G.vento.g.gain.setTargetAtTime(v*v*.22,t,.1);G.metal.g.gain.setTargetAtTime(J.m=='trilho'?.5:J.m=='chao'&&J.fre>.3?.10:0,t,.02)};

/* ---------- jogador ---------- */
let estado='menu',J={},cam={},T0=0,carros=[],rel={};
const nasce=(s=2)=>{J={s,l:0,h:0,v:4,vl:0,vy:0,dir:0,vir:0,pe:null,rf:0,man:0,mt:0,m:'chao',giro:0,vg:0,sw:0,ag:0,carga:0,fre:0,flip:0,ft:0,fd:0,fk:0,grab:0,gt:0,inc:0,pit:0,caiu:0,t:0,pts:0,comb:[],base:0,jan:0,melhor:0,best:'',ar:0,fig:0,rot:0,vyg:0,imp:0,imune:0};cones.forEach(c=>{c.v=null;c.x=c.l;c.y=0;c.z=c.s;c.r=0});carros=cruz.map((s,i)=>({s:s+(i%2?1.9:-1.9),d:i%2?1:-1,x:null,c:i%CARROS.length}))};
const chao=(s,l)=>{let h=abs(l)>RUA?.13:0,q=null;for(const o of perto(s)){if(s<o.s||s>o.e)continue;if(o.t=='rampa'){if(abs(l-o.l)<o.w+.1){h=max(h,alturaRampa(o,s));q=o}}else if(o.t!='trilho'&&abs(l-o.l)<o.w+.12){h=max(h,o.H);q=o}}return{h,q}};
const mostra=(t,ms=900)=>{const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(mostra.t);mostra.t=setTimeout(()=>m.classList.remove('on'),ms)};
const faz=(n,p,junta)=>{const u=J.comb.at(-1);if(junta&&u&&u.n==junta){J.base+=p;u.n=n;u.p+=p}else{J.comb.push({n,p});J.base+=p}J.jan=1.25;tela()};
const mult=()=>min(12,new Set(J.comb.map(c=>c.n.replace('Switch ',''))).size+floor(J.comb.length/4));
const tela=()=>{const on=J.comb.length;$('combo').classList.toggle('on',!!on);if(on){$('cn').textContent=J.comb.slice(-4).map(c=>c.n).join(' + ');$('cp').textContent=fmt(J.base)+(mult()>1?' ×'+mult():'')}};
const banca=()=>{if(!J.comb.length)return;const p=round(J.base*mult());J.pts+=p;if(p>J.melhor){J.melhor=p;J.best=J.comb.slice(0,3).map(c=>c.n).join(' + ')+(J.comb.length>3?'…':'')}J.comb=[];J.base=0;$('combo').classList.remove('on');nota(660,990,.16,.18,'triangle');if(p>=2500)mostra(p>=8000?'Absurdo!':'Boa!')};
const cai=(txt='Caiu!')=>{if(J.caiu||J.imune>0)return;J.caiu=1.7;J.m='queda';J.qv=J.v*.55;J.v=0;J.comb=[];J.base=0;$('combo').classList.remove('on');mostra(txt,1200);cam.tr=.5;estalo(300,.35,1.1,'lowpass');estalo(1400,.2,.5);navigator.vibrate?.(60)};
const pulo=(vy,tipo)=>{J.nol=tipo&&ly()<-.42?1:0;J.vy=vy;J.m='ar';J.ar=0;J.grau=0;J.rot=0;J.pk=J.h;J.fig=0;J.gt=0;J.lib=abs(lx())<.4;if(tipo){estalo(1700,.07,.9);estalo(500,.09,.7);J.ol=.3}};
const pousa=()=>{ /* confere giro e shape antes de pontuar */
 const alvo=round(J.giro/PI)*PI,erro=abs(J.giro-alvo);
 if(J.fd>0&&J.ft/J.fd<.72)return cai('Pisou no shape!');if(erro>1.05)return cai('Girou pela metade!');
 const g=round(abs(alvo)/PI)*180;if(g>=180)faz((J.giro>0!=!!J.sw?'FS ':'BS ')+g,g/180*220);if(J.ar>1.15)faz('Voo',round(J.ar*120));
 if(alvo)J.sw^=round(abs(alvo)/PI)%2;J.giro-=alvo;J.fd=0;J.flip=0;J.m='chao';J.vyg=0;J.ag=min(1,.45+J.ar*.6);J.vy=0;J.imp=1;estalo(220,.14,.9,'lowpass');estalo(900,.05,.5);if(J.comb.length)J.jan=1.25};
/* z: voltas no eixo do shape; y: meias voltas; x: voltas de ponta */
const FLIPS=[{n:'Kickflip',z:1,y:0,d:.44,p:120},{n:'Hardflip',z:1,y:-1,d:.52,p:260},{n:'Varial Flip',z:1,y:1,d:.50,p:220},{n:'Shove-it',z:0,y:1,d:.40,p:110},{n:'Impossible',z:0,y:0,x:1,d:.56,p:300},{n:'360 Flip',z:1,y:2,d:.60,p:340},{n:'Laser Flip',z:-1,y:-2,d:.62,p:380},{n:'Heelflip',z:-1,y:0,d:.46,p:140},{n:'Inward Heel',z:-1,y:1,d:.54,p:280}];
/* m: mão da frente (1) ou de trás (-1); a: onde segura no shape */
const GRABS=[{n:'Indy',m:-1,a:[.11,.13,-.04],p:60},{n:'Nosegrab',m:1,a:[.02,.19,.40],p:80},{n:'Rocket',m:0,a:[.05,.19,.38],p:130},{n:'Mute',m:1,a:[.11,.13,.05],p:70},{n:'Crail',m:-1,a:[.08,.17,.36],p:120},{n:'Tailgrab',m:-1,a:[.02,.19,-.40],p:80},{n:'Stalefish',m:-1,a:[-.12,.13,-.08],p:110},{n:'Melon',m:1,a:[-.12,.13,.04],p:70},{n:'Method',m:1,a:[-.12,.13,.04],p:140,arq:1}];
/* y: shape atravessado; x: bico (+) ou rabeta (-) no trilho */
const GRINDS=[{n:'50-50',y:0,x:0,p:60},{n:'Nosegrind',y:0,x:.20,p:90},{n:'Crooked',y:-.42,x:.17,p:130},{n:'Boardslide',y:-1.38,x:0,p:80},{n:'Smith',y:-.32,x:-.17,p:140},{n:'5-0',y:0,x:-.20,p:90},{n:'Feeble',y:.32,x:-.15,p:130},{n:'Lipslide',y:1.38,x:0,p:110},{n:'Overcrook',y:.42,x:.17,p:150}];
const SETA=['•','↑','↗','→','↘','↓','↙','←','↖'],trocada=()=>J.sw?'Switch ':'';
const passoJ=dt=>{J.t+=dt;J.imune=max(0,J.imune-dt);J.ol=max(0,(J.ol||0)-dt);const dirK=lx(),yk=ly(),p=at(J.s);if(J.m!='chao'){J.rf=0;J.man=0}J.vir=suave(J.vir,J.rf?1:0,J.rf?11:8,dt);if(!J.rf)J.pe=J.pe&&J.vir>.02?J.pe.map((v,i)=>suave(v,[0,.105,-.235][i],15,dt)):null;
 if(J.m=='queda'){J.caiu-=dt;J.s+=J.qv*dt;J.qv*=exp(-2.2*dt);J.h=max(chao(J.s,J.l).q?.0:0,J.h-3*dt);if(J.caiu<=0){J.caiu=0;let s=J.s+2;for(let k=0;k<30&&perto(s).some(o=>o.e>s-1&&o.s<s+9&&abs(o.l)<(o.w||.2)+.9);k++)s+=2;J.s=s;J.l=0;J.h=0;J.v=5.5;J.vl=0;J.dir=0;J.giro=0;J.flip=0;J.fd=0;J.grab=0;J.m='chao';J.imune=1.6;J.rf=0;J.man=0;cam.tr=0}return}
 /* velocidade */
 const vm=PT.vm;if(J.m=='chao'){J.v+=(9.8*p.g*.80-.22-.0052*J.v*J.v)*dt;/* remada: 1 leva o pé ao chão, 2 empurra com o pé parado no asfalto, 3 recolhe */
  if(!J.rf&&(ap.f||K.f)&&!J.carga&&!J.man){J.rf=1;J.rt=0;J.pa=J.pe||[0,.105,-.235]}
  if(J.rf&&(K.j||J.man))J.rf=0;
  if(J.rf){J.rt+=dt;const T2=clamp(.98/max(J.v,2.5),.13,.32);if(J.rf==1){const t=min(1,J.rt/(J.cad?.27:.30)),e=smooth(0,1,t);J.pe=[mix(J.pa[0],.25,smooth(0,.6,t)),mix(J.pa[1],0,smooth(.25,1,t))+.15*sin(PI*t),mix(J.pa[2],.40,e)];if(t>=1){J.rf=2;J.rt=0;estalo(620,.16,.42);estalo(1900,.05,.22)}}
   else if(J.rf==2){const t=min(1,J.rt/T2);J.pe=[.25,0,mix(.40,-.58,t)];if(J.v<vm*.88)J.v+=3.1/T2*dt*(.6+.8*sin(PI*t));if(t>=1){J.rf=3;J.rt=0;J.pa=[...J.pe];J.cad=1}}
   else{const seg=K.f&&J.v<vm*.86,t=min(1,J.rt/(seg?.12:.34)),e=smooth(0,1,t);J.pe=seg?[.25,.15*e,mix(-.58,-.66,sin(t*PI/2))]:[mix(.25,0,smooth(.35,1,t)),mix(0,.105,e)+.15*sin(PI*t),mix(-.58,-.235,e)];if(t>=1){if(seg){J.rf=1;J.rt=0;J.pa=[...J.pe]}else{J.rf=0;J.cad=0}}}}
  const fr=yk>.45&&!J.man;J.fre=suave(J.fre,fr?1:0,8,dt);if(fr){J.rf=0;J.v=max(3,J.v-7.5*dt)}
  /* manual: equilíbrio sobre um eixo; quanto mais tempo, mais balança */
  if(K.g&&!J.rf&&!J.carga&&!fr&&!J.man&&J.t-(J.tman||-9)>.25&&!(chao(J.s,J.l).q?.t=='rampa')){J.man=yk<-.42?-1:1;J.mt=0;faz(J.man>0?'Manual':'Nose Manual',40)}
  if(J.man){J.mt+=dt;J.base+=J.v*13*dt;J.jan=1.25;tela();J.v=max(3,J.v-.35*dt);if(J.mt>3.4){J.man=0;return cai('Perdeu o equilíbrio!')}if(!K.g){J.man=0;J.tman=J.t}}
  J.mi=suave(J.mi||0,J.man?J.man*(.20+.05*sin(J.t*7)*min(1,J.mt/2)+.10*max(0,J.mt-2.4)*sin(J.t*11)):0,12,dt)}else{J.fre=suave(J.fre,0,10,dt);J.mi=suave(J.mi||0,0,14,dt)}J.v=clamp(J.v,3,vm*1.12);
 const l0=J.l,s0=J.s;
 if(J.m=='chao'){
  J.dir=suave(J.dir,dirK*(.40-.010*J.v),dirK?5.5:7.5,dt);J.vl=sin(J.dir)*J.v;J.inc=suave(J.inc,dirK,6,dt);J.s+=cos(J.dir)*J.v*dt;J.l+=J.vl*dt;
  if(abs(J.l)>CALC-.45){J.l=sign(J.l)*(CALC-.45);J.dir*=.2;J.v*=1-.8*dt}
  if(K.j)J.carga=min(1,J.carga+dt*2.1);const g=chao(J.s,J.l),d=g.h-J.h;
  if(g.q&&g.q.t!='rampa'&&d>.3)return cai(g.q.t=='carro'?'Bateu no carro!':'Bateu!');
  if(d<-.09){J.h+=J.vyg*dt;pulo(clamp(J.vyg*.95,0,6.2));if(sol.j||K.j){J.vy+=.9+J.carga*.8;J.ol=.3;J.carga=0;faz(trocada()+(J.nol?'Nollie':'Ollie'),J.nol?45:30)}J.carga=0}
  else{const q=g.q?.t=='rampa'?d/dt:0;J.vyg=q>0?mix(J.vyg,q,.5):0;J.pit=suave(J.pit,clamp(q/J.v,-.7,.8),16,dt);J.h=d>0&&!g.q?min(g.h,J.h+3*dt):g.h;if(sol.j){const b=J.vyg*.55;pulo(4.35+J.carga*(b>1?1:2)+b,1);J.carga=0;faz(trocada()+(J.nol?'Nollie':'Ollie'),J.nol?45:30)}}
  for(const o of perto(J.s))if(o.t=='trilho'&&J.h<o.H-.25&&s0<=o.s&&J.s>o.s&&abs(J.l-o.l)<.28)return cai('Bateu no corrimão!');
  if(J.comb.length&&(J.jan-=dt)<=0)banca()}
 else if(J.m=='ar'){J.ar+=dt;J.vy-=11.5*dt;J.h+=J.vy*dt;J.pit=suave(J.pit,0,3,dt);J.inc=suave(J.inc,0,6,dt);J.s+=cos(J.dir)*J.v*dt;J.l=clamp(J.l+(J.vl+(J.lib||J.fd||K.g?0:dirK*1.2))*dt,-CALC+.12,CALC-.12);
  if(abs(dirK)<.3)J.lib=true;if(J.lib&&abs(dirK)>.35&&J.ar>.03&&!J.fd&&!K.g)J.vg=suave(J.vg,sign(dirK)*-(4.6+4.2*abs(dirK)),14,dt);else{const al=round((J.giro+J.vg*.10)/PI)*PI;J.vg=suave(J.vg,clamp((al-J.giro)*13,-9,9),16,dt)}J.giro+=J.vg*dt;
  if(ap.f&&!J.fd){J.fk=setor();J.fd=FLIPS[J.fk].d;J.ft=0;J.lib=false;estalo(2400,.05,.5)}
  if(J.fd){J.ft+=dt;J.flip=min(1,J.ft/J.fd);if(J.ft>=J.fd){const f=FLIPS[J.fk];J.fd=0;J.flip=0;faz(trocada()+f.n,f.p)}}
  /* perto do chão, quem segura Grab procura corrimão, muro ou parede */
  if(K.g&&!J.fd){const alv=perto(J.s).find(o=>(o.t=='trilho'||o.t=='muro')&&J.s>o.s-.3&&J.s<o.e-.8&&abs(J.l-o.l)<(o.w||0)+.85&&J.h>o.H-.32&&J.h<o.H+.95&&J.vy<1.2);
   if(alv){J.grab=0;J.m='trilho';J.o=alv;J.h=alv.H;J.gm=0;const al=round(J.giro/PI)*PI,gr=round(abs(al)/PI)*180;if(gr)faz(gr+'°',gr/180*200);J.sw^=round(abs(al)/PI)%2;J.giro-=al;J.tg=setor();faz(GRINDS[J.tg].n,GRINDS[J.tg].p);estalo(3000,.12,.6);J.grab=0;return}
   if(abs(J.l)>CALC-.95&&J.h>.25&&!cruz.some(c=>abs(J.s-c)<6)&&J.s<PT.L-20){J.m='parede';J.pw=sign(J.l);J.gm=0;J.vy=max(J.vy,1.6);J.giro=round(J.giro/PI)*PI;J.sw^=round(abs(J.giro)/PI)%2;J.giro=0;faz('Wallride',100);estalo(500,.12,.7);J.grab=0;return}
   J.gt+=dt;if(J.gt>.16){if(!J.fig){J.fig=1;J.ng=setor();J.lib=false;faz(GRABS[J.ng].n,GRABS[J.ng].p)}else{J.base+=170*dt;J.comb.at(-1)&&tela()}}}
  J.grab=suave(J.grab,K.g&&!J.fd?1:0,K.g?14:22,dt);
  const g=chao(J.s,J.l);if(J.h<=g.h&&J.vy<=.5){if(g.q&&g.q.t!='rampa'&&g.h-J.h>.38)return cai(g.q.t=='carro'?'Bateu no carro!':'Bateu!');J.h=g.h;pousa()}else if(g.q&&g.q.t!='rampa'&&J.h<g.h-.42)return cai('Bateu!')}
 else if(J.m=='trilho'){const o=J.o;J.gm+=dt;J.v=max(5,J.v-.3*dt);J.s+=J.v*dt;J.dir=suave(J.dir,0,12,dt);J.l=suave(J.l,o.l+(o.w?sign(l0-o.l||1)*o.w*.9:0),14,dt);J.h=suave(J.h,o.H,20,dt);J.inc=suave(J.inc,0,8,dt);J.pit=0;J.base+=J.v*24*dt;tela();
  if(sol.j||ap.j){pulo(4.7,1);J.lib=true;J.vl=0;J.dir=0}else if(J.s>o.e){pulo(1.5);J.vl=0}}
 else if(J.m=='parede'){J.gm+=dt;J.s+=J.v*dt;J.vy-=3.4*dt;J.h=max(.2,J.h+J.vy*dt);J.l=suave(J.l,J.pw*(CALC-.10),16,dt);J.inc=0;J.base+=J.v*30*dt;tela();
  if(!K.g||J.gm>1.5||sol.j||ap.j||J.h<.3||cruz.some(c=>abs(J.s-c)<5.8)){const h=J.h;pulo(ap.j||sol.j?4.6:2.6,1);J.h=h;J.vl=-J.pw*3.4;J.dir=0;J.lib=true}}
 J.pp=suave(J.pp||0,J.m=='parede'?J.pw:0,14,dt);
 /* cones voam, não derrubam */
 for(const c of cones)if(!c.v&&abs(c.s-J.s)<.6&&abs(c.l-J.l)<.45&&J.h<.5){c.v=[rnd(-2,2)+J.vl,3.2,J.v*.8];c.gx=rnd(-9,9);estalo(420,.12,.6);J.v*=.93}else if(!c.v&&c.s<J.s&&c.s>s0-.6&&abs(c.l-J.l)<1.25&&!c.ok){c.ok=1;faz('Costura',40)}
 for(const c of carros){const d=c.s-J.s;if(c.x==null&&d>0&&d<J.v*2.6+8&&d>8){c.x=J.l-c.d*(7.5*(d/J.v)+(rnd()<PT.risco?rnd(-1.5,1.5):pick([-9,-6.5,6.5,9])));nota(392,390,.38,.16,'square');nota(494,492,.38,.13,'square');}
  if(c.x!=null&&abs(d)<1.35&&abs(c.x-J.l)<2.2&&J.h<1.35&&J.m!='parede')return cai('Atropelado!')}
 J.ag=suave(J.ag,J.carga?.55+.45*J.carga:J.m=='ar'?(J.grab>.3?.95:.35+.3*(J.vy>0)):J.m=='trilho'?.5:.16+.25*J.v/vm,J.imp?7:12,dt);J.imp=suave(J.imp,0,4,dt);
 if(J.s>=FIN&&J.m!='ar')acaba()};

/* ---------- skatista: esqueleto por cinemática inversa ---------- */
let desenhos=[],OS=[];const mt=(x,y,z,o)=>new Float32Array([...x,0,...y,0,...z,0,...o,1]);
const pele=hex('#a86a45'),calca=hex('#2d3542'),cab=hex('#1b1310');
const membro=(B,a,b,r,c,pt=1)=>{const d=sub(b,a),L=hypot(...d)||.001,y=d.map(v=>v/L),x=norm(cross(y,abs(y[2])>.9?[1,0,0]:[0,0,1])),z=cross(x,y);desenhos.push([PEC.cil,mul(B,mt(x.map(v=>v*r),d,z.map(v=>v*r),a)),c]);if(pt)desenhos.push([PEC.esf,mul(B,mt([r*.86,0,0],[0,r*.86,0],[0,0,r*.86],b)),c])};
const junta=(a,b,l1,l2,polo)=>{let d=sub(b,a),L=hypot(...d);const m=(l1+l2)*.998;if(L>m){d=d.map(v=>v*m/L);L=m;b=add(a,d)}const u=d.map(v=>v/L),x=(l1*l1-l2*l2+L*L)/(2*L),y=sqrt(max(0,l1*l1-x*x)),q=norm(sub(polo,u.map(v=>v*dot(polo,u))));return[add(add(a,u,x),q,y),b]};
const eixo=(m,o)=>mt([m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]],o);
const gira=(e,t)=>{const c=cos(t),s=sin(t);return e=='x'?mt([1,0,0],[0,c,s],[0,-s,c],[0,0,0]):e=='y'?mt([c,0,-s],[0,1,0],[s,0,c],[0,0,0]):mt([c,s,0],[-s,c,0],[0,0,1],[0,0,0])},leva=(x,y,z)=>mt([1,0,0],[0,1,0],[0,0,1],[x,y,z]);
/* osso: referencial com y apontando para a ponta e x para o lado da dobra */
const osso=(a,b,rf)=>{const y=norm(sub(b,a)),x=norm(add(rf,y,-dot(rf,y)));return mt(x,y,cross(x,y),a)};
const inv=m=>{const o=[m[12],m[13],m[14]],c=[0,1,2].map(i=>[m[i*4],m[i*4+1],m[i*4+2]]);return mt([c[0][0],c[1][0],c[2][0]],[c[0][1],c[1][1],c[2][1]],[c[0][2],c[1][2],c[2][2]],c.map(v=>-dot(v,o)))};
const INVB=(()=>{const{J:o,H,S}=OSSO,r=[];r[0]=mt([1,0,0],[0,1,0],[0,0,1],H);r[1]=mt([1,0,0],[0,1,0],[0,0,1],S);['f','t'].forEach((n,i)=>{const z=i?-1:1,p=[1,.15,z*.108],q=[-.5,-.6,z*.5];r[9+i]=osso(o['q'+n],o['k'+n],p);r[11+i]=osso(o['k'+n],o['a'+n],p);r[3+i]=osso(o['o'+n],o['c'+n],q);r[5+i]=osso(o['c'+n],o['m'+n],q)});return r.map(m=>inv(m))})();
const pose=()=>{desenhos=[];const t=J.t||performance.now()/1000,p=at(J.s),o=P(J.s,J.l,J.h),g=p.g,c=sqrt(1+g*g),f=[sin(p.a)/c,-g/c,cos(p.a)/c],r=[-cos(p.a),0,sin(p.a)],u=norm([sin(p.a)*g,1,cos(p.a)*g]),cor=hex(CAM[sv.cam]),shp=hex(SHP[sv.shp]);
 let B=mt(r,u,f,o);const pw=J.pp||0;if(abs(pw)>.01)B=mul(B,gira('z',pw*1.25));
 const pitch=J.m=='ar'&&J.ol>0?-sin(J.ol/.3*PI)*.46*(J.nol?-1:1):0,gd=J.m=='trilho'?GRINDS[J.tg]:null,ge=gd?min(1,J.gm*8):0,desl=gd?gd.y:0;
 B=mul(B,gira('y',J.dir+J.giro+(J.fre||0)*1.15*(J.m=='chao'?1:0)));B=mul(B,gira('x',-(J.pit||0)));if(abs(J.mi||0)>.004){const e=J.mi>0?-.22:.22;B=mul(mul(mul(B,leva(0,0,e)),gira('x',-J.mi)),leva(0,0,-e))}
 let Q=B,cp=J.ag;
 if(J.m=='queda'){const k=clamp(1.7-J.caiu,0,1.7);Q=mul(mul(B,leva(0,.16,.7*k)),gira('x',min(1.5,k*4.2)+(k<.8?0:0)));Q=mul(Q,gira('z',sin(k*5)*.35));cp=.55;B=mul(mul(B,leva(1.6*k,.06+max(0,sin(min(1,k*1.4)*PI))*.7,1.1*k)),gira('z',k<1?k*9:PI))}
 /* shape: vira só ele no flip */
 const aq=(J.fig&&GRABS[J.ng].arq?1:0)*(J.grab||0);let S=mul(mul(B,leva(-aq*.18,.075+aq*.15,0)),gira('z',-aq*.30));S=mul(S,gira('x',pitch));if(desl)S=mul(S,gira('y',desl*ge));if(gd&&gd.x)S=mul(S,gira('x',gd.x*ge));if(J.fd){const e=smooth(0,1,J.flip);const f=FLIPS[J.fk];S=mul(S,leva(0,sin(e*PI)*.12,0));if(f.x)S=mul(mul(mul(S,leva(0,0,-.10)),gira('x',-2*PI*e)),leva(0,0,.10));if(f.y)S=mul(S,gira('y',PI*f.y*e));if(f.z)S=mul(S,gira('z',2*PI*f.z*e))}if(J.m!='queda')S=mul(S,gira('z',-J.inc*.16));
 desenhos.push([PEC.shape,S,shp],[PEC.rodas,S,U]);
 /* corpo: de lado, peito para +x; base trocada espelha */
 if(J.m!='queda'){Q=mul(B,gira('z',J.inc*.30));if(desl)Q=mul(Q,gira('y',desl*.55*ge))}
 const k=J.sw?-1:1,vir=J.vir||0,tv=vir*1.18,ct_=cos(tv),st_=sin(tv),Ry=v=>[v[0]*ct_-v[2]*st_,v[1],v[2]*ct_+v[0]*st_],gb0=J.fig?GRABS[J.ng]:GRABS[0],arq=(gb0.arq?1:0)*(J.grab||0),fl=J.fd?sin(J.flip*PI)*.24:0,vento=sin(t*7)*.012*J.v/10;
 const pz=J.pe&&vir>.02?clamp(J.pe[2],-.6,.45):0,gq=J.grab||0,cq=mix(mix(cp,.42,vir),1.28,gq),hy=.13+.82-.40*cq-vir*(.03+.05*abs(pz)),hip=[mix(-.05-.13*cp,.035,vir),hy,mix(0,.13+pz*.10,vir)+J.mi*.35],gz=J.fig?(gb0.m==0?.5:clamp(gb0.a[2]*1.6,-.5,.5)):0,ombro=add(hip,add(Ry([.07+.27*cp+.10*gq*(gb0.a[0]<0?-.9:1),.47-.10*cp-.17*gq,.05+.30*gz*gq]),[-.16*arq,.06*arq,.07*vir-arq*.05])),pd=[.02,.105+fl+(pitch<0?.10*-pitch/.42:0),.235],pt=J.pe&&vir>.02?J.pe:[.0,.105+fl+(pitch>0?.10*pitch/.42:0),-.235];
 const Bn=[],pes=[[pd,.09,'f'],[pt,-.09,'t']];pes.forEach(([pe,z,n],i)=>{const bk=arq*.30,pe2=[pe[0]-bk*.6,pe[1]+bk*.5,pe[2]],q=add(hip,Ry([0,-.03,z])),nc=!i?0:J.rf==2?smooth(-.15,-.58,pe[2])*.75:J.rf==3?.75*smooth(-.235,-.5,pe[2]):0,to=add(pe2,[0,.078+nc*.075,-nc*.03]),fw=i?smooth(.03,.20,pe[0]):vir*.92,rf=i?[mix(1,.12,fw),.15,mix(z*1.2,1,fw)]:[mix(1,.35,fw),.15,mix(z*1.2,1,fw)],[jo,fi]=junta(q,to,.43,.42,rf);Bn[9+i]=osso(q,jo,rf);Bn[11+i]=osso(jo,fi,rf);const a=mix(z>0?.25:-.05,PI/2,fw);Bn[13+i]=mul(mul(leva(pe2[0],pe2[1]+.002+nc*.045,pe2[2]),gira('y',PI/2-a)),gira('x',nc))});
 const up=sub(ombro,hip),yu=norm(up),zg=Ry([-.18*(J.fre||0),0,1]),zz=norm(add(zg,yu,-dot(zg,yu))),xx=cross(yu,zz);
 const R3=(x,y,z,o)=>mt(x,y,z,o),yb=norm(add(yu,[0,1,0],.8)),zb=norm(add(zz,yb,-dot(zz,yb)));Bn[1]=R3(xx,yu,zz,ombro);Bn[0]=R3(cross(yb,zb),yb,zb,hip);
 const ab=J.m=='ar'||J.m=='trilho'||J.m=='parede'?1:min(1,abs(J.inc)*.7+(J.fre||0)*.8+(J.imp||0)*.6),gb=J.grab||0,q=J.m=='queda';
 for(const z of[1,-1]){const s=add(ombro,zz,z*.195);let m=add(s,Ry([.14+.05*ab,mix(-.40,.16,ab)+vento*4+(q?.5:0),z*mix(.24,.46,ab)*(1-.45*vir)]));if(vir>.02)m=add(m,[0,abs(pz)*.16*vir,z*pz*-.62*vir]);if(J.mi)m=add(m,[0,.30*min(1,abs(J.mi)*5),0]);if(gb>.02){const pega=gb0.m==0||gb0.m==z,al=pega?add(gb0.a,[gb0.m==0?z*-.07:-arq*.20,arq*.17,0]):add(s,[-.05,.42,.30*z]);m=[0,1,2].map(i=>mix(m[i],al[i],gb))}const[ct,mao]=junta(s,m,.28,.27,[-.5,-.6,z*.5]);const i=z>0?0:1,rf=[-.5,-.6,z*.5];Bn[3+i]=osso(s,ct,rf);Bn[5+i]=osso(ct,mao,rf);{const y=norm(sub(mao,ct)),x=norm(add([.35,-.25,-z*.9],y,-dot([.35,-.25,-z*.9],y)));Bn[7+i]=mt(x,y,cross(x,y),mao)}}
 const pc=add(ombro,add([.018,.170,0],yu,.066)),olha=PI*.40;Bn[2]=mul(leva(...pc),gira('y',PI/2-olha));OS=Bn.map((m,i)=>mul(Q,INVB[i]?mul(m,INVB[i]):m))};

/* ---------- câmera e desenho ---------- */
const camera=dt=>{const ret=innerHeight>innerWidth;if(estado=='menu'){const t=performance.now()/1000,a=ret?1.15:1.0,p=P(J.s,J.l,J.h);const k=at(J.s).a-PI*.60+sin(t*.25)*.3,R=ret?4.3:3.5;let e=[p[0]+sin(k)*R,p[1]+1.25,p[2]+cos(k)*R],m=add(p,[0,ret?.15:.75,0]);if(!ret){const d=norm(cross(sub(m,e),[0,1,0]));m=add(m,d,-.95);e=add(e,d,-.35)}if(ret){e[1]+=.10;m[1]-=.02}cam.e=e;cam.m=m;cam.f=ret?.98:.80;cam.pronta=0;return}
 const v=J.v/PT.vm,dist=(ret?4.7:4.1)+v*.7,l=J.l*.86,h=J.h;cam.l=cam.pronta?suave(cam.l,l,7,dt):l;cam.h=cam.pronta?suave(cam.h,h,J.m=='ar'?4:7,dt):h;cam.pronta=1;cam.tr=suave(cam.tr||0,0,5,dt);const tr=(cam.tr||0)*.25,n=performance.now()/1000;
 const e=P(J.s-dist,cam.l,0),b=P(J.s,0,0)[1];e[1]=max(e[1]+.8,b+cam.h*.72+(ret?2.15:1.75)+.25);e[0]+=sin(n*41)*tr;e[1]+=sin(n*53)*tr;const m=P(J.s+4.5,mix(cam.l,J.l,.5),0);m[1]=mix(m[1],b,.45)+cam.h*.75+(ret?-.15:.75);cam.e=e;cam.m=m;cam.f=suave(cam.f||1,(ret?1.12:.96)+v*.20,3,dt)};
let PASSE=0;const LG=new Map(),prepara_=(p,sk)=>{gl.useProgram(p.p);if(LG.get(p)==PASSE)return;LG.set(p,PASSE);const u=p.u,C=cena.c;gl.uniformMatrix4fv(u.uVP,false,C.VP);gl.uniformMatrix4fv(u.uS,false,C.S);u.uEye&&gl.uniform3fv(u.uEye,cam.e);for(const[n,i]of[['uSh',0],['uLt',1],['uMt',2],['uAs',3],['uGr',4],['uFo',5],['uFl',6]])u[n]&&gl.uniform1i(u[n],i);if(u.uSun||u.uT||u.uAmb)ambiente(u);if(u.uL&&C.L)gl.uniform3fv(u.uL,C.L);if(u.uB&&p!=pa_){OS.forEach((m,i)=>C.B.set(m,i*16));gl.uniformMatrix4fv(u.uB,false,C.B);u.uCa&&gl.uniform3fv(u.uCa,hex(CAM[sv.cam]));u.uCb&&gl.uniform3fv(u.uCb,hex(SHP[sv.shp]))}};
/* cada material tem seu programa; os opacos vão primeiro e juntos */
const FILA=[],usa=(o,m,c)=>{if(cena.sm){gl.uniformMatrix4fv(ps.u.uM,false,m);gl.uniform4f(ps.u.uCor,...(c||[1,1,1]),c?1:0);gl.bindVertexArray(o.v);gl.drawArrays(gl.TRIANGLES,0,o.n)}else for(const r of o.r)FILA.push([r[0],o.v,r[1],r[2],m,c])};
const despeja=()=>{FILA.sort((a,b)=>a[0]-b[0]);let k=-1,p,mm=null;for(const[mt_,v,i,n,m,c]of FILA){if(mt_!=k){k=mt_;p=pgm(k);prepara_(p);mm=null}if(m!==mm||c){gl.uniformMatrix4fv(p.u.uM,false,m);gl.uniform4f(p.u.uCor,...(c||[1,1,1]),c?1:0);mm=c?null:m}gl.bindVertexArray(v);gl.drawArrays(gl.TRIANGLES,i,n)}FILA.length=0};
const AUT=[],NA=['kaze','hayate','tora','lince','urso'],RD=[[1.36,-.74],[1.36,.74],[-1.36,-.74],[-1.36,.74]];
const cena=()=>{const sombra=cena.sm,a=estado=='menu'?J.s-70:J.s-46;for(const c of pedacos)if(c.a>a&&c.a<J.s+(sombra?42:PT.rural?300:380))usa(c,ID);if(!sombra)usa(marMalha,ID);
 for(const c of cones)if(abs(c.s-J.s-30)<70){const B=quadro(c.z,c.x,c.y+(abs(c.x)>RUA?.13:0));usa(PEC.cone,mul(mt(B.r,B.u,B.f,B.o),gira('x',c.r||0)),U)}
 for(const c of carros)if(c.x!=null&&abs(c.x)<48&&abs(c.s-J.s)<90){const B=quadro(c.s,c.x,0,false,-c.d*PI/2);B.o=P(c.s,c.x,abs(c.x)>17?lado(c.s,c.x)+.02:.02);AUT.push({M:mt(B.f,B.u,B.r,B.o),k:c.c%5,c:CARROS[c.c],d:c.s-J.s})}
 for(const a of autos){const d=a.s-J.s;if(d>-9&&d<(sombra?34:deg>3?75:120))AUT.push({M:mt(...a.M),k:a.k,c:a.c,d})}
 if(sombra){prepara_(pas_);for(const a of AUT){const m=AUTOS[NA[a.k]];gl.uniformMatrix4fv(pas_.u.uM,false,a.M);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}gl.useProgram(ps.p);AUT.length=0}
 else for(const a of AUT)for(const[x,z]of RD)if(a.d<70)usa(PEC.roda,mul(a.M,leva(x,.335,z)),null)
 const pisca=J.imune>0&&!sombra&&sin(J.imune*30)>.4;if(!pisca)for(const[g,m,c]of desenhos)usa(g,m,c);if(!sombra){despeja();if(AUT.length){prepara_(pa_);const u=pa_.u;gl.uniform1i(u.uTx,7);for(const a of AUT){const m=AUTOS[NA[a.k]];gl.uniformMatrix4fv(u.uM,false,a.M);gl.uniform4fv(u.uB,m.f);gl.uniform3fv(u.uPa,a.c);gl.uniform1f(u.uBr,0);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}AUT.length=0}}
 if(!pisca){gl.bindVertexArray(CORPO.v);if(sombra){prepara_(pks);gl.drawElements(gl.TRIANGLES,CORPO.n,gl.UNSIGNED_SHORT,0)}else for(const[k,i,n]of CORPO.r){prepara_(pkm(20+k));gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,i*2)}}};
const ambiente=u=>{const s=norm(PT.sun);u.uSun&&gl.uniform3fv(u.uSun,s);u.uSC&&gl.uniform3fv(u.uSC,PT.sc);u.uAmb&&gl.uniform3fv(u.uAmb,PT.amb);u.uHz&&gl.uniform3fv(u.uHz,PT.hz);u.uMi&&gl.uniform3fv(u.uMi,PT.mi);u.uTo&&gl.uniform3fv(u.uTo,PT.to);u.uFog&&gl.uniform1f(u.uFog,PT.fog);u.uNt&&gl.uniform1f(u.uNt,PT.noite);u.uT&&gl.uniform1f(u.uT,performance.now()/1000%1000)};
const Bb=new Float32Array(240);let camA=null;
const desenha=()=>{mede();pose();const as=Wd/Hd,fv=as<1?cam.f:cam.f*.92,Vw=view(cam.e,cam.m),Pj=persp(fv,as,.25,3200),VP=mul(Pj,Vw);
 const s=norm(PT.sun),ct=P(J.s+(estado=='menu'?0:10),0,0),R=estado=='menu'?9:22,Lm=view(add(ct,s,90),ct);const tx=2*R/SM;Lm[12]=round(Lm[12]/tx)*tx;Lm[13]=round(Lm[13]/tx)*tx;const S=mul(ortho(R,10,190),Lm);
 gl.enable(gl.DEPTH_TEST);PASSE++;cena.sm=true;cena.c={VP:S,S,B:Bb};gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.4,2.5);prepara_(ps);cena();gl.disable(gl.POLYGON_OFFSET_FILL);
 PASSE++;cena.sm=false;let L=null;if(PT.noite){const z=P(J.s+22,0,0);L=new Float32Array([...postes].sort((a,b)=>hypot(...sub(a,z))-hypot(...sub(b,z))).slice(0,6).flat())}cena.c={VP,S,B:Bb,L};
 gl.bindFramebuffer(gl.FRAMEBUFFER,TA.ms);gl.viewport(0,0,Wd,Hd);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);cena();
 gl.useProgram(pc.p);gl.depthFunc(gl.LEQUAL);gl.uniform3f(pc.u.uX,Vw[0]/Pj[0],Vw[4]/Pj[0],Vw[8]/Pj[0]);gl.uniform3f(pc.u.uY,Vw[1]/Pj[5],Vw[5]/Pj[5],Vw[9]/Pj[5]);gl.uniform3f(pc.u.uF,-Vw[2],-Vw[6],-Vw[10]);ambiente(pc.u);cheio();gl.depthFunc(gl.LESS);
 const corte=!camA||hypot(...sub(camA,cam.e))>3;camA=cam.e;acaba_(Pj,Vw,S,cam.e,P(J.s,J.l,J.h),corte)};

/* ---------- dicas de quem está começando ---------- */
const tc=(a,b)=>toque?a:b;let dicaT='';
const dicas=()=>{let d='';if(sv.dic&&estado=='jogo'){const o=itens.find(o=>o.t!='carro'&&o.e>J.s&&o.s-J.s<24),n=J.s;
 if(J.m=='ar'){if(o?.t=='trilho'||o?.t=='muro')d=tc('Segure o botão para deslizar','Segure K para deslizar');else if(J.vy>2.2&&!J.fd&&!J.fig)d=tc('Flip! O joystick escolhe a manobra','J faz o flip. As setas escolhem qual')}
 else if(J.m=='trilho')d=tc('Toque em Pular para sair','Espaço para sair');
 else if(J.m=='chao'){if(carros.some(c=>c.x!=null&&c.s-n>2&&c.s-n<34&&c.x*c.d<4))d=tc('Carro no cruzamento! Puxe para trás para frear','Carro no cruzamento! S freia, espaço pula');else if(n<26)d=tc('Segure Remar para pegar velocidade','Segure J para remar, A e D para virar');else if(o&&o.s>J.s){const x=o.l-J.l;if(o.t=='cacamba')d='Desvie!';else if(abs(x)>1.1)d=x>0?'Rampa ou corrimão à direita':'Rampa ou corrimão à esquerda';else if(o.t=='rampa')d=tc('Segure Pular e solte na ponta','Segure espaço e solte na ponta');else d=tc('Pule e segure Grab no ar','Pule e segure K no ar')}}}
 if(d!=dicaT){dicaT=d;$('dica').hidden=!d;$('dica').textContent=d}};
let rot='';const rotulos=()=>{const ar=J.m=='ar'||J.m=='parede'||J.m=='trilho',k=ar?setor():0,a=ar?(J.fd?FLIPS[J.fk].n:FLIPS[k].n)+'|'+(J.fig&&K.g?GRABS[J.ng].n:J.h<1.5&&itens.some(o=>(o.t=='trilho'||o.t=='muro')&&o.e>J.s&&o.s-J.s<5)?GRINDS[k].n:GRABS[k].n):'Remar|'+(ly()<-.42?'Nose Manual':'Manual');if(a!=rot){rot=a;const[f,g]=a.split('|');$('bF').textContent=f;$('bG').textContent=g}$('bJ').style.setProperty('--g',J.carga*100+'%')};

/* ---------- telas ---------- */
const vai=e=>{estado=e;$('menu').hidden=e!='menu';$('hud').hidden=e=='menu'||e=='fim';$('pausa').hidden=e!='pausa';$('fim').hidden=e!='fim'};
const comeca=()=>{audio();nasce();zeraK();cam.pronta=0;$('combo').classList.remove('on');vai('jogo');mostra('Vai!')};
const pausa=v=>{if(v)$('pFps').textContent=`${fpsM?round(fpsM)+' quadros por segundo. ':''}Qualidade ${NQ[deg]}`;zeraK();vai(v?'pausa':'jogo')};
const menu=()=>{nasce(PT.rural?30:34);J.v=0;J.ag=.25;vai('menu');telaMenu()};
const acaba=()=>{banca();const p=round(J.pts),m=PT.med,i=p>=m[2]?2:p>=m[1]?1:p>=m[0]?0:-1,a=sv.rec[PT.id]||0,novo=p>a;if(novo){sv.rec[PT.id]=p;salva()}
 $('fPts').textContent=fmt(p);const M=[['Bronze','#d08a4a'],['Prata','#cfd6da'],['Ouro','#ffc21a']];$('fMed').hidden=i<0;if(i>=0){$('fMed').textContent=M[i][0];$('fMed').style.background=M[i][1]}
 $('fTxt').textContent=(novo&&a?'Novo recorde! ':'')+(J.best?`Melhor combo: ${J.best}, ${fmt(J.melhor)} pontos. `:'')+(i<2?`${M[i+1][0]} com ${fmt(m[i+1])}.`:'Você zerou esta pista.');zeraK();vai('fim')};
const lista=(id,n,html,ch,fn)=>{$(id).innerHTML=Array.from({length:n},(_,i)=>html(i)).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=[...$(id).children].indexOf(b);if(sv[ch]==i&&id!='oPista')return;sv[ch]=i;salva();fn?.(i);telaMenu()}};
$('lMan').innerHTML='<tr><th></th><th>Flip</th><th>Grab</th><th>Corrimão</th></tr>'+SETA.map((s,i)=>`<tr><td>${s}</td><td>${FLIPS[i].n}</td><td>${GRABS[i].n}</td><td>${GRINDS[i].n}</td></tr>`).join('');
lista('oPista',3,i=>`<button>${PISTAS[i].nome}</button>`,'pista',i=>{if(PT!=PISTAS[i]){constroi(i);menu()}});
lista('oCam',6,i=>`<button style="--k:${CAM[i]}" aria-label="Moletom ${i+1}"></button>`,'cam');lista('oShp',6,i=>`<button style="--k:${SHP[i]}" aria-label="Shape ${i+1}"></button>`,'shp');
const telaMenu=()=>{for(const[id,c]of[['oPista','pista'],['oCam','cam'],['oShp','shp']])[...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i==sv[c]));$('tPista').textContent=PT.txt;$('tRec').textContent=sv.rec[PT.id]?'Seu recorde: '+fmt(sv.rec[PT.id]):`Ouro com ${fmt(PT.med[2])} pontos`;$('oMus').setAttribute('aria-pressed',sv.mus);$('oDic').setAttribute('aria-pressed',sv.dic);$('oViv').setAttribute('aria-pressed',!!sv.viva)};
$('oMus').onclick=()=>{sv.mus=!sv.mus;salva();telaMenu()};$('oViv').onclick=()=>{sv.viva=!sv.viva;salva();telaMenu()};$('oDic').onclick=()=>{sv.dic=!sv.dic;salva();telaMenu()};
document.querySelectorAll('.abas button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.abas button').forEach(x=>{x.setAttribute('aria-selected',x==b);$('p-'+x.dataset.p).hidden=x!=b})});
$('go').onclick=$('pR').onclick=$('fR').onclick=comeca;$('bp').onclick=()=>pausa(1);$('pC').onclick=()=>{audio();pausa(0)};$('pM').onclick=$('fM').onclick=menu;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(estado=='jogo')pausa(1);AC?.suspend()}});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});

/* ---------- laço ---------- */
const passos=dt=>{const n=Math.ceil(dt/.0085);for(let i=0;i<n&&estado=='jogo';i++){passoJ(dt/n);for(const o of[ap,sol])for(const k in o)delete o[k]}
 for(const c of cones)if(c.v){c.v[1]-=9.8*dt;c.x+=c.v[0]*dt;c.z+=c.v[2]*dt;c.y+=c.v[1]*dt;c.r+=c.gx*dt;if(c.y<.12&&c.v[1]<0){c.y=.12;c.v=c.v.map(v=>v*.5);c.v[1]*=-.6;c.gx*=.6;if(abs(c.v[2])<.4){c.v=[0,0,0];c.gx=0;c.r=PI/2}}}
 for(const c of carros)if(c.x!=null)c.x+=c.d*7.5*dt};
/* qualidade: desce sozinha até ficar fluido e guarda a escolha */
const NQ=['máxima','alta','média','leve','mais leve','mínima'];let ac=0,nf=0,a2=0,desc=2.5,fpsM=0;const mediu=raw=>{if(raw>.7||(desc-=raw)>0)return;ac+=raw;nf++;a2+=raw*raw;if(ac<1.2||nf<6)return;const m=ac/nf,dp=sqrt(max(0,a2/nf-m*m));ac=nf=a2=0;fpsM=1/m;if(m>1/46&&!(abs(m-1/30)<.0011&&dp<.004)&&deg<5){deg=min(5,deg+(m>1/14?3:m>1/24?2:1));sv.deg=deg;salva();desc=.6}};
$('pFps').onclick=()=>{deg=deg<5?deg+1:0;sv.deg=deg;salva();resz=1;$('pFps').textContent='Qualidade '+NQ[deg]+'. Toque para trocar'};
let ant=0;const quadroT=t=>{requestAnimationFrame(quadroT);const bru=(t-ant)/1000,dt=min(.10,max(.001,bru));ant=t;if(estado=='jogo')mediu(bru);
 if(estado=='jogo'){passos(dt);$('pts').textContent=fmt(J.pts);$('kmh').textContent=round(J.v*3.6);$('barra').firstChild.style.width=clamp(J.s/FIN*100,0,100)+'%';rotulos()}
 else if(estado=='menu'){J.t=t/1000;J.ag=.22+.05*sin(t/900)}
 dicas();musica();somRola();if(estado!='pausa'&&estado!='fim'||Wd!=0&&resz){camera(dt);desenha();resz=0}};
let resz=1;addEventListener('resize',()=>resz=1);
if(!PISTAS[sv.pista])sv.pista=0;$('go').disabled=true;$('go').textContent='Carregando';texturas.then(()=>{$('go').disabled=false;$('go').textContent='Descer';for(const k of[0,1,2,3,4,5,6,7,8,9,10,11,12,14,15,16])pgm(k);CORPO.r.forEach(r=>pkm(20+r[0]));carregaAutos();constroi(sv.pista);menu();if(!location.hash.includes('manual'))requestAnimationFrame(quadroT);skate.pronto=true}).catch(e=>{console.error(e);$('aviso').textContent='O jogo não carregou. Feche e abra de novo.';$('aviso').hidden=false});
window.skate={setor,FLIPS,GRABS,GRINDS,pose:()=>OS,get J(){return J},K,ap,sol,PISTAS,passos,camera,desenha,comeca,menu,constroi,vai,itens:()=>itens,est:()=>estado,deg:v=>{if(v!=null)deg=v;return deg},cam:()=>cam};
if('serviceWorker'in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('aviso').textContent='Pronto para jogar sem internet.';$('aviso').hidden=false}).catch(()=>{});
