import { createMockRepository } from '@/data/mock/mockRepository';
import { withValidation } from '@/data/repository';
import { createMockServices } from '../mock/mockServices';
import { withConnectivity, withOfflineCache } from '../offline';
import { ServiceError } from '../types';

describe('офлайн: каталог из кэша', () => {
  it('без связи отдаёт последний ответ на тот же запрос', async () => {
    let online = true;
    const repo = withOfflineCache(withValidation(createMockRepository()), () => online);
    const fresh = await repo.listPrograms({ directionId: 'hotel' });
    online = false;
    await expect(repo.listPrograms({ directionId: 'hotel' })).resolves.toEqual(fresh);
  });
  it('без связи и без кэша → ошибка offline', async () => {
    const repo = withOfflineCache(withValidation(createMockRepository()), () => false);
    await expect(repo.listDirections()).rejects.toMatchObject({ code: 'offline' });
  });
  it('разные запросы кэшируются отдельно', async () => {
    let online = true;
    const repo = withOfflineCache(withValidation(createMockRepository()), () => online);
    await repo.listPrograms({ directionId: 'hotel' });
    online = false;
    await expect(repo.listPrograms({ directionId: 'camp' })).rejects.toBeInstanceOf(ServiceError);
  });
  it('при появлении связи данные снова берутся из источника', async () => {
    let online = false;
    const inner = createMockRepository();
    const spy = jest.spyOn(inner, 'listDirections');
    const repo = withOfflineCache(inner, () => online);
    await repo.listDirections().catch(() => undefined);
    expect(spy).not.toHaveBeenCalled();
    online = true;
    await repo.listDirections();
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('офлайн: действия не отправляются', () => {
  it('вход, заявка, Вита, запрос менеджеру — ошибка offline, сервис не вызывается', async () => {
    const inner = createMockServices();
    const spies = [jest.spyOn(inner.auth, 'requestCode'), jest.spyOn(inner.vita, 'send'), jest.spyOn(inner.contact, 'createRequest')];
    const svc = withConnectivity(inner, () => false);
    await expect(svc.auth.requestCode('a@example.com')).rejects.toMatchObject({ code: 'offline' });
    await expect(svc.vita.send({ email: 'a@example.com' }, 'Вопрос')).rejects.toMatchObject({ code: 'offline' });
    await expect(
      svc.contact.createRequest({ email: 'a@example.com' }, { method: 'email', question: 'Вопрос менеджеру', origin: 'general' }),
    ).rejects.toMatchObject({ code: 'offline' });
    await expect(svc.account.listApplications({ email: 'a@example.com' })).rejects.toMatchObject({ code: 'offline' });
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });
  it('при связи вызовы проходят', async () => {
    const svc = withConnectivity(createMockServices(), () => true);
    await expect(svc.auth.requestCode('a@example.com')).resolves.toEqual({ resendInSec: 60 });
  });
});
