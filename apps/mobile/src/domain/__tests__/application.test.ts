import { maskEmail, safeNext } from '@/services/ServicesProvider';
import { APPLICATION_STEPS, currentStep, createSubmissionReceiptTracker } from '../application';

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

describe('однократное подтверждение отправки', () => {
  const owner = { email: 'anya@example.com' };
  const app = { id: 'new-app', status: 'manager' as const, linked: false };
  it('показывается один раз для новой заявки в том же сеансе (мок сразу у менеджера)', () => {
    const tracker = createSubmissionReceiptTracker();
    expect(tracker.consume(owner, app.id)).toBe(false);
    tracker.record(owner, app);
    expect(tracker.consume(owner, app.id)).toBe(true);
    expect(tracker.consume(owner, app.id)).toBe(false);
  });
  it('поддерживает обычный статус отправки', () => {
    const tracker = createSubmissionReceiptTracker();
    tracker.record(owner, { ...app, status: 'submitted' });
    expect(tracker.consume(owner, app.id)).toBe(true);
  });
  it('другая заявка не получает подтверждение и сбрасывает оставшееся', () => {
    const tracker = createSubmissionReceiptTracker();
    tracker.record(owner, app);
    expect(tracker.consume(owner, 'old-app')).toBe(false);
    expect(tracker.consume(owner, app.id)).toBe(false);
  });
  it('новый сеанс даже с тем же email не получает подтверждение', () => {
    const tracker = createSubmissionReceiptTracker();
    tracker.record(owner, app);
    expect(tracker.consume({ ...owner }, app.id)).toBe(false);
  });
  it.each([{ ...app, linked: true }, { ...app, status: 'withdrawn' as const }])('прежняя или отозванная заявка не получают подтверждение', (existing) => {
    const tracker = createSubmissionReceiptTracker();
    tracker.record(owner, existing);
    expect(tracker.consume(owner, app.id)).toBe(false);
  });
  it('при выходе подтверждение сбрасывается', () => {
    const tracker = createSubmissionReceiptTracker();
    tracker.record(owner, app);
    tracker.clear();
    expect(tracker.consume(owner, app.id)).toBe(false);
  });
});
