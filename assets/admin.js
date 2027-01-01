(() => {
const { $, $$, h, rp, kg, tgl, foto, api, roti, wa, pesanBalas } = ATAS;
const akar = $('#admin'), ik = n => `<svg class="ik" aria-hidden="true"><use href="#a-${n}"/></svg>`;
const STATUS = { baru: 'Baru', diproses: 'Diproses', siap: 'Siap / dikirim', selesai: 'Selesai', batal: 'Batal' };
const GRUP = { utuh: 'Ayam utuh', potongan: 'Potongan', jeroan: 'Jeroan dan lainnya' };
let hal = 'pesanan', O = [], D = null, hari = '', jmlBaru = null, buka = null, saring = { status: '', kata: '', masa: '30' }, ubah = {}, putar;
const angkaDari = s => parseInt(String(s).replace(/\D/g, ''), 10);
const geser = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
async function aman(f, tombol) { if (tombol) tombol.disabled = true; try { return await f(); } catch (e) { if (e.kode === 401) pintu(); roti(e.message); return null; } finally { if (tombol) tombol.disabled = false; } }

function pintu() {
  clearInterval(putar);
  akar.innerHTML = `<div class="pintu"><form><svg viewBox="0 0 508 352" role="img" aria-label="ATAS"><use href="#logo"/></svg><h1>Masuk admin</h1><div><label for="sandi">Kata sandi</label><input id="sandi" type="password" autocomplete="current-password" required><p class="salah" role="alert"></p></div><button class="tbl t-merah">Masuk</button></form></div>`;
  const f = $('form', akar); f.onsubmit = async e => { e.preventDefault(); const b = $('button', f); b.disabled = true; try { await api('masuk', { sandi: $('#sandi').value }); rangka(); } catch (g) { $('.salah', f).textContent = g.message; b.disabled = false; } };
}
function rangka() {
  const m = (k, i, t) => `<button data-hal="${k}">${ik(i)}<span>${t}</span>${k === 'pesanan' ? '<i class="hit" hidden></i>' : ''}</button>`;
  akar.innerHTML = `<nav class="rel" aria-label="Menu admin"><svg class="lg" viewBox="0 0 508 352" aria-hidden="true"><use href="#logo"/></svg>${m('pesanan', 'nota', 'Pesanan')}${m('harga', 'harga', 'Harga')}${m('toko', 'toko', 'Toko')}<button class="akhir" data-keluar>${ik('keluar')}<span>Keluar</span></button></nav><main></main><div class="simpan"><span></span><div><button class="tbl" data-batalharga>Batal</button><button class="tbl t-krem" data-simpanharga>Simpan harga</button></div></div><dialog></dialog>`;
  $('.rel', akar).onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.keluar !== undefined) { await aman(() => api('keluar')); return pintu(); } if (Object.keys(ubah).length && b.dataset.hal !== 'harga') return roti('Simpan atau batalkan perubahan harga dulu.'); b.blur(); tampil(b.dataset.hal); };
  $('[data-batalharga]').onclick = () => { ubah = {}; harga(); }; $('[data-simpanharga]').onclick = simpanHarga;
  clearInterval(putar); putar = setInterval(() => { if (!document.hidden && !akar.hidden) cekBaru(); }, 20000);
  tampil(hal);
}
async function tampil(k) {
  hal = k; $$('.rel [data-hal]', akar).forEach(b => b.dataset.hal === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); scrollTo(0, 0);
  if (k === 'pesanan') { if (await ambil()) pesanan(); else cekBaru(); }
  else if (await aman(async () => D = await api('data'))) k === 'harga' ? harga() : toko();
}

