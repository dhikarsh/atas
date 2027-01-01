(() => {
const { $, $$, h, rp, uang, kg, tgl, foto, tokoCepat, tokoBaru, pesan: kirimPesan, kini, roti, wa, pesanOrder } = ATAS;
const akar = $('#toko'), tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SIMPAN = 'atas-pesanan', TITIK = { 'filet-dada.webp': [34, 38], 'sayap.webp': [40, 80], 'paha-atas.webp': [68, 64], 'paha-bawah.webp': [89, 42] };
const GRUP = [['utuh', 'Ayam utuh'], ['potongan', 'Potongan'], ['jeroan', 'Jeroan dan lainnya']];
const DEMO = !!window.ATAS_DEMO;
let P = [], S = {}, hari = '', slide = -1, pilih = null, putar = null, lokasi = null, peta, pin;
const ik = n => `<svg class="ik" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const baru = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));
let K = { item: {}, ref: baru(), isi: {} };
try { const s = JSON.parse(localStorage.getItem(SIMPAN)); if (s && s.item && s.ref) K = { isi: {}, ...s }; } catch {}
const simpan = () => { try { localStorage.setItem(SIMPAN, JSON.stringify(K)); } catch {} };
const prod = id => P.find(p => p.id === +id);

/* ---------- keranjang ---------- */
const isiKeranjang = () => Object.entries(K.item).map(([id, b]) => ({ p: prod(id), ...b })).filter(x => x.p);
const total = () => isiKeranjang().reduce((a, x) => a + Math.round(x.kg * x.p.harga), 0);
function setKg(id, n) {
  n = Math.min(1000, Math.round((+n || 0) * 100) / 100);
  if (n <= 0) delete K.item[id]; else K.item[id] = { catatan: '', ...K.item[id], kg: n };
  simpan(); segarkan();
}
const berat = id => { const p = prod(id); return `<div class="berat" data-id="${id}"><button type="button" data-ubah="-0.5" aria-label="Kurangi ${h(p.nama)}">${ik('min')}</button><label><input inputmode="decimal" aria-label="Berat ${h(p.nama)} dalam kg" value="${String(K.item[id].kg).replace('.', ',')}">kg</label><button type="button" data-ubah="0.5" aria-label="Tambah ${h(p.nama)}">${ik('plus')}</button></div>`; };
// Satu baris daftar: ketuk untuk memilih, beratnya muncul di bawahnya.
const isiBaris = p => { const k = K.item[p.id]; return `<span class="ft">${p.foto ? `<img src="${foto(p.foto, true)}" alt="" loading="lazy" width="76" height="60">` : '<svg viewBox="0 0 508 352" aria-hidden="true"><use href="#logo"/></svg>'}</span><div class="nm"><h4>${h(p.nama)}</h4>${p.ket ? `<p>${h(p.ket)}</p>` : ''}</div><div class="uang">${uang(p.harga)}<small>/kg</small></div><button type="button" class="plih" data-pilih="${p.id}" aria-pressed="${!!k}" aria-label="${k ? 'Batalkan' : 'Pilih'} ${h(p.nama)}, ${rp(p.harga)} per kg">${ik(k ? 'cek' : 'plus')}</button>${k ? `<div class="atur">${berat(p.id)}<b>${rp(Math.round(k.kg * p.harga))}</b></div>` : ''}`; };

function segarkan() {
  // Perbarui di tempat supaya fokus tidak hilang.
  const a = document.activeElement, kotak = a?.closest?.('[data-baris],[data-nota]'), kunci = kotak && (kotak.dataset.baris || kotak.dataset.nota), jenis = kotak?.dataset.nota ? 'nota' : 'baris', arah = a?.dataset?.ubah;
  $$('[data-baris]', akar).forEach(e => { const p = prod(e.dataset.baris), t = isiBaris(p); e.classList.toggle('dipilih', !!K.item[p.id]); if (e.dataset.t !== t) { e.innerHTML = t; e.dataset.t = t; } });
  nota();
  if (kunci) { const w = $(`[data-${jenis}="${kunci}"]`, akar); w && ($(arah ? `[data-ubah="${arah}"]` : '.plih,[data-ubah="0.5"]', w) || $('button', w))?.focus({ preventScroll: true }); }
  const n = isiKeranjang().length, t = total();
  $('[data-keranjang]').textContent = n ? (innerWidth > 860 ? `Pesanan ${rp(t)}` : `Pesan (${n})`) : 'Pesan';
  $('.ringkas span').textContent = `${n} produk`; $('.ringkas b').textContent = rp(t); cekRingkas();
}
function nota() {
  const it = isiKeranjang(), kirim = metode() === 'kirim';
  $('.nota').innerHTML = `<div class="jdl"><h3>Nota pesanan</h3><svg viewBox="0 0 508 352" aria-hidden="true"><use href="#logo"/></svg></div>` + (it.length ? `<ul>${it.map(({ p, kg: k, catatan }) => `<li data-nota="${p.id}"><div class="n1"><span>${h(p.nama)}</span><span>${rp(Math.round(k * p.harga))}</span></div><div class="n2"><span>${rp(p.harga)}/kg</span>${berat(p.id)}</div>
<input class="cat" data-cat="${p.id}" maxlength="120" aria-label="Catatan ${h(p.nama)}" placeholder="${p.grup === 'utuh' ? 'Jumlah ekor, potong berapa' : 'Catatan, misalnya potong dadu'}" value="${h(catatan)}">${p.grup === 'utuh' ? `<div class="cip">${['Potong 4', 'Potong 8', 'Potong 12', 'Jangan dipotong'].map(c => `<button type="button" data-cip="${p.id}">${c}</button>`).join('')}</div>` : ''}</li>`).join('')}</ul>
<dl><div><dt>Ongkir</dt><dd>${kirim ? 'Diinfokan admin' : 'Tidak ada'}</dd></div><div class="tot"><dt>${kirim ? 'Subtotal' : 'Total'}</dt><dd>${rp(total())}</dd></div></dl>
<p class="salah" id="e-kirim" role="alert"></p><button class="tbl t-merah kirim" form="borang" type="submit" ${S.buka === '0' ? 'disabled' : ''}>${S.buka === '0' ? 'Toko sedang tutup' : 'Kirim pesanan ke WhatsApp'}</button><p class="ket">${h(S.info)}</p>`
    : `<div class="kosong"><p>Belum ada produk. Pilih dulu dari daftar harga.</p><a class="tbl t-merah" href="#harga">Lihat daftar harga</a></div>`);
}
akar.addEventListener('click', e => {
  const t = e.target.closest('[data-pilih],[data-ubah],[data-cip]'); if (!t) return;
  if (t.dataset.pilih) setKg(t.dataset.pilih, K.item[t.dataset.pilih] ? 0 : 1);
  else if (t.dataset.ubah) { const id = t.closest('.berat').dataset.id; setKg(id, (K.item[id]?.kg || 0) + +t.dataset.ubah); }
  else { const id = t.dataset.cip, el = $(`[data-cat="${id}"]`), lama = el.value.replace(/,?\s*(Potong \d+|Jangan dipotong)/g, '').replace(/^,\s*/, '').trim(); el.value = (lama ? lama + ', ' : '') + t.textContent; K.item[id].catatan = el.value; simpan(); }
});
akar.addEventListener('change', e => { const b = e.target.closest('.berat'); if (b) setKg(b.dataset.id, parseFloat(e.target.value.replace(',', '.'))); });
akar.addEventListener('focusin', e => { if (e.target.matches('.berat input')) e.target.select(); });
akar.addEventListener('input', e => { const c = e.target.dataset?.cat; if (c && K.item[c]) { K.item[c].catatan = e.target.value; simpan(); } });

/* ---------- panggung: geser ke samping ---------- */
const slides = () => P.filter((p, i) => p.foto && P.findLastIndex(q => q.foto === p.foto) === i), rel = $('.geser');
function pasangPanggung() {
  const s = slides(); $('.panggung').hidden = !s.length; if (!s.length) return;
  rel.innerHTML = s.map((p, i) => `<article class="kartu-geser"><div class="kata"><span>${h(p.grup === 'utuh' ? 'Ayam utuh' : p.nama)}</span></div><img src="${foto(p.foto)}" alt="${h(p.nama)}" draggable="false" ${i > 1 ? 'loading="lazy"' : ''}><div class="papan"><b>${h(p.nama)}</b><div class="uang">${uang(p.harga)}<small> /kg</small></div></div></article>`).join('');
  $('.titikgeser').innerHTML = s.map(() => '<i></i>').join(''); paskan(); slide = -1; posisi();
}
function posisi() {
  const t = rel.scrollLeft + rel.clientWidth / 2; let d0 = 1e9, n = 0;
  [...rel.children].forEach((el, i) => { const d = (el.offsetLeft + el.offsetWidth / 2 - t) / el.offsetWidth; el.style.setProperty('--d', Math.max(-1.2, Math.min(1.2, d)).toFixed(3)); if (Math.abs(d) < d0) { d0 = Math.abs(d); n = i; } });
  if (n !== slide) { slide = n; $$('.titikgeser i').forEach((e, i) => e.classList.toggle('ya', i === n)); [...rel.children].forEach((e, i) => e.classList.toggle('ya', i === n)); }
}
const keSlide = (n, halus = true) => { const el = rel.children[n]; if (el) rel.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - rel.clientWidth / 2, behavior: halus && !tenang ? 'smooth' : 'instant' }); };
function paskan() { $$('.kata', rel).forEach(k => { const s = k.firstElementChild; if (!k.clientWidth) return; s.style.fontSize = '100px'; s.style.fontSize = Math.min(k.clientWidth / s.offsetWidth, k.clientHeight / 100) * 100 + 'px'; }); }
addEventListener('resize', () => { paskan(); keSlide(slide, false); }); document.fonts?.load('100px Anton').then(paskan);
const berhenti = () => { clearInterval(putar); putar = null; };
let tik = false; rel.addEventListener('scroll', () => { if (!tik) { tik = true; requestAnimationFrame(() => { tik = false; posisi(); }); } }, { passive: true });
['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(n => rel.addEventListener(n, berhenti, { passive: true }));
rel.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); berhenti(); keSlide(slide + d); } });
// Di laptop, geser dengan menahan dan menarik mouse.
let tarik = null;
rel.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) { tarik = { x: e.clientX, s: rel.scrollLeft, n: slide }; rel.classList.add('tarik'); } });
addEventListener('pointermove', e => { if (tarik) rel.scrollLeft = tarik.s - (e.clientX - tarik.x); });
addEventListener('pointerup', e => { if (!tarik) return; const d = tarik.x - e.clientX, n = tarik.n; tarik = null; keSlide(Math.max(0, Math.min(rel.children.length - 1, Math.abs(d) > 50 && slide === n ? n + Math.sign(d) : slide))); setTimeout(() => rel.classList.remove('tarik'), 500); });

/* ---------- peta ayam, daftar harga ---------- */
function pasangBagian() {
  const t = P.filter(p => TITIK[p.foto]); $('.petaayam').hidden = !t.length; if (!t.length) return;
  if (!t.some(p => p.id === pilih)) pilih = t[0].id;
  $('.titik2').innerHTML = t.map(p => `<button type="button" class="titik" data-bagian="${p.id}" aria-pressed="${p.id === pilih}" style="left:${TITIK[p.foto][0]}%;top:${TITIK[p.foto][1]}%"><span>${h(p.nama)}<b>${rp(p.harga)}/kg</b></span></button>`).join('');
  kartuBagian();
}
function kartuBagian() { const p = prod(pilih); $('.kartu-bagian').innerHTML = `<img src="${foto(p.foto)}" alt=""><div><h3>${h(p.nama)}</h3><div class="uang">${uang(p.harga)} <small>/kg</small></div><p>${h(p.ket)}</p></div>`; }
$('.titik2').addEventListener('click', e => { const b = e.target.closest('[data-bagian]'); if (!b) return; pilih = +b.dataset.bagian; $$('.titik').forEach(x => x.setAttribute('aria-pressed', x === b)); kartuBagian(); });
function pasangDaftar() {
  $('.per').textContent = S.harga_per ? 'Harga per ' + tgl(S.harga_per, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  $('.rak').innerHTML = GRUP.map(([g, t]) => { const l = P.filter(p => p.grup === g); return l.length ? `<section class="grup g-${g}"><h3>${t}</h3><ul>${l.map(p => `<li data-baris="${p.id}"></li>`).join('')}</ul></section>` : ''; }).join('');
}
function pasangToko() {
  const link = S.maps || (S.lat ? `https://www.google.com/maps/search/?api=1&query=${S.lat},${S.lng}` : ''), aman = /^https:\/\//.test(link) ? `href="${h(link)}" target="_blank" rel="noopener"` : '';
  const info = [S.alamat && `Alamat: ${h(S.alamat)}`, S.jam && `Jam buka: ${h(S.jam)}`].filter(Boolean).join('\n');
  $('.toko-kartu').innerHTML = `<div><b>Store ATAS Ayam Tasikmalaya</b>${info ? '\n' + info : ''}</div>${aman ? `<a class="tbl t-garis" ${aman}>Buka di Google Maps</a>` : ''}`;
  $('.infotoko').innerHTML = `${info ? `<p>${info}</p>` : ''}${aman ? `<a ${aman}>Lokasi store di Google Maps</a><br>` : ''}${S.wa ? `<a href="https://wa.me/${h(S.wa)}" target="_blank" rel="noopener">WhatsApp +${h(S.wa)}</a>` : ''}`;
  const tj = [['Ayamnya dipotong kapan?', S.tj_segar], ['Halal?', S.tj_halal], ['Kirim ke mana, ongkirnya berapa?', S.info_ongkir], ['Kalau beratnya tidak pas?', S.tj_berat]].filter(x => x[1]);
  $('.tanya').hidden = !tj.length; $('.tanya dl').innerHTML = tj.map(([q, a]) => `<div><dt>${q}</dt><dd>${h(a)}</dd></div>`).join('');
  $('.infoongkir').hidden = !S.info_ongkir; $('.infoongkir').textContent = S.info_ongkir || '';
  $('.langsung').hidden = !S.wa; $('.langsung a').href = wa(S.wa, 'Halo ATAS, saya mau tanya dulu sebelum pesan.');
  const wk = (S.waktu || 'Secepatnya\nPagi\nSiang\nSore').split('\n').map(x => x.trim()).filter(Boolean); $('#jam').innerHTML = wk.map(x => `<option ${x === K.isi.jam ? 'selected' : ''}>${h(x)}</option>`).join('');
  const cara = (S.bayar || '').split('\n').map(x => x.trim()).filter(Boolean), dulu = K.isi.bayar;
  $('#bayar').innerHTML = cara.map((c, i) => `<label><input type="radio" name="bayar" value="${h(c)}" ${(cara.includes(dulu) ? c === dulu : !i) ? 'checked' : ''}>${h(c)}</label>`).join(''); $('#l-bayar').parentNode.hidden = !cara.length;
}

/* ---------- lokasi ---------- */
function pasangPeta() {
  if (peta || !window.L || metode() !== 'kirim') return;
  const awal = lokasi || (S.lat ? [+S.lat, +S.lng] : [-7.3274, 108.2207]);
  peta = L.map('peta', { scrollWheelZoom: false, attributionControl: true }).setView(awal, lokasi ? 17 : 13); peta.attributionControl.setPrefix('');
  if (DEMO) { const d = document.createElement('p'); d.className = 'ket'; d.style.cssText = 'position:absolute;inset:auto 14px 14px;z-index:500;background:#fff;padding:8px 12px;border-radius:8px'; d.textContent = 'Gambar peta muncul setelah web dipasang di hosting.'; $('#peta').append(d); }
  else L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(peta);
  peta.on('click', e => taruh(e.latlng.lat, e.latlng.lng, 'Titik terpasang. Geser pin kalau kurang pas.'));
  if (lokasi) taruh(...lokasi, $('#ketlokasi').classList.contains('oke') ? $('#ketlokasi').textContent : 'Titik lokasi terakhir masih tersimpan.');
}
function taruh(a, b, ket, zoom) {
  lokasi = [+(+a).toFixed(6), +(+b).toFixed(6)]; K.isi.lokasi = lokasi; simpan(); $('#maps').value = ''; K.isi.maps = '';
  if (peta) {
    if (!pin) { pin = L.marker(lokasi, { draggable: true, keyboard: false, icon: L.divIcon({ className: 'pin', iconSize: [38, 48], iconAnchor: [19, 47], html: '<svg viewBox="0 0 38 48"><path fill="#a30d0f" stroke="#fff" stroke-width="3" d="M19 46S3 29 3 18a16 16 0 0132 0c0 11-16 28-16 28z"/><circle cx="19" cy="18" r="6" fill="#fff"/></svg>' }) }).addTo(peta); pin.on('dragend', () => { const l = pin.getLatLng(); taruh(l.lat, l.lng, 'Titik sudah dipindah.'); }); }
    pin.setLatLng(lokasi); if (zoom) peta.setView(lokasi, 17);
  }
  ketLokasi(ket, true); galat('lokasi', '');
}
function ketLokasi(teks, oke) { const k = $('#ketlokasi'); k.textContent = teks; k.classList.toggle('oke', !!oke); }
$('[data-lokasi]').onclick = e => {
  const b = e.currentTarget, s = $('span', b);
  if (DEMO) return taruh(-7.3274, 108.2207, 'Contoh titik. Di web asli, ini lokasi HP pembeli.', true);
  if (!navigator.geolocation || !isSecureContext) return ketLokasi('Lokasi otomatis tidak tersedia di sini. Ketuk peta di titik rumah.');
  b.disabled = true; s.textContent = 'Mencari lokasi...';
  const usai = () => { b.disabled = false; s.textContent = 'Pakai lokasi saya sekarang'; };
  navigator.geolocation.getCurrentPosition(p => { usai(); const m = Math.round(p.coords.accuracy); taruh(p.coords.latitude, p.coords.longitude, m > 100 ? `Lokasi kira-kira meleset ${m} m. Geser pin ke titik rumah.` : 'Lokasi terpasang. Geser pin kalau kurang pas.', true); },
    g => { usai(); ketLokasi(g.code === 1 ? 'Izin lokasi ditolak. Ketuk peta di titik rumah, atau izinkan lokasi di browser.' : 'Lokasi belum ditemukan. Nyalakan GPS atau ketuk peta di titik rumah.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
};
const LINK = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.(com|co\.id)|(www\.)?google\.(com|co\.id)\/maps)([/?]\S*)?$/i;
$('#maps').addEventListener('input', e => {
  const v = e.target.value.trim(), u = (v.match(/https:\/\/\S+/) || [v])[0], m = v.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || v.match(/^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/) || v.match(/[?&](?:q|query|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i) || v.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!v) { K.isi.maps = ''; simpan(); return lokasi || ketLokasi('Atau ketuk peta di titik rumah. Titiknya bisa digeser.'); }
  if (m) return taruh(m[1], m[2], 'Titik dari link sudah terpasang.', true);
  if (LINK.test(u)) { K.isi.maps = u; lokasi = null; K.isi.lokasi = null; if (pin) { pin.remove(); pin = null; } simpan(); ketLokasi('Link Google Maps dipakai sebagai titik lokasi.', true); galat('lokasi', ''); }
  else { K.isi.maps = ''; ketLokasi('Link itu bukan dari Google Maps.'); }
});

/* ---------- borang ---------- */
const F = $('#borang'), metode = () => F.elements.metode.value;
function galat(n, teks) { const e = $('#e-' + n); if (e) e.textContent = teks; const i = $('#' + n); if (i) { i.setAttribute('aria-invalid', !!teks); teks ? i.setAttribute('aria-describedby', 'e-' + n) : i.removeAttribute('aria-describedby'); } return !teks; }
const hpBenar = v => /^(62|0)?8\d{7,11}$/.test(v.replace(/\D/g, ''));
const CEK = {
  nama: () => F.nama.value.trim().length > 1 ? '' : 'Isi nama pemesan.',
  hp: () => hpBenar(F.hp.value) ? '' : 'Isi nomor yang aktif di WhatsApp, misalnya 0812 3456 7890.',
  alamat: () => metode() === 'ambil' || F.alamat.value.trim().length >= 8 ? '' : 'Tulis alamat lengkapnya.',
  lokasi: () => metode() === 'ambil' || lokasi || K.isi.maps ? '' : 'Pasang titik lokasi supaya kurir tidak nyasar.',
  tanggal: () => F.tanggal.value && F.tanggal.value >= F.tanggal.min && F.tanggal.value <= F.tanggal.max ? '' : 'Pilih tanggal dari hari ini sampai 30 hari ke depan.'
};
['nama', 'hp', 'alamat', 'tanggal'].forEach(n => { $('#' + n).addEventListener('blur', () => { if ($('#' + n).value) galat(n, CEK[n]()); }); $('#' + n).addEventListener('input', () => { if ($('#e-' + n).textContent) galat(n, CEK[n]()); }); });
F.addEventListener('input', () => { for (const n of ['nama', 'hp', 'alamat', 'patokan', 'tanggal', 'jam', 'catatan', 'metode', 'bayar']) if (F.elements[n]) K.isi[n] = F.elements[n].value; simpan(); });
F.addEventListener('change', e => { if (e.target.name === 'metode') ganti(); });
function ganti() { const m = metode(); $$('[data-jika]').forEach(d => d.hidden = d.dataset.jika !== m); nota(); if (m === 'kirim') { lihatPeta(); peta?.invalidateSize(); } }
function pulihkan() {
  const d = K.isi; for (const n of ['nama', 'hp', 'alamat', 'patokan', 'catatan', 'metode']) if (d[n]) F.elements[n].value = d[n];
  const akhir = new Date(hari + 'T12:00:00Z'); akhir.setUTCDate(akhir.getUTCDate() + 30);
  F.tanggal.min = hari; F.tanggal.max = akhir.toISOString().slice(0, 10); F.tanggal.value = d.tanggal >= hari && d.tanggal <= F.tanggal.max ? d.tanggal : hari;
  if (Array.isArray(d.lokasi)) lokasi = d.lokasi; else if (d.maps) { $('#maps').value = d.maps; ketLokasi('Link Google Maps dipakai sebagai titik lokasi.', true); }
}
F.addEventListener('submit', async e => {
  e.preventDefault(); const gagal = Object.keys(CEK).filter(n => !galat(n, CEK[n]()));
  if (gagal.length) { const el = $('#' + gagal[0]); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: tenang ? 'auto' : 'smooth' }); return; }
  if (!isiKeranjang().length) return;
  const b = $('.nota .kirim'); b.disabled = true; b.textContent = 'Menyiapkan pesanan...'; $('#e-kirim').textContent = '';
  try {
    const d = Object.fromEntries(new FormData(F)); d.item = isiKeranjang().map(x => ({ id: x.p.id, kg: x.kg, catatan: x.catatan })); d.total = total(); d.ref = K.ref;
    delete d.maps; if (d.metode === 'kirim') { if (lokasi) [d.lat, d.lng] = lokasi; else d.maps = K.isi.maps; }
    const o = await kirimPesan(d, P), url = wa(S.wa, pesanOrder(o));
    const { nama, hp, alamat, patokan, lokasi: l, maps } = K.isi; K = { item: {}, ref: baru(), isi: { nama, hp, alamat, patokan, lokasi: l, maps } }; simpan();
    F.hidden = true; $('.nota').hidden = true; const s = $('.beres'); s.hidden = false;
    s.innerHTML = `<h3 class="raksasa">Tinggal kirim.</h3><p>Nomor pesanan <b class="kode">${h(o.kode)}</b></p><p>Tekan kirim di WhatsApp supaya pesanan sampai ke admin.</p><div class="aks"><a class="tbl t-krem" target="_blank" rel="noopener">Buka WhatsApp</a><button type="button" class="tbl t-garis" data-ulang>Buat pesanan lagi</button></div>`;
    $('a', s).href = url; $('[data-ulang]', s).onclick = () => { s.hidden = true; F.hidden = false; $('.nota').hidden = false; F.catatan.value = ''; segarkan(); $('#harga').scrollIntoView(); };
    segarkan(); s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'center' });
    if (DEMO) $('a', s).click(); else location.href = url;
  } catch (g) {
    if (g.kode === 409) await segarkanData();
    nota(); $('#e-kirim').textContent = g.message;
  }
});

