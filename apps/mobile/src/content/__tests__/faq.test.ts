import { strings } from '@/strings';
import { FAQ, FAQ_CATEGORIES, searchFaq } from '../faq';

describe('FAQ: поиск и категории', () => {
  it('пустой запрос → все вопросы', () => {
    expect(searchFaq(FAQ, '')).toHaveLength(FAQ.length);
  });
  it('поиск без учёта регистра и ё/е, по вопросу и ответу', () => {
    expect(searchFaq(FAQ, 'ВИЗ').map((i) => i.id)).toContain('visa');
    expect(searchFaq(FAQ, 'тёмную').map((i) => i.id)).toEqual(['theme']);
    expect(searchFaq(FAQ, 'темную').map((i) => i.id)).toEqual(['theme']);
  });
  it('несколько слов — все должны встретиться', () => {
    expect(searchFaq(FAQ, 'уровень английского').map((i) => i.id)).toEqual(['english']);
    expect(searchFaq(FAQ, 'английского виза')).toHaveLength(0);
  });
  it('фильтр по категории и вместе с запросом', () => {
    for (const c of FAQ_CATEGORIES) {
      const r = searchFaq(FAQ, '', c);
      expect(r.length).toBeGreaterThan(0);
      expect(r.every((i) => i.category === c)).toBe(true);
    }
    expect(searchFaq(FAQ, 'менеджер', 'app')).toHaveLength(0);
  });
  it('ничего не найдено → пусто', () => {
    expect(searchFaq(FAQ, 'абракадабра')).toEqual([]);
  });
  it('ответы — заглушки без цен и обещаний', () => {
    const all = FAQ.map((i) => `${i.question} ${i.answer}`).join(' ');
    expect(all).not.toMatch(/(₽|\$|€|руб|USD|EUR|\d+\s*(тыс|000))/i);
    expect(all).not.toMatch(/гарантир/i);
    expect(FAQ.filter((i) => i.answer.includes(strings.stub)).length).toBeGreaterThan(0);
  });
  it('id без повторов', () => {
    expect(new Set(FAQ.map((i) => i.id)).size).toBe(FAQ.length);
  });
});
