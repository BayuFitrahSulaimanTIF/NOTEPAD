const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const DB_KEY = "catatan-saya-mini-db-v2";
const AUTH_KEY = "catatan-saya-current-session-v2";
const SETTINGS_KEY = "catatan-saya-system-settings-v2";
const LAST_LOGIN_NAME_KEY = "catatan-saya-last-login-name-v2";

// Kunci lama tetap dibaca agar data dari versi sebelumnya tidak langsung hilang.
const LEGACY_NOTES_KEY = "catatan-saya-notes-v1";
const LEGACY_SETTINGS_KEY = "catatan-saya-settings-v1";
const LEGACY_LOGIN_KEY = "catatan-saya-login-v1";
const LEGACY_USER_KEY = "catatan-saya-user-v1";

const PROFILE_ALLOWED_MIME = new Set(["image/jpeg", "image/png"]);
const PROFILE_ALLOWED_EXT = /\.(jpe?g|png)$/i;
const PROFILE_PHOTO_SIZE = 512;
const REMINDER_SOUND_DURATION_MS = 10 * 60 * 1000;
const REMINDER_CHECK_INTERVAL_MS = 60 * 1000;
const REMINDER_DB_NAME = "notapad-reminder-db";
const REMINDER_STORE_NAME = "dismissed-reminders";
const PISCES_CHAT_KEY_PREFIX = "notapad-pisces-chat-v1:";
const PISCES_VERSION_KEY = "notapad-pisces-version";

const categoryColors = {
  Tugas: "#5865ff",
  Ide: "#6b6fff",
  Penting: "#7f67ff",
  Arsip: "#7b8199",
};

let db = loadDatabase();
let settings = loadSettings();
let currentUser = getCurrentUserFromSession();
let notes = currentUser?.notes ? [...currentUser.notes] : [];
let currentPage = "home";
let activeHomeFilter = "Semua";
let activeNotesFilter = "Semua";
let selectedDate = todayISO();
let calendarDate = new Date();
let sortNewest = true;
let pendingProfilePhoto = "";
let splashDone = false;
let sheetDragState = null;
let reminderSoundTimer = null;
let reminderCheckerTimer = null;
let reminderToastKey = "";
let hiddenReminderNotificationKeys = new Set();
let piscesBot = null;
let piscesChatHistory = [];

const els = {
  appScreen: $("#appScreen"),
  splashView: $("#splashView"),
  loginForm: $("#loginForm"),
  loginName: $("#loginName"),
  loginPin: $("#loginPin"),
  loginError: $("#loginError"),
  greetingText: $("#greetingText"),
  avatarButton: $("#avatarButton"),
  avatarImage: $("#avatarImage"),
  avatarInitial: $("#avatarInitial"),
  searchInput: $("#searchInput"),
  notesSearchInput: $("#notesSearchInput"),
  clearSearch: $("#clearSearch"),
  featuredNote: $("#featuredNote"),
  homeNoteGrid: $("#homeNoteGrid"),
  notesList: $("#notesList"),
  liveDateText: $("#liveDateText"),
  liveClockText: $("#liveClockText"),
  liveDayText: $("#liveDayText"),
  todayLongText: $("#todayLongText"),
  monthLabel: $("#monthLabel"),
  calendarGrid: $("#calendarGrid"),
  selectedDateTitle: $("#selectedDateTitle"),
  selectedDateNotes: $("#selectedDateNotes"),
  noteDialog: $("#noteDialog"),
  noteForm: $("#noteForm"),
  modalTitle: $("#modalTitle"),
  noteId: $("#noteId"),
  noteTitle: $("#noteTitle"),
  noteBody: $("#noteBody"),
  noteCategory: $("#noteCategory"),
  noteDate: $("#noteDate"),
  notePinned: $("#notePinned"),
  deleteNoteButton: $("#deleteNoteButton"),
  noteSheetHandle: $("#noteSheetHandle"),
  themeSetting: $("#themeSetting"),
  textSizeSetting: $("#textSizeSetting"),
  profileDialog: $("#profileDialog"),
  profileForm: $("#profileForm"),
  closeProfileDialog: $("#closeProfileDialog"),
  choosePhotoButton: $("#choosePhotoButton"),
  removePhotoButton: $("#removePhotoButton"),
  profilePhotoInput: $("#profilePhotoInput"),
  profilePreview: $("#profilePreview"),
  profileInitial: $("#profileInitial"),
  profileName: $("#profileName"),
  profileDescription: $("#profileDescription"),
  profileLogoutButton: $("#profileLogoutButton"),
  accountInfo: $("#accountInfo"),
  removePhotoDialog: $("#removePhotoDialog"),
  notificationSound: $("#notificationSound"),
  enableNotificationsButton: $("#enableNotificationsButton"),
  testNotificationButton: $("#testNotificationButton"),
  notificationStatus: $("#notificationStatus"),
  syncStatus: $("#syncStatus"),
  syncNowButton: $("#syncNowButton"),
  cancelRemovePhoto: $("#cancelRemovePhoto"),
  confirmRemovePhoto: $("#confirmRemovePhoto"),
  piscesMessages: $("#piscesMessages"),
  piscesForm: $("#piscesForm"),
  piscesInput: $("#piscesInput"),
  piscesClearButton: $("#piscesClearButton"),
  piscesQuickButtons: $$("[data-pisces-prompt]"),
  toast: $("#toast"),
};

init();

function init() {
  bindEvents();
  applySettings();
  applyAuthState();
  startRealtimeClock();
  renderAll();
  registerServiceWorker();
  startInpageLoading();
  bindZoomPrevention();
  updateSyncStatus();
  initPisces();
  hydrateFromCloudAfterBoot();
  initReminderSystem();
  applyLaunchShortcut();
}

function applyLaunchShortcut() {
  const shortcut = new URLSearchParams(window.location.search).get("shortcut");
  if (!shortcut) return;
  if (shortcut === "daftar-catatan") setPage("notes");
  if (shortcut === "kalender") setPage("calendar");
  if (shortcut === "pisces") setPage("pisces");
  if (shortcut === "tambah-catatan") {
    setPage("notes");
    setTimeout(() => openNoteModal(), 250);
  }
}

function bindEvents() {
  els.loginForm.addEventListener("submit", handleLogin);

  $$(".nav-item").forEach(button => {
    button.addEventListener("click", () => setPage(button.dataset.target));
  });

  $$("[data-go]").forEach(button => {
    button.addEventListener("click", () => setPage(button.dataset.go));
  });

  els.piscesForm?.addEventListener("submit", handlePiscesSubmit);
  els.piscesClearButton?.addEventListener("click", resetPiscesChat);
  els.piscesQuickButtons?.forEach(button => {
    button.addEventListener("click", () => {
      if (!els.piscesInput) return;
      els.piscesInput.value = button.dataset.piscesPrompt || "";
      handlePiscesSubmit(new Event("submit"));
    });
  });

  $$(".chip:not(.notes-chip)").forEach(chip => {
    chip.addEventListener("click", () => {
      activeHomeFilter = chip.dataset.filter;
      $$(".chip:not(.notes-chip)").forEach(c => c.classList.toggle("active", c === chip));
      renderHome();
    });
  });

  $$(".notes-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      activeNotesFilter = chip.dataset.filter;
      $$(".notes-chip").forEach(c => c.classList.toggle("active", c === chip));
      renderNotesList();
    });
  });

  els.searchInput.addEventListener("input", () => {
    updateSearchBoxState();
    renderHome();
  });
  els.notesSearchInput.addEventListener("input", renderNotesList);
  els.clearSearch.addEventListener("click", () => {
    els.searchInput.value = "";
    updateSearchBoxState();
    renderHome();
  });

  $("#openNoteModal").addEventListener("click", () => openNoteModal());
  $("#closeModal").addEventListener("click", () => closeNoteModal());
  els.noteDialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeNoteModal();
  });
  bindNoteSheetDrag();
  els.noteForm.addEventListener("submit", saveNoteFromForm);
  els.deleteNoteButton.addEventListener("click", deleteCurrentNote);

  $("#sortButton").addEventListener("click", () => {
    sortNewest = !sortNewest;
    renderNotesList();
    showToast(sortNewest ? "Diurutkan dari terbaru" : "Diurutkan dari terlama");
  });

  $("#prevMonth").addEventListener("click", () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
    renderCalendar();
  });
  $("#nextMonth").addEventListener("click", () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
    renderCalendar();
  });
  $("#goTodayButton").addEventListener("click", () => {
    calendarDate = new Date();
    selectedDate = todayISO();
    renderCalendar();
    renderSelectedDateNotes();
  });

  els.themeSetting.addEventListener("change", () => {
    settings.theme = els.themeSetting.value;
    saveSettings();
    applySettings();
    showToast(settings.theme === "dark" ? "Mode gelap aktif" : "Mode terang aktif");
  });

  els.textSizeSetting.addEventListener("change", () => {
    settings.textSize = els.textSizeSetting.value;
    saveSettings();
    applySettings();
    showToast(settings.textSize === "large" ? "Ukuran teks besar aktif" : "Ukuran teks normal aktif");
  });

  els.avatarButton.addEventListener("click", openProfileDialog);
  els.closeProfileDialog.addEventListener("click", closeProfileDialog);
  els.choosePhotoButton.addEventListener("click", () => els.profilePhotoInput.click());
  els.removePhotoButton.addEventListener("click", openRemovePhotoDialog);
  els.cancelRemovePhoto.addEventListener("click", closeRemovePhotoDialog);
  els.confirmRemovePhoto.addEventListener("click", confirmRemoveProfilePhoto);
  els.profilePhotoInput.addEventListener("change", handleProfilePhotoChange);
  els.profileName.addEventListener("input", () => setProfilePreview(pendingProfilePhoto, els.profileName.value || currentUser?.name || "User"));
  els.profileForm.addEventListener("submit", saveProfileFromForm);
  els.profileLogoutButton.addEventListener("click", logoutCurrentUser);

  els.enableNotificationsButton?.addEventListener("click", requestNotificationPermission);
  els.testNotificationButton?.addEventListener("click", testNotapadNotification);
  els.syncNowButton?.addEventListener("click", () => manualCloudSync());
  document.addEventListener("visibilitychange", () => {
    updateNotificationStatus();
    checkDueReminders();
  });
  window.addEventListener("focus", () => {
    mergeDismissedRemindersFromStore().then(() => checkDueReminders());
  });
  document.addEventListener("click", event => {
    const reminderButton = event.target.closest("[data-dismiss-reminder]");
    if (!reminderButton) return;
    event.preventDefault();
    event.stopPropagation();
    dismissReminder(reminderButton.dataset.dismissReminder);
  });
}


