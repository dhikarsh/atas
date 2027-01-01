// Alat bersama untuk toko dan admin.
window.ATAS = (() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const angka = n => Math.round(n).toLocaleString('id-ID'), rp = n => 'Rp' + angka(n);
  const uang = n => `<i>Rp</i>${angka(n)}`;
  const kg = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' kg';
  const tgl = (s, o) => new Date(s.slice(0, 10) + 'T12:00:00').toLocaleDateString('id-ID', o || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const foto = (f, kecil) => /^(https:|\/foto\/)/.test(f) ? f : 'assets/foto/' + (kecil ? 'kecil/' : '') + encodeURIComponent(f);
  const SERVER = window.ATAS_DEMO ? '' : '/api', INGAT = 'atas-toko';
  const kini = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 19).replace('T', ' '); // WIB
  async function tanya(a, d, batas) {
    const c = new AbortController(), w = setTimeout(() => c.abort(), batas);
    try { const r = await fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a, d }), signal: c.signal }), j = await r.json(); if (!j.ok) throw Object.assign(new Error(j.pesan), { kode: j.kode }); return j; }
    finally { clearTimeout(w); }
  }
  // Untuk halaman admin: kesalahan jaringan diterjemahkan.
  const api = (a, d = {}) => tanya(a, d, 30000).catch(e => { throw e.name === 'AbortError' || e instanceof TypeError || e instanceof SyntaxError ? new Error('Server belum bisa dihubungi. Cek internet, lalu coba lagi.') : e; });
  // Data toko: salinan terakhir atau awal.json dulu supaya cepat, lalu yang terbaru dari server.
  async function tokoCepat() {
    if (SERVER) try { const s = JSON.parse(localStorage.getItem(INGAT)); if (s?.produk?.length) return s; } catch {}
    const r = await fetch('assets/awal.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('Daftar harga belum terbuka. Cek internet, lalu muat ulang.'); return r.json();
  }
  async function tokoBaru() { if (!SERVER) return null; const s = await tanya('toko', {}, 15000); try { localStorage.setItem(INGAT, JSON.stringify(s)); } catch {} return s; }
  const nomorWa = v => { const n = String(v).replace(/\D/g, ''); return n[0] === '0' ? '62' + n.slice(1) : n[0] === '8' ? '62' + n : n; };
  function susun(d, produk) {
    const item = d.item.map(b => { const p = produk.find(x => x.id === b.id); return { nama: p.nama, kg: b.kg, harga: p.harga, jumlah: Math.round(b.kg * p.harga), catatan: b.catatan }; }), w = kini();
    return { ...d, hp: nomorWa(d.hp), item, dibuat: w, subtotal: item.reduce((a, i) => a + i.jumlah, 0), maps: d.lat ? `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}` : d.maps,
      kode: `ATAS-${w.slice(2, 10).replace(/-/g, '')}-${d.ref.replace(/\W/g, '').slice(-4).toUpperCase()}` };
  }
  // Pesanan tidak boleh gagal karena server: kalau pencatatan macet, WhatsApp tetap terbuka.
  async function pesan(d, produk) {
    const o = susun(d, produk); if (!SERVER) return o;
    try { await tanya('pesan', { ...d, kode: o.kode }, 12000); } catch (e) { if (e.kode) throw e; }
    return o;
  }
  let t;
  function roti(teks) {
    let el = $('.roti'); if (!el) { el = document.createElement('div'); el.className = 'roti'; el.setAttribute('role', 'status'); document.body.append(el); }
    el.textContent = teks; requestAnimationFrame(() => el.classList.add('ada')); clearTimeout(t); t = setTimeout(() => el.classList.remove('ada'), 3200);
  }
  const wa = (no, teks) => 'https://wa.me/' + no + '?text=' + encodeURIComponent(teks);
  const satu = s => String(s).replace(/\s*\n\s*/g, ', ');
  const rincian = o => o.item.map((i, n) => `${n + 1}. ${i.nama}\n   ${kg(i.kg)} x ${rp(i.harga)} = ${rp(i.jumlah)}${i.catatan ? '\n   Catatan: ' + satu(i.catatan) : ''}`).join('\n');
  // Pesan dari pembeli ke admin.
  function pesanOrder(o) {
    const b = [`*PESANAN BARU - ATAS*`, `No. ${o.kode}`, `${tgl(o.dibuat)}, ${o.dibuat.slice(11, 16).replace(':', '.')} WIB`, '',
      '*PEMESAN*', `Nama: ${o.nama}`, `WhatsApp: +${o.hp}`, '', '*PESANAN*', rincian(o), '', `*Subtotal: ${rp(o.subtotal)}*`];
    if (o.metode === 'kirim') {
      b.push('Ongkir: menunggu info admin', '', '*DIKIRIM KE ALAMAT*', satu(o.alamat));
      if (o.patokan) b.push(`Patokan: ${o.patokan}`);
      b.push(`Titik lokasi: ${o.maps}`);
    } else b.push('', '*DIAMBIL DI STORE*');
    b.push('', `Jadwal: ${tgl(o.tanggal)}, ${o.jam}`, `Bayar: ${o.bayar}`);
    if (o.catatan) b.push(`Catatan: ${satu(o.catatan)}`);
    return b.join('\n');
  }
  // Balasan admin ke pembeli. Ongkir diketik admin di WhatsApp dan tidak dicatat.
  const pesanBalas = o => [`Halo ${o.nama}, ini ATAS Ayam Tasikmalaya.`, `Pesanan ${o.kode} sudah kami terima:`, '', rincian(o), '', `*Subtotal: ${rp(o.subtotal)}*`, '',
    `${o.metode === 'kirim' ? 'Dikirim' : 'Diambil'}: ${tgl(o.tanggal)}, ${o.jam}`, `Bayar: ${o.bayar}`, ...(o.metode === 'kirim' ? ['Ongkir: '] : [])].join('\n');
  return { api, pesanBalas, $, $$, h, rp, uang, angka, kg, tgl, foto, tokoCepat, tokoBaru, pesan, kini, roti, wa, pesanOrder };
})();
