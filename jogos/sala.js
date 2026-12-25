/* sala.js: liga os celulares da turma. O celular que cria a sala guarda a partida; os outros se ligam direto nele (PeerJS, o
   mesmo esquema do Seis Ilhas). Se a rede não deixa a ligação direta fechar, ou se ela cai, entra o caminho reserva (rele.js). */
(()=>{
const PRE='jogos-da-turma-1-',LETRAS='BCDFGHJKLMNPQRSTVWXZ',CORES=['#ffd12b','#ff5a5f','#3ddc84','#35b6ff','#ff8fc7','#ff9f1c','#b58cff','#29d3c2','#c2f23a','#fffdf0','#c98a57','#9fb4c7','#ff6fe0','#7ad0a0','#e8c39e','#8ea0ff'],MAX=16;
const GELO={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],sdpSemantics:'unified-plan'};
const SEM_REDE=['network','server-error','socket-error','socket-closed','browser-incompatible'];
/* ?j=2 no endereço abre um segundo jogador no mesmo navegador */
const J='jogos-'+(new URLSearchParams(location.search).get('j')||'').slice(0,4),le=(k,p)=>{try{return JSON.parse(localStorage.getItem(J+k))??p}catch{return p}},poe=(k,v)=>{try{v===null?localStorage.removeItem(J+k):localStorage.setItem(J+k,JSON.stringify(v))}catch{}};
const clona=x=>x===undefined?x:JSON.parse(JSON.stringify(x)),sorte=n=>Math.floor(Math.random()*n),limpa=t=>String(t??'').replace(/\s+/g,' ').trim().slice(0,12),acaso=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const eu=Object.assign({pid:acaso(),nome:'',cara:sorte(1e6)},le('eu',{}));poe('eu',eu);
let papel=null,codigo=null,gente=[],jogo=null,noite={},estado=null,quer={},entrou=false,ultima=0,desvio=0,amostras=[],situ={k:'',t:'',c:''},voz=null;
const visitas=new Map(),ouvintes=new Set(),avisa=()=>ouvintes.forEach(f=>f()),diz=(k,t='',c='')=>{if(situ.k===k&&situ.t===t&&situ.c===c)return;situ={k,t,c};avisa()};
const temDireto=()=>typeof Peer!=='undefined'&&typeof RTCPeerConnection!=='undefined',temReserva=()=>!!window.RELE?.pode,podeLigar=()=>temDireto()||temReserva(),novoPeer=(id,senha)=>new Peer(id,{config:GELO,...(senha?{token:senha}:{}),...(window.SALA_PEER||{})});
const manda=(c,m)=>{try{c?.open&&c.send(clona(m))}catch(e){console.error(e)}};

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
let peer=null,senha='',reserva=null,volta=null,falhas=0,tentei=0,nasceu=0,abriu=0,semRede=0,mudouSinal=false;
const salva=()=>{if(papel==='casa')poe('casa',{codigo,senha,gente,jogo,noite,estado,quando:Date.now()})},resumo=()=>({gente,jogo,noite,quer,ver:window.SALA.versao,p:2});
const manda2=(menos,m)=>{for(const [p,v] of visitas)if(p!==menos)manda(v.c,m)};
function espalha(){salva();manda2(null,{t:'sala',...resumo()});avisa()}
const corLivre=()=>{const u=gente.map(p=>p.cor);return CORES.find(c=>!u.includes(c))||CORES[sorte(CORES.length)]},codigoNovo=()=>Array.from({length:4},()=>LETRAS[sorte(LETRAS.length)]).join('');
function nomeLivre(n,pid){n=limpa(n)||'Jogador';let k=n,i=2;while(gente.some(p=>p.pid!==pid&&p.nome.toLowerCase()===k.toLowerCase()))k=n.slice(0,10)+' '+i++;return k}
function abre(retoma){
  if(!podeLigar())return diz('erro','Não deu pra carregar a conexão. Confere a internet e abre de novo.');
  const v=retoma?le('casa',null):null;desliga();papel='casa';entrou=true;desvio=0;quer={};falhas=0;abriu=0;semRede=0;nasceu=Date.now();poe('visita',null);poe('aba',ABA);
  codigo=v?.codigo||codigoNovo();senha=v?.senha||acaso();gente=v?.gente||[];noite=v?.noite||{};jogo=v?.jogo||null;estado=v?.estado??null;
  let p=gente.find(x=>x.pid===eu.pid);if(!p){p={pid:eu.pid,cor:corLivre()};gente.unshift(p)}p.nome=nomeLivre(eu.nome,eu.pid);p.cara=eu.cara;p.casa=true;gente.forEach(x=>{x.on=x.pid===eu.pid;delete x.s});
  salva();diz('abrindo');ligaCasa();ligaReserva()}
/* a mesma senha devolve o código na hora, mesmo quando a ligação de antes ficou presa no servidor. Nesse caso ele não manda o
   aviso de "aberto": basta o fio com o servidor estar de pé */
const noServidor=()=>!!peer&&(peer.open||(!peer.destroyed&&!!peer.socket?._wsOpen?.()&&Date.now()-tentei>1500));
function ligaCasa(){
  clearTimeout(volta);tentei=Date.now();try{peer?.destroy()}catch{}peer=null;if(!temDireto())return;const p=peer=novoPeer(PRE+codigo,senha);
  p.on('open',()=>{if(p===peer){falhas=0;abriu=abriu||Date.now();saude()}});p.on('connection',recebeFio);
  p.on('disconnected',()=>p===peer&&refaz(300*2**Math.min(falhas++,5)));
  p.on('error',e=>{if(p!==peer||papel!=='casa')return;
    if(e.type==='unavailable-id'){if(!abriu&&!jogo&&gente.length<2){codigo=codigoNovo();salva();ligaReserva();return refaz(50,true)}return refaz(1500,true)}
    if(SEM_REDE.includes(e.type)){refaz(300*2**Math.min(falhas++,5));saude()}})}
/* reconectar mantém as ligações diretas que já existem; só começa do zero quando não tem outro jeito */
function refaz(ms,zero){clearTimeout(volta);volta=setTimeout(()=>{const p=peer;if(papel!=='casa'||!temDireto()||noServidor())return;if(!p||p.destroyed||zero)return ligaCasa();tentei=Date.now();try{if(!p.disconnected)p.disconnect();clearTimeout(volta);p.reconnect()}catch{ligaCasa()}},ms)}
function ligaReserva(){reserva?.fecha();reserva=temReserva()?RELE.casa(codigo,recebeFio):null}
function saude(){ // a sala está de pé enquanto existir algum caminho até ela
  if(papel!=='casa')return;const t=Date.now(),ok=noServidor()||(reserva?.ligado&&(abriu||t-nasceu>4000))||[...visitas.values()].some(v=>v.c.open&&t-v.visto<6000);
  if(ok){semRede=0;abriu=abriu||t;return diz('ok')}
  semRede=semRede||t;if(t-semRede>(abriu?2500:7000))diz(abriu?'caiu':'abrindo','Este celular tá sem internet. Continuo tentando.','Sem internet')}
const recebeFio=c=>{c.on('data',d=>{try{recebeCasa(c,d)}catch(e){console.error(e)}});c.on('close',()=>{const v=visitas.get(c.pid);if(v?.c===c)v.caiu=v.caiu||Date.now()});c.on('error',()=>{})};
function recebeCasa(c,d){
  if(!d||typeof d!=='object'||papel!=='casa')return;
  const agora=Date.now(),fechaLogo=x=>x&&x!==c&&setTimeout(()=>{try{x.close()}catch{}},1500);
  if(d.t==='oi'){
    const pid=String(d.pid||'').slice(0,24);if(!pid||pid===eu.pid)return;const v=visitas.get(pid);let p=gente.find(x=>x.pid===pid);
    if(!p){if(gente.length>=MAX)return manda(c,{t:'fora',msg:'A sala tá cheia.'});p={pid,cor:corLivre()};gente.push(p)}
    c.pid=pid;junta(d.usados,true);manda(c,{t:'usados',u:usados});
    if(v&&v.c!==c&&v.c.open&&agora-v.visto<3000&&d.f&&p.on)return manda(c,{t:'sala',...resumo()}); // ela ainda está no caminho de antes: só troca quando avisar que está usando este
    fechaLogo(v?.c);visitas.set(pid,{c,visto:agora,n:v?.n||0,f:d.f||0,caiu:0});p.nome=nomeLivre(d.nome,pid);p.cara=d.cara|0;p.on=true;espalha();mudou();return}
  const pid=c.pid,v=visitas.get(pid);if(!v)return;
  if(d.t==='uso'){if(d.f>v.f){v.f=d.f;v.visto=agora;v.caiu=0;if(v.c!==c){fechaLogo(v.c);v.c=c}manda(c,{t:'sala',...resumo()})}return}
  if(v.c!==c&&d.t!=='j')return;v.visto=agora;v.caiu=0;const p=gente.find(x=>x.pid===pid);if(p&&!p.on){p.on=true;espalha();mudou()}
  if(d.t==='p'){manda(c,{t:'q',a:d.a,b:Date.now()});if(p&&d.s&&p.s!==d.s){p.s=d.s;mudouSinal=true}}
  else if(d.t==='j'){ // n: número do recado; se ele vier repetido depois de uma queda, só confirma de novo
    if(d.n){if(d.n<=v.n)return manda(c,{t:'c',n:v.n});v.n=d.n;manda(c,{t:'c',n:d.n})}if(jogo&&d.k===jogo.k)pedido(d.m,pid)}
  else if(d.t==='denovo')manda(c,{t:'sala',...resumo()});
  else if(d.t==='perfil'&&p){p.nome=nomeLivre(d.nome,pid);p.cara=d.cara|0;espalha();mudou()}
  else if(d.t==='quer'){quer[pid]=quer[pid]===d.id?null:String(d.id);espalha()}
  else if(d.t==='tchau'){visitas.delete(pid);if(jogo&&p)p.on=false;else gente=gente.filter(x=>x!==p);espalha();mudou();setTimeout(()=>{try{c.close()}catch{}},300)}}
setInterval(()=>{ // quem some por um instante não aparece como caído: o celular costuma voltar sozinho em um ou dois segundos
  if(papel!=='casa')return;const t=Date.now();let m=false;
  for(const [pid,v] of visitas)if((v.caiu&&t-v.caiu>3500)||t-v.visto>9000){const p=gente.find(x=>x.pid===pid);if(p?.on){p.on=false;m=true}}
  if(m){espalha();mudou()}else if(mudouSinal)espalha();mudouSinal=false;
  if(peer&&!noServidor()&&t-tentei>9000)refaz(0);else if(gente.some(p=>!p.on)&&t-tentei>25000&&noServidor())renova();saude()},1000);
/* renova o registro no servidor de salas sem mexer nas ligações que já existem */
function renova(){const p=peer;if(!p||p.destroyed)return ligaCasa();try{tentei=Date.now();if(!p.disconnected)p.disconnect();clearTimeout(volta);p.reconnect()}catch{ligaCasa()}}

/* ---------- visita: quem entra com o código ---------- */
let fio=null,dir=null,res=null,antenas=new Set(),peerVelho=false,desde=0,perdeu=0,dirFim=0,nDir=0,melhoras=0,pingou=0,servOk=0,pausa=0,fila=[],conta=Date.now(),comAck=false;
const vivo=()=>!!fio?.open&&Date.now()-ultima<4500,larga=c=>{if(!c)return;c.morto=true;try{c.close?.()}catch{}};
function entra(cod){
  cod=String(cod).toUpperCase().replace(/[^A-Z]/g,'');if(cod.length!==4)return diz('erro','O código tem 4 letras.');
  if(!podeLigar())return diz('erro','Não deu pra carregar a conexão. Confere a internet e abre de novo.');
  const p=!papel&&peer&&!peer.destroyed?peer:null;if(p){peer=null;antenas.delete(p)}desliga();if(p){peer=p;antenas.add(p)}
  papel='visita';codigo=cod;entrou=false;gente=[];jogo=null;fila=[];desde=Date.now();perdeu=dirFim=nDir=melhoras=pausa=0;peerVelho=false;poe('casa',null);poe('aba',ABA);diz('procurando',`Procurando a sala ${cod}…`);cuida()}
/* deixa a ligação com o servidor de salas pronta antes do toque em Entrar */
const aquece=()=>{if(!papel&&!peer&&temDireto())antena()};
function antena(){
  const p=peer=novoPeer(undefined);p.nasceu=Date.now();antenas.add(p);peerVelho=false;
  p.on('open',()=>{servOk=Date.now();const f=p.pronto;p.pronto=null;if(p===peer)f?.()});p.on('disconnected',()=>{if(p===peer)peerVelho=true});
  p.on('error',e=>{if(p!==peer||papel==='casa')return;if(e.type==='peer-unavailable'){servOk=Date.now();fimDireto()}else if(SEM_REDE.includes(e.type)){peerVelho=true;fimDireto()}})}
function fimDireto(){if(!dir||dir===fio)return;larga(dir);dir=null;dirFim=Date.now();nDir++}
function tentaDireto(){
  const t=Date.now();if(peer&&(peer.destroyed||peerVelho||(!peer.open&&t-peer.nasceu>7000))){peer=null}
  if(!peer)antena();const p=peer,vai=()=>{if(papel!=='visita'||p!==peer)return;const c=p.connect(PRE+codigo,{reliable:true});if(!c){peerVelho=true;return fimDireto()}c.desde=t;c.dona=p;dir=c;prepara(c,'direto')};dir={desde:t};p.open?vai():p.pronto=vai;limpaAntenas()}
function tentaReserva(){res=RELE.visita(codigo);res.desde=Date.now();prepara(res,'rele')}
const limpaAntenas=()=>{for(const p of[...antenas])if(p!==peer&&p!==fio?.dona&&p!==dir?.dona){antenas.delete(p);try{p.destroy()}catch{}}};
function prepara(c,tipo){
  c.tipo=tipo;
  c.on('open',()=>{if(c.morto||papel!=='visita')return;if(vivo()&&(fio.tipo==='direto'||tipo==='rele'))return dispensa(c);c.abriu=Date.now();manda(c,{t:'oi',pid:eu.pid,nome:eu.nome,cara:eu.cara,usados,f:++conta})});
  c.on('data',d=>{if(c.morto||papel!=='visita')return;if(c!==fio){if(d?.t!=='sala'&&d?.t!=='fora'&&d?.t!=='usados')return;if(d.t!=='usados')assume(c)}try{recebeVisita(d,c)}catch(e){console.error(e)}});
  c.on('close',()=>{if(c===fio){fio=null;perdeu=perdeu||Date.now();if(c.tipo==='direto')nDir=0}dispensa(c);cuida()});c.on('error',()=>{if(!c.open)dispensa(c)});c.on('lacuna',()=>{if(c===fio){c.nova=true;manda(c,{t:'denovo'})}})}
function dispensa(c){larga(c);if(c===dir)dir=null,dirFim=Date.now(),nDir++;if(c===res)res=null}
function assume(c){ // o caminho novo só entra no lugar do velho depois que a casa respondeu por ele
  const v=fio;fio=c;c.nova=true;ultima=Date.now();amostras=[];manda(c,{t:'uso',f:++conta});if(c===dir)dir=null,dirFim=Date.now();if(c===res)res=null;else if(res){larga(res);res=null}if(c.tipo==='direto')melhoras=0;
  if(v&&v!==c)setTimeout(()=>larga(v),500);for(let i=0;i<6;i++)setTimeout(()=>fio===c&&pinga(),i*140);setTimeout(limpaAntenas,700)}
const sinal=()=>{if(!amostras.length)return 0;const v=Math.min(...amostras.slice(-5).map(a=>a.v));return v<150&&fio?.tipo==='direto'?3:v<600?2:1},pinga=()=>{pingou=Date.now();manda(fio,{t:'p',a:pingou,s:sinal()})};
function cuida(){ // roda o tempo todo: sempre que não há um caminho bom até a casa, procura pelos dois ao mesmo tempo
  if(papel!=='visita')return;const t=Date.now(),ok=vivo();if(fio?.open&&t-pingou>2200)pinga();if(ok)perdeu=0;else perdeu=perdeu||t;
  if(dir&&t-dir.desde>7500){peerVelho=true;fimDireto()}
  const descanso=!ok?(nDir<2?200:1200):fio.tipo==='direto'?Infinity:Math.min(6000*1.7**melhoras,120000);
  if(!dir&&temDireto()&&t-dirFim>descanso){if(ok)melhoras++;tentaDireto()}
  if(res&&(ok||(res.abriu&&t-res.abriu>6000))){larga(res);res=null}
  if(!ok&&!res&&temReserva()&&t-(entrou?perdeu:desde)>(entrou?600:nDir||!temDireto()?300:1800))tentaReserva();
  if(ok)return;const h=gente.find(p=>p.casa)?.nome||'quem criou a sala',tempo=t-(entrou?perdeu:desde),cedo=tempo<5000&&!pausa,rede=navigator.onLine!==false&&(tempo<5000||res?.naRede||peer?.open||servOk>t-9000);
  if(!entrou){
    if(tempo>240000){const c=codigo;solta();return diz('erro',`Não achei a sala ${c}. Confere o código e tenta de novo com a sala aberta.`)}
    diz('procurando',tempo<6000?`Procurando a sala ${codigo}…`:rede?`Ainda não entrei na sala ${codigo}. Confere as letras e pede pra quem criou deixar a tela da sala aberta. Se continuar assim, põe os celulares no mesmo Wi-Fi.`:'Este celular tá sem internet. Continuo tentando.')}
  else if(tempo>1200)diz('caiu',cedo?'Voltando pra sala…':rede?`O celular de ${h} saiu da sala. Assim que voltar, a gente continua.`:'Este celular ficou sem internet. Volto assim que ela voltar.',cedo?'Voltando pra sala…':rede?`Esperando ${h} voltar`:'Sem internet')}
setInterval(cuida,500);
function recebeVisita(d,c){
  if(!d||typeof d!=='object')return;if(c===fio)ultima=Date.now();
  if(d.t==='q'){const v=ultima-d.a;amostras=[...amostras,{v,o:d.b+v/2-ultima}].slice(-14);desvio=amostras.reduce((a,b)=>b.v<a.v?b:a).o;if(fila.length&&comAck&&ultima-fila[0].q>3000)reenvia();return}
  if(d.t==='c'){fila=fila.filter(x=>x.n>d.n);return}
  if(d.t==='sala'){if(d.ver&&window.SALA.versao&&d.ver!==window.SALA.versao)window.SALA.outraVersao?.(d.ver);const k=jogo?.k,denovo=situ.k!=='ok'||c.nova;c.nova=false;comAck=d.p>=2;gente=d.gente||[];jogo=d.jogo||null;noite=d.noite||{};quer=d.quer||{};entrou=true;perdeu=0;if(jogo?.k!==k){aberto=null;filaChega=[]}
    poe('visita',{codigo,quando:Date.now()});diz('ok');avisa();mudou();if(denovo&&jogo&&jogo.k===k){reenvia();aberto?.voltou?.()}return}
  if(d.t==='j'){if(jogo&&d.k===jogo.k)chegada(d.m);return}
  if(d.t==='usados')return junta(d.u);if(d.t==='pausa'){pausa=d.v?ultima:0;return}
  if(d.t==='fora'){solta();diz('erro',String(d.msg||'Você saiu da sala.'))}}
/* o que a pessoa tocou fica guardado até a casa confirmar; se a ligação cair no meio, vai de novo pelo caminho novo */
function reenvia(){const t=Date.now();fila=fila.filter(x=>x.k===jogo?.k&&t-x.t0<15000);if(comAck)for(const x of fila){x.q=t;manda(fio,{t:'j',k:x.k,m:x.m,n:x.n})}}

/* ---------- desligar e religar ---------- */
function desliga(){papel=null;clearTimeout(volta);const cs=[...visitas.values()].map(v=>v.c),ps=new Set([peer,...antenas]),r=reserva;larga(fio);larga(dir);larga(res);visitas.clear();antenas.clear();peer=reserva=fio=dir=res=null;for(const c of cs)try{c.close()}catch{}r?.fecha();for(const p of ps)try{p?.destroy()}catch{}}
function solta(){desliga();gente=[];jogo=null;quer={};estado=null;entrou=false;fila=[];poe('casa',null);poe('visita',null)}
function sai(){if(papel==='visita')manda(fio,{t:'tchau'});else if(papel==='casa')manda2(null,{t:'fora',msg:'A sala foi fechada.'});const f=()=>{solta();diz('')};papel?setTimeout(f,220):f()}
/* a mesma sala aberta em duas abas do mesmo celular: fica valendo a mais nova */
const ABA=acaso();addEventListener('storage',e=>{if(e.key===J+'aba'&&papel&&e.newValue&&le('aba')!==ABA){desliga();gente=[];jogo=null;entrou=false;diz('erro','A sala continuou em outra aba deste celular.')}});
/* o celular apagou, trocou de aplicativo ou mudou de rede: confere na hora, sem esperar a queda aparecer */
let saiuEm=0,redeEra=navigator.connection?.type;
function voltei(forte){
  if(papel==='casa'){manda2(null,{t:'pausa',v:0});if(forte||!noServidor())renova();reserva?.confere();saude()}
  else if(papel==='visita'){dirFim=nDir=melhoras=0;if(forte)peerVelho=true;res?.confere?.();if(fio?.open){const t=Date.now();pinga();setTimeout(()=>{if(papel==='visita'&&fio&&ultima<t){ultima=0;cuida()}},1300)}else cuida()}
  else if(peer&&forte){try{peer.destroy()}catch{}antenas.delete(peer);peer=null;aquece()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')voltei(Date.now()-saiuEm>4000);else{saiuEm=Date.now();if(papel==='casa')manda2(null,{t:'pausa',v:1})}});
addEventListener('pageshow',e=>e.persisted&&voltei(true));addEventListener('online',()=>voltei(true));navigator.connection?.addEventListener?.('change',()=>{const n=navigator.connection.type;if(n!==redeEra){redeEra=n;voltei(true)}});

/* ---------- conversa com o jogo aberto na tela ---------- */
let aberto=null,filaChega=[],filaPede=[];
const chegada=m=>aberto?.chega?aberto.chega(m):filaChega.push(m),pedido=(m,pid)=>aberto?.pede?aberto.pede(m,pid):filaPede.push([m,pid]),mudou=()=>{try{aberto?.mudou?.()}catch(e){console.error(e)}};
function trocaJogo(id){aberto=null;filaChega=[];filaPede=[];estado=null;quer={};jogo=id?{id,k:Date.now()%1e9}:null;espalha()}

/* ---------- som: um só pra página toda, destravado no primeiro toque ---------- */
const som={A:null,saida:null,destrava(){if(!this.A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.A=new C();this.saida=this.A.createGain();this.saida.gain.value=.9;this.saida.connect(this.A.destination)}if(this.A.state!=='running')this.A.resume().catch(()=>{})}};

window.SALA={LETRAS,CORES,podeLigar,abre,entra,sai,aquece,aoMudar:f=>ouvintes.add(f),
  get papel(){return papel},get casa(){return papel==='casa'},get codigo(){return codigo},get gente(){return gente},get jogo(){return jogo},get noite(){return noite},get quer(){return quer},get situ(){return situ},get entrou(){return entrou},pid:eu.pid,eu,
  get salvo(){const c=le('casa',null),v=le('visita',null),ok=x=>x&&Date.now()-x.quando<6*36e5;return ok(c)?{casa:true,codigo:c.codigo}:ok(v)?{codigo:v.codigo}:null},
  perfil(nome,cara){eu.nome=limpa(nome);if(cara!==undefined)eu.cara=cara;poe('eu',eu);if(papel==='casa'){const p=gente.find(x=>x.pid===eu.pid);p.nome=nomeLivre(eu.nome,eu.pid);p.cara=eu.cara;espalha();mudou()}else if(papel==='visita')manda(fio,{t:'perfil',nome:eu.nome,cara:eu.cara})},
  tira(pid){const v=visitas.get(pid);if(v){manda(v.c,{t:'fora',msg:'Você saiu da sala.'});visitas.delete(pid);setTimeout(()=>{try{v.c.close()}catch{}},300)}gente=gente.filter(p=>p.pid!==pid);espalha();mudou()},
  prefere(id){if(papel!=='casa')manda(fio,{t:'quer',id})},abreJogo:id=>papel==='casa'&&trocaJogo(id),
  /* para os jogos */
  agora:()=>Date.now()+desvio,registra(h){aberto=h;const a=filaPede,b=filaChega;filaPede=[];filaChega=[];setTimeout(()=>{if(aberto!==h)return;b.forEach(m=>h.chega?.(m));a.forEach(([m,p])=>h.pede?.(m,p))},0)},largou(h){if(aberto===h)aberto=null},
  envia(m){if(!jogo)return;if(papel==='casa'){const x=clona(m);setTimeout(()=>pedido(x,eu.pid),0)}else{const t=Date.now(),x={k:jogo.k,m:clona(m),n:++conta,t0:t,q:t};fila.push(x);if(fila.length>60)fila.shift();manda(fio,{t:'j',k:x.k,m:x.m,n:x.n})}},
  para(pid,m){if(papel!=='casa'||!jogo)return;if(pid===eu.pid){const x=clona(m),k=jogo.k;setTimeout(()=>jogo?.k===k&&chegada(x),0)}else{const v=visitas.get(pid);v&&manda(v.c,{t:'j',k:jogo.k,m})}},
  todos(m){for(const p of gente)this.para(p.pid,m)},guarda(x){estado=clona(x);salva()},recupera:()=>clona(estado),sorteia,
  venceu(pids){if(papel!=='casa')return;for(const p of gente){const n=noite[p.pid]||(noite[p.pid]={v:0,j:0});if(p.on)n.j++;if(pids.includes(p.pid))n.v++}espalha()},
  som,get voz(){return voz??papel==='casa'},set voz(x){voz=!!x;avisa();mudou()},get ping(){return amostras.length?Math.min(...amostras.map(a=>a.v)):0},get caminho(){return fio?.open?fio.tipo:null}};
})();
