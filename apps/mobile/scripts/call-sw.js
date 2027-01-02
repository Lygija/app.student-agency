/* Student Agency: notification-only worker. No app cache, no fetch interception. */
const CALL_URL = new URL('/app.student-agency/info/video-call/', self.location.origin).href;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('push', event => {
 let data;
 try { data = event.data?.json(); } catch { return; }
 if (data?.type !== 'incoming-call' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.callId || '')) return;
 event.waitUntil(self.registration.showNotification('Входящий видеозвонок', {
   body: 'Student Agency. Нажмите, чтобы открыть вызов.',
   icon: '/app.student-agency/pwa/icon-192.png',
   tag: 'student-agency-call-' + data.callId,
   vibrate: [200, 150, 200],
   requireInteraction: true,
   silent: false,
   data: { type: 'incoming-call' },
 }));
});
self.addEventListener('notificationclick', event => {
 event.notification.close();
 if (event.notification.data?.type !== 'incoming-call') return;
 event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = windows.find(client => { try { const u = new URL(client.url); return u.origin === self.location.origin && u.pathname.startsWith('/app.student-agency/'); } catch { return false; } });
    if (app) {
      // Existing PWA will restore its verified session after navigation.
      if (app.url !== CALL_URL) { try { await app.navigate(CALL_URL); } catch { await self.clients.openWindow(CALL_URL); return; } }
      await app.focus();
    } else await self.clients.openWindow(CALL_URL);
 })());
});
