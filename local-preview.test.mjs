import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('local empty preview is hidden from the browser and uses a small avatar',()=>{
 const s=fs.readFileSync('apps/mobile/src/ui/direct-call-panel.web.tsx','utf8');
 assert.match(s,/const localVisible=mediaState\.camera==='on'&&localVideoReady/);
 assert.match(s,/display:mediaState\.camera==='on'\?'block':'none',visibility:localVisible\?'visible':'hidden'/);
 assert.match(s,/testID="local-video-placeholder"/);
 assert.match(s,/position:'absolute',top:10,right:10/);
 assert.doesNotMatch(s,/<video[^>]+\bcontrols\b/);
});