function initPisces() {
  createPiscesBot();
  updatePiscesVersionChip();
  piscesChatHistory = loadPiscesChatHistory();
  if (!piscesChatHistory.length) {
    piscesChatHistory = [getPiscesWelcomeMessage()];
    savePiscesChatHistory();
  }
  renderPiscesChat();
}

function updatePiscesVersionChip() {
  const chip = document.getElementById("piscesVersionChip");
  if (chip) {
    chip.textContent = `v${getPiscesVersion()}`;
  }
}

function getPiscesVersion() {
  const v = typeof piscesBot?.getVersion === "function" ? piscesBot.getVersion() : "4.0.0";
  return v;
}

function getPiscesWelcomeMessage() {
  const ver = getPiscesVersion();
  return {
    role: "ai",
    text: `Halo! 👋 Aku Pisces v${ver}, asisten AI offline pintar di NOTAPAD. Aku bisa bantu:\n📝 Bikin & kelola catatan\n🗓️ Cek tanggal, hari, dan waktu\n💬 Ngobrol santai & dengerin curhat\n💪 Kasi semangat & motivasi\n📋 Tips produktif & manajemen waktu\n🔍 Cari catatan & fitur NOTAPAD\n🧠 Paham bahasa gaul, singkatan, dan typo\n\nAda yang bisa aku bantu hari ini? 😊`,
    time: new Date().toISOString()
  };
}

function getPiscesFeatures() {
  const ver = getPiscesVersion();
  return [
    { name: "Catatan offline", description: "Membuat, mengedit, mencari, dan menyimpan catatan di perangkat.", aliases: ["notes", "catatan", "buat catatan", "simpan catatan", "tambah catatan", "add note"] },
    { name: "Pin catatan", description: "Menyematkan catatan penting agar tampil di bagian atas.", aliases: ["pin", "dipin", "sematkan", "prioritas", "semat"] },
    { name: "Kalender", description: "Melihat catatan berdasarkan tanggal dan kalender interaktif.", aliases: ["tanggal", "hari", "jadwal", "kalender", "calendar"] },
    { name: "Profil", description: "Mengganti nama, deskripsi, dan foto profil JPG, JPEG, atau PNG.", aliases: ["foto profil", "profile", "avatar", "akun"] },
    { name: "Pengingat", description: "Memberi peringatan untuk catatan pada hari yang ditentukan selama aplikasi/PWA mendukung notifikasi.", aliases: ["reminder", "notifikasi", "alarm", "peringatan", "pengingat"] },
    { name: "Pisces AI", description: `Asisten offline v${ver} untuk chatting, membantu penggunaan NOTAPAD, mengecek tanggal/waktu, memberi semangat, motivasi, dan membuat catatan.`, aliases: ["ai", "pisces", "asisten", "chat", "ngobrol", "teman"] },
    { name: "Mode gelap/terang", description: "Mengubah tema tampilan antara mode terang dan gelap.", aliases: ["tema", "theme", "dark mode", "gelap", "terang", "light mode"] },
    { name: "Ukuran teks", description: "Memperbesar atau memperkecil ukuran teks di aplikasi.", aliases: ["ukuran teks", "font", "text size", "besar", "kecil"] },
    { name: "Kategori catatan", description: "Mengelompokkan catatan ke dalam Tugas, Ide, Penting, atau Arsip.", aliases: ["kategori", "category", "tag", "label", "filter"] },
    { name: "Sinkron cloud", description: "Menyinkronkan catatan antar perangkat dengan Firebase.", aliases: ["sinkron", "sync", "cloud", "backup", "cadangan"] },
    { name: "Cari catatan", description: "Mencari catatan berdasarkan judul, isi, atau kategori.", aliases: ["cari", "search", "temukan", "find", "filter"] }
  ];
}

function getPiscesNotesContext() {
  return notes.map(note => ({
    id: note.id,
    title: note.title,
    description: note.body || note.description || "",
    body: note.body || note.description || "",
    category: note.category,
    date: note.date,
    emoji: note.emoji || "",
    pinned: Boolean(note.pinned),
    createdAt: note.createdAt,
    updatedAt: note.updatedAt
  }));
}

function createPiscesBot() {
  const Engine = window.PiscesAI;
  if (!Engine) {
    piscesBot = null;
    return;
  }

  const config = {
    appName: "NOTAPAD",
    defaultLanguage: "id",
    askBeforeDelete: true,
    createNoteWithoutDate: false,
    defaultCategory: "Ide",
    features: getPiscesFeatures(),
    initialNotes: getPiscesNotesContext(),
    unavailableFeatureReplyTemplate: "Sayangnya fitur tersebut belum tersedia di NOTAPAD. Namun idenya bagus dan bisa dijadikan pengembangan berikutnya.",
    debug: false
  };

  try {
    piscesBot = typeof Engine.create === "function" ? Engine.create(config) : new Engine(config);
  } catch (error) {
    console.error("Pisces gagal dibuat:", error);
    piscesBot = null;
  }

  if (piscesBot && typeof piscesBot.getVersion === "function") {
    localStorage.setItem(PISCES_VERSION_KEY, piscesBot.getVersion());
  }
}

