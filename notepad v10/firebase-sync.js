(function () {
  const config = window.NOTAPAD_FIREBASE_CONFIG || {};
  const configured = Boolean(config.apiKey && config.projectId && config.appId);
  const cloud = {
    configured,
    ready: Promise.resolve(false),
    async loadUser() { return null; },
    async saveUser() { return false; }
  };
  window.notapadCloud = cloud;

  function announceReady() {
    window.dispatchEvent(new CustomEvent("notapad-cloud-ready", { detail: { configured: cloud.configured } }));
  }

  function safeDocId(name) {
    const normalized = String(name || "pengguna").trim().toLowerCase().replace(/\s+/g, " ");
    return btoa(unescape(encodeURIComponent(normalized))).replace(/=+$/g, "").replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  if (!configured) {
    announceReady();
    return;
  }

  cloud.ready = Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js")
  ]).then(([appMod, fsMod]) => {
    const app = appMod.initializeApp(config);
    const db = fsMod.getFirestore(app);

    cloud.loadUser = async function loadUser(normalizedName) {
      const snap = await fsMod.getDoc(fsMod.doc(db, "notapadUsers", safeDocId(normalizedName)));
      return snap.exists() ? snap.data().user || null : null;
    };

    cloud.saveUser = async function saveUser(user) {
      const id = safeDocId(user.normalizedName || user.name);
      await fsMod.setDoc(fsMod.doc(db, "notapadUsers", id), {
        user,
        updatedAt: fsMod.serverTimestamp()
      }, { merge: true });
      return true;
    };

    announceReady();
    return true;
  }).catch(error => {
    console.warn("NOTAPAD cloud sync disabled:", error);
    cloud.configured = false;
    announceReady();
    return false;
  });
})();
