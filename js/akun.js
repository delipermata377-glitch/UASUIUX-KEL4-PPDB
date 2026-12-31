// Semua urusan akun ada di sini: daftar, login, sama keluar.
// Web ini nggak punya server, jadi akunnya disimpan di localStorage.
// Artinya akun cuma ada di browser yang dipakai buat daftar.

const KUNCI_AKUN = "ppdb_v2_akun";
const KUNCI_SESI = "ppdb_v2_sesi";

// Akun admin buat demo. Kata sandinya: admin123 (di sini udah diacak)
const AKUN_ADMIN = {
  id: 0,
  nama: "Panitia PPDB",
  email: "admin",
  nisn: "",
  peran: "admin",
  garam: "21ba98e6a14a4aa4a952663fee019595",
  sandi: "b3b6944b3dbab648aeb6b8266924cff745a61e854a941509baf30b05cf6d7c17"
};

function ambilAkun() {
  return JSON.parse(localStorage.getItem(KUNCI_AKUN)) || [];
}

function cariAkun(emailAtauNisn) {
  const kunci = emailAtauNisn.trim().toLowerCase();
  if (!kunci) return undefined;
  return [AKUN_ADMIN, ...ambilAkun()].find((a) => a.email === kunci || a.nisn === kunci);
}

// Kata sandi nggak disimpan apa adanya, tapi diacak dulu pakai SHA-256.
// "garam" itu teks acak per akun, biar dua kata sandi yang sama hasilnya tetap beda.
async function acakSandi(sandi, garam) {
  const data = new TextEncoder().encode(garam + sandi);
  const hasil = await crypto.subtle.digest("SHA-256", data);
  return ubahKeHex(new Uint8Array(hasil));
}

function buatGaram() {
  return ubahKeHex(crypto.getRandomValues(new Uint8Array(16)));
}

function ubahKeHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// =========================================================
// SESI: nyimpen siapa yang lagi login
// =========================================================
function mulaiSesi(akun) {
  localStorage.setItem(KUNCI_SESI, JSON.stringify({ id: akun.id }));
}

function akunAktif() {
  const sesi = JSON.parse(localStorage.getItem(KUNCI_SESI));
  if (!sesi) return undefined;
  return [AKUN_ADMIN, ...ambilAkun()].find((a) => a.id === sesi.id);
}

function keluar() {
  localStorage.removeItem(KUNCI_SESI);
  window.location.href = "login.html";
}

function halamanTujuan(akun) {
  return akun.peran === "admin" ? "backend/dashboard.html" : "formulir.html";
}

function tampilPesan(teks, jenis) {
  const el = document.getElementById("pesanAkun");
  el.textContent = teks;
  el.className = `pesan-akun pesan-${jenis}`;
  el.scrollIntoView({ block: "nearest" }); // di HP pesannya bisa ketutup, jadi digeser ke situ
}

// =========================================================
// HALAMAN BUAT AKUN
// =========================================================
function initBuatAkun() {
  document.getElementById("formBuatAkun").addEventListener("submit", async function (e) {
    e.preventDefault();
    const nama = document.getElementById("akunNama").value.trim();
    const nisn = document.getElementById("akunNisn").value.trim();
    const email = document.getElementById("akunEmail").value.trim().toLowerCase();
    const sandi = document.getElementById("akunSandi").value;
    const ulangi = document.getElementById("akunUlangi").value;

    if (!nama) return tampilPesan("Nama lengkap belum diisi.", "gagal");
    if (!/^\d{10}$/.test(nisn)) return tampilPesan("NISN harus 10 angka.", "gagal");
    if (sandi.length < 8) return tampilPesan("Kata sandi minimal 8 karakter.", "gagal");
    if (sandi !== ulangi) return tampilPesan("Kata sandi yang kedua belum sama.", "gagal");
    if (cariAkun(email)) return tampilPesan("Email ini sudah punya akun. Coba langsung masuk.", "gagal");
    if (cariAkun(nisn)) return tampilPesan("NISN ini sudah punya akun. Coba langsung masuk.", "gagal");

    const garam = buatGaram();
    const akunBaru = {
      id: Date.now(),
      nama,
      nisn,
      email,
      peran: "siswa",
      garam,
      sandi: await acakSandi(sandi, garam)
    };
    localStorage.setItem(KUNCI_AKUN, JSON.stringify([...ambilAkun(), akunBaru]));
    window.location.href = "login.html?daftar=berhasil";
  });
}

// =========================================================
// HALAMAN LOGIN
// =========================================================
function initLogin() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("daftar") === "berhasil") {
    tampilPesan("Akun kamu sudah jadi. Silakan masuk.", "sukses");
  }

  document.getElementById("formLogin").addEventListener("submit", async function (e) {
    e.preventDefault();
    const akun = cariAkun(document.getElementById("loginUser").value);
    if (!akun) return tampilPesan("Akun belum terdaftar di browser ini. Daftar dulu, ya.", "gagal");

    const sandi = await acakSandi(document.getElementById("loginPass").value, akun.garam);
    if (sandi !== akun.sandi) return tampilPesan("Kata sandi salah. Coba lagi.", "gagal");

    mulaiSesi(akun);
    window.location.href = halamanTujuan(akun);
  });

  document.getElementById("btnAdminDemo").addEventListener("click", () => {
    mulaiSesi(AKUN_ADMIN);
    window.location.href = halamanTujuan(AKUN_ADMIN);
  });
}

// =========================================================
// TOMBOL AKUN DI NAVBAR
// Belum login: Dapatkan Akun + Login. Sudah login: nama + Keluar.
// =========================================================
function gantiTombolNavbar(akun) {
  const wadah = document.getElementById("tombolAkun");
  if (!wadah) return;
  const [kiri, kanan] = wadah.querySelectorAll("a");

  kiri.textContent = `Halo, ${akun.nama.split(" ")[0]}`;
  kiri.href = halamanTujuan(akun);
  kanan.textContent = "Keluar";
  kanan.href = "login.html";
  kanan.addEventListener("click", (e) => {
    e.preventDefault();
    keluar();
  });
}

// Formulir diisi otomatis pakai nama sama NISN dari akun
function isiFormulirDariAkun(akun) {
  if (akun.peran !== "siswa") return;
  const nama = document.getElementById("namaLengkap");
  const nisn = document.getElementById("nisn");
  if (!nama || !nisn) return;
  nama.value = akun.nama;
  nisn.value = akun.nisn;
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  const akun = akunAktif();

  // Yang sudah login nggak perlu lihat halaman login atau buat akun lagi
  if (akun && (page === "login" || page === "buat-akun")) {
    window.location.replace(halamanTujuan(akun));
    return;
  }

  if (page === "login") initLogin();
  if (page === "buat-akun") initBuatAkun();
  if (akun) {
    gantiTombolNavbar(akun);
    isiFormulirDariAkun(akun);
  }
});