function handlePiscesSubmit(event) {
  event.preventDefault();
  if (!currentUser) {
    showToast("Login dulu untuk memakai Pisces");
    return;
  }
  const input = els.piscesInput;
  const text = (input?.value || "").trim();
  if (!text) return;

  const lowerText = text.toLowerCase().trim();
  const pending = piscesBot?.memory?.pendingAction;
  if ((lowerText === "ya" || lowerText === "iya" || lowerText === "y" || lowerText === "yes" || lowerText === "ok" || lowerText === "oke" || lowerText === "siap" || lowerText === "gas" || lowerText === "lanjut" || lowerText === "lanjutkan" || lowerText === "bikin" || lowerText === "buat" || lowerText === "coba" || lowerText === "hapus" || lowerText === "delete") && pending?.needsConfirmation) {
    addPiscesMessage("user", text);
    input.value = "";
    showPiscesTyping(true);
    setTimeout(() => {
      showPiscesTyping(false);
      if (pending.intent === "delete_note") {
        confirmPiscesDelete(true);
      } else if (pending.intent === "create_note") {
        confirmPiscesCreate(true);
      } else {
        confirmPiscesGeneric(true, pending);
      }
      renderPiscesSuggestions([]);
    }, 500);
    return;
  }
  if (lowerText === "tidak" || lowerText === "nggak" || lowerText === "no" || lowerText === "jangan" || lowerText === "batalkan" || lowerText === "batal" || lowerText === "cancel" || lowerText === "ga jadi" || lowerText === "ngga jadi" || lowerText === "ndak jadi" || lowerText === "skip" || lowerText === "dont" || lowerText === "dont do it" || lowerText === "nope" || lowerText === "nggak jadi" || lowerText === "ngga usah" || lowerText === "tak" || lowerText === "jgn") {
    if (pending?.needsConfirmation) {
      addPiscesMessage("user", text);
      input.value = "";
      addPiscesMessage("ai", "Oke, diurungkan. Ada lagi yang bisa aku bantu?");
      piscesBot.memory.pendingAction = null;
      renderPiscesSuggestions(["Buat catatan", "Cek tanggal", "Fitur NOTAPAD"]);
      return;
    }
  }

  addPiscesMessage("user", text);
  input.value = "";
  showPiscesTyping(true);

  if (!piscesBot) createPiscesBot();
  if (!piscesBot) {
    showPiscesTyping(false);
    addPiscesMessage("ai", "Maaf, otak Pisces belum terbaca. Pastikan file pisces-ai.js ikut terupload ke root project.");
    return;
  }

  try {
    if (typeof piscesBot.setNotes === "function") piscesBot.setNotes(getPiscesNotesContext());
    if (typeof piscesBot.setAppFeatures === "function") piscesBot.setAppFeatures(getPiscesFeatures());

    const result = typeof piscesBot.process === "function"
      ? piscesBot.process(text, {
          notes: getPiscesNotesContext(),
          language: "id",
          userName: currentUser?.name || "",
          now: new Date()
        })
      : piscesBot.respond(text, {
          notes: getPiscesNotesContext(),
          language: "id",
          userName: currentUser?.name || "",
          now: new Date()
        });

    const delay = Math.min(400 + Math.random() * 500, 900);
    setTimeout(() => {
      showPiscesTyping(false);
      const createdNotes = applyPiscesActions(result, text);
      let reply = result?.reply || "Aku mengerti. Coba jelaskan lagi dengan kalimat yang lebih spesifik ya.";
      if (createdNotes.length) {
        const last = createdNotes[createdNotes.length - 1];
        reply += `\n\n✅ Sudah aku simpan ke NOTAPAD.\nJudul: ${last.title}\nKategori: ${last.category}\nTanggal: ${formatPiscesDateDisplay(last.date)}`;
      }
      addPiscesMessage("ai", reply);

      const suggestions = Array.isArray(result?.suggestions) ? result.suggestions.slice(0, 4) : [];
      renderPiscesSuggestions(suggestions);
    }, delay);
  } catch (error) {
    console.error(error);
    showPiscesTyping(false);
    addPiscesMessage("ai", "Maaf, Pisces mengalami kendala membaca perintah itu. Coba tulis ulang dengan format lebih sederhana.");
  }
}

function showPiscesTyping(typing) {
  let typingEl = document.getElementById("piscesTyping");
  if (!typingEl) {
    typingEl = document.createElement("div");
    typingEl.className = "pisces-typing";
    typingEl.id = "piscesTyping";
    typingEl.innerHTML = "<span></span><span></span><span></span>";
  }
  if (typing) {
    if (!typingEl.parentNode && els.piscesMessages) {
      els.piscesMessages.appendChild(typingEl);
    }
    typingEl.classList.add("visible");
    if (els.piscesMessages) els.piscesMessages.scrollTop = els.piscesMessages.scrollHeight;
  } else {
    typingEl.classList.remove("visible");
    if (typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
  }
}

function renderPiscesSuggestions(suggestions) {
  const container = document.getElementById("piscesSuggestions");
  if (!container) return;
  if (!suggestions.length) {
    container.innerHTML = "";
    container.classList.remove("visible");
    return;
  }
  container.innerHTML = suggestions.map(s => `<button type="button" class="pisces-suggestion-chip" data-text="${escapeHTML(s)}">${escapeHTML(s)}</button>`).join("");
  container.classList.add("visible");
  container.querySelectorAll(".pisces-suggestion-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!els.piscesInput) return;
      els.piscesInput.value = btn.dataset.text;
      container.innerHTML = "";
      container.classList.remove("visible");
      handlePiscesSubmit(new Event("submit"));
    });
  });
}

function applyPiscesActions(result, rawText = "") {
  const created = [];

  if (result?.type === "note_created" && result.note) {
    created.push(createNoteFromPisces(result.note, rawText));
  }

  const actions = Array.isArray(result?.actions) ? result.actions : [];
  actions.forEach(action => {
    if (action?.type === "create_note" && action.payload) {
      created.push(createNoteFromPisces(action.payload, rawText));
    }
  });

  if (result?.needsConfirmation && result?.entities?.deleteQuery) {
    const q = result.entities.deleteQuery;
    const matches = result.entities.matches || [];
    if (matches.length === 1 && currentUser) {
      setTimeout(() => {
        const n = matches[0];
        addPiscesMessage("ai", `Ketik "ya" untuk menghapus "${n.title}" atau "tidak" untuk membatalkan.`);
      }, 300);
    }
  }

  return created;
}

function confirmPiscesDelete(confirmed) {
  if (!confirmed || !piscesBot) return;
  try {
    const lastResult = piscesBot.memory?.pendingAction;
    if (!lastResult) {
      addPiscesMessage("ai", "Tidak ada permintaan hapus yang tertunda.");
      return;
    }
    const result = piscesBot.respond("ya, hapus", {
      notes: getPiscesNotesContext(),
      language: "id",
      userName: currentUser?.name || "",
      confirmed: true
    });
    applyPiscesActions(result, "ya, hapus");
    if (result?.reply) {
      addPiscesMessage("ai", result.reply);
    }
  } catch (error) {
    console.error("Konfirmasi hapus gagal:", error);
  }
}

function confirmPiscesCreate(confirmed) {
  if (!confirmed || !piscesBot) return;
  try {
    const lastResult = piscesBot.memory?.pendingAction;
    if (!lastResult) {
      addPiscesMessage("ai", "Tidak ada permintaan buat catatan yang tertunda.");
      return;
    }
    const draftText = lastResult.entities?.draftNote?.title || "catatan baru";
    const result = piscesBot.respond("ya, buat catatan " + draftText, {
      notes: getPiscesNotesContext(),
      language: "id",
      userName: currentUser?.name || "",
      confirmed: true
    });
    const created = applyPiscesActions(result, "ya buat catatan");
    if (result?.reply) {
      addPiscesMessage("ai", result.reply);
    }
    if (created?.length) {
      const last = created[created.length - 1];
      addPiscesMessage("ai", "✅ Sudah aku simpan ke NOTAPAD.\nJudul: " + last.title + "\nKategori: " + last.category + "\nTanggal: " + formatPiscesDateDisplay(last.date));
    }
    if (piscesBot?.memory) piscesBot.memory.pendingAction = null;
  } catch (error) {
    console.error("Konfirmasi buat catatan gagal:", error);
  }
}

function confirmPiscesGeneric(confirmed, pending) {
  if (!confirmed || !piscesBot || !pending) return;
  try {
    const result = piscesBot.respond("ya lanjutkan", {
      notes: getPiscesNotesContext(),
      language: "id",
      userName: currentUser?.name || "",
      confirmed: true
    });
    applyPiscesActions(result, "ya lanjutkan");
    if (result?.reply) {
      addPiscesMessage("ai", result.reply);
    }
    if (piscesBot?.memory) piscesBot.memory.pendingAction = null;
  } catch (error) {
    console.error("Konfirmasi gagal:", error);
  }
}

function createNoteFromPisces(aiNote, rawText = "") {
  const mappedCategory = mapPiscesCategory(aiNote.category, aiNote.title, rawText);
  const now = new Date().toISOString();
  const note = {
    id: makeId("note"),
    title: String(aiNote.title || "Catatan dari Pisces").slice(0, 58),
    body: String(aiNote.description || aiNote.body || rawText || "Catatan dibuat oleh Pisces.").slice(0, 320),
    category: mappedCategory,
    date: normalizePiscesDate(aiNote.date),
    emoji: aiNote.emoji || "",
    pinned: /pin|semat|penting|prioritas/i.test(`${aiNote.category || ""} ${aiNote.title || ""} ${rawText}`),
    reminderDismissedOn: "",
    createdAt: now,
    updatedAt: now,
    source: "pisces-v3"
  };
  notes.unshift(note);
  saveNotes();
  renderAll();
  checkDueReminders();
  notifyNotapad("Pisces membuat catatan", `Catatan "${note.title}" berhasil dibuat.`);
  return note;
}

