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
    expect(src('_layout.tsx')).toMatch(/isPublicShell\s*\?\s*<PublicAuthProvider>\s*<Navigator\s*\/>\s*<\/PublicAuthProvider>\s*:\s*<RepositoryProvider>/);
  });
});

describe('program filter order', () => {
  it('places students immediately after All in public shell, retaining toggle behavior', () => {
    const source = readFileSync(join(__dirname, '../../ui/public-shell.tsx'), 'utf8');
    expect(source).toMatch(/<Chip label="Все" selected=\{!direction\} onPress=\{\(\)=>setDirection\(undefined\)\}\/>\s*<Chip label="Для студентов" selected=\{student\} onPress=\{\(\)=>setStudent\(!student\)\}\/>\s*\{PUBLIC_DIRECTIONS\.map/);
  });
  it('places students immediately after All in demo without changing filters', () => {
    const source = src('(tabs)/programs.tsx');
    expect(source).toMatch(/<Chip label=\{S\.allDirections\} selected=\{!direction\} onPress=\{\(\) => setDirection\(undefined\)\} \/>\s*<Chip label=\{S\.studentsOnly\} selected=\{studentsOnly\} onPress=\{\(\) => setStudentsOnly\(!studentsOnly\)\} \/>\s*\{directions\.state\.status/);
  });
});

it('starts with dark theme and retains existing manual setting', () => {
  const prefs=readFileSync(join(__dirname,'../../state/AppPrefs.tsx'),'utf8');
  expect(prefs).toContain("useState<ThemePreference>('dark')");
  expect(prefs).toContain("theme, setTheme");
});
