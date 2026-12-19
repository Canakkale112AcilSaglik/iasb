/* cevrimdisi.js — Çevrimdışı çalışma: hizmet çalışanını (kökteki hizmet-calisani.js) kaydeder
   ve internet kesilince sayfanın altında küçük bir uyarı gösterir.
   Kullanım: <script src="ortaklar/cevrimdisi.js?v=1"></script>
   Not: hizmet çalışanı dosyası sitenin KÖK klasöründe kalmalıdır (klasöre taşınırsa sadece o klasörü kapsar). */
(function () {
  "use strict";
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("hizmet-calisani.js").catch(function () {});
  }
  var bar = null;
  function goster(cevrimici) {
    if (cevrimici) { if (bar) bar.style.display = "none"; return; }
    if (!bar) {
      bar = document.createElement("div");
      bar.textContent = "⚠️ İnternet bağlantısı yok — kayıtlı sayfalar gösteriliyor, veri güncellenemez.";
      bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#7a1f1f;color:#fff;font:600 13px system-ui,sans-serif;text-align:center;padding:6px 10px";
      document.body.appendChild(bar);
    }
    bar.style.display = "block";
  }
  window.addEventListener("offline", function () { goster(false); });
  window.addEventListener("online", function () { goster(true); });
  document.addEventListener("DOMContentLoaded", function () { if (navigator.onLine === false) goster(false); });
})();