/* ---------- gerak ---------- */
const laci = $('.laci'), tblMenu = $('.menu');
function menu(b) { laci.classList.toggle('ada', b); laci.inert = !b; tblMenu.setAttribute('aria-expanded', b); document.body.style.overflow = b ? 'hidden' : ''; (b ? $('.tutup') : tblMenu).focus({ preventScroll: true }); }
tblMenu.onclick = () => menu(true); $('.tutup').onclick = $('.kaca').onclick = () => menu(false); $$('a', laci).forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (!laci.classList.contains('ada')) return; if (e.key === 'Escape') menu(false); if (e.key === 'Tab') { const f = $$('.panel a,.panel button', laci), i = e.shiftKey ? 0 : f.length - 1; if (document.activeElement === f[i]) { e.preventDefault(); f[f.length - 1 - i].focus(); } } });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ya'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8%' }); $$('.tampil', akar).forEach(e => io.observe(e));
let diOrder = false; new IntersectionObserver(es => { diOrder = es[0].isIntersecting; cekRingkas(); }).observe($('#pesan'));
function cekRingkas() { $('.ringkas').classList.toggle('ada', !diOrder && isiKeranjang().length > 0 && !akar.hidden); }
let petaIo; function lihatPeta() { if (petaIo) return pasangPeta(); petaIo = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) pasangPeta(); }, { rootMargin: '400px' }); petaIo.observe($('#peta')); }
const akhir = $('.panggung2'); let jadwal = false;
const gulir = () => { jadwal = false; $('.keatas').classList.toggle('ada', scrollY > innerHeight); if (tenang) return; const r = akhir.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) akhir.style.setProperty('--g', Math.min(1, (innerHeight - r.top) / r.height).toFixed(3)); };
addEventListener('scroll', () => { if (!jadwal) { jadwal = true; requestAnimationFrame(gulir); } }, { passive: true });
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !tenang) {
  $$('.magnet', akar).forEach(b => { b.onpointermove = e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; }; b.onpointerleave = () => b.style.transform = ''; });
}

/* ---------- mulai ---------- */
function pakai(d) { P = d.produk.filter(p => p.aktif !== 0); S = d.setelan; hari = kini().slice(0, 10); for (const id of Object.keys(K.item)) if (!prod(id)) delete K.item[id]; pasangPanggung(); pasangBagian(); pasangDaftar(); pasangToko(); segarkan(); }
let dipakai = '';
const inti = d => JSON.stringify([d.produk, d.setelan]);
async function segarkanData() { try { const d = await tokoBaru(); if (d && inti(d) !== dipakai) { dipakai = inti(d); pakai(d); } } catch {} }
async function mulai() {
  try { const d = await tokoCepat(); dipakai = inti(d); pakai(d); pulihkan(); ganti(); segarkanData(); if (!tenang && slides().length > 1) putar = setInterval(() => { if (!document.hidden && scrollY < innerHeight * .6) keSlide((slide + 1) % rel.children.length); }, 4500); }
  catch (g) { rel.innerHTML = `<div class="gagal"><b>${h(g.message)}</b><button class="tbl t-krem">Muat ulang</button></div>`; $('button', rel).onclick = () => location.reload(); }
}
mulai();
})();