// Cek isian wajib buat semua form.
// Isian yang punya atribut "required" tapi masih kosong bakal muncul pesan merah di bawahnya,
// dan form-nya nggak jadi dikirim.

function namaIsian(input) {
  const label = input.type === "file"
    ? input.closest("label").querySelector("div")
    : input.parentElement.querySelector("label");
  return label.textContent.replace(/^[^A-Za-z]+/, "").trim();
}

// Balikin teks error, atau "" kalau isiannya aman
function cekIsian(input) {
  const kosong = input.type === "password" ? !input.value : !input.value.trim();
  if (input.required && kosong) return `${namaIsian(input)} wajib diisi.`;
  if (input.validity.typeMismatch) return "Format email belum benar. Contoh: nama@email.com";
  return "";
}

// Yang dikasih garis merah: kotaknya. Khusus berkas, kotaknya itu label pembungkusnya.
function kotakIsian(input) {
  return input.type === "file" ? input.closest("label") : input;
}

function hapusError(input) {
  const pesan = document.getElementById(`error-${input.id}`);
  if (pesan) pesan.remove();
  kotakIsian(input).style.borderColor = "";
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
}

function tampilError(input, teks) {
  hapusError(input);
  const pesan = document.createElement("p");
  pesan.id = `error-${input.id}`;
  pesan.textContent = teks;
  pesan.style.cssText = "color:#b91c1c; font-size:12px; font-weight:600; margin:6px 0 0;";
  input.insertAdjacentElement("afterend", pesan);
  kotakIsian(input).style.borderColor = "#dc2626";
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", pesan.id);
}

function hapusSemuaError(form) {
  form.querySelectorAll("[aria-invalid]").forEach(hapusError);
}

// Dicek duluan sebelum kode kirim punya masing-masing halaman jalan
document.addEventListener("submit", (e) => {
  const salah = [];
  e.target.querySelectorAll("input[id], select[id]").forEach((input) => {
    const teks = cekIsian(input);
    if (teks) {
      tampilError(input, teks);
      salah.push(input);
    } else {
      hapusError(input);
    }
  });
  if (salah.length === 0) return;

  e.preventDefault();
  e.stopPropagation();
  salah[0].focus({ preventScroll: true });
  kotakIsian(salah[0]).scrollIntoView({ behavior: "smooth", block: "center" });
}, true);

// Pesannya hilang begitu isiannya sudah benar
["input", "change"].forEach((kejadian) => {
  document.addEventListener(kejadian, (e) => {
    if (e.target.getAttribute("aria-invalid") && !cekIsian(e.target)) hapusError(e.target);
  });
});

document.addEventListener("reset", (e) => hapusSemuaError(e.target));

// Pesan bawaan browser dimatikan, biar yang muncul cuma pesan dari kita
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("form").forEach((form) => (form.noValidate = true));
});
