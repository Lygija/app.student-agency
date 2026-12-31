/** Existing public Student Agency chat API; not a new n8n workflow. */
export const VITA_WEB_ENDPOINT = 'https://n8n.xn----8sbalgvaeklgsbf4b.xn--p1ai/webhook/48cb4e0d-bfe9-48c5-84d0-5e05792845ec/chat';
const idPattern=/^[a-zA-Z0-9-]{16,100}$/;
export const freshVitaId = (random: Pick<Crypto,'randomUUID'> = globalThis.crypto) => {
  if (!random || typeof random.randomUUID !== 'function') throw new Error('Безопасная сессия недоступна');
  return random.randomUUID();
};
export function parseVitaReply(value:unknown):string {
  const entry = Array.isArray(value) && value.length===1 ? value[0] : value;
  if(typeof entry!=='object'||entry===null||!('output' in entry)||typeof entry.output!=='string') throw new Error('Нет ответа Виты');
  const output=entry.output.trim();
  if(!output||output.length>16000) throw new Error('Некорректный ответ Виты');
  return output;
}
export function createVitaWeb(endpoint=VITA_WEB_ENDPOINT, request:typeof fetch=globalThis.fetch){
  return {async send(message:string,sessionId:string,messageId:string,signal?:AbortSignal):Promise<string>{
    const chatInput=message.trim();
    if(!chatInput||chatInput.length>2000||!idPattern.test(sessionId)||!idPattern.test(messageId)) throw new Error('Некорректное сообщение');
    const url=new URL(endpoint);
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash) throw new Error('Некорректный адрес чата');
    const controller=new AbortController();const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
    const timeout=setTimeout(abort,75000);
    try {
      const res=await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',redirect:'error',signal:controller.signal,body:JSON.stringify({action:'sendMessage',chatInput,sessionId,messageId})});
      if(!res.ok) throw new Error('Вита временно недоступна');
      return parseVitaReply(await res.json());
    } finally {clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
  }};
}