function normalizePiscesDate(dateText) {
  const raw = String(dateText || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const slash = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (slash) {
    const [, dd, mm, yyyy] = slash;
    return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  }
  return todayISO();
}

function mapPiscesCategory(category = "", title = "", rawText = "") {
  const text = `${category} ${title} ${rawText}`.toLowerCase();
  if (/arsip|archive/.test(text)) return "Arsip";
  if (/tugas|study|belajar|kuliah|sekolah|rapat|meeting|ujian|pbo|assignment|deadline/.test(text)) return "Tugas";
  if (/penting|urgent|due|bayar|uang|tagihan|dokter|health|birthday|ulang tahun|prioritas/.test(text)) return "Penting";
  return "Ide";
}

function addPiscesMessage(role, text) {
  piscesChatHistory.push({ role, text, time: new Date().toISOString() });
  if (piscesChatHistory.length > 80) piscesChatHistory = piscesChatHistory.slice(-80);
  savePiscesChatHistory();
  renderPiscesChat();
}

function renderPiscesChat() {
  if (!els.piscesMessages) return;
  const history = piscesChatHistory.length ? piscesChatHistory : [getPiscesWelcomeMessage()];
  const wasTyping = document.getElementById("piscesTyping");

  els.piscesMessages.innerHTML = history.map(message => {
    const role = message.role === "user" ? "user" : "ai";
    const time = formatPiscesMessageTime(message.time);
    return `
      <div class="pisces-message from-${role}">
        ${role === "ai" ? `<img src="/assets/pisces-icon-192.png" alt="" />` : ""}
        <div class="pisces-bubble">
          <p>${escapeHTML(message.text).replace(/\n/g, "<br>")}</p>
          <time>${time}</time>
        </div>
      </div>
    `;
  }).join("");

  if (wasTyping && wasTyping.classList.contains("visible")) {
    els.piscesMessages.appendChild(wasTyping);
  }

  els.piscesMessages.scrollTop = els.piscesMessages.scrollHeight;
}

function formatPiscesMessageTime(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "Baru saja";
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(/\./g, ":");
}

function formatPiscesDateDisplay(dateISO) {
  const date = parseISODate(dateISO || todayISO());
  return Number.isNaN(date.getTime()) ? String(dateISO || todayISO()) : formatLongDate(date);
}

function resetPiscesChat() {
  if (!currentUser) return;
  piscesChatHistory = [getPiscesWelcomeMessage()];
  savePiscesChatHistory();
  renderPiscesChat();
  showToast("Obrolan Pisces dibersihkan");
}

function loadPiscesChatHistory() {
  if (!currentUser) return [];
  const data = parseJSON(localStorage.getItem(PISCES_CHAT_KEY_PREFIX + currentUser.id));
  return Array.isArray(data) ? data.filter(item => item && typeof item.text === "string" && (item.role === "user" || item.role === "ai")) : [];
}

function savePiscesChatHistory() {
  if (!currentUser) return;
  localStorage.setItem(PISCES_CHAT_KEY_PREFIX + currentUser.id, JSON.stringify(piscesChatHistory));
}

function startInpageLoading() {
  // Loading in-page sebelum login/halaman utama muncul.
  window.setTimeout(() => {
    splashDone = true;
    els.appScreen.classList.remove("is-loading");
    if (!currentUser) window.setTimeout(() => els.loginName.focus(), 120);
  }, 2200);
}

function applyAuthState() {
  const loggedIn = Boolean(currentUser);
  els.appScreen.classList.toggle("is-locked", !loggedIn);

  if (!loggedIn) {
    notes = [];
    piscesChatHistory = [];
    els.loginName.value = localStorage.getItem(LAST_LOGIN_NAME_KEY) || "";
    els.loginPin.value = "";
    els.loginError.textContent = "";
    if (splashDone) setTimeout(() => els.loginName.focus(), 120);
  } else {
    localStorage.setItem(LAST_LOGIN_NAME_KEY, currentUser.name);
    notes = [...(currentUser.notes || [])];
    piscesChatHistory = loadPiscesChatHistory();
  }

  updateProfileUI();
  renderAll();
}

async function handleLogin(event) {
  event.preventDefault();
  const name = els.loginName.value.trim();
  const pin = els.loginPin.value.trim();

  if (!name) {
    els.loginError.textContent = "Nama pengguna wajib diisi.";
    els.loginName.focus();
    return;
  }

  if (pin.length < 4) {
    els.loginError.textContent = "PIN minimal 4 angka.";
    els.loginPin.focus();
    return;
  }

  els.loginError.textContent = "";
  els.loginForm.classList.add("is-busy");

  let user = await loadCloudUserIfAvailable(name);
  if (user) {
    user = normalizeUser(user);
    db.users[user.id] = user;
    saveDatabase();
  } else {
    user = findUserByName(name);
  }

  els.loginForm.classList.remove("is-busy");

  if (user && user.pin !== pin) {
    els.loginError.textContent = "PIN salah untuk akun tersebut.";
    els.loginPin.focus();
    return;
  }

  if (!user) {
    user = createUser(name, pin);
    db.users[user.id] = user;
    saveDatabase();
    saveCloudUserIfAvailable(user);
  }

  // Saat pindah/login akun, pastikan alarm akun sebelumnya tidak ikut terbawa.
  await stopReminderSessionForCurrentUser({ dismissDue: false, closeNotifications: true });

  currentUser = user;
  notes = [...(user.notes || [])];
  resetReminderRuntimeState();
  localStorage.setItem(AUTH_KEY, JSON.stringify({ loggedIn: true, userId: user.id, loggedAt: new Date().toISOString() }));
  localStorage.setItem(LAST_LOGIN_NAME_KEY, user.name);
  els.loginPin.value = "";
  applyAuthState();
  await mergeDismissedRemindersFromStore();
  checkDueReminders();
  showToast(`Selamat datang, ${user.name}`);
}

async function logoutCurrentUser() {
  const lastName = currentUser?.name || "";

  // Logout = putus sesi akun. Semua pop-up/notifikasi/suara dari akun ini wajib berhenti
  // supaya tidak bocor ke layar login atau akun lain.
  await stopReminderSessionForCurrentUser({ dismissDue: true, closeNotifications: true });

  if (currentUser) syncCurrentUserNotes();
  localStorage.removeItem(AUTH_KEY);
  if (lastName) localStorage.setItem(LAST_LOGIN_NAME_KEY, lastName);
  currentUser = null;
  notes = [];
  closeProfileDialog();
  closeNoteModal();
  resetReminderRuntimeState();
  setPage("home");
  applyAuthState();
  showToast("Berhasil logout");
}

function createUser(name, pin) {
  const firstAccount = Object.keys(db.users).length === 0;
  return {
    id: makeId("user"),
    name,
    normalizedName: normalizeName(name),
    pin,
    description: "",
    photo: "",
    notes: firstAccount ? createStarterNotes() : [],
    syncProvider: getCloudLabel(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function findUserByName(name) {
  const normalized = normalizeName(name);
  return Object.values(db.users || {}).find(user => (user.normalizedName || normalizeName(user.name)) === normalized) || null;
}

function getCurrentUserFromSession() {
  const session = parseJSON(localStorage.getItem(AUTH_KEY));
  if (session?.loggedIn && session.userId && db.users?.[session.userId]) return db.users[session.userId];
  return null;
}

function loadDatabase() {
  const stored = parseJSON(localStorage.getItem(DB_KEY));
  if (stored && stored.users && typeof stored.users === "object") {
    Object.keys(stored.users).forEach(id => { stored.users[id] = normalizeUser(stored.users[id]); });
    return stored;
  }

  const migrated = migrateLegacyData();
  localStorage.setItem(DB_KEY, JSON.stringify(migrated));
  return migrated;
}

function migrateLegacyData() {
  const legacyUser = parseJSON(localStorage.getItem(LEGACY_USER_KEY));
  const legacySettings = parseJSON(localStorage.getItem(LEGACY_SETTINGS_KEY));
  const legacyLogin = parseJSON(localStorage.getItem(LEGACY_LOGIN_KEY));
  const legacyNotes = parseJSON(localStorage.getItem(LEGACY_NOTES_KEY));
  const hasLegacyUser = legacyUser?.name || legacySettings?.name || legacyLogin?.name;

  if (!hasLegacyUser) return { users: {} };

  const id = makeId("user");
  const name = legacyUser?.name || legacySettings?.name || legacyLogin?.name || "Wawan";
  const user = {
    id,
    name,
    normalizedName: normalizeName(name),
    pin: legacyUser?.pin || "1234",
    description: legacyUser?.description || "",
    photo: legacyUser?.photo || "",
    notes: normalizeNotes(Array.isArray(legacyNotes) ? legacyNotes : createStarterNotes()),
    createdAt: legacyUser?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (legacyLogin?.loggedIn) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ loggedIn: true, userId: id, loggedAt: new Date().toISOString() }));
  }

  return { users: { [id]: user } };
}

function saveDatabase() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function syncCurrentUserNotes() {
  if (!currentUser) return;
  notes = normalizeNotes(notes);
  currentUser.notes = [...notes];
  currentUser.updatedAt = new Date().toISOString();
  db.users[currentUser.id] = currentUser;
  saveDatabase();
  saveCloudUserIfAvailable(currentUser);
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function loadSettings() {
  const stored = parseJSON(localStorage.getItem(SETTINGS_KEY));
  if (stored) return {
    theme: stored.theme || "light",
    textSize: stored.textSize || "normal",
    notificationsEnabled: Boolean(stored.notificationsEnabled),
  };

  const legacy = parseJSON(localStorage.getItem(LEGACY_SETTINGS_KEY));
  return {
    theme: legacy?.theme || "light",
    textSize: legacy?.textSize || "normal",
    notificationsEnabled: false,
  };
}

function setPage(page) {
  currentPage = page;
  if (els.appScreen) els.appScreen.dataset.currentPage = page;
  $$(".page").forEach(section => {
    const active = section.dataset.page === page;
    section.classList.toggle("active", active);
    if (active) section.scrollTo({ top: 0, behavior: "smooth" });
  });
  $$(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.target === page));
  if (page === "pisces") setTimeout(() => els.piscesInput?.focus(), 120);
  renderAll();
}

function renderAll() {
  renderHome();
  renderNotesList();
  renderCalendar();
  renderSelectedDateNotes();
  renderPiscesChat();
}

function renderHome() {
  const filtered = filterNotes(notes, activeHomeFilter, els.searchInput.value).slice(0, 3);
  if (!filtered.length) {
    els.featuredNote.innerHTML = emptyHTML("Belum ada catatan yang cocok. Tekan tombol + untuk membuat catatan akun ini.");
    els.homeNoteGrid.innerHTML = "";
    return;
  }
  els.featuredNote.innerHTML = noteHTML(filtered[0], true);
  els.featuredNote.onclick = () => openNoteModal(filtered[0]);
  els.homeNoteGrid.innerHTML = filtered.slice(1, 3).map(note => noteHTML(note)).join("");
  $$("[data-note-card]", els.homeNoteGrid).forEach(card => {
    const note = notes.find(item => item.id === card.dataset.noteCard);
    card.addEventListener("click", () => openNoteModal(note));
  });
}

function renderNotesList() {
  const query = els.notesSearchInput.value;
  const filtered = filterNotes(notes, activeNotesFilter, query, sortNewest);
  els.notesList.innerHTML = filtered.length
    ? filtered.map(note => noteHTML(note, false, true)).join("")
    : emptyHTML("Belum ada catatan pada akun ini. Tekan tombol + untuk menambahkan catatan baru.");

  $$("[data-edit-note]", els.notesList).forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      const note = notes.find(item => item.id === button.dataset.editNote);
      openNoteModal(note);
    });
  });

  $$("[data-pin-note]", els.notesList).forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      toggleNotePin(button.dataset.pinNote);
    });
  });

  $$("[data-note-card]", els.notesList).forEach(card => {
    const note = notes.find(item => item.id === card.dataset.noteCard);
    card.addEventListener("click", () => openNoteModal(note));
  });
}

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  els.monthLabel.textContent = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(calendarDate);

  const firstDay = new Date(year, month, 1);
  const startDate = new Date(year, month, 1 - firstDay.getDay());
  const cells = [];
  const today = todayISO();
  const noteDates = new Set(notes.map(note => note.date));

  for (let i = 0; i < 42; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    const iso = toISODate(date);
    const isCurrentMonth = date.getMonth() === month;
    cells.push(`
      <button type="button" class="day-cell ${isCurrentMonth ? "" : "is-other"} ${iso === today ? "is-today" : ""} ${iso === selectedDate ? "is-selected" : ""} ${noteDates.has(iso) ? "has-note" : ""}" data-date="${iso}">
        ${date.getDate()}
      </button>
    `);
  }
  els.calendarGrid.innerHTML = cells.join("");
  $$(".day-cell", els.calendarGrid).forEach(cell => {
    cell.addEventListener("click", () => {
      selectedDate = cell.dataset.date;
      const [y, m] = selectedDate.split("-").map(Number);
      calendarDate = new Date(y, m - 1, 1);
      renderCalendar();
      renderSelectedDateNotes();
    });
  });
}

