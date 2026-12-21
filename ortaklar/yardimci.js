/* yardimci.js — (1) Tüm dosya indirmelerinin TEK yolu (Yardimci.xlsx, yalnızca Excel) ve
   (2) sayfalarda ortak kullanılan küçük yardımcılar: $, esc, tr, toast, Yardimci.tarihTR, Yardimci.hucreMetni.
   Biçim (başlık, kenarlık, sütun genişliği, metin kaydırma, PDF modu) ortaklar/disa-aktar.js'ten gelir;
   bu dosya XLSX ve disa-aktar'ı gerektiğinde kendisi yükler, böylece her sayfa aynı görünümü verir.

   Kullanım:
     <script src="ortaklar/yardimci.js?v=1"></script>   (ortak.js'ten sonra)
     await Yardimci.xlsx("dosya_adi", [
       { ad: "Sayfa adı", basliklar: ["Sütun 1", "Sütun 2"], satirlar: [[1, "a"], [2, "b"]] },
       { ad: "Başka sayfa", nesneler: [{ alan: "değer" }, ...] }     // anahtarlar başlık olur
     ]);
*/
(function () {
  "use strict";
  if (window.Yardimci) return;

  var XLSX_URL = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
  var DISA_URL = "ortaklar/disa-aktar.js?v=5";

  function yukle(src) {
    return new Promise(function (ok, hata) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = function () { hata(new Error("Kütüphane yüklenemedi: " + src)); };
      document.head.appendChild(s);
    });
  }

  // XLSX ve disa-aktar hazır olana kadar bekler; XLSX sonradan geldiyse stil sarmalayıcısını uygular.
  function hazirla() {
    var x = window.XLSX ? Promise.resolve() : yukle(XLSX_URL);
    return x.then(function () {
      if (window.DisaAktar) { window.DisaAktar.xlsxDuzenle(); return; }
      return yukle(DISA_URL);
    });
  }

  // Hücre değerini Excel'e uygun metne/sayıya çevirir (nesne ve diziler JSON/metin olur, 32 000 karakter sınırı).
  function hucre(v) {
    if (v == null) return "";
    if (Array.isArray(v)) return v.join(", ");
    if (typeof v === "object") return JSON.stringify(v).slice(0, 32000);
    return v;
  }

  // Excel sayfa adı: en fazla 31 karakter, yasaklı karakterler yok.
  function sayfaAdi(ad) {
    return String(ad || "Sayfa").replace(/[\\\/?*\[\]:]/g, " ").trim().slice(0, 31) || "Sayfa";
  }

  window.Yardimci = {
    /**
     * Excel dosyası indirir.
     * @param {string} dosya  Dosya adı (.xlsx eklenir)
     * @param {Array} sayfalar  [{ad, basliklar, satirlar}] veya [{ad, nesneler}]
     */
    xlsx: function (dosya, sayfalar) {
      return hazirla().then(function () {
        var wb = XLSX.utils.book_new();
        (sayfalar || []).forEach(function (s) {
          var ws;
          if (s.nesneler) {
            ws = XLSX.utils.json_to_sheet(s.nesneler.map(function (r) {
              var o = {};
              Object.keys(r).forEach(function (k) { o[k] = hucre(r[k]); });
              return o;
            }));
          } else {
            ws = XLSX.utils.aoa_to_sheet([s.basliklar || []].concat((s.satirlar || []).map(function (r) {
              return (r || []).map(hucre);
            })));
          }
          XLSX.utils.book_append_sheet(wb, ws, sayfaAdi(s.ad));
        });
        var ad = String(dosya || "liste").replace(/[\\\/:*?"<>|]+/g, "-");
        XLSX.writeFile(wb, /\.xlsx$/i.test(ad) ? ad : ad + ".xlsx");
      });
    }
  };
})();

/* ===== Ortak küçük yardımcılar (tüm sayfalarda AYNI tanım) =====
   $("#id") ya da $(".sinif")  : document.querySelector            (id için mutlaka # yazılır)
   esc(s)                      : HTML'e güvenli metin (& < > " ')
   tr(s)                       : boşluksuz, Türkçe büyük harf (karşılaştırma anahtarı)
   toast("mesaj")              : <div id="toast"> içinde kısa bildirim (class "hide" / "on" ile)
   Yardimci.tarihTR("2026-12-31") -> "31.12.2026"
   Yardimci.hucreMetni(hucre)  : okunan Excel hücresini (tarih/saat dahil) metne çevirir
   sade(s)                     : Türkçe karakterleri sadeleştirip küçültür (ş→s, İ/ı→i …); arama ve kimlik üretimi için
   r2(n)                       : 2 ondalığa yuvarlar
   hkey(s)                     : başlık eşleştirme anahtarı (büyük harf, yalnızca harf/rakam) */
(function () {
  "use strict";
  var Y = window.Yardimci;
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  Y.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  Y.tr = function (s) { return String(s == null ? "" : s).trim().toLocaleUpperCase("tr-TR"); };
  Y.tarihTR = function (s) { return s ? String(s).split("-").reverse().join(".") : ""; };
  Y.hucreMetni = function (c) {
    if (c == null) return "";
    if (typeof c !== "object") return String(c);
    var pd = function (n) { return String(n).padStart(2, "0"); };
    if (c.t === "n" && c.z && window.XLSX && XLSX.SSF && XLSX.SSF.is_date(c.z)) {
      var p = XLSX.SSF.parse_date_code(c.v);
      if (p) {
        if (c.v < 1) return pd(p.H) + ":" + pd(p.M) + ":" + pd(p.S);
        var s = pd(p.d) + "." + pd(p.m) + "." + p.y;
        if (p.H || p.M || p.S) s += " " + pd(p.H) + ":" + pd(p.M) + (p.S ? ":" + pd(p.S) : "");
        return s;
      }
    }
    if (c.w !== undefined && c.w !== null) return String(c.w);
    return c.v === undefined || c.v === null ? "" : String(c.v);
  };
  Y.toast = function (m) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = m;
    t.classList.remove("hide"); t.classList.add("on");
    clearTimeout(Y.toast.h);
    Y.toast.h = setTimeout(function () { t.classList.add("hide"); t.classList.remove("on"); }, 4000);
  };
  var TR_A = "İIıÇçĞğÖöŞşÜü", TR_B = "iiiccggoossuu";
  Y.sade = function (s) { return String(s == null ? "" : s).replace(/[İIıÇçĞğÖöŞşÜü]/g, function (c) { return TR_B[TR_A.indexOf(c)]; }).toLowerCase(); };
  Y.r2 = function (n) { return Math.round(n * 100) / 100; };
  Y.hkey = function (s) { return Y.tr(s).replace(/[^\p{L}\p{N}]/gu, ""); };
  window.$ = function (s) { return document.querySelector(s); };
  window.esc = Y.esc; window.tr = Y.tr; window.toast = Y.toast;
  window.sade = Y.sade; window.r2 = Y.r2; window.hkey = Y.hkey;
  window.fmtTarih = function (iso) { return iso ? String(iso).split("-").reverse().join(".") : "—"; };
  window.fmtOran = function (n) { return window.r2(n).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const DRE = /^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:[ T]+(\d{1,2}):(\d{2}))?/;
  window.dkey = function (s) { var m = DRE.exec(s); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) : null; };
  window.parse = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
})();
