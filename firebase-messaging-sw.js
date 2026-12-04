/*
 * Family Bazar List - Native Web Push Service Worker
 * No Firebase imports, no ES modules, no importScripts().
 * Firebase FCM can use this registration for the browser PushSubscription.
 */

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", event => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { notification: { body: event.data ? event.data.text() : "" } };
  }

  const notification = payload.notification || payload.data || {};
  const title = notification.title || "Family Bazar List";
  const body = notification.body || "নতুন বাজারের আপডেট এসেছে";
  const targetUrl =
    payload.fcmOptions?.link ||
    payload.data?.link ||
    self.registration.scope;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: new URL("icon-192.svg", self.registration.scope).toString(),
      badge: new URL("icon-192.svg", self.registration.scope).toString(),
      tag: "family-bazar-update",
      renotify: true,
      data: { url: targetUrl }
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const target = event.notification.data?.url || self.registration.scope;

  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windowClients) {
      if ("focus" in client) {
        await client.focus();
        if ("navigate" in client && client.url !== target) {
          try { await client.navigate(target); } catch (_) {}
        }
        return;
      }
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(target);
    }
  })());
});
