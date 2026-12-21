/* 5S Auditor Portal — background worker for phone notifications (sw-v1)
 * Keep this file next to portal.html. If the Google script link changes, change SCRIPT_URL here too. */
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx3BF_dSI8D2d1MtEVyJw63QhKq8wpdy9I_f0UO_Rsu6-E30tVL1-khyll7lci3eaCY/exec";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let title = "5S Audit";
    let body = "You have a new message. Open the 5S Auditor Portal.";
    let count = 0;
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        const res = await fetch(SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "push_peek", endpoint: sub.endpoint })
        });
        const j = await res.json();
        if (j && j.ok && j.count) {
          count = j.count;
          title = j.title || title;
          body = (j.body || body) + (j.count > 1 ? `  (+${j.count - 1} more)` : "");
        }
      }
    } catch (e) { /* no internet: show the general text */ }
    try { if (self.navigator.setAppBadge && count) await self.navigator.setAppBadge(count); } catch (e) {}
    await self.registration.showNotification(title, {
      body,
      tag: "5s-audit",
      renotify: true,
      data: { url: new URL("portal.html", self.registration.scope).href }
    });
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || new URL("portal.html", self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.indexOf("portal") !== -1 && "focus" in w) { await w.focus(); return; }
    }
    await self.clients.openWindow(url);
  })());
});
