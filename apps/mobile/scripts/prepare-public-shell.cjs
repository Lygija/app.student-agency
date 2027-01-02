const fs = require('node:fs');
const path = require('node:path');
const src = path.resolve(process.argv[2] || 'dist/public-shell');
const dest = path.resolve(process.argv[3] || 'dist/pages-shell');
if (src === dest || !fs.existsSync(path.join(src, 'index.html'))) throw new Error('Missing distinct exported source');
fs.mkdirSync(dest, {recursive:true});
fs.cpSync(src, dest, {recursive:true});
const index = fs.readFileSync(path.join(src, 'index.html'), 'utf8')
  .replace('<html lang="en">','<html lang="ru">')
  .replace(/(<meta name="viewport" content="[^"]+)(")/, '$1, interactive-widget=resizes-content$2')
  .replace('</head>', '<meta name="robots" content="noindex,nofollow"/><style id="sa-keyboard-background">html,body{background:#F6F8FB}@media(prefers-color-scheme:dark){html,body{background:#0E1621}}</style></head>')
  .replace('</head>', '<link rel="manifest" href="/app.student-agency/pwa/manifest.webmanifest"/><link rel="apple-touch-icon" href="/app.student-agency/pwa/icon-180.png"/><meta name="theme-color" content="#256D9D"/></head>')
  .replace('</body>', '<script src="/app.student-agency/pwa/install.js?v=20270102-install-order" defer></script></body>')
  .replace('</body>', '<script src="/app.student-agency/vita-keyboard-web.js" defer></script></body>');
fs.copyFileSync(path.join(__dirname,'vita-keyboard-web.js'),path.join(dest,'vita-keyboard-web.js'));
const worker=fs.readFileSync(path.join(__dirname,'call-sw.js'),'utf8');
const pushKey=process.env.EXPO_PUBLIC_STUDENT_SUPABASE_PUBLISHABLE_KEY||'';
if(pushKey&&!/^sb_publishable_[A-Za-z0-9_-]{10,250}$/.test(pushKey))throw new Error('Invalid public worker key');
fs.writeFileSync(path.join(dest,'call-sw.js'),worker.replace('__SA_CALL_PUSH_PUBLISHABLE_KEY__',pushKey));
fs.cpSync(path.join(__dirname,'pwa'),path.join(dest,'pwa'),{recursive:true});
if (!index.includes('/app.student-agency/_expo/') || !index.includes('noindex') || !index.includes('interactive-widget=resizes-content')) throw new Error('Unexpected public build');
for (const route of ['', 'programs', 'cabinet', 'vita', 'more', 'fit', 'login', 'contact', 'link',
  'info/about', 'info/directions', 'info/faq', 'info/process', 'info/privacy', 'info/questionnaire', 'info/settings', 'info/video-call']) {
  const folder = path.join(dest, route);
  fs.mkdirSync(folder, {recursive:true});
  fs.writeFileSync(path.join(folder, 'index.html'), index);
}
fs.writeFileSync(path.join(dest,'404.html'), index);
console.log('Pages shell prepared:', dest);
