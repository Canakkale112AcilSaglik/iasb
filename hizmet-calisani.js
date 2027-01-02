// hizmet-calisani.js — Çanakkale 112 İASB portalı çevrimdışı çalışanı (sitenin kökünde durmalı; kaydı ortaklar/cevrimdisi.js yapar): önce ağ, çevrimdışıysa son önbellek. Sadece kendi dosyalarımız saklanır, veri saklanmaz.
const V = 'iasb-v30';
const DOSYALAR = ['./', 'index.html', 'ajanda.html', 'bulten.html', 'genel-bilgiler.html', 'bildirim.html', 'ambulans.html', 'arsiv.html', 'asos.html', 'ayniyat.html', 'askom-kararlari.html', 'ekip.html', 'bilgi-sistemleri.html', 'depo.html', 'disiplin.html', 'egitim.html', 'kalite.html', 'personel.html', 'tibbi-cihaz.html', 'teknikbirim.html', 'skkm.html', 'skkmbirim.html', 'sakom.html', 'bulten-uygulama.js?v=12', 'ortaklar/veritabani.js?v=1', 'ortaklar/yetki.js?v=2', 'ortaklar/ortak.js?v=4', 'ortaklar/ortak.css?v=2', 'ortaklar/birim-sayfasi.css?v=2', 'ortaklar/birim-sayfasi.js?v=1', 'ortaklar/cevrimdisi.js?v=1', 'ortaklar/disa-aktar.js?v=5', 'ortaklar/pdf-yazi-tipi.js?v=1', 'bulten-schema.json', 'bulten-template.pptx', 'apple-touch-icon.png', 'icon-maskable-512.png', 'manifest.json', 'icon-192.png', 'icon-512.png', 'logo-baslik.png', 'ortaklar/veri.js', 'ortaklar/karsilama.js', 'ortaklar/ekip-dashboard.js?v=1', 'ortaklar/yardimci.js?v=3', 'ortaklar/ekibe-gonder.js?v=1'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(r, { cache: 'no-cache', signal: AbortSignal.timeout(5000) }).then(res => {      // her seferinde sunucuya sorar (değişmediyse 304, hızlı); eski önbellekte takılmayı önler
      if (res.ok) { const kopya = res.clone(); caches.open(V).then(c => c.put(r, kopya)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('index.html')))
  );
});
