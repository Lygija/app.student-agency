import { strings } from '@/strings';

/**
 * Частые вопросы — ЗАГЛУШКИ. Вопросы типовые, ответы — не настоящие: тексты готовит команда Student Agency.
 * Никаких цен, сроков, гарантий и условий здесь нет и быть не должно до утверждения текстов.
 */
export type FaqCategory = keyof typeof strings.faq.category;
export const FAQ_CATEGORIES: readonly FaqCategory[] = ['programs', 'documents', 'process', 'app'];

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

const STUB = strings.stub;

export const FAQ: readonly FaqItem[] = [
  { id: 'who', category: 'programs', question: 'Кому подходят программы?', answer: `${STUB} Предварительно проверить себя можно в разделе «Подбор».` },
  { id: 'english', category: 'programs', question: 'Какой нужен уровень английского?', answer: `${STUB} Требования свои у каждой программы.` },
  { id: 'student', category: 'programs', question: 'Можно ли поехать, если я не студент?', answer: STUB },
  { id: 'docs-list', category: 'documents', question: 'Какие документы понадобятся?', answer: `${STUB} Перечень зависит от программы — его назовёт менеджер.` },
  { id: 'visa', category: 'documents', question: 'Помогаете ли вы с визой?', answer: STUB },
  { id: 'steps', category: 'process', question: 'С чего начать оформление?', answer: `${STUB} Этапы описаны в разделе «Оформление».` },
  { id: 'manager', category: 'process', question: 'Как связаться с менеджером?', answer: 'Через раздел «Контакты и менеджер» или из чата с Витой.' },
  { id: 'data', category: 'app', question: 'Где хранятся мои ответы в подборе?', answer: 'Только в памяти приложения: никуда не отправляются и исчезают после закрытия.' },
  { id: 'theme', category: 'app', question: 'Как включить тёмную тему?', answer: 'В разделе «Ещё» → «Настройки».' },
];

/** Поиск без учёта регистра и «ё/е» по вопросу и ответу; категория — необязательный фильтр. */
export function searchFaq(items: readonly FaqItem[], query: string, category?: FaqCategory): FaqItem[] {
  const norm = (v: string) => v.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  const words = norm(query.slice(0, 80)).split(' ').filter(Boolean);
  return items.filter((i) => {
    if (category && i.category !== category) return false;
    const hay = norm(`${i.question} ${i.answer}`);
    return words.every((w) => hay.includes(w));
  });
}
