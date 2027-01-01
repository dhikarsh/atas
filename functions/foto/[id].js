// Foto produk yang diunggah admin.
export async function onRequestGet({ params, env }) {
  const f = await env.DB?.prepare('SELECT tipe, isi FROM foto WHERE id = ?').bind(params.id).first().catch(() => null);
  if (!f) return new Response('Foto tidak ada.', { status: 404 });
  return new Response(Uint8Array.from(atob(f.isi), c => c.charCodeAt(0)), { headers: { 'Content-Type': f.tipe, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
}
