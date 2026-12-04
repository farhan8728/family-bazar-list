/* Firebase Cloud Messaging background service worker */
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBvG3fKN_b3no11a4DHQmQD9LUrzwtn5J8",
  authDomain: "family-bazar-list.firebaseapp.com",
  projectId: "family-bazar-list",
  storageBucket: "family-bazar-list.firebasestorage.app",
  messagingSenderId: "663543401692",
  appId: "1:663543401692:web:41c3e05f19a0d72d987819",
  measurementId: "G-S0158QK26D"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "Family Bazar List";
  const options = {
    body: payload.notification?.body || "নতুন বাজারের আপডেট এসেছে",
    icon: "./icon-192.svg",
    data: { url: "./" }
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL("./", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(targetUrl);
  })());
});
