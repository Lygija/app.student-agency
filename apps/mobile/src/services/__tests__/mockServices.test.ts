import { FitAnswersSchema } from '@/data/schemas';
import { DEMO_CODE, DEMO_LINK_EMAIL, DEMO_VITA_FAILURE, createMockServices } from '../mock/mockServices';
import { ServiceError, type ApplicationInput } from '../types';

const answers = FitAnswersSchema.parse({ age: '18-22', study: 'fulltime', english: 'b1', period: 'summer' });
const input: ApplicationInput = {
  programSlug: 'summer-work-usa',
  programTitle: 'Летняя работа в США для студентов',
  contactMethod: 'email',
  answers,
  consent: true,
};
const code = async (p: Promise<unknown>) => p.then(() => 'ok', (e: unknown) => (e instanceof ServiceError ? e.code : 'other'));

function setup() {
  let t = 1_000_000;
  const svc = createMockServices({ now: () => t });
  return { svc, tick: (sec: number) => (t += sec * 1000) };
}

describe('вход по коду (мок)', () => {
  it('некорректный e-mail отклоняется', async () => {
    const { svc } = setup();
    expect(await code(svc.auth.requestCode('not-an-email'))).toBe('invalid_input');
  });
  it('верный код → сессия с нормализованным e-mail', async () => {
    const { svc } = setup();
    await svc.auth.requestCode('  Anya@Example.com ');
    await expect(svc.auth.verifyCode('anya@example.com', DEMO_CODE)).resolves.toEqual({ email: 'anya@example.com' });
  });
  it('повторная отправка не чаще раза в 60 с', async () => {
    const { svc, tick } = setup();
    await svc.auth.requestCode('a@example.com');
    const err = await svc.auth.requestCode('a@example.com').catch((e: ServiceError) => e);
    expect(err).toMatchObject({ code: 'too_soon', details: { retryInSec: 60 } });
    tick(61);
    await expect(svc.auth.requestCode('a@example.com')).resolves.toEqual({ resendInSec: 60 });
  });
  it('неверный код уменьшает попытки; после 5 — блокировка, даже с верным кодом', async () => {
    const { svc } = setup();
    await svc.auth.requestCode('a@example.com');
    const first = await svc.auth.verifyCode('a@example.com', '000000').catch((e: ServiceError) => e);
    expect(first).toMatchObject({ code: 'wrong_code', details: { attemptsLeft: 4 } });
    for (let i = 0; i < 3; i++) await svc.auth.verifyCode('a@example.com', '000000').catch(() => undefined);
    expect(await code(svc.auth.verifyCode('a@example.com', '000000'))).toBe('locked');
    expect(await code(svc.auth.verifyCode('a@example.com', DEMO_CODE))).toBe('locked');
  });
  it('код истекает через 10 минут; код без запроса недействителен; код одноразовый', async () => {
    const { svc, tick } = setup();
    expect(await code(svc.auth.verifyCode('b@example.com', DEMO_CODE))).toBe('code_expired');
    await svc.auth.requestCode('b@example.com');
    tick(601);
    expect(await code(svc.auth.verifyCode('b@example.com', DEMO_CODE))).toBe('code_expired');
    await svc.auth.requestCode('b@example.com');
    await svc.auth.verifyCode('b@example.com', DEMO_CODE);
    expect(await code(svc.auth.verifyCode('b@example.com', DEMO_CODE))).toBe('code_expired');
  });
});

describe('«Это ваша заявка?» (мок)', () => {
  it('кандидат есть только у подтверждённого e-mail из демо-данных', async () => {
    const { svc } = setup();
    expect(await svc.account.linkCandidates({ email: DEMO_LINK_EMAIL })).toHaveLength(1);
    expect(await svc.account.linkCandidates({ email: 'other@example.com' })).toEqual([]);
  });
  it('«Да» связывает заявку (появляется в кабинете), кандидат больше не предлагается', async () => {
    const { svc } = setup();
    const s = { email: DEMO_LINK_EMAIL };
    const [c] = await svc.account.linkCandidates(s);
    await svc.account.confirmLink(s, c!.id);
    expect(await svc.account.linkCandidates(s)).toEqual([]);
    expect((await svc.account.listApplications(s)).map((a) => [a.id, a.linked])).toEqual([[c!.id, true]]);
    expect(await code(svc.account.confirmLink(s, c!.id))).toBe('not_found');
  });
  it('«Нет» не связывает и больше не предлагает', async () => {
    const { svc } = setup();
    const s = { email: DEMO_LINK_EMAIL };
    const [c] = await svc.account.linkCandidates(s);
    await svc.account.declineLink(s, c!.id);
    expect(await svc.account.linkCandidates(s)).toEqual([]);
    expect(await svc.account.listApplications(s)).toEqual([]);
  });
  it('чужой кандидат не привязывается к другому аккаунту', async () => {
    const { svc } = setup();
    const [c] = await svc.account.linkCandidates({ email: DEMO_LINK_EMAIL });
    expect(await code(svc.account.confirmLink({ email: 'other@example.com' }, c!.id))).toBe('not_found');
  });
});

