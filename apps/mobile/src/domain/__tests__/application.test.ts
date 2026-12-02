import { maskEmail, safeNext } from '@/services/ServicesProvider';
import { APPLICATION_STEPS, currentStep } from '../application';

describe('таймлайн заявки', () => {
  it('статусы ведут на свой шаг', () => {
    expect(APPLICATION_STEPS).toEqual(['form', 'submitted', 'manager', 'processing', 'ready']);
    expect(currentStep('submitted')).toBe(1);
    expect(currentStep('manager')).toBe(2);
    expect(currentStep('processing')).toBe(3);
    expect(currentStep('ready')).toBe(4);
  });
  it('отозванная заявка — без текущего шага', () => {
    expect(currentStep('withdrawn')).toBe(-1);
  });
});

describe('переход после входа (?next=)', () => {
  it.each(['/cabinet', '/apply/summer-work-usa', '/vita', '/application/demo-0001'])('внутренний путь сохраняется: %s', (p) => {
    expect(safeNext(p)).toBe(p);
  });
  it.each(['https://evil.example', '//evil.example', '/\\evil', 'javascript:alert(1)', '/cabinet?x=1', '', undefined, 42])(
    'внешний или странный адрес заменяется на Кабинет: %s',
    (p) => {
      expect(safeNext(p)).toBe('/cabinet');
    },
  );
});

describe('маскировка e-mail', () => {
  it('показывает начало имени и домен', () => {
    expect(maskEmail('anya@example.com')).toBe('an•••@example.com');
  });
});
