/* sala.js: liga os celulares da turma (PeerJS, o mesmo esquema do Seis Ilhas).
   O celular que cria a sala guarda a partida; os outros se ligam direto nele. */
(()=>{
const PRE='jogos-da-turma-1-',LETRAS='BCDFGHJKLMNPQRSTVWXZ',CORES=['#ffd12b','#ff5a5f','#3ddc84','#35b6ff','#ff8fc7','#ff9f1c','#b58cff','#29d3c2','#c2f23a','#fffdf0','#c98a57','#9fb4c7','#ff6fe0','#7ad0a0','#e8c39e','#8ea0ff'],MAX=16;
/* ?j=2 no endereço abre um segundo jogador no mesmo navegador */
const J='jogos-'+(new URLSearchParams(location.search).get('j')||'').slice(0,4),le=(k,p)=>{try{return JSON.parse(localStorage.getItem(J+k))??p}catch{return p}},poe=(k,v)=>{try{v===null?localStorage.removeItem(J+k):localStorage.setItem(J+k,JSON.stringify(v))}catch{}};
const clona=x=>x===undefined?x:JSON.parse(JSON.stringify(x)),sorte=n=>Math.floor(Math.random()*n),limpa=t=>String(t??'').replace(/\s+/g,' ').trim().slice(0,12);
const eu=Object.assign({pid:Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4),nome:'',cara:sorte(1e6)},le('eu',{}));poe('eu',eu);
let papel=null,codigo=null,gente=[],jogo=null,noite={},estado=null,quer={},peer=null,fio=null,volta=null,falhas=0,entrou=false,ultima=0,desvio=0,amostras=[],situ={k:'',t:''},voz=null;
const visitas=new Map(),ouvintes=new Set(),avisa=()=>ouvintes.forEach(f=>f()),diz=(k,t='')=>{situ={k,t};avisa()};
const podeLigar=()=>typeof Peer!=='undefined'&&typeof RTCPeerConnection!=='undefined',novoPeer=id=>new Peer(id,window.SALA_PEER||{});

/* ---------- memória do que já saiu, igual em todos os celulares ---------- */
let usados=le('usados',{});
function junta(u,frente){if(!u||typeof u!=='object')return;for(const k in u){if(!Array.isArray(u[k]))continue;const a=usados[k]||(usados[k]=[]),t=new Set(a),n=u[k].filter(x=>!t.has(x)&&(typeof x==='number'||typeof x==='string')).slice(0,1500);usados[k]=(frente?[...n,...a]:[...a,...n]).slice(-1500)}poe('usados',usados)}
function marca(k,ids){const t=new Set(ids);usados[k]=[...(usados[k]||[]).filter(x=>!t.has(x)),...ids].slice(-1500);poe('usados',usados)}
function sorteia(k,ids,n=1){ // tira da lista o que nunca saiu; quando acaba, volta o que saiu há mais tempo
  const v=usados[k]||[],pos=new Map(v.map((x,i)=>[x,i])),novos=ids.filter(x=>!pos.has(x)),velhos=ids.filter(x=>pos.has(x)).sort((a,b)=>pos.get(a)-pos.get(b));
  for(let i=novos.length;i>1;){const j=sorte(i--);[novos[i],novos[j]]=[novos[j],novos[i]]}
  const meia=velhos.splice(0,Math.max(n,Math.ceil(velhos.length/3)));for(let i=meia.length;i>1;){const j=sorte(i--);[meia[i],meia[j]]=[meia[j],meia[i]]}
  const s=[...novos,...meia,...velhos].slice(0,n);marca(k,s);if(papel==='casa')manda2(null,{t:'usados',u:{[k]:s}});return s}

/* ---------- casa: o celular que criou a sala ---------- */
const salva=()=>{if(papel==='casa')poe('casa',{codigo,gente,jogo,noite,estado,quando:Date.now()})},resumo=()=>({gente,jogo,noite,quer,ver:window.SALA.versao});
const manda=(c,m)=>{try{c.open&&c.send(clona(m))}catch(e){console.error(e)}},manda2=(menos,m)=>{for(const [p,v] of visitas)if(p!==menos)manda(v.c,m)};
function espalha(){salva();manda2(null,{t:'sala',...resumo()});avisa()}
const corLivre=()=>{const u=gente.map(p=>p.cor);return CORES.find(c=>!u.includes(c))||CORES[sorte(CORES.length)]};
function nomeLivre(n,pid){n=limpa(n)||'Jogador';let k=n,i=2;while(gente.some(p=>p.pid!==pid&&p.nome.toLowerCase()===k.toLowerCase()))k=n.slice(0,10)+' '+i++;return k}
function abre(retoma){
  if(!podeLigar())return diz('erro','Não deu pra carregar a conexão. Confere a internet e abre de novo.');
  const v=retoma?le('casa',null):null;papel='casa';entrou=true;visitas.clear();desvio=0;quer={};poe('visita',null);
  codigo=v?.codigo||Array.from({length:4},()=>LETRAS[sorte(LETRAS.length)]).join('');gente=v?.gente||[];noite=v?.noite||{};jogo=v?.jogo||null;estado=v?.estado??null;
  let p=gente.find(x=>x.pid===eu.pid);if(!p){p={pid:eu.pid,cor:corLivre()};gente.unshift(p)}p.nome=nomeLivre(eu.nome,eu.pid);p.cara=eu.cara;p.casa=true;gente.forEach(x=>x.on=x.pid===eu.pid);
  salva();diz('abrindo','Abrindo a sala…');ligaCasa()}
function ligaCasa(){
  clearTimeout(volta);try{peer?.destroy()}catch{}const p=peer=novoPeer(PRE+codigo);
  p.on('open',()=>{if(p===peer){falhas=0;diz('ok')}});
  p.on('connection',c=>{c.on('data',d=>{try{recebeCasa(c,d)}catch(e){console.error(e)}});c.on('close',()=>caiu(c));c.on('error',()=>{})});
  p.on('disconnected',()=>{if(p===peer&&!p.destroyed)volta=setTimeout(()=>{try{p.reconnect()}catch{ligaCasa()}},1500)});
  p.on('error',e=>{if(p!==peer||papel!=='casa')return;
    if(e.type==='unavailable-id'){if(!gente.some(x=>x.pid!==eu.pid)&&!jogo&&falhas++>1){codigo=Array.from({length:4},()=>LETRAS[sorte(LETRAS.length)]).join('');salva()}diz('abrindo','Reabrindo a sala…');volta=setTimeout(ligaCasa,2500);return}
    if(['network','server-error','socket-error','socket-closed'].includes(e.type)){diz('caiu','Sem internet. Tentando de novo…');volta=setTimeout(()=>p.destroyed||!p.open?ligaCasa():0,3000)}})}
function caiu(c){const v=visitas.get(c.pid);if(!v||v.c!==c)return;visitas.delete(c.pid);const p=gente.find(x=>x.pid===c.pid);if(p&&p.on){p.on=false;espalha();mudou()}}
function recebeCasa(c,d){
  if(!d||typeof d!=='object')return;
  if(d.t==='oi'){
    const pid=String(d.pid||'').slice(0,24);if(!pid||pid===eu.pid)return;const antes=visitas.get(pid);let p=gente.find(x=>x.pid===pid);
    if(!p){if(gente.length>=MAX)return manda(c,{t:'fora',msg:'A sala tá cheia.'});p={pid,cor:corLivre()};gente.push(p)}
    c.pid=pid;visitas.set(pid,{c,visto:Date.now()});if(antes&&antes.c!==c)try{antes.c.close()}catch{}
    p.nome=nomeLivre(d.nome,pid);p.cara=d.cara|0;p.on=true;junta(d.usados,true);manda(c,{t:'usados',u:usados});espalha();mudou();return}
  const pid=c.pid,v=visitas.get(pid);if(!v||v.c!==c)return;v.visto=Date.now();const p=gente.find(x=>x.pid===pid);if(p&&!p.on){p.on=true;espalha();mudou()}
  if(d.t==='p')manda(c,{t:'q',a:d.a,b:Date.now()});
  else if(d.t==='j'){if(jogo&&d.k===jogo.k)pedido(d.m,pid)}
  else if(d.t==='perfil'&&p){p.nome=nomeLivre(d.nome,pid);p.cara=d.cara|0;espalha();mudou()}
  else if(d.t==='quer'){quer[pid]=quer[pid]===d.id?null:String(d.id);espalha()}
  else if(d.t==='tchau'){visitas.delete(pid);if(jogo)p.on=false;else gente=gente.filter(x=>x!==p);espalha();mudou();setTimeout(()=>{try{c.close()}catch{}},300)}}
setInterval(()=>{if(papel!=='casa')return;const t=Date.now();let m=false;for(const [pid,v] of visitas)if(t-v.visto>9000){const p=gente.find(x=>x.pid===pid);if(p?.on){p.on=false;m=true}}if(m){espalha();mudou()}},2000);

/* ---------- visita: quem entra com o código ---------- */
function entra(cod){
  cod=String(cod).toUpperCase().replace(/[^A-Z]/g,'');if(cod.length!==4)return diz('erro','O código tem 4 letras.');
  if(!podeLigar())return diz('erro','Não deu pra carregar a conexão. Confere a internet e abre de novo.');
  papel='visita';codigo=cod;entrou=false;falhas=0;gente=[];jogo=null;poe('casa',null);diz('procurando',`Procurando a sala ${cod}…`);ligaVisita()}
function ligaVisita(){
  clearTimeout(volta);if(papel!=='visita')return;
  const vai=()=>{if(papel!=='visita'||fio?.open)return;const c=fio=peer.connect(PRE+codigo,{reliable:true}),prazo=setTimeout(()=>{if(fio===c&&!c.open)religa()},8000);
    c.on('open',()=>{clearTimeout(prazo);if(fio!==c){try{c.close()}catch{}return}ultima=Date.now();amostras=[];manda(c,{t:'oi',pid:eu.pid,nome:eu.nome,cara:eu.cara,usados});for(let i=0;i<6;i++)setTimeout(()=>fio===c&&pinga(),i*140)});
    c.on('data',d=>{if(fio===c)try{recebeVisita(d)}catch(e){console.error(e)}});c.on('close',()=>{clearTimeout(prazo);if(fio===c)religa()});c.on('error',()=>{})};
  if(peer&&!peer.destroyed&&peer.open)return vai();
  try{peer?.destroy()}catch{}const p=peer=novoPeer(undefined);p.on('open',()=>p===peer&&vai());
  p.on('disconnected',()=>{if(p===peer&&!p.destroyed)setTimeout(()=>{try{p.reconnect()}catch{}},1500)});
  p.on('error',e=>{if(p!==peer||papel!=='visita')return;
    if(e.type==='peer-unavailable'){if(!entrou&&falhas>=1){const c=codigo;solta();diz('erro',`Não achei a sala ${c}. Confere o código e se o celular de quem criou tá com a sala aberta.`);return}}
    if(!fio?.open)religa()})}
function religa(){if(papel!=='visita')return;const c=fio;fio=null;try{c?.close()}catch{}falhas++;diz(entrou?'caiu':'procurando',entrou?'Voltando pra sala…':falhas>1?`A ligação com a sala ${codigo} tá demorando. Põe os celulares no mesmo Wi-Fi.`:`Procurando a sala ${codigo}…`);clearTimeout(volta);volta=setTimeout(ligaVisita,Math.min(700*falhas,4000))}
const pinga=()=>fio&&manda(fio,{t:'p',a:Date.now()});
function recebeVisita(d){
  if(!d||typeof d!=='object')return;ultima=Date.now();
  if(d.t==='q'){const v=ultima-d.a;amostras=[...amostras,{v,o:d.b+v/2-ultima}].slice(-14);desvio=amostras.reduce((a,b)=>b.v<a.v?b:a).o;return}
  if(d.t==='sala'){if(d.ver&&window.SALA.versao&&d.ver!==window.SALA.versao)window.SALA.outraVersao?.(d.ver);const k=jogo?.k,caida=situ.k!=='ok';gente=d.gente||[];jogo=d.jogo||null;noite=d.noite||{};quer=d.quer||{};falhas=0;entrou=true;if(jogo?.k!==k){aberto=null;filaChega=[]}poe('visita',{codigo,quando:Date.now()});diz('ok');mudou();if(caida&&jogo?.k===k)aberto?.voltou?.();return}
  if(d.t==='j'){if(jogo&&d.k===jogo.k)chegada(d.m);return}
  if(d.t==='usados')return junta(d.u);
  if(d.t==='fora'){solta();diz('erro',String(d.msg||'Você saiu da sala.'))}}
setInterval(()=>{if(papel!=='visita'||!fio?.open)return;if(Date.now()-ultima>8000)return religa();pinga()},2500);
function solta(){clearTimeout(volta);papel=null;const p=peer,c=fio;peer=fio=null;try{c?.close()}catch{}try{p?.destroy()}catch{}visitas.clear();gente=[];jogo=null;quer={};estado=null;entrou=false;poe('casa',null);poe('visita',null)}
function sai(){if(papel==='visita')manda(fio||{},{t:'tchau'});else if(papel==='casa')manda2(null,{t:'fora',msg:'A sala foi fechada.'});const f=()=>{solta();diz('')};papel?setTimeout(f,220):f()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;
  if(papel==='visita'){if(fio?.open){const t=Date.now();pinga();setTimeout(()=>{if(papel==='visita'&&ultima<t)religa()},2200)}else if(entrou)religa()}
  else if(papel==='casa'&&peer){if(peer.destroyed)ligaCasa();else if(peer.disconnected)try{peer.reconnect()}catch{}}});

