/* nucleo.js: o que os cinco jogos dividem: conversa com a sala, sons, telas de preparo e de fim, placar. */
if(window===parent||!parent.SALA)location.replace('../index.html');
const SALA=parent.SALA||{gente:[],registra(){},envia(){},som:{},situ:{}},$=i=>document.getElementById(i),corpo=document.body,calmo=matchMedia('(prefers-reduced-motion:reduce)');
const mil=n=>Math.round(n).toLocaleString('pt-BR'),dec=n=>n.toFixed(1).replace('.',','),limita=(v,a,b)=>Math.min(b,Math.max(a,v)),ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),um=a=>a[Math.floor(Math.random()*a.length)],conta=n=>Array.from({length:n},(_,i)=>i),plural=(n,s,p)=>n===1?s:p||s+'s';
const emb=(a,r=Math.random)=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(r()*i--);[a[i],a[j]]=[a[j],a[i]]}return a},esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),clica=(i,f)=>$(i).addEventListener('click',f),vibra=p=>{try{navigator.vibrate?.(p)}catch{}};
const eu=SALA.pid,agora=()=>SALA.agora(),conhece={};
const pessoa=pid=>SALA.gente.find(p=>p.pid===pid)||conhece[pid]||{pid,nome:'Alguém',cor:'#c9c9c9',cara:3},nome=pid=>pid===eu?'Você':esc(pessoa(pid).nome),presentes=()=>SALA.gente.filter(p=>p.on).map(p=>p.pid),dono=()=>SALA.gente.find(p=>p.casa)||{nome:'Quem criou a sala'};
const poe=(el,h)=>{el=typeof el==='string'?$(el):el;if(el._h!==h){el._h=h;el.innerHTML=h}return el};
const lista=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a.at(-1);

/* ---------- som: contexto único da página da sala; a voz sai em um celular só ---------- */
let geral=null,chiado=null,vozes=null,arquivoVoz=null,MAPA={};
function som(){const A=SALA.som.A;if(!A)return null;if(!geral){geral=A.createDynamicsCompressor();geral.threshold.value=-12;geral.ratio.value=8;geral.attack.value=.003;geral.connect(SALA.som.saida);const n=A.sampleRate*2;chiado=A.createBuffer(1,n,A.sampleRate);const c=chiado.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;arquivoVoz?.then(b=>b&&A.decodeAudioData(b)).then(b=>vozes=b||null).catch(()=>{})}return A}
const carregaVoz=(u,m)=>{MAPA=m;arquivoVoz=fetch(u).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)};
function osc(tipo,f,at,d,g,fim,para,abs){const A=som();if(!A)return null;const t=abs?at:A.currentTime+.01+at,o=A.createOscillator(),v=A.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);if(fim)o.frequency.exponentialRampToValueAtTime(fim,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.007);v.gain.setValueAtTime(g,t+Math.max(.01,d*.57));v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(para||geral);o.start(t);o.stop(t+d+.03);return o}
function chia(tipo,f,at,d,g,fim,sobe=.004,q=.9,para,abs){const A=som();if(!A)return;const t=abs?at:A.currentTime+.01+at,s=A.createBufferSource(),b=A.createBiquadFilter(),v=A.createGain();s.buffer=chiado;s.loop=true;b.type=tipo;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(fim)b.frequency.exponentialRampToValueAtTime(fim,t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+sobe);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(v).connect(para||geral);s.start(t,Math.random());s.stop(t+d+.03)}
function solta(buf,i,d,at=0,g=1){const A=som();if(!A||!buf)return null;const s=A.createBufferSource(),v=A.createGain();s.buffer=buf;v.gain.value=g;s.connect(v).connect(geral);s.start(A.currentTime+.02+at,Math.max(0,i-.02),d+.08);return s}
const toca=(id,at=0,g=1)=>{som();const m=MAPA[id];if(!m||!vozes)return 0;solta(vozes,m[0],m[1],at,g);return m[1]},anuncia=(id,at=0,g=1)=>SALA.voz?toca(id,at,g):0;
const FANFARRA=()=>[0,4,7,12,7,12,16,19].forEach((n,i)=>{const d=i===7?1.1:.13;osc('sawtooth',392*2**(n/12),i*.13,d,.13);osc('square',196*2**(n/12),i*.13,d,.08)});
for(const e of['pointerdown','pointerup','click'])document.addEventListener(e,()=>{SALA.som.destrava?.();som()},true);
addEventListener('pagehide',()=>{SALA.largou?.(N.liga);try{geral?.disconnect()}catch{}});

