import { AppConfigSchema, appConfig } from '../app-config';

describe('конфигурация приложения', () => {
  it('текущая конфигурация валидна и использует только мок-данные', () => {
    expect(AppConfigSchema.parse(appConfig).dataSource).toBe('mock');
  });
  it('контакты — вымышленные примеры (example.com / t.me/example), реальные задаёт владелец', () => {
    for (const c of appConfig.contacts) expect(c.url).toMatch(/example/);
  });
  it.each(['javascript:alert(1)', 'http://insecure.example', 'mailto:not-an-email', 'tel:abc', 'file:///etc/passwd', 'intent://x'])(
    'небезопасная ссылка отклоняется: %s',
    (url) => {
      const bad = { ...appConfig, contacts: [{ kind: 'site', label: 'x', url }] };
      expect(AppConfigSchema.safeParse(bad).success).toBe(false);
    },
  );
  it.each([
    ['email', 'https://example.com'],
    ['email', 'mailto:manager@example.com?bcc=other@example.com'],
    ['phone', 'mailto:manager@example.com'],
    ['phone', 'tel:+7abc'],
    ['telegram', 'https://evil.example/t.me/example'],
    ['telegram', 'https://t.me.evil.example/example'],
    ['site', 'tel:+70000000000'],
    ['site', 'http://example.com'],
  ] as const)('тип и ссылка не совпадают — отклоняется: %s → %s', (kind, url) => {
    const bad = { ...appConfig, contacts: [{ kind, label: 'x', url }] };
    expect(AppConfigSchema.safeParse(bad).success).toBe(false);
  });
  it.each([
    ['email', 'mailto:manager@example.com'],
    ['phone', 'tel:+70000000000'],
    ['telegram', 'https://t.me/example'],
    ['site', 'https://example.com/contacts'],
  ] as const)('тип и ссылка совпадают — принимается: %s → %s', (kind, url) => {
    const ok = { ...appConfig, contacts: [{ kind, label: 'x', url }] };
    expect(AppConfigSchema.safeParse(ok).success).toBe(true);
  });
  it('в конфигурации нет похожего на секреты', () => {
    const text = JSON.stringify(appConfig);
    expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{16,}|sbp_|service_role|\b[a-z]{20}\.[a-z]+\.co\b/i);
  });
});