/* ---------- pesanan ---------- */
async function ambil() {
  const n = saring.masa, r = await aman(() => api('pesanan', n === 'semua' ? {} : { dari: geser(hari || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }), 1 - n) }));
  if (!r) return false; O = r.pesanan; hari = r.hari; lencana(r.baru); return true;
}
function lencana(n) { const l = $('.hit', akar); if (l) { l.hidden = !n; l.textContent = n; } document.title = (n ? `(${n}) ` : '') + 'Admin ATAS'; if (jmlBaru !== null && n > jmlBaru) roti('Ada pesanan baru.'); jmlBaru = n; }
async function cekBaru() {
  const sibuk = akar.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  const dulu = JSON.stringify(O); if (!sibuk && await ambil() && hal === 'pesanan' && JSON.stringify(O) !== dulu) daftar(), ringkas();
}
function pesanan() {
  $('main', akar).innerHTML = `<div class="hal-atas"><h1>Pesanan</h1><button class="tbl t-garis" data-csv>Unduh untuk Excel</button></div><dl class="angka"></dl>
<div class="saring"><input type="search" placeholder="Cari nama, nomor, atau kode" aria-label="Cari pesanan" value="${h(saring.kata)}"><select aria-label="Rentang waktu">${[['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['semua', 'Semua']].map(([v, t]) => `<option value="${v}" ${v === saring.masa ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="tab"></div><div class="isi-psn"></div>`;
  $('[type=search]', akar).oninput = e => { saring.kata = e.target.value; daftar(); };
  $('.saring select', akar).onchange = async e => { saring.masa = e.target.value; if (await ambil()) { ringkas(); daftar(); } };
  $('[data-csv]').onclick = csv; ringkas(); daftar();
}
function ringkas() {
  const s = O.filter(o => o.status !== 'batal'), j = k => s.reduce((a, o) => a + k(o), 0), masa = { 1: 'hari ini', 7: '7 hari', 30: '30 hari', semua: 'semua' }[saring.masa];
  $('.angka', akar).innerHTML = [['Perlu diproses', O.filter(o => o.status === 'baru').length], [`Pesanan ${masa}`, s.length], ['Penjualan ayam', rp(j(o => o.subtotal))]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
const lolos = () => { const k = saring.kata.trim().toLowerCase(), a = k.replace(/\D/g, '').replace(/^0/, ''); return O.filter(o => (!saring.status || o.status === saring.status) && (!k || (o.nama + ' ' + o.kode).toLowerCase().includes(k) || (a.length > 3 && o.hp.includes(a)))); };
function daftar() {
  const n = s => O.filter(o => !s || o.status === s).length, l = lolos();
  $('.tab', akar).innerHTML = [['', 'Semua'], ...Object.entries(STATUS)].map(([k, t]) => `<button data-st="${k}" aria-pressed="${saring.status === k}">${t} ${n(k)}</button>`).join('');
  $$('.tab button', akar).forEach(b => b.onclick = () => { saring.status = b.dataset.st; daftar(); });
  $('.isi-psn', akar).innerHTML = l.length ? l.slice(0, 300).map(o => `<article class="psn" data-id="${o.id}"><button aria-expanded="${buka === o.id}"><span><b>${h(o.kode)}</b><small>${tgl(o.dibuat, { day: 'numeric', month: 'short' })}, ${o.dibuat.slice(11, 16).replace(':', '.')}</small></span><span class="pr"><b>${h(o.nama)}</b><small>${o.metode === 'kirim' ? 'Dikirim' : 'Ambil di store'} ${tgl(o.tanggal, { day: 'numeric', month: 'short' })}, ${h(o.jam)}</small></span><span class="it"><small>${o.item.map(i => h(i.nama) + ' ' + kg(i.kg)).join(', ')}</small></span><span class="nil">${rp(o.subtotal)}</span><span class="st ${o.status}">${STATUS[o.status]}</span></button>${buka === o.id ? rinci(o) : ''}</article>`).join('') : `<div class="kosong">${O.length ? 'Tidak ada pesanan yang cocok.' : 'Belum ada pesanan. Pesanan dari web akan muncul di sini.'}</div>`;
  $$('.psn', akar).forEach(el => { const o = O.find(x => x.id === +el.dataset.id); $('button', el).onclick = () => { buka = buka === o.id ? null : o.id; daftar(); $(`[data-id="${o.id}"] button`, akar).focus({ preventScroll: true }); }; if (buka === o.id) pasangRinci(el, o); });
}
function rinci(o) {
  const peta = /^https:\/\//.test(o.maps) ? o.maps : '';
  return `<div class="rinci"><div><table><tbody>${o.item.map(i => `<tr><td><b>${h(i.nama)}</b><small>${kg(i.kg)} x ${rp(i.harga)}</small>${i.catatan ? `<small>Catatan: ${h(i.catatan)}</small>` : ''}</td><td>${rp(i.jumlah)}</td></tr>`).join('')}</tbody><tfoot><tr><th>Subtotal</th><th>${rp(o.subtotal)}</th></tr></tfoot></table>
</div>
<dl><div><dt>WhatsApp pembeli</dt><dd>+${h(o.hp)}</dd></div>${o.metode === 'kirim' ? `<div><dt>Alamat</dt><dd>${h(o.alamat)}</dd></div>${o.patokan ? `<div><dt>Patokan</dt><dd>${h(o.patokan)}</dd></div>` : ''}` : '<div><dt>Pengambilan</dt><dd>Diambil di store</dd></div>'}<div><dt>Jadwal</dt><dd>${tgl(o.tanggal)}, ${h(o.jam)}</dd></div><div><dt>Cara bayar</dt><dd>${h(o.bayar)}</dd></div>${o.catatan ? `<div><dt>Catatan</dt><dd>${h(o.catatan)}</dd></div>` : ''}</dl>
<div class="aks"><select aria-label="Status pesanan">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>Status: ${t}</option>`).join('')}</select>${peta ? `<a class="tbl t-garis" target="_blank" rel="noopener" href="${h(peta)}">Buka lokasi di Google Maps</a>` : ''}<a class="tbl t-merah" target="_blank" rel="noopener" href="${h(wa(o.hp, pesanBalas(o)))}">Balas lewat WhatsApp</a></div></div>`;
}
function pasangRinci(el, o) {
  $('.aks select', el).onchange = async e => { const s = e.target.value; if (await aman(() => api('status', { id: o.id, status: s }))) { const d = o.status === 'baru', j = s === 'baru'; o.status = s; lencana(jmlBaru + (j - d)); ringkas(); daftar(); roti('Status disimpan.'); } else e.target.value = o.status; };
}
function format(i) { const n = angkaDari(i.value); i.value = isNaN(n) ? '' : n.toLocaleString('id-ID'); }
function csv() {
  // Tanda kutip di depan mencegah isi pembeli dibaca Excel sebagai rumus.
  const s = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const b = [['Kode', 'Tanggal', 'Jam', 'Status', 'Nama', 'WhatsApp', 'Metode', 'Alamat', 'Patokan', 'Lokasi', 'Jadwal', 'Waktu', 'Bayar', 'Rincian', 'Total kg', 'Total', 'Catatan'],
    ...lolos().map(o => [o.kode, o.dibuat.slice(0, 10), o.dibuat.slice(11, 16), STATUS[o.status], o.nama, o.hp, o.metode === 'kirim' ? 'Dikirim' : 'Diambil', o.alamat, o.patokan, o.maps, o.tanggal, o.jam, o.bayar, o.item.map(i => `${i.nama} ${kg(i.kg)}${i.catatan ? ' (' + i.catatan + ')' : ''}`).join('; '), o.item.reduce((a, i) => a + i.kg, 0).toLocaleString('id-ID'), o.subtotal, o.catatan])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + b.map(r => r.map(s).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `pesanan-atas-${hari}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- harga ---------- */
function harga() {
  $('main', akar).innerHTML = `<div class="hal-atas"><div><h1>Harga</h1><p>Terakhir disimpan ${tgl(D.setelan.harga_per)}. Harga di toko langsung berubah setelah disimpan.</p></div><button class="tbl t-garis" data-baru>Tambah produk</button></div>
${Object.entries(GRUP).map(([g, t]) => { const l = D.produk.filter(p => p.grup === g); return l.length ? `<section class="grup"><h2>${t}</h2><ul class="hrg">${l.map(p => `<li data-id="${p.id}" class="${p.aktif ? '' : 'mati'}">${p.foto ? `<img src="${h(foto(p.foto))}" alt="">` : `<span class="tnp" aria-hidden="true">${h(p.nama[0])}</span>`}<div><b>${h(p.nama)}</b><button type="button" data-ubah="${p.id}" aria-label="Atur ${h(p.nama)}">${p.aktif ? 'Atur produk' : 'Disembunyikan, atur'}</button></div><div class="rup"><input inputmode="numeric" aria-label="Harga ${h(p.nama)} per kg" value="${(ubah[p.id] ?? p.harga).toLocaleString('id-ID')}"></div></li>`).join('')}</ul></section>` : ''; }).join('')}
${D.riwayat.length ? `<section class="grup riw"><h2>Riwayat perubahan</h2><ul>${D.riwayat.map(r => `<li><span><b>${h(r.nama)}</b> ${rp(r.lama)} menjadi <b>${rp(r.baru)}</b></span><span>${tgl(r.waktu, { day: 'numeric', month: 'short' })}, ${r.waktu.slice(11, 16).replace(':', '.')}</span></li>`).join('')}</ul></section>` : ''}`;
  $$('.hrg li', akar).forEach(li => { const p = D.produk.find(x => x.id === +li.dataset.id), i = $('input', li); i.onfocus = () => i.select(); i.oninput = () => { format(i); const n = angkaDari(i.value); if (n === p.harga) delete ubah[p.id]; else ubah[p.id] = n || 0; li.classList.toggle('ubah', p.id in ubah); palang(); }; i.onkeydown = e => { if (e.key === 'Enter') { const s = $$('.hrg input', akar), k = s[s.indexOf(i) + 1]; k ? k.focus() : i.blur(); } }; li.classList.toggle('ubah', p.id in ubah); $('button', li).onclick = () => editor(p); });
  $('[data-baru]').onclick = () => editor(null); palang();
}
function palang() { const n = Object.keys(ubah).length, s = $('.simpan', akar); s.classList.toggle('ada', n > 0); if (n) $('span', s).textContent = `${n} harga diubah`; }
async function simpanHarga(e) { if (Object.values(ubah).some(n => n < 100)) return roti('Ada harga yang masih kosong.'); if (await aman(() => api('harga', { harga: ubah }), e.currentTarget)) { ubah = {}; roti('Harga baru sudah tampil di toko.'); await tampil('harga'); } }
function editor(p) {
  if (Object.keys(ubah).length) return roti('Simpan atau batalkan perubahan harga dulu.');
  const d = $('dialog', akar); let gambar = '';
  d.innerHTML = `<form><h2>${p ? h(p.nama) : 'Tambah produk'}</h2><img class="lihat" alt="" ${p?.foto ? `src="${h(foto(p.foto))}"` : 'hidden'}><div><label for="p-nama">Nama</label><input id="p-nama" required maxlength="60" value="${h(p?.nama)}"></div>${p ? '' : '<div><label for="p-harga">Harga per kg</label><div class="rup"><input id="p-harga" inputmode="numeric" required></div></div>'}<div><label for="p-grup">Kelompok</label><select id="p-grup">${Object.entries(GRUP).map(([k, t]) => `<option value="${k}" ${k === (p?.grup || 'potongan') ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div><label for="p-ket">Keterangan <small>(boleh kosong)</small></label><input id="p-ket" maxlength="160" value="${h(p?.ket)}"></div><div><label for="p-foto">Foto <small>(paling bagus PNG tanpa latar)</small></label><input id="p-foto" type="file" accept="image/png,image/jpeg,image/webp"></div><label class="cek"><input type="checkbox" id="p-aktif" ${!p || p.aktif ? 'checked' : ''}>Tampil di toko</label><div class="kakid">${p ? '<button type="button" class="tbl t-garis" data-hapus>Hapus</button>' : '<span></span>'}<div style="display:flex;gap:10px"><button type="button" class="tbl" data-tutup>Batal</button><button class="tbl t-merah">Simpan produk</button></div></div></form>`;
  const f = $('form', d); d.showModal(); $('[data-tutup]', d).onclick = () => d.close(); if (!p) $('#p-harga').oninput = e => format(e.target);
  $('#p-foto').onchange = async e => { const b = e.target.files[0]; if (!b) return; try { const g = await createImageBitmap(b), s = Math.min(1, 1000 / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = g.width * s; c.height = g.height * s; c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); gambar = c.toDataURL('image/webp', .86); if (!gambar.startsWith('data:image/webp')) gambar = c.toDataURL('image/png'); const l = $('.lihat', d); l.src = gambar; l.hidden = false; } catch { roti('Foto itu tidak bisa dibuka.'); } };
  let yakin = false; const hp = $('[data-hapus]', d); if (hp) hp.onclick = async () => { if (!yakin) { yakin = true; hp.textContent = 'Ketuk lagi untuk hapus'; return; } if (await aman(() => api('hapus_produk', { id: p.id }), hp)) { d.close(); roti('Produk dihapus.'); tampil('harga'); } };
  f.onsubmit = async e => { e.preventDefault(); const isi = { id: p?.id || 0, nama: $('#p-nama').value, grup: $('#p-grup').value, ket: $('#p-ket').value, aktif: $('#p-aktif').checked, harga: p ? 0 : angkaDari($('#p-harga').value), gambar }; if (await aman(() => api('produk', isi), $('.t-merah', f))) { d.close(); roti('Produk disimpan.'); tampil('harga'); } };
}

/* ---------- toko ---------- */
function toko() {
  const s = D.setelan, i = (k, t, x = '') => `<div><label for="s-${k}">${t}</label><input id="s-${k}" value="${h(s[k])}" ${x}></div>`;
  $('main', akar).innerHTML = `<div class="hal-atas"><h1>Toko</h1></div><form class="borang2"><label class="cek pnh"><input type="checkbox" id="s-buka" ${s.buka !== '0' ? 'checked' : ''}>Toko buka dan menerima pesanan</label>
${i('wa', 'Nomor WhatsApp admin', 'type="tel" inputmode="tel" required')}${i('jam', 'Jam buka <small>(boleh kosong)</small>', 'maxlength="200"')}
<div class="pnh"><label for="s-alamat">Alamat store</label><textarea id="s-alamat" maxlength="400">${h(s.alamat)}</textarea></div><div class="pnh">${i('maps', 'Link Google Maps store', 'inputmode="url"').slice(5, -6)}</div>
<div><label for="s-bayar">Cara bayar <small>(satu per baris)</small></label><textarea id="s-bayar">${h(s.bayar)}</textarea></div><div><label for="s-info">Info di bawah nota</label><textarea id="s-info" maxlength="300">${h(s.info)}</textarea></div><div><label for="s-waktu">Pilihan waktu kirim <small>(satu per baris, misalnya Pagi 06.00-09.00)</small></label><textarea id="s-waktu" maxlength="300">${h(s.waktu)}</textarea></div><div><label for="s-info_ongkir">Info ongkir <small>(misalnya tarif per jarak)</small></label><textarea id="s-info_ongkir" maxlength="300">${h(s.info_ongkir)}</textarea></div>
<div class="pnh"><button class="tbl t-merah">Simpan data toko</button></div></form>`;
  const f = $('.borang2', akar); f.onsubmit = async e => { e.preventDefault(); const d = { buka: $('#s-buka').checked }; for (const k of ['wa', 'jam', 'alamat', 'maps', 'bayar', 'info', 'waktu', 'info_ongkir']) d[k] = $('#s-' + k).value.trim(); if (await aman(() => api('setelan', d), $('.tbl', f))) { roti('Data toko disimpan.'); tampil('toko'); } };
}

async function mulai() { try { const r = await api('cek'); r.masuk ? rangka() : pintu(); } catch (e) { akar.innerHTML = `<div class="pintu"><form><h1>${h(e.message)}</h1><button class="tbl t-merah">Muat ulang</button></form></div>`; $('form', akar).onsubmit = x => { x.preventDefault(); mulai(); }; } }
mulai();
})();
