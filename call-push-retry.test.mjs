import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('temporary server failure preserves the browser subscription for retry',()=>{
 const s=fs.readFileSync('apps/mobile/src/services/call-push-web.ts','utf8');
 const enable=s.slice(s.indexOf('export async function enableCallPush'),s.indexOf('export async function callPushActive'));
 assert.match(enable,/getSubscription\(\)/);
 assert.match(enable,/pushRegister/);
 assert.doesNotMatch(enable,/unsubscribe\(/);
 assert.match(enable,/повторите подключение/);
});