/* ---------- conversa com o jogo aberto na tela ---------- */
let aberto=null,filaChega=[],filaPede=[];
const chegada=m=>aberto?.chega?aberto.chega(m):filaChega.push(m),pedido=(m,pid)=>aberto?.pede?aberto.pede(m,pid):filaPede.push([m,pid]),mudou=()=>{try{aberto?.mudou?.()}catch(e){console.error(e)}};
function trocaJogo(id){aberto=null;filaChega=[];filaPede=[];estado=null;quer={};jogo=id?{id,k:Date.now()%1e9}:null;espalha()}

/* ---------- som: um só pra página toda, destravado no primeiro toque ---------- */
const som={A:null,saida:null,destrava(){if(!this.A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.A=new C();this.saida=this.A.createGain();this.saida.gain.value=.9;this.saida.connect(this.A.destination)}if(this.A.state!=='running')this.A.resume().catch(()=>{})}};

window.SALA={LETRAS,CORES,podeLigar,abre,entra,sai,aoMudar:f=>ouvintes.add(f),
  get papel(){return papel},get casa(){return papel==='casa'},get codigo(){return codigo},get gente(){return gente},get jogo(){return jogo},get noite(){return noite},get quer(){return quer},get situ(){return situ},get entrou(){return entrou},pid:eu.pid,eu,
  get salvo(){const c=le('casa',null),v=le('visita',null),ok=x=>x&&Date.now()-x.quando<6*36e5;return ok(c)?{casa:true,codigo:c.codigo}:ok(v)?{codigo:v.codigo}:null},
  perfil(nome,cara){eu.nome=limpa(nome);if(cara!==undefined)eu.cara=cara;poe('eu',eu);if(papel==='casa'){const p=gente.find(x=>x.pid===eu.pid);p.nome=nomeLivre(eu.nome,eu.pid);p.cara=eu.cara;espalha();mudou()}else if(papel==='visita'&&fio)manda(fio,{t:'perfil',nome:eu.nome,cara:eu.cara})},
  tira(pid){const v=visitas.get(pid);if(v){manda(v.c,{t:'fora',msg:'Você saiu da sala.'});visitas.delete(pid);setTimeout(()=>{try{v.c.close()}catch{}},300)}gente=gente.filter(p=>p.pid!==pid);espalha();mudou()},
  prefere(id){if(papel==='casa')return;manda(fio||{},{t:'quer',id})},abreJogo:id=>papel==='casa'&&trocaJogo(id),
  /* para os jogos */
  agora:()=>Date.now()+desvio,registra(h){aberto=h;const a=filaPede,b=filaChega;filaPede=[];filaChega=[];setTimeout(()=>{if(aberto!==h)return;b.forEach(m=>h.chega?.(m));a.forEach(([m,p])=>h.pede?.(m,p))},0)},largou(h){if(aberto===h)aberto=null},
  envia(m){if(!jogo)return;if(papel==='casa'){const x=clona(m);setTimeout(()=>pedido(x,eu.pid),0)}else manda(fio||{},{t:'j',k:jogo.k,m})},
  para(pid,m){if(papel!=='casa'||!jogo)return;if(pid===eu.pid){const x=clona(m),k=jogo.k;setTimeout(()=>jogo?.k===k&&chegada(x),0)}else{const v=visitas.get(pid);v&&manda(v.c,{t:'j',k:jogo.k,m})}},
  todos(m){for(const p of gente)this.para(p.pid,m)},guarda(x){estado=clona(x);salva()},recupera:()=>clona(estado),sorteia,
  venceu(pids){if(papel!=='casa')return;for(const p of gente){const n=noite[p.pid]||(noite[p.pid]={v:0,j:0});if(p.on)n.j++;if(pids.includes(p.pid))n.v++}espalha()},
  som,get voz(){return voz??papel==='casa'},set voz(x){voz=!!x;avisa();mudou()},get ping(){return amostras.length?Math.min(...amostras.map(a=>a.v)):0}};
})();
