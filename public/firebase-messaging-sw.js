importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyAXpE49b0F_yVmVSojIOJiqo4dIumYe_cU",
  authDomain: "edunexus-ai-48076.firebaseapp.com",
  projectId: "edunexus-ai-48076",
  storageBucket: "edunexus-ai-48076.firebasestorage.app",
  messagingSenderId: "228682156285",
  appId: "1:228682156285:web:e98d179b8b08a88f2d9694"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || '📢 Language Classroom';
  const body = payload.notification?.body || payload.data?.body || 'নতুন একটি বার্তা এসেছে!';

  self.registration.showNotification(title, {
    body: body,
       icon: '/IMG_20261215_201328.jpg',
   badge: '/IMG_20261215_201328.jpg',
   
    vibrate: [350, 120, 450],
    tag: 'lc-bg-' + Date.now(),
    renotify: true,
    requireInteraction: true,
    data: { url: self.location.origin }
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});