function renderSelectedDateNotes() {
  const date = parseISODate(selectedDate);
  els.selectedDateTitle.textContent = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);

  const dateNotes = notes
    .filter(note => note.date === selectedDate)
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff) return pinDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  els.selectedDateNotes.innerHTML = dateNotes.length
    ? dateNotes.map(note => noteHTML(note, false, true)).join("")
    : emptyHTML("Tidak ada catatan pada tanggal ini untuk akun ini.");

  $$("[data-edit-note]", els.selectedDateNotes).forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      const note = notes.find(item => item.id === button.dataset.editNote);
      openNoteModal(note);
    });
  });
  $$("[data-pin-note]", els.selectedDateNotes).forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      toggleNotePin(button.dataset.pinNote);
    });
  });
  $$("[data-note-card]", els.selectedDateNotes).forEach(card => {
    const note = notes.find(item => item.id === card.dataset.noteCard);
    card.addEventListener("click", () => openNoteModal(note));
  });
}

function noteHTML(note, featured = false, withActions = false) {
  const cleanTitle = escapeHTML(note.title);
  const cleanBody = escapeHTML(note.body);
  const tag = escapeHTML(note.category);
  const date = parseISODate(note.date);
  const relativeDate = relativeDateText(date);
  const time = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(new Date(note.createdAt));
  const tagStyle = `style="color:${categoryColors[note.category] || "#5865ff"}"`;
  const shell = featured ? "" : "note-card";
  const dueToday = isReminderDue(note);
  const pinBadge = note.pinned ? `<span class="pin-badge" title="Catatan dipin">📌 Dipin</span>` : "";
  const reminderBadge = dueToday ? `<span class="reminder-badge" title="Pengingat hari ini">⏰ Hari ini</span>` : "";
  const reminderHTML = dueToday ? `
      <div class="reminder-action">
        <span>Pengingat aktif untuk hari ini</span>
        <button class="reminder-ok-button" type="button" data-dismiss-reminder="${note.id}">OK</button>
      </div>` : "";
  const actionHTML = withActions ? `
      <div class="note-meta-row action-row">
        <span class="note-time">${formatLongDate(date)}</span>
        <div class="note-list-actions">
          <button class="mini-button pin-mini ${note.pinned ? "is-pinned" : ""}" type="button" data-pin-note="${note.id}">${note.pinned ? "Lepas Pin" : "Pin"}</button>
          <button class="mini-button" type="button" data-edit-note="${note.id}">Edit</button>
        </div>
      </div>` : "";

  return `
    <article class="${shell} ${note.pinned ? "is-pinned" : ""} ${dueToday ? "is-reminder-due" : ""}" data-note-card="${note.id}">
      <div class="note-header-line">
        <strong class="note-title">${cleanTitle}</strong>
        <span class="note-badge-stack">${pinBadge}${reminderBadge}</span>
      </div>
      <p class="note-body">${cleanBody}</p>
      <div class="note-meta-row">
        <span class="note-time">${relativeDate} · ${time}</span>
        <span class="note-tag" ${tagStyle}>${tag}</span>
      </div>
      ${reminderHTML}
      ${actionHTML}
    </article>
  `;
}

function emptyHTML(text) {
  return `<div class="empty-state">${escapeHTML(text)}</div>`;
}

function filterNotes(list, category = "Semua", query = "", newest = true) {
  const q = query.trim().toLowerCase();
  return [...list]
    .filter(note => category === "Semua" || note.category === category)
    .filter(note => !q || `${note.title} ${note.body} ${note.category}`.toLowerCase().includes(q))
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff) return pinDiff;
      return newest ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt);
    });
}

function openNoteModal(note = null) {
  if (!currentUser) return;
  const now = new Date();
  els.noteForm.reset();
  els.noteDate.value = selectedDate || todayISO();
  els.deleteNoteButton.classList.remove("show");

  if (note) {
    els.modalTitle.textContent = "Edit Catatan";
    els.noteId.value = note.id;
    els.noteTitle.value = note.title;
    els.noteBody.value = note.body;
    els.noteCategory.value = note.category;
    els.noteDate.value = note.date;
    els.notePinned.checked = Boolean(note.pinned);
    els.deleteNoteButton.classList.add("show");
  } else {
    els.modalTitle.textContent = "Tambah Catatan";
    els.noteId.value = "";
    els.notePinned.checked = false;
    els.noteDate.value = currentPage === "calendar" ? selectedDate : toISODate(now);
  }
  els.noteDialog.classList.remove("closing");
  els.noteForm.classList.remove("dragging");
  els.noteForm.style.transform = "";
  els.noteDialog.showModal();
  setTimeout(() => els.noteTitle.focus(), 120);
}

function closeNoteModal() {
  if (!els.noteDialog.open || els.noteDialog.classList.contains("closing")) return;
  els.noteForm.classList.remove("dragging");
  els.noteForm.style.transform = "";
  els.noteDialog.classList.add("closing");
  window.setTimeout(() => {
    els.noteDialog.classList.remove("closing");
    if (els.noteDialog.open) els.noteDialog.close();
    els.noteForm.style.transform = "";
  }, 240);
}

