# NOTAPAD - Reminder Logic Fix

Versi ini memperbaiki logika pengingat akun:

- Saat user logout, semua suara pengingat akun tersebut langsung berhenti.
- Saat user logout, notifikasi/popup sistem milik akun tersebut ditutup.
- Saat user logout ketika ada pengingat aktif, pengingat hari itu ditandai selesai agar tidak muncul lagi ketika pindah akun.
- Saat login akun lain, state pengingat akun lama dibersihkan agar tidak bocor ke akun baru.
- Tombol OK pada notifikasi hanya berlaku untuk userId akun yang sesuai.
- Cache service worker dinaikkan ke versi baru.

Catatan batasan PWA:
- Static PWA/Netlify tidak bisa menjamin alarm tanggal berbunyi tepat waktu jika aplikasi benar-benar ditutup total/killed.
- Untuk alarm yang benar-benar aktif walau aplikasi ditutup total, perlu native Android AlarmManager/WorkManager atau Firebase Cloud Messaging dengan backend/scheduler.


## Update Pisces AI
- Menambahkan menu tengah Pisces di bottom navigation.
- Menambahkan halaman chat Pisces AI offline.
- Menghubungkan perintah Pisces untuk membuat catatan ke database lokal NOTAPAD.
- Menambahkan icon Pisces dan cache service worker versi baru.


## Update Pisces v3 UI
- Otak Pisces diganti ke Pisces AI v3 Smart Offline.
- Halaman chat Pisces diperbarui agar lebih rapi, premium, dan mobile-first.
- Pisces terhubung ke catatan NOTAPAD melalui action create_note.