describe('заявка и статус (мок)', () => {
  const s = { email: 'a@example.com' };
  it('отправка создаёт заявку «у менеджера», она видна в кабинете', async () => {
    const { svc } = setup();
    const app = await svc.account.submitApplication(s, input, 'key-0001');
    expect(app).toMatchObject({ status: 'manager', programTitle: input.programTitle, linked: false });
    expect((await svc.account.listApplications(s)).map((a) => a.id)).toEqual([app.id]);
    await expect(svc.account.getApplication(s, app.id)).resolves.toEqual(app);
  });
  it('повтор с тем же ключом не создаёт дубль', async () => {
    const { svc } = setup();
    const a = await svc.account.submitApplication(s, input, 'key-0001');
    const b = await svc.account.submitApplication(s, input, 'key-0001');
    expect(b.id).toBe(a.id);
    expect(await svc.account.listApplications(s)).toHaveLength(1);
  });
  it('без согласия, со звонком без телефона, с плохим телефоном — отклоняется', async () => {
    const { svc } = setup();
    expect(await code(svc.account.submitApplication(s, { ...input, consent: false as never }, 'key-0002'))).toBe('invalid_input');
    expect(await code(svc.account.submitApplication(s, { ...input, contactMethod: 'phone' }, 'key-0003'))).toBe('invalid_input');
    expect(await code(svc.account.submitApplication(s, { ...input, contactMethod: 'phone', phone: '12' }, 'key-0004'))).toBe('invalid_input');
    await expect(svc.account.submitApplication(s, { ...input, contactMethod: 'phone', phone: '+7 900 000-00-00' }, 'key-0005')).resolves.toBeTruthy();
  });
  it('без входа ничего нельзя; чужую заявку не видно', async () => {
    const { svc } = setup();
    const app = await svc.account.submitApplication(s, input, 'key-0006');
    expect(await code(svc.account.listApplications(null as never))).toBe('not_signed_in');
    await expect(svc.account.getApplication({ email: 'other@example.com' }, app.id)).resolves.toBeNull();
  });
  it('отзыв заявки меняет статус', async () => {
    const { svc } = setup();
    const app = await svc.account.submitApplication(s, input, 'key-0007');
    await expect(svc.account.withdrawApplication(s, app.id)).resolves.toMatchObject({ status: 'withdrawn' });
  });
});

describe('Вита и передача менеджеру (мок)', () => {
  const s = { email: 'a@example.com' };
  it('обычный вопрос → ответ без обещаний', async () => {
    const { svc } = setup();
    const r = await svc.vita.send(s, 'Нужна ли виза?');
    expect(r.text).toMatch(/менеджер/);
    expect(r.text).not.toMatch(/гарант/i);
  });
  it('сбой Виты → ошибка vita_unavailable', async () => {
    const { svc } = setup();
    expect(await code(svc.vita.send(s, `Вопрос ${DEMO_VITA_FAILURE}`))).toBe('vita_unavailable');
  });
  it('без входа и с пустым сообщением — отклоняется', async () => {
    const { svc } = setup();
    expect(await code(svc.vita.send(null as never, 'Привет'))).toBe('not_signed_in');
    expect(await code(svc.vita.send(s, '   '))).toBe('invalid_input');
  });
  it('запрос менеджеру: вошедший — без e-mail, гость — только с e-mail; короткий вопрос — нет', async () => {
    const { svc } = setup();
    const req = { method: 'email' as const, question: 'Входит ли виза в сопровождение?', origin: 'vita' as const };
    await expect(svc.contact.createRequest(s, req)).resolves.toMatchObject({ status: 'received' });
    expect(await code(svc.contact.createRequest(null, req))).toBe('invalid_input');
    await expect(svc.contact.createRequest(null, { ...req, email: 'guest@example.com' })).resolves.toMatchObject({ status: 'received' });
    expect(await code(svc.contact.createRequest(s, { ...req, question: 'ок' }))).toBe('invalid_input');
  });
});