/* ---------- partida: a casa guarda o estado e manda pra cada um o que ele pode ver ---------- */
const N={S:null,V:null,cfg:null,liga:null};let relogioN=null;
const publica=()=>{const {S,cfg}=N;if(!S)return;SALA.guarda(S);for(const p of SALA.gente)SALA.para(p.pid,{v:visaoDe(p.pid)});arma()};
const visaoDe=pid=>{const {S,cfg}=N;return{fase:S.fase,ate:S.ate,op:S.op,pts:S.pts,ganhos:S.ganhos,destaque:S.destaque,...(S.fase==='preparo'?{}:cfg.visao(S,pid))}};
const arma=()=>{clearTimeout(relogioN);const {S,cfg}=N;if(S.ate!=null)relogioN=setTimeout(()=>{if(S.ate==null)return;S.ate=null;cfg.avanca(S);publica()},Math.max(0,S.ate-agora()))};
const grita=m=>SALA.todos({e:m}),pede=m=>SALA.envia(m);
const pontua=(S,ganhos)=>{S.ganhos=ganhos;for(const p in ganhos)S.pts[p]=(S.pts[p]||0)+ganhos[p]};
function acaba(S){S.fase='fim';S.ate=null;const v=Object.values(S.pts),m=Math.max(...v);S.campeoes=N.cfg.campeoes?N.cfg.campeoes(S):v.length?Object.keys(S.pts).filter(p=>S.pts[p]===m):[];S.destaque={campeoes:S.campeoes,extra:N.cfg.destaque?.(S)};if(Object.keys(S.pts).length>1&&S.campeoes.length<Object.keys(S.pts).length)SALA.venceu(S.campeoes)}
function jogo(cfg){
  N.cfg=cfg;let faseVelha=null;
  const op={...cfg.op,...(()=>{try{return JSON.parse(localStorage.getItem('jogos-op-'+cfg.id))||{}}catch{return{}}})()};
  if(SALA.casa){N.S=SALA.recupera()||{fase:'preparo',ate:null,op,pts:{},partida:0}}
  const comeca=()=>{const S=N.S;S.pts=Object.fromEntries(presentes().map(p=>[p,0]));S.ganhos=null;S.destaque=null;S.ate=null;S.partida++;cfg.comeca(S);publica()};
  N.liga={
    chega(m){if(m.e)return cfg.evento?.(m.e);if(!m.v)return;for(const p of SALA.gente)conhece[p.pid]={...p};const velho=N.V,V=N.V=m.v,nova=faseVelha!==V.fase;faseVelha=V.fase;corpo.dataset.fase=V.fase;document.querySelectorAll('[data-tela]').forEach(s=>s.hidden=!s.dataset.tela.split(' ').includes(V.fase));
      $('n-preparo').hidden=V.fase!=='preparo';$('n-fim').hidden=V.fase!=='fim';if(V.fase==='preparo')telaPreparo(V);if(V.fase==='fim'&&nova)telaFim(V);cfg.desenha?.(V,velho,nova)},
    pede(m,pid){const S=N.S;if(m.t==='cheguei'){if(S.fase!=='preparo'&&S.fase!=='fim'&&!(pid in S.pts)){S.pts[pid]=0;cfg.chegou?.(S,pid)}return SALA.para(pid,{v:visaoDe(pid)})}
      if(pid===eu){if(m.t==='op'&&S.fase==='preparo'){S.op[m.k]=m.v;try{localStorage.setItem('jogos-op-'+cfg.id,JSON.stringify(S.op))}catch{}return publica()}if(m.t==='comeca'&&(S.fase==='preparo'||S.fase==='fim'))return comeca();if(m.t==='sala')return SALA.abreJogo(null);if(m.t==='preparo'){S.fase='preparo';S.ate=null;return publica()}}
      if(cfg.acao(S,m,pid))publica()},
    mudou(){if(SALA.casa&&N.S){if(cfg.mudou?.(N.S))return publica();if(N.S.fase==='preparo')publica()}else if(N.V?.fase==='preparo')telaPreparo(N.V)},
    voltou(){pede({t:'cheguei'})}};
  montaTelas(cfg);SALA.tema?.(cfg.tema[0],cfg.tema[1]);SALA.registra(N.liga);pede({t:'cheguei'});const insiste=setInterval(()=>N.V?clearInterval(insiste):pede({t:'cheguei'}),1200);if(SALA.casa&&N.S.ate!=null)arma()}