function saveNoteFromForm(event) {
  event.preventDefault();
  if (!currentUser) return;

  const id = els.noteId.value;
  const payload = {
    title: els.noteTitle.value.trim(),
    body: els.noteBody.value.trim(),
    category: els.noteCategory.value,
    date: els.noteDate.value,
    pinned: Boolean(els.notePinned.checked),
  };

  if (!payload.title || !payload.body || !payload.date) {
    showToast("Lengkapi judul, isi, dan tanggal catatan");
    return;
  }

  if (id) {
    const existing = notes.find(note => note.id === id);
    const reminderDismissedOn = existing?.date === payload.date ? (existing.reminderDismissedOn || "") : "";
    notes = notes.map(note => note.id === id ? { ...note, ...payload, reminderDismissedOn, updatedAt: new Date().toISOString() } : note);
    showToast("Catatan berhasil diperbarui");
  } else {
    notes.unshift({
      id: makeId("note"),
      ...payload,
      reminderDismissedOn: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    showToast("Catatan baru berhasil dibuat");
  }
  saveNotes();
  notifyNotapad("Catatan tersimpan", `Catatan "${payload.title}" berhasil disimpan di NOTAPAD.`);
  closeNoteModal();
  renderAll();
  checkDueReminders();
}

function deleteCurrentNote() {
  const id = els.noteId.value;
  if (!id || !currentUser) return;
  notes = notes.filter(note => note.id !== id);
  closeReminderNotification(id, todayISO());
  saveNotes();
  closeNoteModal();
  renderAll();
  showToast("Catatan dihapus");
  checkDueReminders();
}

function saveNotes() {
  syncCurrentUserNotes();
}

function openProfileDialog() {
  if (!currentUser) return;
  pendingProfilePhoto = currentUser.photo || "";
  els.profileName.value = currentUser.name || "";
  els.profileDescription.value = currentUser.description || "";
  setProfilePreview(pendingProfilePhoto, currentUser.name);
  updateAccountInfo();
  els.profileDialog.showModal();
  setTimeout(() => els.profileName.focus(), 80);
}

function closeProfileDialog() {
  if (els.profileDialog.open) els.profileDialog.close();
}

async function handleProfilePhotoChange(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const isAllowed = PROFILE_ALLOWED_MIME.has(file.type) || PROFILE_ALLOWED_EXT.test(file.name || "");
  if (!isAllowed) {
    showToast("Format foto harus JPG, JPEG, atau PNG");
    event.target.value = "";
    return;
  }

  try {
    pendingProfilePhoto = await compressProfilePhoto(file);
    setProfilePreview(pendingProfilePhoto, els.profileName.value || currentUser?.name || "User");
    showToast("Foto profil berhasil dipilih");
  } catch (error) {
    showToast(error?.message || "Foto gagal dibaca");
  } finally {
    event.target.value = "";
  }
}

function compressProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    const imageURL = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = PROFILE_PHOTO_SIZE;
        canvas.height = PROFILE_PHOTO_SIZE;
        const ctx = canvas.getContext("2d");
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const sx = Math.max(0, (image.naturalWidth - side) / 2);
        const sy = Math.max(0, (image.naturalHeight - side) / 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(imageURL);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      } catch {
        URL.revokeObjectURL(imageURL);
        reject(new Error("Foto gagal diproses"));
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageURL);
      reject(new Error("File gambar tidak bisa dibuka"));
    };
    image.src = imageURL;
  });
}

function openRemovePhotoDialog(event) {
  event?.stopPropagation();
  if (!pendingProfilePhoto) {
    showToast("Belum ada foto profil yang bisa dihapus");
    return;
  }
  els.removePhotoDialog.showModal();
}

function closeRemovePhotoDialog() {
  if (els.removePhotoDialog.open) els.removePhotoDialog.close();
}

function confirmRemoveProfilePhoto() {
  pendingProfilePhoto = "";
  els.profilePhotoInput.value = "";
  setProfilePreview("", els.profileName.value || currentUser?.name || "User");
  closeRemovePhotoDialog();
  showToast("Foto profil dihapus dari tampilan");
}

function saveProfileFromForm(event) {
  event.preventDefault();
  if (!currentUser) return;

  const nextName = els.profileName.value.trim();
  const description = els.profileDescription.value.trim();

  if (!nextName) {
    showToast("Nama pengguna wajib diisi");
    els.profileName.focus();
    return;
  }

  const duplicateUser = findUserByName(nextName);
  if (duplicateUser && duplicateUser.id !== currentUser.id) {
    showToast("Nama pengguna sudah dipakai akun lain");
    return;
  }

  currentUser = {
    ...currentUser,
    name: nextName,
    normalizedName: normalizeName(nextName),
    description,
    photo: pendingProfilePhoto,
    updatedAt: new Date().toISOString(),
  };
  db.users[currentUser.id] = currentUser;
  saveDatabase();
  saveCloudUserIfAvailable(currentUser);
  localStorage.setItem(LAST_LOGIN_NAME_KEY, currentUser.name);
  updateProfileUI();
  updateRealtimeClock();
  closeProfileDialog();
  showToast("Profil akun berhasil disimpan");
}

function updateProfileUI() {
  const name = currentUser?.name || "User";
  const photo = currentUser?.photo || "";
  els.avatarInitial.textContent = getInitial(name);
  els.avatarButton.classList.toggle("has-photo", Boolean(photo));

  if (photo) {
    els.avatarImage.src = photo;
    els.avatarImage.removeAttribute("hidden");
  } else {
    els.avatarImage.removeAttribute("src");
    els.avatarImage.setAttribute("hidden", "");
  }

  setProfilePreview(photo, name);
}

function setProfilePreview(photo, name) {
  const hasPhoto = Boolean(photo);
  els.profileInitial.textContent = getInitial(name);
  els.profilePreview.parentElement.classList.toggle("has-photo", hasPhoto);
  els.removePhotoButton.classList.toggle("visible", hasPhoto);
  if (photo) {
    els.profilePreview.src = photo;
    els.profilePreview.removeAttribute("hidden");
  } else {
    els.profilePreview.removeAttribute("src");
    els.profilePreview.setAttribute("hidden", "");
  }
}

function updateAccountInfo() {
  if (!currentUser) return;
  const totalNotes = currentUser.notes?.length || 0;
  const createdDate = formatLongDate(new Date(currentUser.createdAt));
  els.accountInfo.innerHTML = `
    <strong>${isCloudConfigured() ? "Database akun lokal + cloud" : "Database akun lokal"}</strong>
    <span>${escapeHTML(totalNotes)} catatan tersimpan untuk akun ini.</span>
    <span>Akun dibuat: ${escapeHTML(createdDate)}</span>
  `;
}

function startRealtimeClock() {
  updateRealtimeClock();
  setInterval(updateRealtimeClock, 1000);
}

function updateRealtimeClock() {
  const now = new Date();
  const time = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" }).format(now);
  const longDate = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(now);
  const day = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(now);
  const hour = now.getHours();
  let greet = "Selamat malam";
  if (hour >= 4 && hour < 11) greet = "Selamat pagi";
  else if (hour >= 11 && hour < 15) greet = "Selamat siang";
  else if (hour >= 15 && hour < 18) greet = "Selamat sore";

  els.liveClockText.textContent = time + ":" + String(now.getSeconds()).padStart(2, "0");
  els.liveDateText.textContent = longDate;
  els.liveDayText.textContent = day;
  els.todayLongText.textContent = `Hari ini · ${longDate}`;
  els.greetingText.textContent = `${greet}, ${currentUser?.name || "Pengguna"}`;
}

function applySettings() {
  document.body.classList.toggle("dark", settings.theme === "dark");
  document.body.classList.toggle("text-large", settings.textSize === "large");
  els.themeSetting.value = settings.theme || "light";
  els.textSizeSetting.value = settings.textSize || "normal";
  updateSearchBoxState();
  updateNotificationStatus();
  updateProfileUI();
  updateRealtimeClock();
}

function updateSearchBoxState() {
  const hasHomeQuery = Boolean(els.searchInput?.value.trim());
  els.searchInput?.closest(".search-box")?.classList.toggle("has-query", hasHomeQuery);
}

function bindNoteSheetDrag() {
  const handle = els.noteSheetHandle;
  const sheet = els.noteForm;
  if (!handle || !sheet) return;

  handle.addEventListener("pointerdown", event => {
    if (!els.noteDialog.open) return;
    sheetDragState = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      startTime: performance.now(),
    };
    handle.setPointerCapture(event.pointerId);
    sheet.classList.add("dragging");
    sheet.style.transform = "translateY(0px)";
  });

  handle.addEventListener("pointermove", event => {
    if (!sheetDragState || sheetDragState.pointerId !== event.pointerId) return;
    const deltaY = Math.max(0, event.clientY - sheetDragState.startY);
    sheetDragState.lastY = event.clientY;
    sheet.style.transform = `translateY(${deltaY}px)`;
  });

  const finishDrag = event => {
    if (!sheetDragState || sheetDragState.pointerId !== event.pointerId) return;
    const deltaY = Math.max(0, sheetDragState.lastY - sheetDragState.startY);
    const elapsed = Math.max(1, performance.now() - sheetDragState.startTime);
    const velocity = deltaY / elapsed;
    sheetDragState = null;
    sheet.classList.remove("dragging");

    if (deltaY > 95 || velocity > 0.65) {
      closeNoteModal();
      return;
    }

    sheet.style.transition = "transform .22s ease";
    sheet.style.transform = "translateY(0px)";
    window.setTimeout(() => {
      sheet.style.transition = "";
      sheet.style.transform = "";
    }, 230);
  };

  handle.addEventListener("pointerup", finishDrag);
  handle.addEventListener("pointercancel", finishDrag);
}

