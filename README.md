\# Sistem Ujian Online Berbasis GitHub Pages \& Google Apps Script



Aplikasi ujian statis yang menggunakan GitHub Pages untuk frontend dan Google Apps Script sebagai backend untuk menyimpan nilai, mengirim email, dan menyimpan file CSV.



\## Fitur

\- Tampilan responsif (Desktop \& Mobile).

\- Timer countdown dengan auto-submit.

\- Anti-cheat: Deteksi pindah tab, blokir klik kanan/copy/paste, mode fullscreen.

\- Penilaian aman: Kunci jawaban hanya ada di backend (Google Apps Script).

\- Fallback ganda: Simpan ke Drive -> Kirim Email -> Unduh Manual CSV.



\## Cara Setup



\### 1. Setup Google Apps Script (Backend)

1\. Buka \[Google Apps Script](https://script.google.com/).

2\. Buat project baru, salin isi file `apps-script/Code.gs`.

3\. \*\*PENTING:\*\* Ganti variabel konfigurasi di bagian atas `Code.gs`:

&#x20;  - `EMAIL\_GURU`: Email Anda.

&#x20;  - `FOLDER\_ID`: ID folder Google Drive (bisa dilihat dari URL folder).

&#x20;  - `SHEET\_ID`: ID Google Sheets untuk rekap nilai.

&#x20;  - `ANSWER\_KEY`: Isi dengan kunci jawaban sesuai ID soal di `questions.json`.

4\. Klik \*\*Deploy\*\* > \*\*New deployment\*\*.

5\. Pilih tipe \*\*Web app\*\*.

6\. Set \*Execute as\*: \*\*Me\*\*, dan \*Who has access\*: \*\*Anyone\*\*.

7\. Klik \*\*Deploy\*\* dan izinkan akses (Authorize access) jika diminta.

8\. Salin \*\*Web App URL\*\* yang diberikan.



\### 2. Setup GitHub Pages (Frontend)

1\. Buat repository baru di GitHub.

2\. Upload semua file frontend (`index.html`, `style.css`, `app.js`, `config.js`, `questions.json`).

3\. Buka file `config.js`, tempel \*\*Web App URL\*\* dari langkah sebelumnya ke variabel `APPS\_SCRIPT\_URL`.

4\. Sesuaikan `questions.json` dengan soal Anda (pastikan `id` soal cocok dengan `ANSWER\_KEY` di backend).

5\. Pergi ke \*\*Settings\*\* > \*\*Pages\*\* di repository GitHub.

6\. Pilih branch `main` dan folder `/root`, lalu klik \*\*Save\*\*.

7\. Buka link GitHub Pages yang diberikan untuk memulai ujian.



\## Catatan Keamanan

\- Kunci jawaban \*\*TIDAK\*\* disimpan di frontend. Frontend hanya mengirim pilihan jawaban mentah.

\- Backend akan menghitung skor secara independen menggunakan `ANSWER\_KEY`.

\- Tidak ada API Key rahasia yang diekspos di frontend.