/* ---------- telas iguais em todo jogo: preparo e fim ---------- */
function montaTelas(cfg){
  const a=document.createElement('section');a.id='n-preparo';a.hidden=true;a.innerHTML=`<div class="n-meio"><div class="n-cartao" id="n-op" hidden></div><div class="n-cartao"><h3>Como joga</h3><ol class="n-regras">${cfg.regras.map(r=>`<li>${r}</li>`).join('')}</ol></div><ul class="n-turma" id="n-turma"></ul></div><div class="n-rodape"><div id="n-pe"></div></div>`;
  const capa=$('capa');if(capa)a.prepend(capa);corpo.append(a);const b=document.createElement('section');b.id='n-fim';b.hidden=true;b.innerHTML='<div class="n-meio" id="n-res"></div><div class="n-rodape"><div id="n-fpe"></div></div>';corpo.append(b);
  a.addEventListener('click',e=>{const o=e.target.closest('[data-op]');if(o&&SALA.casa&&o.tagName==='BUTTON')pede({t:'op',k:o.dataset.op,v:JSON.parse(o.dataset.v)});if(e.target.closest('[data-n=comeca]'))pede({t:'comeca'})});
  a.addEventListener('change',e=>{const o=e.target.closest('input[data-op]');if(o&&SALA.casa)pede({t:'op',k:o.dataset.op,v:o.checked})});
  b.addEventListener('click',e=>{const o=e.target.closest('[data-n]');if(o)pede({t:o.dataset.n})})}
function telaPreparo(V){
  const c=N.cfg,o=SALA.casa&&c.opcoes?c.opcoes(V.op):'';if(!($('n-op').contains(document.activeElement)&&document.activeElement.type==='text'))poe('n-op',o);$('n-op').hidden=!o;
  poe('n-turma',SALA.gente.map(p=>`<li class="${p.on?'':'sumiu'}">${cara(p)}${esc(p.nome)}</li>`).join(''));const falta=(c.minimo||1)-presentes().length;
  poe('n-pe',SALA.casa?(falta>0?`<p class="n-espera">${falta>1?`Faltam ${falta} pessoas`:'Falta 1 pessoa'} pra começar</p>`:`<button class="n-bt" data-n="comeca">${c.botao||'Começar'}</button>`):`<p class="n-espera">${esc(dono().nome)} já vai começar</p>`)}
