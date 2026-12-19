/* veritabani.js — Supabase adresi ve anahtarı TEK yerde.
   Adres/anahtar değişirse sadece bu dosya düzenlenir (not: sayfaların <meta> CSP satırındaki connect-src adresi de ayrıca güncellenmelidir).
   Kullanım: supabase.min.js yüklendikten sonra (sırası önemli değil) sayfaya eklenir:
     <script src="ortaklar/veritabani.js?v=1"></script>
   Sayfa kodunda  db.from("tablo")…  doğrudan kullanılır; istemci ilk kullanımda otomatik oluşturulur.
   Adres/anahtar gerekirse VT.URL ve VT.KEY ile okunur. */
(function () {
  "use strict";
  var URL = "https://adylgqlzumwnzgehqjwf.supabase.co";
  var KEY = "sb_publishable_6FJPyl7rxOdLsjhqEWM4hA_6Ez9g2i4";
  window.VT = {
    URL: URL,
    KEY: KEY,
    OTURUM: "sb-adylgqlzumwnzgehqjwf-auth-token"   // supabase-js'in tarayıcıda oturumu sakladığı anahtar
  };
  var istemci = null;
  Object.defineProperty(window, "db", {
    configurable: true,
    get: function () {
      if (!istemci) {
        if (!window.supabase) throw new Error("Supabase kütüphanesi yüklenemedi.");
        istemci = window.supabase.createClient(URL, KEY);
      }
      return istemci;
    }
  });
})();
