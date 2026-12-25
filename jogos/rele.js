/* rele.js: o caminho reserva da sala. Quando a rede não deixa um celular falar direto com o outro, as mensagens passam por
   servidores públicos de mensagens (MQTT 3.1.1 por WebSocket), cifradas com uma chave que os dois celulares combinam na hora. */
window.RELE=(()=>{
/* o último atende na porta comum dos sites, pra rede que só libera essa; usuário e senha dele são públicos */
const SERVIDORES=()=>window.SALA_RELES||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://public:public@public.cloud.shiftr.io/'];
const cifra=globalThis.crypto?.subtle,te=new TextEncoder(),td=new TextDecoder(),PEDACO=12000,A=65,F=70,M=77,O=79;
const sorteio=n=>crypto.getRandomValues(new Uint8Array(n)),hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
const cola=(...p)=>{const a=p.map(x=>typeof x==='string'?te.encode(x):x instanceof Uint8Array?x:Uint8Array.from(x)),r=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let i=0;for(const x of a){r.set(x,i);i+=x.length}return r};
const n32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],le32=b=>(b[0]<<24|b[1]<<16|b[2]<<8|b[3])>>>0,texto=s=>{const b=te.encode(s);return cola([b.length>>8,b.length&255],b)};
const pacote=(tipo,corpo)=>{const t=[];let n=corpo.length;do{let b=n%128;n=n>>7;if(n)b|=128;t.push(b)}while(n);return cola([tipo],t,corpo)};
const pode=()=>typeof WebSocket!=='undefined'&&!!cifra&&SERVIDORES().length>0;

/* ---------- um servidor: conecta, assina, manda, e se refaz sozinho quando cai ---------- */
function servidor(url,ev){
  const e=new URL(url),usuario=decodeURIComponent(e.username),senha=decodeURIComponent(e.password);e.username=e.password='';const endereco=e.href;
  let ws=null,buf=new Uint8Array(0),ligado=false,fim=false,espera=700,volta=null,visto=0,prazo=null;const temas=new Set();
  const manda=b=>{if(ws?.readyState===1)try{ws.send(b)}catch{}},pulsa=()=>manda(pacote(0xC0,[]));
  function liga(){
    clearTimeout(volta);if(fim||ws)return;let w;try{w=new WebSocket(endereco,'mqtt')}catch{return tentaDepois()}
    ws=w;w.binaryType='arraybuffer';clearTimeout(prazo);prazo=setTimeout(()=>ws===w&&!ligado&&cai(),8000);
    w.onopen=()=>ws===w&&manda(pacote(0x10,cola(texto('MQTT'),[4,usuario?0xC2:2,0,45],texto('jt'+hex(sorteio(9))),usuario?cola(texto(usuario),texto(senha)):[])));
    w.onmessage=e=>{if(ws!==w)return;visto=Date.now();buf=buf.length?cola(buf,new Uint8Array(e.data)):new Uint8Array(e.data);while(ws===w&&umPacote());};
    w.onclose=()=>ws===w&&cai();w.onerror=()=>{}}
  function umPacote(){
    if(buf.length<2)return false;let i=1,n=0,m=1,b;do{if(i>=buf.length)return false;b=buf[i++];n+=(b&127)*m;m*=128}while(b&128);
    if(buf.length<i+n)return false;const t=buf[0]>>4,c=buf.slice(i,i+n);buf=buf.slice(i+n);
    if(t===2){if(c[1])cai();else{ligado=true;espera=700;clearTimeout(prazo);temas.forEach(assina);ev.ligou?.(eu)}}
    else if(t===3){const k=c[0]<<8|c[1];ev.chegou?.(eu,c.subarray(2+k))}
    return true}
  const assina=t=>manda(pacote(0x82,cola([0,1],texto(t),[0])));
  const tentaDepois=()=>{if(!fim){clearTimeout(volta);volta=setTimeout(liga,espera);espera=Math.min(espera*1.8,20000)}};
  function cai(){const w=ws,era=ligado;ws=null;ligado=false;buf=new Uint8Array(0);clearTimeout(prazo);try{w?.close()}catch{}if(era)ev.caiu?.(eu);tentaDepois()}
  const batida=setInterval(()=>{if(!ligado)return;if(Date.now()-visto>40000)cai();else pulsa()},15000);
  const eu={url,liga,get ligado(){return ligado},assina(t){temas.add(t);if(ligado)assina(t)},publica(t,b){manda(pacote(0x30,cola(texto(t),b)))},
    confere(){ // o celular voltou de outro aplicativo: a ligação pode ter morrido sem avisar
      if(fim)return;if(!ligado){espera=700;if(!ws)liga();return}const t=Date.now();pulsa();setTimeout(()=>{if(ligado&&visto<t){espera=300;cai()}},2500)},
    fecha(){if(fim)return;fim=true;clearTimeout(volta);clearTimeout(prazo);clearInterval(batida);manda(pacote(0xE0,[]));const w=ws;ws=null;ligado=false;try{w?.close()}catch{}}};
  return eu}

/* ---------- um fio entre dois celulares, com a mesma cara da ligação direta: open, send, close, on ---------- */
const curva={name:'ECDH',namedCurve:'P-256'},combina=async(minha,dele)=>cifra.deriveKey({name:'ECDH',public:await cifra.importKey('raw',dele,curva,false,[])},minha,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const par=async()=>{const p=await cifra.generateKey(curva,false,['deriveKey']);return{minha:p.privateKey,publica:new Uint8Array(await cifra.exportKey('raw',p.publicKey))}},iv=(lado,n)=>Uint8Array.from([lado,0,0,0,0,0,0,0,...n32(n)]);
const base=async cod=>'jogos-da-turma/'+hex(new Uint8Array(await cifra.digest('SHA-256',te.encode('jogos-da-turma/2/'+cod))).slice(0,8));
function fio(){
  const ouve={},c={open:false,tipo:'rele',visto:Date.now(),on(e,f){(ouve[e]||(ouve[e]=[])).push(f);return c}},emite=(e,x)=>{for(const f of ouve[e]||[])f(x)};
  let vai=Promise.resolve(),vem=vai,nS=0,nE=0,chave,lado,publica;const partes=new Map();
  c.abre=(k,l,p)=>{chave=k;lado=l;publica=p;c.open=true;emite('open')};
  c.send=m=>{if(!c.open)return;const n=++nS,t=te.encode(JSON.stringify(m));vai=vai.then(async()=>{const b=new Uint8Array(await cifra.encrypt({name:'AES-GCM',iv:iv(lado,n)},chave,t)),k=Math.ceil(b.length/PEDACO);for(let i=0;i<k;i++)publica(cola(n32(n),[i,k],b.subarray(i*PEDACO,(i+1)*PEDACO)))}).catch(()=>{})};
  c.recebe=b=>{
    c.visto=Date.now();const n=le32(b),i=b[4],k=b[5];let x=partes.get(n);if(!x){if(partes.size>12)partes.delete(partes.keys().next().value);partes.set(n,x=[])}x[i]=b.slice(6);if(Object.keys(x).length<k)return;partes.delete(n);
    vem=vem.then(async()=>{if(!c.open)return;const m=JSON.parse(td.decode(await cifra.decrypt({name:'AES-GCM',iv:iv(1-lado,n)},chave,cola(...x))));if(n<=nE)return;const falta=n>nE+1;nE=n;emite('data',m);if(falta)emite('lacuna')}).catch(()=>{})};
  c.close=()=>{if(c.fechado)return;c.fechado=true;const era=c.open;vai.then(()=>{c.open=false;c.aoFechar?.();if(era)emite('close')})};
  return c}

/* ---------- visita: chama a casa pelo código em todos os servidores e fica com o primeiro que responder ---------- */
function visita(cod){
  const c=fio(),id=hex(sorteio(6)),ss=[];let chama=null,usa=null;
  c.aoFechar=()=>{clearInterval(chama);if(usa?.ligado)usa.publica(c.tema,cola([F],id));setTimeout(()=>ss.forEach(s=>s.fecha()),60)};
  Object.defineProperty(c,'naRede',{get:()=>ss.some(s=>s.ligado)});
  (async()=>{
    const [b,p]=await Promise.all([base(cod),par()]);if(c.fechado)return;c.tema=b+'/c';const toca=s=>s.publica(c.tema,cola([O],id,p.publica));
    for(const url of SERVIDORES())ss.push(servidor(url,{ligou:s=>{s.assina(`${b}/v/${id}`);toca(s)},caiu:s=>{if(usa===s)c.close()},
      chegou:async(s,q)=>{if(q[0]===A&&!usa){usa=s;const k=await combina(p.minha,q.slice(1)).catch(()=>null);if(!k)return c.close();clearInterval(chama);if(c.fechado)return;ss.forEach(x=>x!==s&&x.fecha());c.abre(k,0,x=>s.publica(c.tema,cola([M],id,x)))}
        else if(q[0]===M&&usa===s)c.recebe(q.slice(1));else if(q[0]===F&&usa===s)c.close()}}));
    ss.forEach(s=>s.liga());chama=setInterval(()=>ss.forEach(s=>s.ligado&&toca(s)),1800)
  })().catch(()=>c.close());
  c.confere=()=>ss.forEach(s=>s.confere());return c}

/* ---------- casa: escuta em todos os servidores; cada visita que chama vira um fio ---------- */
function casa(cod,aoLigar){
  const ss=[],fios=new Map();let fim=false,varre=null;
  (async()=>{
    const [b,p]=await Promise.all([base(cod),par()]);if(fim)return;
    const chegou=(s,q)=>{const id=td.decode(q.subarray(1,13)),k=s.url+id,para=x=>s.publica(`${b}/v/${id}`,x);let f=fios.get(k);
      if(q[0]===O){if(!f){f=fio();f.serv=s;fios.set(k,f);f.aoFechar=()=>{fios.delete(k);if(s.ligado)para([F])};f.pronto=combina(p.minha,q.slice(13)).then(c=>{f.abre(c,1,x=>para(cola([M],x)));aoLigar(f)})}f.pronto.then(()=>para(cola([A],p.publica))).catch(()=>fios.delete(k))}
      else if(q[0]===M){if(f)f.pronto.then(()=>f.recebe(q.slice(13))).catch(()=>{});else para([F])}
      else if(q[0]===F)f?.close()};
    for(const url of SERVIDORES())ss.push(servidor(url,{ligou:()=>{},caiu:s=>{for(const f of[...fios.values()])if(f.serv===s)f.close()},chegou}));
    ss.forEach(s=>{s.assina(b+'/c');s.liga()});varre=setInterval(()=>{for(const f of[...fios.values()])if(Date.now()-f.visto>30000)f.close()},10000)
  })().catch(()=>{});
  return{get ligado(){return ss.some(s=>s.ligado)},confere(){ss.forEach(s=>s.confere())},fecha(){fim=true;clearInterval(varre);for(const f of[...fios.values()])f.close();setTimeout(()=>ss.forEach(s=>s.fecha()),80)}}}

return{get pode(){return pode()},visita,casa};
})();
