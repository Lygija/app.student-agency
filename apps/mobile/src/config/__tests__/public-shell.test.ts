const {readFileSync} = jest.requireActual<{ readFileSync(p: string, enc: 'utf8'): string }>('fs');
const {join} = jest.requireActual<{ join(...p: string[]): string }>('path');
declare const __dirname: string;
const src = (p: string) => readFileSync(join(__dirname, '../../app', p), 'utf8');
describe('public shell boundary', () => {
  const routes = ['(tabs)/index.tsx','(tabs)/programs.tsx','(tabs)/cabinet.tsx','(tabs)/vita.tsx','(tabs)/more.tsx','info/faq.tsx','info/questionnaire/index.tsx','info/questionnaire/[id].tsx','info/directions.tsx','info/process.tsx','info/privacy.tsx','info/about.tsx','fit.tsx','login.tsx','contact.tsx','link.tsx','program/[slug].tsx','apply/[slug].tsx','application/[id].tsx'];
  it.each(routes)('%s does not mount mock screen in public shell', (p) => {
    expect(src(p)).toMatch(/export default withPublicShell\(/);
  });
  it('does not instantiate mock providers in public shell', () => {
    expect(src('_layout.tsx')).toMatch(/isPublicShell\s*\?\s*<PublicAuthProvider>\s*<DirectCallShell>\s*<Navigator\s*\/>\s*<\/DirectCallShell>\s*<\/PublicAuthProvider>\s*:\s*<RepositoryProvider>/);
  });
});
