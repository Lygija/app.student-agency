import test from 'node:test';
import assert from 'node:assert/strict';
import {CallClient} from './apps/mobile/src/services/consultation-call.mjs';
test('explicit listen-only call negotiates receive audio/video without touching camera',async()=>{
 const transceivers=[],peer={addTrack(){throw Error('should not add track');},addTransceiver(kind,opts){transceivers.push({kind,...opts});},close(){}};
 const video=()=>({srcObject:null,play:()=>Promise.resolve()});
 const call=new CallClient({api:{dial:async()=>({id:'test',state:'ringing'}),call:async()=>({})},role:'guest',localVideo:video(),remoteVideo:video(),media:async()=>({getTracks:()=>[]}),peer:()=>peer});
 await call.dial('pilot');
 assert.deepEqual(transceivers,[{kind:'audio',direction:'recvonly'},{kind:'video',direction:'recvonly'}]);
 call.release();
});
