import test from 'node:test';
import assert from 'node:assert/strict';
import {requestIncomingAccept,consumeIncomingAccept} from './apps/mobile/src/services/direct-call-api.ts';
const id='11111111-2222-4333-8444-555555555555',other='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
test('explicit accept intent is one-shot and only for the selected incoming call',()=>{requestIncomingAccept(id,1000);assert.equal(consumeIncomingAccept(other,1001),false);assert.equal(consumeIncomingAccept(id,1002),true);assert.equal(consumeIncomingAccept(id,1003),false);});
test('stale or invalid action cannot accept another future call',()=>{requestIncomingAccept(id,1000);assert.equal(consumeIncomingAccept(id,32000),false);requestIncomingAccept('invalid',32000);assert.equal(consumeIncomingAccept(id,32001),false);});
