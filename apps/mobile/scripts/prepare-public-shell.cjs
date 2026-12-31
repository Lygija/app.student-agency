const fs = require('node:fs');
const path = require('node:path');
const src = path.resolve(process.argv[2] || 'dist/public-shell');
const dest = path.resolve(process.argv[3] || 'dist/pages-shell');
if (src === dest || !fs.existsSync(path.join(src, 'index.html'))) throw new Error('Missing distinct exported source');
fs.mkdirSync(dest, {recursive:true});
fs.cpSync(src, dest, {recursive:true});
const index = fs.readFileSync(path.join(src, 'index.html'), 'utf8')
  .replace('<html lang="en">','<html lang="ru">')
  .replace('</head>', '<meta name="robots" content="noindex,nofollow"/></head>');
if (!index.includes('/app.student-agency/_expo/') || !index.includes('noindex')) throw new Error('Unexpected public build');
for (const route of ['', 'programs', 'cabinet', 'vita', 'more', 'fit', 'login', 'contact', 'link',
  'info/about', 'info/directions', 'info/faq', 'info/process', 'info/privacy', 'info/questionnaire', 'info/settings']) {
  const folder = path.join(dest, route);
  fs.mkdirSync(folder, {recursive:true});
  fs.writeFileSync(path.join(folder, 'index.html'), index);
}
fs.writeFileSync(path.join(dest,'404.html'), index);
console.log('Pages shell prepared:', dest);