const COROA='<svg class="n-coroa" viewBox="0 0 120 80" aria-hidden="true"><path d="M14 70 6 18 38 40 60 6 82 40 114 18 106 70Z" fill="#ffd12b" stroke="#1c1424" stroke-width="7" stroke-linejoin="round"/><circle cx="60" cy="52" r="6" fill="#e2440c"/><circle cx="33" cy="55" r="5" fill="#2e5bff"/><circle cx="87" cy="55" r="5" fill="#2e5bff"/></svg>';
const tabela=(pts,un)=>{const o=Object.keys(pts).sort((a,b)=>pts[b]-pts[a]);let pos=0,ant=null;return`<ol class="n-tab">${o.map((p,i)=>{if(pts[p]!==ant){pos=i+1;ant=pts[p]}return`<li class="${p===eu?'eu':''}"><i>${pos}º</i>${cara(pessoa(p))}<span>${esc(pessoa(p).nome)}</span><b>${mil(pts[p])}${un?' '+un:''}</b></li>`}).join('')}</ol>`};
function telaFim(V){
  const c=N.cfg,g=V.destaque?.campeoes||[],eh=g.includes(eu),n=g.map(p=>esc(pessoa(p).nome)),so=Object.keys(V.pts).length<2;
  $('n-res').innerHTML=`<div class="n-vence${g.length>1?' muitos':''}">${g.slice(0,4).map(p=>`<div>${COROA}${cara(pessoa(p))}</div>`).join('')}</div><h2 tabindex="-1">${c.tituloFim?.(V)||(so?mil(V.pts[eu]||0)+' pontos':g.length>4?'Deu empate geral!':g.length>1?`Empate: ${lista(n)}`:`${n[0]||''} ganhou!`)}</h2>${c.tabela?c.tabela(V):tabela(V.pts,c.un)}${c.extraFim?.(V)||''}`;
  $('n-fpe').innerHTML=SALA.casa?'<button class="n-bt" data-n="comeca">Jogar de novo</button><button class="n-leve" data-n="sala">Escolher outro jogo</button>':`<p class="n-espera">${esc(dono().nome)} escolhe se tem revanche</p>`;$('n-fim').scrollTop=0;
  setTimeout(()=>{FANFARRA();if(eh||so){confete();vibra([90,60,90,60,300])}},250);c.soFim?.(V,eh)}
function confete(n=46,cores=['#ffd12b','#e2440c','#35b6ff','#3ddc84','#ff8fc7','#fff']){if(calmo.matches)return;for(let i=0;i<n;i++){const f=document.createElement('i'),x=Math.random()*innerWidth;f.className='n-confete';f.style.background=um(cores);corpo.append(f);f.animate([{transform:`translate(${x}px,-30px) rotate(0)`},{transform:`translate(${x+(Math.random()-.5)*140}px,${innerHeight+40}px) rotate(${360+Math.random()*700}deg)`}],{duration:1700+Math.random()*1700,delay:Math.random()*900,fill:'backwards',easing:'cubic-bezier(.2,.4,.7,1)'}).onfinish=()=>f.remove()}}
/* placar que reordena na frente de todo mundo */
function placarVivo(el,pts,ganhos,alt){
  const g=ganhos||{},ids=Object.keys(pts),antes=p=>pts[p]-(g[p]||0),ord=f=>[...ids].sort((a,b)=>f(b)-f(a)||(a<b?-1:1)),o1=ord(antes),o2=ord(p=>pts[p]),h=Math.floor(limita((alt||el.parentElement.clientHeight||320)/ids.length-6,26,54));
  /* turma grande em tela pequena: a lista rola e para em quem está olhando */
  const cx=el.parentElement,rola=ids.length*(h+6)-6>(alt||cx.clientHeight||320)+2;cx.classList.toggle('n-rola',rola);if(rola){cx.scrollTop=0;const vai=o=>{const i=o.indexOf(eu);el.isConnected&&cx.scrollTo({top:Math.max(0,i*(h+6)-cx.clientHeight/2+h/2),behavior:'smooth'})};setTimeout(()=>vai(o1),200);setTimeout(()=>vai(o2),1500)}
  el.className='n-vivo';el.style.setProperty('--h',h+'px');el.style.height=ids.length*(h+6)-6+'px';el.innerHTML=o1.map((p,i)=>`<li data-p="${p}" class="${p===eu?'eu':''}" style="--y:${i*(h+6)}px">${cara(pessoa(p))}<span>${esc(pessoa(p).nome)}</span><u>${g[p]?(g[p]>0?'+':'')+mil(g[p]):''}</u><b>${mil(antes(p))}</b></li>`).join('');
  setTimeout(()=>el.classList.add('soma'),250);setTimeout(()=>{if(!el.isConnected)return;o2.forEach((p,i)=>el.querySelector(`[data-p="${p}"]`)?.style.setProperty('--y',i*(h+6)+'px'));const t0=performance.now(),f=()=>{const k=Math.min(1,(performance.now()-t0)/650);ids.forEach(p=>{const b=el.querySelector(`[data-p="${p}"] b`);if(b)b.textContent=mil(antes(p)+(g[p]||0)*k)});if(k<1&&el.isConnected)requestAnimationFrame(f)};f()},950)}
