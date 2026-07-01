const CACHE_NAME = "notapad-cache-v15-pisces-v3-ui";
const REMINDER_DB_NAME = "notapad-reminder-db";
const REMINDER_STORE_NAME = "dismissed-reminders";

const APP_SHELL = [
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/pisces-ai.js",
  "/manifest.webmanifest",
  "/firebase-config.js",
  "/firebase-sync.js",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/assets/pisces-icon.png",
  "/assets/pisces-icon-192.png",
  "/assets/notapad-logo.png",
  "/assets/notapad-title.png",
  "/assets/auughhh.mp3",
  "/assets/screenshot-desktop.png",
  "/assets/screenshot-mobile.png",
  "/.well-known/assetlinks.json"
];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("/index.html", copy));
          return response;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkFetch = fetch(event.request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});

self.addEventListener("notificationclick", event => {
  const data = event.notification.data || {};
  event.notification.close();

  if (data.type === "reminder" && event.action === "ok") {
    event.waitUntil(
      saveReminderDismissal(data.noteId, data.date || data.noteDate, data.userId || "")
        .then(() => notifyClientsReminderDismissed(data.noteId, data.date || data.noteDate, data.userId || ""))
    );
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if ("focus" in client) return client.focus();
        }
        if (self.clients.openWindow) return self.clients.openWindow("/");
        return null;
      })
  );
});

self.addEventListener("notificationclose", event => {
  const data = event.notification.data || {};
  if (data.type !== "reminder") return;
  event.waitUntil(notifyClientsReminderClosed(data.noteId, data.date || data.noteDate, data.userId || ""));
});

self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { title: "NOTAPAD", body: event.data?.text() || "Ada pengingat catatan." }; }
  const title = payload.title || "NOTAPAD";
  const options = {
    body: payload.body || "Ada pengingat catatan.",
    icon: "/assets/icon-192.png",
    badge: "/assets/icon-192.png",
    tag: payload.tag || "notapad-push",
    renotify: true,
    data: payload.data || { type: "push" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("sync", event => {
  if (event.tag === "notapad-sync") event.waitUntil(Promise.resolve());
});

function openReminderDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(REMINDER_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(REMINDER_STORE_NAME)) {
        db.createObjectStore(REMINDER_STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveReminderDismissal(noteId, date, userId = "") {
  if (!noteId || !date) return;
  const db = await openReminderDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(REMINDER_STORE_NAME, "readwrite");
    tx.objectStore(REMINDER_STORE_NAME).put({
      key: `${userId}:${noteId}:${date}`,
      userId,
      noteId,
      date,
      dismissedAt: new Date().toISOString()
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function notifyClientsReminderDismissed(noteId, date, userId = "") {
  const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of clientList) {
    client.postMessage({ type: "REMINDER_DISMISSED", noteId, date, userId });
  }
}

async function notifyClientsReminderClosed(noteId, date, userId = "") {
  const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of clientList) {
    client.postMessage({ type: "REMINDER_CLOSED", noteId, date, userId });
  }
}
