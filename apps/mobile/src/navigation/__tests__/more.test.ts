import { strings } from '@/strings';
import { MORE_SECTIONS, routeFileFor } from '../more';

const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc?: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...parts: string[]): string }>('path');
declare const __dirname: string;

describe('экран «Ещё»', () => {
  it('8 разделов в заданном порядке', () => {
    expect(MORE_SECTIONS.map((s) => s.id)).toEqual(['faq', 'questionnaire', 'directions', 'process', 'contact', 'about', 'privacy', 'settings']);
  });
  it('у каждого раздела есть заголовок, подпись и существующий файл маршрута', () => {
    for (const s of MORE_SECTIONS) {
      expect(strings.more[s.id].title.length).toBeGreaterThan(0);
      expect(strings.more[s.id].text.length).toBeGreaterThan(0);
      expect(() => readFileSync(join(__dirname, '../../app', routeFileFor(s.href)))).not.toThrow();
    }
  });
  it('адреса только внутренние, без повторов', () => {
    const hrefs = MORE_SECTIONS.map((s) => s.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h).toMatch(/^\/[a-z/]+$/);
  });
  it('согласие и политика упоминают 152-ФЗ и честно помечены как заглушка', () => {
    expect(strings.privacy.lead).toMatch(/152-ФЗ/);
    expect(strings.privacy.legal).toMatch(/заглушка/);
  });
});
