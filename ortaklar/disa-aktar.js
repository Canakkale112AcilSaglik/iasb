/* disa-aktar.js — Excel ve PDF dışa aktarmayı tek dosyada toplar.

   GEREKENLER (bu dosyadan ÖNCE yüklenmeli):
     <script src="https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js"></script>
     <script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
     <script src="https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js"></script>
     <script src="disa-aktar.js"></script>
   (pdf-yazi-tipi.js aynı klasörde durmalı; PDF'te ilk tıklamada kendiliğinden yüklenir.)
   (Sadece Excel kullanan sayfada jsPDF satırları gerekmez, sadece PDF kullananda xlsx gerekmez.)

   1) EXCEL: XLSX.writeFile otomatik sarılır; mevcut "Excel'e aktar" kodlarına dokunmak gerekmez.
      Tüm hücrelerde metin kaydırma açılır, sütun genişliği ve satır yüksekliği içeriğe göre ayarlanır.

   2) PDF BUTONU: Excel butonunun yanına <button type="button" data-pdf="prev">PDF</button> konur;
      tıklanınca Excel butonu "PDF modunda" çalışır ve oluşan Excel kitabı aynı içerik/renklerle PDF olarak iner.

   3) HAZIR FONKSİYONLAR (isteğe bağlı, yeni yazılan butonlar için):
      DisaAktar.excel({ baslik, basliklar:[...], satirlar:[[...],...], dosya, sayfa })
      DisaAktar.pdf  ({ baslik, altBaslik, basliklar:[...], satirlar:[[...],...], dosya, yon:"l"|"p" })
      DisaAktar.excelTablo(tabloEl, { baslik, dosya })   // ekrandaki <table>'dan
      DisaAktar.pdfTablo(tabloEl,   { baslik, dosya })
      Tabloda dışarıda kalacak sütunun <th>'sine class="no-export" (örn. İşlem butonları sütunu) verilir.
*/
(function () {
  "use strict";
  if (window.DisaAktar) return;
  /* Dışa aktarma düğmeleri: Excel ve PDF kutusuz ikon olarak gösterilir, üzerine gelince ipucu çıkar.
     Excel ile PDF her zaman yan yana tutulur (dx-grp). */
  (function () {
    var st = document.createElement("style");
    st.textContent =
      ".dx-grp{display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;white-space:nowrap;vertical-align:middle}" +
      ".dx-ico{display:inline-flex!important;align-items:center;justify-content:center;width:34px;min-width:34px;height:34px;padding:0!important;margin:0;line-height:0;cursor:pointer;background:none!important;border:0!important;box-shadow:none!important;border-radius:6px!important;transition:transform .12s}" +
      ".dx-ico:hover{transform:scale(1.12);filter:none!important;background:none!important}" +
      ".dx-ico:focus-visible{outline:2px solid #2563eb;outline-offset:2px}" +
      ".dx-ico svg{width:32px;height:32px;display:block;pointer-events:none}";
    (document.head || document.documentElement).appendChild(st);
  })();

  var D = (window.DisaAktar = {});

  /* ============================== ORTAK ============================== */
  function tarihSaat() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function dosyaAdi(ad, uzanti) {
    ad = String(ad || "liste").replace(/[\\\/:*?"<>|]+/g, "-").trim() || "liste";
    return /\.[a-z0-9]{2,4}$/i.test(ad) ? ad : ad + "." + uzanti;
  }
  function dizi(satirlar) {
    return (satirlar || []).map(function (r) {
      return (r || []).map(function (h) { return h == null ? "" : h; });
    });
  }

  /* ========================= 1) EXCEL DÜZENLEYİCİ ========================= */
  /* XLSX sonradan yüklenirse de (yardimci.js) çağrılabilsin diye sarmalayıcı bir fonksiyon olarak tanımlanır. */
  D.xlsxDuzenle = function () {
    if (typeof XLSX === "undefined" || XLSX.__duzenKuruldu) return;

    var MAX_GENISLIK = 60;   // karakter; bundan uzun metinler alt satıra kaydırılır
    var MIN_GENISLIK = 8;
    var SATIR_PT = 15;       // bir satırın yüksekliği (punto)

    function metin(c) {
      if (c == null || c.v == null) return "";
      if (c.t === "n" && c.w) return String(c.w);
      return String(c.v);
    }
    function uzunluk(satir) {
      var n = 0;
      for (var i = 0; i < satir.length; i++) {
        var k = satir.charCodeAt(i);
        n += k > 0x2E80 ? 2 : (k >= 65 && k <= 90) || k === 304 || k === 350 || k === 286 || k === 199 || k === 214 || k === 220 ? 1.15 : 1;
      }
      return n;
    }
    function enUzunSatir(t) {
      var m = 0, p = t.split(/\r?\n/);
      for (var i = 0; i < p.length; i++) { var u = uzunluk(p[i]); if (u > m) m = u; }
      return m;
    }
    function satirSayisi(t, genislik) {
      var top = 0, p = t.split(/\r?\n/);
      for (var i = 0; i < p.length; i++) top += Math.max(1, Math.ceil(uzunluk(p[i]) / Math.max(1, genislik)));
      return top;
    }

    function sayfayiDuzenle(ws) {
      if (!ws || !ws["!ref"]) return;
      var aralik = XLSX.utils.decode_range(ws["!ref"]);
      var birlesik = {};
      (ws["!merges"] || []).forEach(function (m) {
        for (var r = m.s.r; r <= m.e.r; r++) for (var c = m.s.c; c <= m.e.c; c++) birlesik[r + "," + c] = true;
      });

      // Sütun genişlikleri (birleşik hücreler hesaba katılmaz)
      var genis = [], cols = ws["!cols"] || [];
      for (var C = aralik.s.c; C <= aralik.e.c; C++) {
        var enUzun = 0;
        for (var R = aralik.s.r; R <= aralik.e.r; R++) {
          if (birlesik[R + "," + C]) continue;
          var h = ws[XLSX.utils.encode_cell({ r: R, c: C })];
          if (!h) continue;
          var u = enUzunSatir(metin(h));
          if (u > enUzun) enUzun = u;
        }
        var mevcut = cols[C] && (cols[C].wch || (cols[C].wpx ? cols[C].wpx / 7 : 0)) || 0;
        var w = Math.max(MIN_GENISLIK, Math.min(MAX_GENISLIK, Math.ceil(enUzun) + 2));
        if (mevcut > w) w = mevcut;   // elle verilmiş daha geniş değer korunur
        cols[C] = Object.assign({}, cols[C], { wch: w });
        genis[C] = w;
      }
      ws["!cols"] = cols;

      // Metin kaydırma + satır yüksekliği
      var rows = ws["!rows"] || [];
      for (var R2 = aralik.s.r; R2 <= aralik.e.r; R2++) {
        var satir = 1;
        for (var C2 = aralik.s.c; C2 <= aralik.e.c; C2++) {
          var ad = XLSX.utils.encode_cell({ r: R2, c: C2 });
          var hc = ws[ad];
          if (!hc || hc.v == null) continue;
          var s = hc.s || {};
          hc.s = Object.assign({}, s, { alignment: Object.assign({ vertical: "top" }, s.alignment, { wrapText: true }) });
          if (!birlesik[R2 + "," + C2]) {
            var t = metin(hc);
            if (t) satir = Math.max(satir, satirSayisi(t, (genis[C2] || MIN_GENISLIK) - 1));
          }
        }
        if (satir > 1) {
          var yuk = Math.min(409, satir * SATIR_PT);
          var oncekiSatir = rows[R2] || {};
          rows[R2] = Object.assign({}, oncekiSatir, { hpt: Math.max(oncekiSatir.hpt || 0, yuk) });
        }
      }
      ws["!rows"] = rows;
    }

    function kitabiDuzenle(wb) {
      if (!wb || !wb.Sheets || wb.__duzenlendi) return;
      Object.keys(wb.Sheets).forEach(function (ad) {
        try { sayfayiDuzenle(wb.Sheets[ad]); } catch (e) { /* düzenleme başarısız olursa dosya yine de indirilir */ }
      });
      wb.__duzenlendi = true;
    }

    ["writeFile", "writeFileXLSX"].forEach(function (ad) {
      var asil = XLSX[ad];
      if (typeof asil !== "function") return;
      XLSX[ad] = function (wb, dosya) {
        kitabiDuzenle(wb);
        // PDF butonu Excel butonunu "PDF modunda" tıklattıysa aynı kitap PDF olarak indirilir
        if (D.pdfMod) { D.pdfMod = false; D.pdfKitap(wb, dosya); return; }
        return asil.apply(XLSX, arguments);
      };
    });
    XLSX.__duzenKuruldu = true;
  };
  D.xlsxDuzenle();

  /* ========================= 2) HAZIR EXCEL FONKSİYONU ========================= */
  D.excel = function (o) {
    o = o || {};
    if (typeof XLSX === "undefined") { alert("Excel kütüphanesi (xlsx-js-style) yüklenmemiş."); return; }
    var bas = o.basliklar || [], sat = dizi(o.satirlar), n = Math.max(bas.length, sat[0] ? sat[0].length : 0);
    var aoa = [], basSatir = 0;
    if (o.baslik) { aoa.push([o.baslik]); basSatir = 1; }
    aoa.push(bas);
    sat.forEach(function (r) { aoa.push(r); });

    var ws = XLSX.utils.aoa_to_sheet(aoa);
    var kenar = { style: "thin", color: { rgb: "BFBFBF" } };
    var cerceve = { top: kenar, bottom: kenar, left: kenar, right: kenar };

    if (o.baslik && n > 0) {
      ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: n - 1 } }];
      ws["A1"].s = { font: { bold: true, sz: 14 }, alignment: { vertical: "center" } };
    }
    for (var C = 0; C < n; C++) {
      var hb = ws[XLSX.utils.encode_cell({ r: basSatir, c: C })];
      if (hb) hb.s = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: o.baslikRenk || "1F4E79" } }, border: cerceve, alignment: { vertical: "center" } };
      for (var R = basSatir + 1; R < aoa.length; R++) {
        var h = ws[XLSX.utils.encode_cell({ r: R, c: C })];
        if (h) h.s = { border: cerceve };
      }
    }
    if (bas.length && aoa.length > basSatir + 1) {
      ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: basSatir, c: 0 }, e: { r: aoa.length - 1, c: n - 1 } }) };
    }

    var wb = XLSX.utils.book_new();
    var sayfa = String(o.sayfa || o.baslik || "Liste").replace(/[\[\]:*?\/\\]/g, " ").substring(0, 31) || "Liste";
    XLSX.utils.book_append_sheet(wb, ws, sayfa);
    XLSX.writeFile(wb, dosyaAdi(o.dosya || o.baslik, "xlsx"));   // sarılı writeFile düzenlemeyi yapar
  };

  /* ========================= 3) PDF ========================= */
  // Türkçe karakterler için gömülecek font (Helvetica ş, ğ, İ, ı gösteremez).
  // Font, sayfa CSP'sine takılmasın diye fetch ile değil, <script> ile (pdf-yazi-tipi.js) ilk PDF'te yüklenir.
  D.fontYol = "ortaklar/pdf-yazi-tipi.js?v=1";
  var fontOnbellek = null;
  function fontYukle() {
    if (window.DisaFont) return Promise.resolve(window.DisaFont);
    if (fontOnbellek) return fontOnbellek;
    fontOnbellek = new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = D.fontYol;
      s.onload = function () { ok(window.DisaFont || null); };
      s.onerror = function () {
        console.warn("PDF fontu (pdf-yazi-tipi.js) yüklenemedi, Türkçe karakterler sadeleştirilecek.");
        fontOnbellek = null; ok(null);
      };
      document.head.appendChild(s);
    });
    return fontOnbellek;
  }
  var TR = { "ş": "s", "Ş": "S", "ğ": "g", "Ğ": "G", "ı": "i", "İ": "I", "ç": "c", "Ç": "C", "ö": "o", "Ö": "O", "ü": "u", "Ü": "U" };
  function trSade(s) { return String(s).replace(/[şŞğĞıİçÇöÖüÜ]/g, function (k) { return TR[k]; }); }

  D.pdf = function (o) {
    o = o || {};
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) { alert("PDF kütüphanesi (jsPDF) yüklenmemiş."); return Promise.reject(new Error("jsPDF yok")); }

    var bas = (o.basliklar || []).map(String);
    var sat = dizi(o.satirlar).map(function (r) { return r.map(String); });
    var n = Math.max(bas.length, sat[0] ? sat[0].length : 0);
    var yon = o.yon || (n > 6 ? "l" : "p");
    var punto = o.punto || (n > 14 ? 6 : n > 10 ? 7 : n > 7 ? 8 : 9);
    var renk = o.baslikRenk || [31, 78, 121];
    if (typeof renk === "string") {
      var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(renk);
      renk = m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [31, 78, 121];
    }

    return fontYukle().then(function (f) {
      var doc = new J({ orientation: yon, unit: "pt", format: "a4" });
      var aile = "helvetica", tr = function (s) { return s; };
      if (f) {
        doc.addFileToVFS("DejaVuSans.ttf", f.normal);
        doc.addFont("DejaVuSans.ttf", "DejaVu", "normal");
        doc.addFileToVFS("DejaVuSans-Bold.ttf", f.bold);
        doc.addFont("DejaVuSans-Bold.ttf", "DejaVu", "bold");
        aile = "DejaVu";
      } else {
        tr = trSade;
      }
      var kenar = 30, sayfaG = doc.internal.pageSize.getWidth();

      var y = 36;
      if (o.baslik) {
        doc.setFont(aile, "bold"); doc.setFontSize(14);
        doc.text(tr(o.baslik), kenar, y);
        y += 16;
      }
      doc.setFont(aile, "normal"); doc.setFontSize(8); doc.setTextColor(100);
      var alt = (o.altBaslik ? o.altBaslik + "  •  " : "") + "Oluşturma: " + tarihSaat() + "  •  " + sat.length + " kayıt";
      doc.text(tr(alt), kenar, y);
      doc.setTextColor(0);
      y += 10;

      // Kısa içerikli sütunlar sadece gerektiği kadar yer alsın, uzunlar kalanı paylaşsın
      var colStyles = {};
      for (var C = 0; C < n; C++) {
        var enUzun = (bas[C] || "").length;
        for (var R = 0; R < Math.min(sat.length, 200); R++) enUzun = Math.max(enUzun, (sat[R][C] || "").length);
        if (enUzun <= 12) colStyles[C] = { cellWidth: "wrap" };
      }

      doc.autoTable({
        head: bas.length ? [bas.map(tr)] : undefined,
        body: sat.map(function (r) { return r.map(tr); }),
        startY: y,
        margin: { left: kenar, right: kenar, top: 36, bottom: 34 },
        styles: { font: aile, fontSize: punto, cellPadding: 3, overflow: "linebreak", valign: "top", lineWidth: 0.3, lineColor: [200, 200, 200] },
        headStyles: { fillColor: renk, textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        columnStyles: colStyles,
        showHead: "everyPage"
      });

      var top = doc.getNumberOfPages(), yuk = doc.internal.pageSize.getHeight();
      for (var i = 1; i <= top; i++) {
        doc.setPage(i);
        doc.setFont(aile, "normal"); doc.setFontSize(8); doc.setTextColor(120);
        doc.text(tr("Sayfa " + i + " / " + top), sayfaG - kenar, yuk - 16, { align: "right" });
        if (o.altBilgi) doc.text(tr(o.altBilgi), kenar, yuk - 16);
      }
      doc.save(dosyaAdi(o.dosya || o.baslik, "pdf"));
    });
  };


  /* ===================== 3b) EXCEL KİTABINDAN PDF (PDF butonları) =====================
     Sayfadaki "Excel" butonu XLSX.writeFile'a bir kitap verir; PDF butonu aynı butonu PDF modunda
     tıklatır ve o kitabı (renkler, birleşik hücreler, çok sayfalı olanlar dahil) PDF'e çevirir.
     Buton: <button type="button" data-pdf="prev">PDF</button>  (Excel butonunun hemen sağına konur) */
  function rgb(h) {
    if (!h) return null;
    h = String(h).replace(/^#/, "");
    if (h.length === 8) h = h.slice(2);
    if (h.length !== 6) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function gosterim(c) {
    if (!c || c.v == null) return "";
    if (c.t === "b") return c.v ? "Evet" : "Hayır";
    if (c.t === "n") {
      var z = c.z || "", v = c.v;
      if (z && z !== "General" && XLSX.SSF && XLSX.SSF.is_date(z)) { try { return XLSX.utils.format_cell(c); } catch (e) {} }
      if (/%/.test(z)) {
        var dp = (/\.(0+)/.exec(z) || [0, ""])[1].length;
        return (v * 100).toLocaleString("tr-TR", { minimumFractionDigits: dp, maximumFractionDigits: dp }) + "%";
      }
      if (z && z !== "General") {
        var dc = (/\.(0+)/.exec(z) || [0, ""])[1].length;
        return v.toLocaleString("tr-TR", { minimumFractionDigits: dc, maximumFractionDigits: dc, useGrouping: /#,##0/.test(z) });
      }
      return v.toLocaleString("tr-TR", { maximumFractionDigits: 6, useGrouping: false });
    }
    if (c.t === "d" && c.v instanceof Date) {
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      return p(c.v.getDate()) + "." + p(c.v.getMonth() + 1) + "." + c.v.getFullYear();
    }
    return String(c.v);
  }
  function sayfaVerisi(ws) {
    var ref = XLSX.utils.decode_range(ws["!ref"]);
    var nR = ref.e.r + 1, nC = ref.e.c + 1, birles = {}, kapali = {};
    (ws["!merges"] || []).forEach(function (m) {
      birles[m.s.r + "," + m.s.c] = { cs: m.e.c - m.s.c + 1, rs: m.e.r - m.s.r + 1 };
      for (var r = m.s.r; r <= m.e.r; r++) for (var c = m.s.c; c <= m.e.c; c++)
        if (r !== m.s.r || c !== m.s.c) kapali[r + "," + c] = true;
    });
    var cols = ws["!cols"] || [], wch = [];
    for (var c0 = 0; c0 < nC; c0++) wch.push((cols[c0] && cols[c0].wch) || 10);
    var satirlar = [];
    for (var R = 0; R < nR; R++) {
      var hucreler = [], bos = true, beyaz = false;
      for (var C = 0; C < nC; C++) {
        if (kapali[R + "," + C]) continue;
        var cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
        var txt = gosterim(cell);
        if (txt !== "") bos = false;
        var st = (cell && cell.s) || {}, stil = {};
        var fill = st.fill && st.fill.fgColor && rgb(st.fill.fgColor.rgb);
        var fc = st.font && st.font.color && rgb(st.font.color.rgb);
        if (fill) stil.fillColor = fill;
        if (fc) stil.textColor = fc;
        if (st.font && st.font.bold) stil.fontStyle = "bold";
        var h = st.alignment && st.alignment.horizontal;
        if (h) stil.halign = h === "center" ? "center" : h === "right" ? "right" : "left";
        if (C === 0 && fc && fc[0] === 255 && fc[1] === 255 && fc[2] === 255) beyaz = true;
        /* Excel'de kenarlığı olmayan hücre (başlık satırları) PDF'te de kenarlıksız çıkar */
        if (!st.border) stil.lineWidth = 0;
        var d = { content: txt, styles: stil }, b = birles[R + "," + C];
        if (b) { if (b.cs > 1) d.colSpan = b.cs; if (b.rs > 1) d.rowSpan = b.rs; }
        hucreler.push(d);
      }
      satirlar.push({ hucreler: hucreler, bos: bos, beyaz: beyaz });
    }
    return { satirlar: satirlar, wch: wch, nC: nC, tekSayfa: !!ws["!tekSayfa"] };
  }

  D.pdfKitap = function (wb, dosya) {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) { alert("PDF kütüphanesi (jsPDF) yüklenemedi."); return Promise.reject(new Error("jsPDF yok")); }
    var adlar = (wb.SheetNames || []).filter(function (n) { return wb.Sheets[n] && wb.Sheets[n]["!ref"]; });
    if (!adlar.length) { alert("Aktarılacak veri yok."); return Promise.resolve(); }
    var veriler = adlar.map(function (n) { return sayfaVerisi(wb.Sheets[n]); });

    return fontYukle().then(function (f) {
      var KENAR = 28, A4 = { p: [595.28, 841.89], l: [841.89, 595.28] };
      var aile = "helvetica", tr = function (s) { return s; };
      var doc = null;
      if (!f) tr = trSade;

      /* Yazı tipini bir belgeye ekler (ölçüm yapılan geçici belgeler için de aynı) */
      function yaziEkle(d) {
        if (!f) return "helvetica";
        d.addFileToVFS("DejaVuSans.ttf", f.normal); d.addFont("DejaVuSans.ttf", "DejaVu", "normal");
        d.addFileToVFS("DejaVuSans-Bold.ttf", f.bold); d.addFont("DejaVuSans-Bold.ttf", "DejaVu", "bold");
        return "DejaVu";
      }
      /* Tablo seçenekleri (çizim ve ölçüm aynı ayarları kullanır) */
      function tabloSecenek(v, yon, fs, cs, toplam, olcek, basSatir, kisa) {
        return {
          head: basSatir ? v.satirlar.slice(0, basSatir).map(kisa) : undefined,
          body: v.satirlar.slice(basSatir).map(kisa),
          startY: 54,
          margin: { left: KENAR, right: KENAR, top: 34, bottom: 34 },
          theme: "plain",
          tableWidth: toplam * olcek,
          styles: { font: aile, fontSize: fs, cellPadding: 2.5, overflow: "linebreak", valign: "middle", lineWidth: 0.3, lineColor: [203, 213, 225], textColor: [28, 36, 48] },
          columnStyles: cs,
          showHead: "everyPage"
        };
      }

      veriler.forEach(function (v, si) {
        var dene = function (fs) { var t = 0; v.wch.forEach(function (w) { t += w * 0.6 * fs + 5; }); return t; };
        var yon = dene(8) > A4.p[0] - 2 * KENAR ? "l" : "p";
        var avail = A4[yon][0] - 2 * KENAR;
        var fs = 9; while (fs > 5.5 && dene(fs) > avail) fs -= 0.5;
        var toplam = dene(fs), olcek = toplam > avail ? avail / toplam : 1;
        var cs = {};
        v.wch.forEach(function (w, i) { cs[i] = { cellWidth: (w * 0.6 * fs + 5) * olcek }; });

        var hSay = 0;
        while (hSay < 2 && hSay < v.satirlar.length && v.satirlar[hSay].beyaz) hSay++;
        var hazirla = function (r) {
          if (r.bos) return [{ content: "", colSpan: v.nC, styles: { minCellHeight: 4, cellPadding: 0, lineWidth: 0, fillColor: [255, 255, 255] } }];
          return r.hucreler.map(function (h) {
            var o = { content: tr(h.content), styles: h.styles };
            if (h.colSpan) o.colSpan = h.colSpan;
            if (h.rowSpan) o.rowSpan = h.rowSpan;
            return o;
          });
        };
        var kisa = hazirla;

        /* Tek sayfaya sığması istenen sayfada (ör. Vaka Formu) yazı boyutu sayfa bitene kadar küçültülür */
        if (v.tekSayfa) {
          var ft = fs;
          while (ft > 4) {
            var olcum = new J({ orientation: yon, unit: "pt", format: "a4" });
            var oAile = yaziEkle(olcum);
            var ofs = ft, ocs = {};
            var oToplam = 0; v.wch.forEach(function (w) { oToplam += w * 0.6 * ofs + 5; });
            var oOlcek = oToplam > avail ? avail / oToplam : 1;
            v.wch.forEach(function (w, i) { ocs[i] = { cellWidth: (w * 0.6 * ofs + 5) * oOlcek }; });
            var secO = tabloSecenek(v, yon, ofs, ocs, oToplam, oOlcek, hSay, kisa);
            secO.styles.font = oAile;
            olcum.autoTable(secO);
            if (olcum.getNumberOfPages() <= 1) break;
            ft -= 0.5;
          }
          if (ft !== fs) { fs = ft; toplam = dene(fs); olcek = toplam > avail ? avail / toplam : 1; cs = {}; v.wch.forEach(function (w, i) { cs[i] = { cellWidth: (w * 0.6 * fs + 5) * olcek }; }); }
        }

        if (!doc) {
          doc = new J({ orientation: yon, unit: "pt", format: "a4" });
          aile = yaziEkle(doc);
        } else {
          doc.addPage("a4", yon);
        }

        doc.setFont(aile, "bold"); doc.setFontSize(12); doc.setTextColor(20, 33, 59);
        doc.text(tr(adlar[si]), KENAR, 32);
        doc.setFont(aile, "normal"); doc.setFontSize(8); doc.setTextColor(100);
        doc.text(tr("Oluşturma: " + tarihSaat() + "  •  " + v.satirlar.length + " satır"), KENAR, 44);
        doc.setTextColor(0);

        var sec = tabloSecenek(v, yon, fs, cs, toplam, olcek, hSay, kisa);
        sec.styles.font = aile;
        doc.autoTable(sec);
      });

      var top = doc.getNumberOfPages();
      for (var i = 1; i <= top; i++) {
        doc.setPage(i);
        var pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight();
        doc.setFont(aile, "normal"); doc.setFontSize(8); doc.setTextColor(120);
        doc.text(tr("Sayfa " + i + " / " + top), pw - KENAR, ph - 16, { align: "right" });
      }
      doc.save(dosyaAdi(String(dosya || "liste").replace(/\.xlsx?$/i, ""), "pdf"));
    });
  };


  // PDF butonları: Excel butonunun hemen sağındaki <button data-pdf="prev"> (ya da data-pdf="<excel buton id>")
  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest("[data-pdf]");
    if (!b) return;
    var k = b.getAttribute("data-pdf");
    var hedef = k === "prev" ? b.previousElementSibling : document.getElementById(k);
    if (!hedef) return;
    ev.preventDefault();
    D.pdfMod = true;
    try { hedef.click(); } finally { D.pdfMod = false; }
  }, true);


  /* ===================== 3d) ORTAK EXCEL STİLİ + KOPYALAMA (tüm sayfalar bunu kullanır) =====================
     DisaAktar.stilUygula(ws, aoa, merges)            : başlık / banner / TOPLAM / EVET-HAYIR vb. satırları biçimlendirir
     DisaAktar.excelAoa(aoa, ad, sayfa, merges, ekStil): tek sayfalık Excel indirir (ad_YYYYMMDD.xlsx)
     DisaAktar.tsv(aoa) / DisaAktar.kopyala(aoa, msgEl): tablo verisini Excel'e yapıştırılabilir metin olarak panoya kopyalar */
  D.stilUygula = function (ws, aoa, merges) {
    if (!ws || !aoa || !aoa.length) return;
    const maxC = Math.max(1, ...aoa.map(r => r.length));
    const bd = { style: "thin", color: { rgb: "CBD5E1" } };
    const border = { top: bd, bottom: bd, left: bd, right: bd };
    const bdTopMed = { top: { style: "medium", color: { rgb: "1E2F4F" } }, bottom: bd, left: bd, right: bd };
    const sHdr = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "1E2F4F" } }, alignment: { vertical: "center", horizontal: "center", wrapText: true }, border };
    const sBanner = { font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "12233F" } }, fill: { fgColor: { rgb: "DCE6F1" } }, alignment: { vertical: "center", horizontal: "left" }, border };
    const sSum = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "12233F" } }, fill: { fgColor: { rgb: "DDE8FA" } }, alignment: { vertical: "center" }, border: bdTopMed };
    const sOrt = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "146C3A" } }, fill: { fgColor: { rgb: "E6F4EC" } }, alignment: { vertical: "center" }, border };
    const sGun = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "8A5A00" } }, fill: { fgColor: { rgb: "FFF4D6" } }, alignment: { vertical: "center" }, border };
    const sOk = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "146C3A" } }, fill: { fgColor: { rgb: "E6F6EC" } }, alignment: { vertical: "center", horizontal: "center" }, border };
    const sBad = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "B42318" } }, fill: { fgColor: { rgb: "FDECEC" } }, alignment: { vertical: "center", horizontal: "center" }, border };
    const sWarn = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "8A5A00" } }, fill: { fgColor: { rgb: "FFF4D6" } }, alignment: { vertical: "center", horizontal: "center" }, border };
    const ikiSatirHdr = Array.isArray(merges) && merges.some(m => m.s && m.e && m.s.r === 0 && m.e.r === 1);
    const rowsMeta = [];
    let sonrakiHdr = false;
    for (let R = 0; R < aoa.length; R++) {
      const row = aoa[R] || [];
      const dolu = row.filter(v => String(v ?? "").trim() !== "").length;
      const ilk = String(row[0] ?? "").trim().toLocaleUpperCase("tr-TR");
      if (dolu === 0) { rowsMeta.push({ hpt: 12 }); sonrakiHdr = false; continue; }
      const isBanner = maxC > 2 && dolu === 1 && String(row[0] ?? "").trim() !== "" && R < aoa.length - 1 && (aoa[R + 1] || []).filter(v => String(v ?? "").trim() !== "").length > 1;
      const isHdr = (!isBanner && (R === 0 || (ikiSatirHdr && R === 1) || sonrakiHdr));
      sonrakiHdr = isBanner;
      const isOrt = !isHdr && ilk.startsWith("VAKA BAŞI");
      const isGun = !isHdr && ilk.startsWith("GÜNLÜK ORTALAMA");
      const isSum = !isHdr && !isOrt && !isGun && (ilk === "TOPLAM" || ilk.includes("TOPLAM") || ilk.startsWith("12 TEMEL FORM"));
      rowsMeta.push({ hpt: isHdr ? 26 : isBanner ? 22 : (isSum || isOrt || isGun) ? 20 : 18 });
      for (let C = 0; C < maxC; C++) {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        if (!ws[addr]) ws[addr] = { t: "s", v: "" };
        const cell = ws[addr], raw = cell.v, txt = String(raw ?? "").trim(), up = txt.toLocaleUpperCase("tr-TR");
        const isNum = typeof raw === "number" || (C > 0 && /^%?\d[\d.,]*$/.test(txt));
        if (isBanner) { cell.s = sBanner; continue; }
        if (isHdr) { cell.s = sHdr; continue; }
        if (isOrt) { cell.s = { ...sOrt, alignment: { vertical: "center", horizontal: C === 0 ? "left" : "right" } }; continue; }
        if (isGun) { cell.s = { ...sGun, alignment: { vertical: "center", horizontal: C === 0 ? "left" : "right" } }; continue; }
        if (isSum) { cell.s = { ...sSum, alignment: { vertical: "center", horizontal: C === 0 ? "left" : "right" } }; continue; }
        if (up === "EVET" || up === "FAAL" || up === "UYGUN") { cell.s = sOk; continue; }
        if (up === "HAYIR" || up === "UYARI" || up === "GAYRİ FAAL" || up === "ARIZALI" || up === "BOZUK" || up === "HASARLI") { cell.s = sBad; continue; }
        if (up.includes("EKSİK") || up.includes("YETERSİZ") || up.includes("KIRIK")) { cell.s = sWarn; continue; }
        cell.s = {
          font: { name: "Calibri", sz: 10, bold: C === 0 && maxC <= 14, color: { rgb: "1C2430" } },
          fill: R % 2 === 0 ? { fgColor: { rgb: "F8FAFD" } } : { fgColor: { rgb: "FFFFFF" } },
          alignment: { vertical: "center", horizontal: isNum ? "right" : "left", wrapText: true },
          border
        };
      }
    }
    ws["!rows"] = rowsMeta;
  };

  D.excelAoa = function (aoa, ad, sayfa, merges, ekStil) {
    if (typeof XLSX === "undefined") { alert("Excel kütüphanesi yüklenemedi."); return; }
    var maxC = Math.max.apply(null, [1].concat(aoa.map(function (r) { return r.length; })));
    var duz = aoa.map(function (r) { return r.length < maxC ? r.concat(Array(maxC - r.length).fill("")) : r; });
    var ws = XLSX.utils.aoa_to_sheet(duz);
    if (merges) ws["!merges"] = merges;
    D.stilUygula(ws, duz, merges);
    if (typeof ekStil === "function") ekStil(ws, duz);
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, String(sayfa || "Sayfa").replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31));
    var d = new Date(), pd = function (n) { return String(n).padStart(2, "0"); };
    XLSX.writeFile(wb, ad + "_" + d.getFullYear() + pd(d.getMonth() + 1) + pd(d.getDate()) + ".xlsx");
  };

  /* Birden çok sayfalı Excel (ör. Vaka Formu + İstatistik). baslikSatir: üstteki kaç satır kenarlıksız başlıktır.
     sayfalar: [{ ad, aoa, merges, baslikSatir, tekSayfa }]  — PDF butonu aynı kitabı PDF'e çevirir. */
  D.excelCoklu = function (sayfalar, dosya) {
    if (typeof XLSX === "undefined") { alert("Excel kütüphanesi yüklenemedi."); return; }
    var wb = XLSX.utils.book_new();
    sayfalar.forEach(function (s) {
      var maxC = Math.max.apply(null, [1].concat(s.aoa.map(function (r) { return r.length; })));
      var duz = s.aoa.map(function (r) { return r.length < maxC ? r.concat(Array(maxC - r.length).fill("")) : r; });
      var ws = XLSX.utils.aoa_to_sheet(duz);
      if (s.merges) ws["!merges"] = s.merges;
      D.stilUygula(ws, duz, s.merges);
      var sBaslik = { font: { name: "Calibri", sz: 12, bold: true, color: { rgb: "12233F" } }, alignment: { vertical: "center", horizontal: "center", wrapText: true } };
      for (var R = 0; R < (s.baslikSatir || 0); R++) {
        for (var C = 0; C < maxC; C++) {
          var a = XLSX.utils.encode_cell({ r: R, c: C });
          if (!ws[a]) ws[a] = { t: "s", v: "" };
          ws[a].s = sBaslik;                      /* başlık satırında kenarlık yok */
        }
      }
      if (s.tekSayfa) ws["!tekSayfa"] = true;
      XLSX.utils.book_append_sheet(wb, ws, String(s.ad || "Sayfa").replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31));
    });
    XLSX.writeFile(wb, dosya);
  };

  D.tsv = function (aoa) {
    return aoa.map(function (r) { return r.map(function (v) { return String(v == null ? "" : v).replace(/[\t\r\n]+/g, " "); }).join("\t"); }).join("\n");
  };

  D.kopyala = async function (aoa, msgEl) {
    var text = D.tsv(aoa), ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      ta.remove();
    }
    if (msgEl) msgEl.textContent = ok ? "Kopyalandı ✓ – Excel'e yapıştırabilirsiniz." : "Kopyalanamadı.";
    return ok;
  };

  /* ========================= 4) EKRANDAKİ TABLODAN ========================= */
  function gorunur(el) {
    var cs = window.getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function hucreMetni(c) {
    var inp = c.querySelector("input:not([type=checkbox]):not([type=button]), select, textarea");
    var t = inp ? inp.value : (c.innerText != null ? c.innerText : c.textContent);
    return String(t || "").replace(/[ \t]+\n/g, "\n").trim();
  }
  D.tablodan = function (tablo) {
    if (typeof tablo === "string") tablo = document.querySelector(tablo);
    if (!tablo) return { basliklar: [], satirlar: [] };
    var hr = tablo.querySelector("thead tr:last-child") || tablo.querySelector("tr");
    var ths = hr ? Array.prototype.slice.call(hr.children) : [];
    var kolonlar = [];
    ths.forEach(function (th, i) {
      if (th.classList.contains("no-export") || th.getAttribute("data-export") === "false" || !gorunur(th)) return;
      kolonlar.push(i);
    });
    var basliklar = kolonlar.map(function (i) { return hucreMetni(ths[i]); });
    var satirlar = [];
    var govde = tablo.tBodies.length ? Array.prototype.slice.call(tablo.tBodies) : [tablo];
    govde.forEach(function (tb) {
      Array.prototype.forEach.call(tb.rows, function (tr) {
        if (tr === hr || !gorunur(tr)) return;
        if (tr.querySelector("th") && !tr.querySelector("td")) return;
        satirlar.push(kolonlar.map(function (i) { return tr.children[i] ? hucreMetni(tr.children[i]) : ""; }));
      });
    });
    return { basliklar: basliklar, satirlar: satirlar };
  };
  D.excelTablo = function (tablo, o) {
    var v = D.tablodan(tablo);
    D.excel(Object.assign({}, o, { basliklar: v.basliklar, satirlar: v.satirlar }));
  };
  D.pdfTablo = function (tablo, o) {
    var v = D.tablodan(tablo);
    return D.pdf(Object.assign({}, o, { basliklar: v.basliklar, satirlar: v.satirlar }));
  };
})();