function updateNotificationStatus() {
  if (!els.notificationStatus) return;

  if (!("Notification" in window)) {
    els.notificationStatus.textContent = "Browser/perangkat ini belum mendukung notifikasi web.";
    if (els.enableNotificationsButton) els.enableNotificationsButton.disabled = true;
    if (els.testNotificationButton) els.testNotificationButton.disabled = true;
    return;
  }

  const permission = Notification.permission;
  if (permission === "granted" && settings.notificationsEnabled) {
    els.notificationStatus.textContent = "Notifikasi NOTAPAD aktif. Jika izin dimatikan dari pengaturan Android, notifikasi tidak akan dikirim.";
    els.enableNotificationsButton.textContent = "Notifikasi aktif";
    els.testNotificationButton.disabled = false;
  } else if (permission === "denied") {
    els.notificationStatus.textContent = "Notifikasi diblokir. Aktifkan kembali lewat pengaturan aplikasi/browser Android untuk menerima notifikasi.";
    els.enableNotificationsButton.textContent = "Izin diblokir";
    els.testNotificationButton.disabled = true;
    settings.notificationsEnabled = false;
    saveSettings();
  } else {
    els.notificationStatus.textContent = "Notifikasi belum aktif. Tekan tombol aktifkan untuk meminta izin notifikasi Android.";
    els.enableNotificationsButton.textContent = "Aktifkan notifikasi";
    els.testNotificationButton.disabled = false;
  }
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    showToast("Perangkat ini belum mendukung notifikasi");
    updateNotificationStatus();
    return;
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  settings.notificationsEnabled = permission === "granted";
  saveSettings();
  updateNotificationStatus();

  if (permission === "granted") {
    showToast("Notifikasi NOTAPAD aktif");
    notifyNotapad("NOTAPAD", "Notifikasi aplikasi berhasil diaktifkan.", true);
  } else {
    showToast("Notifikasi belum diizinkan");
  }
}

async function testNotapadNotification() {
  if (!("Notification" in window)) {
    showToast("Perangkat ini belum mendukung notifikasi");
    return;
  }

  if (Notification.permission !== "granted" || !settings.notificationsEnabled) {
    await requestNotificationPermission();
    return;
  }

  notifyNotapad("NOTAPAD", "Ini adalah contoh notifikasi dari aplikasi catatan.", true);
}

async function notifyNotapad(title, body, force = false) {
  if (!("Notification" in window)) return;
  if (!force && !settings.notificationsEnabled) return;
  if (Notification.permission !== "granted") {
    updateNotificationStatus();
    return;
  }

  playNotificationSound();

  const options = {
    body,
    icon: "/assets/icon-192.png",
    badge: "/assets/icon-192.png",
    tag: "notapad-notification",
    renotify: true,
    vibrate: [90, 45, 90],
  };

  try {
    if (navigator.serviceWorker?.ready) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    try { new Notification(title, options); } catch {}
  }
}

function playNotificationSound() {
  const audio = els.notificationSound;
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {
    // Browser dapat menolak audio otomatis jika belum ada interaksi user.
  });
}


function initReminderSystem() {
  mergeDismissedRemindersFromStore().then(() => checkDueReminders());
  if (reminderCheckerTimer) clearInterval(reminderCheckerTimer);
  reminderCheckerTimer = window.setInterval(() => {
    mergeDismissedRemindersFromStore().then(() => checkDueReminders());
  }, REMINDER_CHECK_INTERVAL_MS);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", event => {
      const data = event.data || {};
      if (data.type === "REMINDER_DISMISSED" && data.noteId) {
        // Jangan izinkan aksi notifikasi akun lama memengaruhi akun yang sedang login.
        if (data.userId && currentUser?.id && data.userId !== currentUser.id) return;
        applyReminderDismissal(data.noteId, data.date || todayISO(), true);
      }
    });
  }
}

function getDueReminderNotes() {
  if (!currentUser) return [];
  const today = todayISO();
  return notes.filter(note => note.date === today && note.reminderDismissedOn !== today);
}

function isReminderDue(note) {
  if (!note) return false;
  const today = todayISO();
  return note.date === today && note.reminderDismissedOn !== today;
}

async function checkDueReminders() {
  const userIdAtStart = currentUser?.id || "";
  if (!userIdAtStart) {
    stopReminderSound();
    return;
  }

  const dueNotes = getDueReminderNotes();
  if (!dueNotes.length) {
    stopReminderSound();
    return;
  }

  // Jika user logout / pindah akun saat proses async berjalan, hentikan proses akun lama.
  if (currentUser?.id !== userIdAtStart) {
    stopReminderSound();
    return;
  }

  startReminderSound();

  const key = `${userIdAtStart}|${dueNotes.map(note => `${note.id}:${todayISO()}`).join("|")}`;
  if (!document.hidden && reminderToastKey !== key) {
    reminderToastKey = key;
    showToast(`${dueNotes.length} catatan jatuh tempo hari ini. Tekan OK pada catatan untuk mematikan suara.`);
  }

  if (document.hidden) {
    for (const note of dueNotes) {
      if (currentUser?.id !== userIdAtStart) break;
      await showReminderNotification(note, userIdAtStart);
    }
  }
}

function startReminderSound() {
  const audio = els.notificationSound;
  if (!audio) return;

  audio.loop = true;
  if (audio.paused) {
    audio.currentTime = 0;
    audio.play().catch(() => {
      // Android/browser dapat menolak suara otomatis jika belum ada interaksi user.
    });
  }

  if (!reminderSoundTimer) {
    reminderSoundTimer = window.setTimeout(() => {
      stopReminderSound();
    }, REMINDER_SOUND_DURATION_MS);
  }
}

function stopReminderSound() {
  if (reminderSoundTimer) {
    clearTimeout(reminderSoundTimer);
    reminderSoundTimer = null;
  }
  const audio = els.notificationSound;
  if (audio) {
    audio.pause();
    audio.loop = false;
    audio.currentTime = 0;
  }
}

function resetReminderRuntimeState() {
  reminderToastKey = "";
  hiddenReminderNotificationKeys.clear();
  stopReminderSound();
}

async function stopReminderSessionForCurrentUser({ dismissDue = false, closeNotifications = true } = {}) {
  const userId = currentUser?.id || "";
  const today = todayISO();

  stopReminderSound();
  reminderToastKey = "";
  hiddenReminderNotificationKeys.clear();

  if (dismissDue && userId && notes.length) {
    const dueIds = notes
      .filter(note => note.date === today && note.reminderDismissedOn !== today)
      .map(note => note.id);

    if (dueIds.length) {
      notes = notes.map(note => dueIds.includes(note.id)
        ? { ...note, reminderDismissedOn: today, updatedAt: new Date().toISOString() }
        : note
      );
      syncCurrentUserNotes();
      await Promise.all(dueIds.map(noteId => saveReminderDismissalToStore(noteId, today, userId)));
    }
  }

  if (closeNotifications && userId) {
    await closeReminderNotificationsForUser(userId);
  }
}

async function closeReminderNotificationsForUser(userId) {
  if (!userId || !navigator.serviceWorker?.ready) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const notifications = await registration.getNotifications();
    notifications.forEach(item => {
      const data = item.data || {};
      if (data.type === "reminder" && data.userId === userId) item.close();
    });
  } catch {}
}

async function dismissReminder(noteId) {
  if (!noteId || !currentUser) return;
  await applyReminderDismissal(noteId, todayISO());
  showToast("Pengingat catatan dimatikan");
}

async function applyReminderDismissal(noteId, date = todayISO(), fromServiceWorker = false) {
  const today = date || todayISO();
  const userId = currentUser?.id || "";
  let changed = false;
  notes = notes.map(note => {
    if (note.id !== noteId) return note;
    changed = true;
    return { ...note, reminderDismissedOn: today, updatedAt: new Date().toISOString() };
  });

  if (changed) {
    saveNotes();
    if (!fromServiceWorker) await saveReminderDismissalToStore(noteId, today, userId);
    await closeReminderNotification(noteId, today);
    renderAll();
  }

  const stillDue = getDueReminderNotes();
  if (!stillDue.length) stopReminderSound();
}

