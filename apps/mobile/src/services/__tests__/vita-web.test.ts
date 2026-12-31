import { createVitaWeb, parseVitaReply, freshVitaId } from '../vita-web';
const endpoint='https://example.test/chat';
const json=(value:unknown)=>({ok:true,json:async()=>value} as Response);
const sid='sa-app-3c88beb7-a1d4-47a2-a6b8-da6d88c21922', mid='3c88beb7-a1d4-47a2-a6b8-da6d88c21923';
describe('Vita web transport',()=>{
  it('sends only chat fields to the existing endpoint and returns plain output',async()=>{
    const request=jest.fn(async()=>json({output:' Ответ Виты '}));
    const chat=createVitaWeb(endpoint,request as unknown as typeof fetch);
    await expect(chat.send(' Вопрос ',sid,mid)).resolves.toBe('Ответ Виты');
    expect(request).toHaveBeenCalledTimes(1);
    const [url,opts]=(request.mock.calls as unknown as [string,RequestInit][])[0]!;
    expect(url).toBe(endpoint); expect(opts.method).toBe('POST'); expect(opts.credentials).toBe('omit'); expect(opts.redirect).toBe('error');
    expect(JSON.parse(String(opts.body))).toEqual({action:'sendMessage',chatInput:'Вопрос',sessionId:sid,messageId:mid});
  });
  it.each([{output:''},{answer:'other'},{output:123},{output:'a'.repeat(16001)},[]])('rejects malformed response',value=>expect(()=>parseVitaReply(value)).toThrow());
  it('accepts n8n singleton result array',()=>expect(parseVitaReply([{output:'Текст'}])).toBe('Текст'));
  it('does not send an empty message or invalid session',async()=>{
    const f=jest.fn();const chat=createVitaWeb(endpoint,f as unknown as typeof fetch);
    await expect(chat.send(' ',sid,mid)).rejects.toThrow();await expect(chat.send('hi','',mid)).rejects.toThrow();expect(f).not.toHaveBeenCalled();
  });
  it('does not automatically repeat failed POST',async()=>{
    const f=jest.fn(async()=>({ok:false} as Response));const chat=createVitaWeb(endpoint,f as unknown as typeof fetch);
    await expect(chat.send('hi',sid,mid)).rejects.toThrow();expect(f).toHaveBeenCalledTimes(1);
  });
  it('creates distinct secure session and message IDs',()=>{const random={randomUUID:jest.fn().mockReturnValueOnce(sid.slice(7)).mockReturnValueOnce(mid)};expect(freshVitaId(random)).not.toBe(freshVitaId(random));});
});