async function showReminderNotification(note, userId = currentUser?.id || "") {
  if (!("Notification" in window)) return;
  if (!settings.notificationsEnabled || Notification.permission !== "granted") return;

  const today = todayISO();
  const notificationKey = `${userId}:${note.id}:${today}`;
  if (hiddenReminderNotificationKeys.has(notificationKey)) return;
  hiddenReminderNotificationKeys.add(notificationKey);

  const title = `⏰ ${note.title}`;
  const body = `Isi: ${note.body}\nKategori: ${note.category}\nTanggal: ${formatLongDate(parseISODate(note.date))}`;
  const options = {
    body,
    icon: "/assets/icon-192.png",
    badge: "/assets/icon-192.png",
    tag: `notapad-reminder-${note.id}-${today}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [180, 80, 180, 80, 240],
    data: {
      type: "reminder",
      noteId: note.id,
      userId,
      date: today,
      noteDate: note.date
    },
    actions: [
      { action: "ok", title: "OK" },
      { action: "open", title: "Buka NOTAPAD" }
    ]
  };

  try {
    if (navigator.serviceWorker?.ready) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    try { new Notification(title, options); } catch {}
  }
}

async function closeReminderNotification(noteId, date = todayISO()) {
  if (!navigator.serviceWorker?.ready) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const notifications = await registration.getNotifications({ tag: `notapad-reminder-${noteId}-${date}` });
    notifications.forEach(item => item.close());
  } catch {}
}

function openReminderDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB tidak tersedia"));
      return;
    }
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

async function saveReminderDismissalToStore(noteId, date = todayISO(), userId = currentUser?.id || "") {
  try {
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
  } catch {}
}

async function readReminderDismissalsFromStore() {
  try {
    const db = await openReminderDB();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(REMINDER_STORE_NAME, "readonly");
      const request = tx.objectStore(REMINDER_STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return rows;
  } catch {
    return [];
  }
}

async function mergeDismissedRemindersFromStore() {
  const userId = currentUser?.id || "";
  if (!userId || !notes.length) return;
  const today = todayISO();
  const rows = await readReminderDismissalsFromStore();
  const dismissed = new Set(
    rows
      .filter(row => row.date === today && row.userId === userId)
      .map(row => row.noteId)
  );
  if (!dismissed.size) return;

  let changed = false;
  notes = notes.map(note => {
    if (!dismissed.has(note.id) || note.reminderDismissedOn === today) return note;
    changed = true;
    return { ...note, reminderDismissedOn: today };
  });

  if (changed) {
    saveNotes();
    renderAll();
  }
}


function createStarterNotes() {
  return [
    {
      id: makeId("note"),
      title: "Rencana aplikasi catatan",
      body: "Membuat aplikasi catatan offline dengan tanggal, waktu real-time, kategori, dan penyimpanan lokal di Android.",
      category: "Penting",
      pinned: true,
      date: todayISO(),
      reminderDismissedOn: todayISO(),
      createdAt: new Date().toISOString(),
    },
    {
      id: makeId("note"),
      title: "Ide fitur",
      body: "Tambahkan pencarian cepat, pin catatan, mode gelap, dan backup manual.",
      category: "Ide",
      pinned: false,
      date: addDaysISO(-1),
      reminderDismissedOn: "",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: makeId("note"),
      title: "Checklist UI",
      body: "Pastikan ukuran teks, tombol, dan kartu otomatis mengikuti lebar layar user.",
      category: "Tugas",
      pinned: false,
      date: addDaysISO(-2),
      reminderDismissedOn: "",
      createdAt: new Date(Date.now() - 172800000).toISOString(),
    },
  ];
}


function toggleNotePin(id) {
  if (!id || !currentUser) return;
  const target = notes.find(note => note.id === id);
  if (!target) return;
  notes = notes.map(note => note.id === id ? { ...note, pinned: !Boolean(note.pinned), updatedAt: new Date().toISOString() } : note);
  saveNotes();
  renderAll();
  showToast(target.pinned ? "Pin catatan dilepas" : "Catatan berhasil dipin");
}

function normalizeUser(user) {
  const safeName = user?.name || "Pengguna";
  return {
    id: user?.id || makeId("user"),
    name: safeName,
    normalizedName: user?.normalizedName || normalizeName(safeName),
    pin: String(user?.pin || "1234"),
    description: user?.description || "",
    photo: user?.photo || "",
    notes: normalizeNotes(Array.isArray(user?.notes) ? user.notes : []),
    syncProvider: user?.syncProvider || getCloudLabel(),
    createdAt: user?.createdAt || new Date().toISOString(),
    updatedAt: user?.updatedAt || new Date().toISOString(),
  };
}

function normalizeNotes(list) {
  return (Array.isArray(list) ? list : []).map(note => ({
    id: note.id || makeId("note"),
    title: note.title || "Tanpa Judul",
    body: note.body || "",
    category: note.category || "Tugas",
    date: note.date || todayISO(),
    pinned: Boolean(note.pinned),
    reminderDismissedOn: note.reminderDismissedOn || "",
    createdAt: note.createdAt || new Date().toISOString(),
    updatedAt: note.updatedAt || note.createdAt || new Date().toISOString(),
  }));
}

function isCloudConfigured() {
  return Boolean(window.notapadCloud?.configured);
}

function getCloudLabel() {
  return isCloudConfigured() ? "firebase" : "local";
}

async function loadCloudUserIfAvailable(name) {
  const cloud = window.notapadCloud;
  if (!cloud?.configured) {
    updateSyncStatus("local");
    return null;
  }
  try {
    updateSyncStatus("loading", "Mengambil data cloud...");
    const ready = await cloud.ready;
    if (!ready) {
      updateSyncStatus("error", "Cloud belum siap. Cek firebase-config.js.");
      return null;
    }
    const user = await cloud.loadUser(normalizeName(name));
    updateSyncStatus(user ? "cloud" : "cloud-empty");
    return user;
  } catch {
    updateSyncStatus("error", "Gagal mengambil data cloud. Mode lokal dipakai.");
    return null;
  }
}

async function saveCloudUserIfAvailable(user = currentUser) {
  const cloud = window.notapadCloud;
  if (!user || !cloud?.configured) {
    updateSyncStatus("local");
    return;
  }
  try {
    const ready = await cloud.ready;
    if (!ready) {
      updateSyncStatus("error", "Cloud belum siap. Cek firebase-config.js.");
      return;
    }
    await cloud.saveUser(normalizeUser(user));
    updateSyncStatus("cloud", "Data akun tersinkron ke cloud.");
  } catch {
    updateSyncStatus("error", "Gagal sinkron cloud. Data tetap tersimpan lokal.");
  }
}

async function manualCloudSync() {
  if (!currentUser) {
    showToast("Login dulu untuk sinkron akun");
    return;
  }
  if (!isCloudConfigured()) {
    updateSyncStatus("local");
    showToast("Cloud belum aktif. Isi firebase-config.js dulu");
    return;
  }
  syncCurrentUserNotes();
  await saveCloudUserIfAvailable(currentUser);
  showToast("Sinkronisasi selesai");
}

async function hydrateFromCloudAfterBoot() {
  if (!currentUser || !isCloudConfigured()) {
    updateSyncStatus();
    return;
  }
  const remote = await loadCloudUserIfAvailable(currentUser.name);
  if (remote && remote.pin === currentUser.pin) {
    currentUser = normalizeUser(remote);
    db.users[currentUser.id] = currentUser;
    saveDatabase();
    applyAuthState();
  }
}

function updateSyncStatus(state = null, message = "") {
  if (!els.syncStatus) return;
  const configured = isCloudConfigured();
  const text = message || (configured
    ? "Cloud aktif. Login dengan nama pengguna dan PIN yang sama di HP lain untuk membaca catatan akun tersebut."
    : "Mode lokal aktif. Data tidak bisa pindah HP hanya dengan login; aktifkan Firebase agar data akun terbaca di perangkat lain.");
  els.syncStatus.textContent = text;
  els.syncStatus.dataset.state = state || (configured ? "cloud" : "local");
  if (els.syncNowButton) els.syncNowButton.disabled = !configured || !currentUser;
}

function bindZoomPrevention() {
  document.addEventListener("gesturestart", event => event.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", event => event.preventDefault(), { passive: false });
  document.addEventListener("gestureend", event => event.preventDefault(), { passive: false });
  document.addEventListener("wheel", event => { if (event.ctrlKey) event.preventDefault(); }, { passive: false });
  document.addEventListener("touchmove", event => { if (event.touches && event.touches.length > 1) event.preventDefault(); }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener("touchend", event => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) event.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });
}

function makeId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeName(name) {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function getInitial(name) {
  return String(name || "U").trim().charAt(0).toUpperCase() || "U";
}

function todayISO() {
  return toISODate(new Date());
}

function addDaysISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseISODate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function relativeDateText(date) {
  const today = parseISODate(todayISO());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return "Hari ini";
  if (diff === -1) return "Kemarin";
  if (diff === 1) return "Besok";
  return new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(date);
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric" }).format(date);
}

function parseJSON(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function escapeHTML(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 1800);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(registration => {
        registration.update();
        setInterval(() => registration.update(), 60 * 60 * 1000);
      })
      .catch(error => console.log("Service Worker gagal:", error));
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
}

