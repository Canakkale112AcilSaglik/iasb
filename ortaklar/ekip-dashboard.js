/* ekip-dashboard.js — Ekip hesabının ana sayfa (dashboard) bölümü: kontrol/sorunlu form/vaka/nöbet hata kartları
   + aylık vaka sayıları grafiği. Kullanım (index.html):
     <script src="ortaklar/ekip-dashboard.js?v=1"></script>
     EkipDash.ciz(db, ekipKodu, document.getElementById('ekipDash'));
   Veri RPC'leri: ekip_panel_getir, ekip_nobet_hata_getir, ekip_sunu_getir (ekip.html ile aynı). */
(function () {
  "use strict";

  var CSS = [
    ".ed{margin:0 0 14px}",
    ".ed-bas{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;flex-wrap:wrap}",
    ".ed-bas h2{margin:0;font-size:15px;color:#1e2f4f}",
    ".ed-not{font-size:12px;color:#64748b}",
    ".ed-yen{background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:5px 10px;font:600 12px system-ui,Segoe UI,Arial,sans-serif;color:#1e2f4f;cursor:pointer}",
    ".ed-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:0 0 12px}",
    ".ed-k{background:#fff;border:1px solid #e2e8f0;border-left:4px solid #cbd5e1;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;min-height:150px;box-sizing:border-box}",
    ".ed-k.k{background:#fef2f2;border-color:#fecaca;border-left-color:#dc2626}.ed-k.k .ed-say{color:#b91c1c}",
    ".ed-k.s{background:#fffbeb;border-color:#fde68a;border-left-color:#d97706}.ed-k.s .ed-say{color:#b45309}",
    ".ed-k.m{background:#faf5ff;border-color:#e9d5ff;border-left-color:#7c3aed}.ed-k.m .ed-say{color:#6d28d9}",
    ".ed-k.y{background:#f0fdf4;border-color:#bbf7d0;border-left-color:#16a34a}.ed-k.y .ed-say{color:#15803d}",
    ".ed-kb{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
    ".ed-bsl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#334155}",
    ".ed-say{font-size:24px;font-weight:800;line-height:1.1;white-space:nowrap}",
    ".ed-ls{margin-top:6px;overflow:auto;max-height:96px;font-size:12.5px;color:#1e293b}",
    ".ed-ls div{padding:3px 0;border-bottom:1px solid rgba(15,23,42,.06)}.ed-ls div:last-child{border-bottom:0}",
    ".ed-ls small{display:block;color:#64748b}",
    ".ed-bos{color:#15803d;font-size:12.5px;font-weight:600;margin-top:8px}",
    ".ed-ay{display:grid;grid-template-columns:1fr 1.25fr 1.25fr;gap:10px}",
    ".ed-c{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;box-sizing:border-box;min-width:0}",
    ".ed-c h3{margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#334155}",
    ".ed-top{display:flex;align-items:center;gap:14px}",
    ".ed-don{width:96px;height:96px;border-radius:50%;flex:none;position:relative}",
    ".ed-don:after{content:'';position:absolute;inset:20px;background:#fff;border-radius:50%}",
    ".ed-tb{font-size:30px;font-weight:800;color:#1e2f4f;line-height:1}",
    ".ed-ta{font-size:11px;color:#64748b;margin-top:2px}",
    ".ed-lg{display:flex;flex-direction:column;gap:3px;margin-top:8px;font-size:12px;color:#334155}",
    ".ed-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}",
    ".ed-chip{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}",
    ".ed-chip span{background:#eef4ff;color:#1e3a8a;border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:600}",
    ".ed-br{display:flex;flex-direction:column;gap:6px;max-height:230px;overflow:auto;padding-right:4px}",
    ".ed-r{display:grid;grid-template-columns:minmax(70px,34%) 1fr 44px;gap:8px;align-items:center;font-size:12px;color:#334155}",
    ".ed-r>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ed-r b{text-align:right;font-variant-numeric:tabular-nums}",
    ".ed-ray{background:#eef2f7;border-radius:6px;height:14px;overflow:hidden}",
    ".ed-ray i{display:block;height:100%;border-radius:6px;min-width:2px}",
    ".ed-r.ben{background:#fff7cc;border-radius:6px;margin:0 -4px;padding:2px 4px;font-weight:700}",
    ".ed-bosk{padding:22px;text-align:center;color:#64748b;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;font-size:13px}",
    "@media(max-width:960px){.ed-ay{grid-template-columns:1fr}}"
  ].join("");

  var PAL = ["#2a78d6", "#1baf7a", "#eda100", "#4a3aa7", "#e34948", "#e87ba4", "#eb6834", "#008300"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function fmtTarih(iso) { return iso ? String(iso).split("-").reverse().join(".") : "—"; }
  function sayi(v) { return Number(v || 0).toLocaleString("tr-TR"); }

  function enSonTarih(rows, alan) {
    var t = "";
    (rows || []).forEach(function (r) { if (r[alan] && String(r[alan]) > t) t = String(r[alan]); });
    return t;
  }

  async function veriGetir(db, kod) {
    var s = await Promise.all([
      db.rpc("ekip_panel_getir", { p_kod: kod }),
      db.rpc("ekip_nobet_hata_getir", { p_kod: kod }),
      db.rpc("ekip_sunu_getir", { p_kod: kod })
    ]);
    return {
      panel: !s[0].error && s[0].data ? s[0].data : null,
      panelHata: s[0].error ? s[0].error.message : "",
      nobet: !s[1].error && Array.isArray(s[1].data) ? s[1].data : [],
      sunu: !s[2].error && s[2].data ? s[2].data : null,
      sunuHata: s[2].error ? s[2].error.message : ""
    };
  }

  function kutu(sinif, baslik, say, liste, bosMetin) {
    return '<div class="ed-k ' + sinif + '"><div class="ed-kb"><div class="ed-bsl">' + esc(baslik) + '</div><div class="ed-say">' + esc(say) + "</div></div>" +
      (liste.length ? '<div class="ed-ls">' + liste.join("") + "</div>" : '<div class="ed-bos">' + esc(bosMetin) + "</div>") + "</div>";
  }

  function kartlar(v) {
    var p = v.panel || {};
    var kTar = enSonTarih(p.kontrol, "tarih");
    var kRows = (p.kontrol || []).filter(function (r) { return r.tarih === kTar; });
    var eksik = kRows.filter(function (r) { return !(r.adet > 0); });
    var kuvoz = eksik.filter(function (r) { return r.form_tipi === "kuvoz"; }).length;
    var eksikMetin = kuvoz ? (eksik.length - kuvoz) + " + " + kuvoz + " küvöz" : String(eksik.length);

    var sTar = enSonTarih(p.sorunlu, "tarih");
    var sRows = (p.sorunlu || []).filter(function (r) { return r.tarih === sTar; });

    var vaka = p.vaka || [], grup = {};
    vaka.forEach(function (r) { var k = r.hata_turu || "Diğer"; grup[k] = (grup[k] || 0) + 1; });

    var nb = v.nobet;
    return {
      meta: kTar ? "Kontrol tarihi: " + fmtTarih(kTar) : "",
      html:
        kutu(eksik.length ? "k" : "y", "Girilmeyen Kontrol Formları", eksikMetin,
          eksik.map(function (r) { return "<div>" + esc(r.form_adi) + (r.form_tipi === "kuvoz" ? " · Küvöz" : "") + "</div>"; }), "Tümü girilmiş") +
        kutu(sRows.length ? "s" : "y", "Sorunlu Form Satırları", sRows.length,
          sRows.map(function (r) { return "<div>" + esc(r.form_adi) + "<small>" + esc(r.soru || "") + "</small></div>"; }), "Kayıt yok") +
        kutu(vaka.length ? "m" : "y", "Vaka Hataları", vaka.length,
          Object.keys(grup).sort(function (a, b) { return grup[b] - grup[a]; }).map(function (k) { return "<div>" + esc(k) + " · " + grup[k] + " kayıt</div>"; }), "Vaka hatası yok") +
        kutu(nb.length ? "k" : "y", "Nöbet Listesi Hataları", nb.length,
          nb.map(function (h) { return "<div>" + fmtTarih(h.nobet_tarihi) + "<small>" + esc(h.uyari || "") + "</small></div>"; }), "Hata yok")
    };
  }

  function aylik(v, kod) {
    var s = v.sunu;
    if (!s || !Array.isArray(s.sutunlar) || !Array.isArray(s.ekipler)) {
      return '<div class="ed-bosk">' + esc(v.sunuHata || "Henüz gönderilmiş aylık vaka sayısı yok") + "</div>";
    }
    var idx = function (ad) { return s.sutunlar.findIndex(function (c) { return c.ad === ad; }); };
    var iT = idx("TOPLAM VAKA"), iK = idx("KENTSEL"), iR = idx("KIRSAL");
    var ben = s.ekipler.find(function (e) { return String(e.ekip).trim() === String(kod).trim(); });
    if (!ben) return '<div class="ed-bosk">Bu ay için ekibinize ait vaka sayısı bulunamadı.</div>';

    var c = ben.c.map(Number);
    var top = iT >= 0 ? c[iT] : c.reduce(function (a, b) { return a + b; }, 0);
    var kent = iK >= 0 ? c[iK] : 0, kir = iR >= 0 ? c[iR] : 0;
    var ks = kent + kir || 1, kd = Math.round(kent / ks * 360);

    var toplamlar = s.ekipler.map(function (e) { return { ekip: String(e.ekip).trim(), t: Number(iT >= 0 ? e.c[iT] : 0) }; })
      .sort(function (a, b) { return b.t - a.t; });
    var sira = toplamlar.findIndex(function (e) { return e.ekip === String(kod).trim(); }) + 1;
    var ashi = Number(s.ashiTop && iT >= 0 ? s.ashiTop[iT] : 0);
    var ort = toplamlar.length ? Math.round(toplamlar.reduce(function (a, b) { return a + b.t; }, 0) / toplamlar.length) : 0;
    var pay = ashi ? "%" + (top / ashi * 100).toFixed(1).replace(".", ",") : "—";

    var diger = [];
    s.sutunlar.forEach(function (k, i) { if (i !== iT && i !== iK && i !== iR) diger.push({ ad: k.ad, n: c[i] }); });
    var dMax = Math.max.apply(null, diger.map(function (d) { return d.n; }).concat([1]));
    var tMax = Math.max.apply(null, toplamlar.map(function (e) { return e.t; }).concat([1]));

    var sol =
      '<div class="ed-c"><h3>Ekibim · ' + esc(kod) + "</h3>" +
      '<div class="ed-top"><div class="ed-don" style="background:conic-gradient(#2a78d6 0 ' + kd + "deg,#1baf7a " + kd + 'deg 360deg)"></div>' +
      '<div><div class="ed-tb">' + sayi(top) + '</div><div class="ed-ta">toplam vaka</div></div></div>' +
      '<div class="ed-lg"><div><i style="background:#2a78d6"></i>Kentsel: <b>' + sayi(kent) + '</b></div><div><i style="background:#1baf7a"></i>Kırsal: <b>' + sayi(kir) + "</b></div></div>" +
      '<div class="ed-chip"><span>Sıra: ' + (sira || "—") + "/" + toplamlar.length + "</span><span>ASHİ payı: " + pay + "</span><span>Ekip ort.: " + sayi(ort) + "</span></div></div>";

    var orta = '<div class="ed-c"><h3>Vaka türüne göre dağılım</h3><div class="ed-br">' +
      diger.map(function (d, i) {
        return '<div class="ed-r"><span title="' + esc(d.ad) + '">' + esc(d.ad) + '</span><div class="ed-ray"><i style="width:' + (d.n / dMax * 100) + "%;background:" + PAL[i % PAL.length] + '"></i></div><b>' + sayi(d.n) + "</b></div>";
      }).join("") + "</div></div>";

    var sag = '<div class="ed-c"><h3>Ekiplere göre toplam vaka</h3><div class="ed-br" id="edKars">' +
      toplamlar.map(function (e) {
        var b = e.ekip === String(kod).trim();
        return '<div class="ed-r' + (b ? " ben" : "") + '"><span>' + esc(e.ekip) + '</span><div class="ed-ray"><i style="width:' + (e.t / tMax * 100) + "%;background:" + (b ? "#d97706" : "#94a3b8") + '"></i></div><b>' + sayi(e.t) + "</b></div>";
      }).join("") + "</div></div>";

    return '<div class="ed-ay">' + sol + orta + sag + "</div>";
  }

  async function ciz(db, kod, hedef) {
    if (!hedef) return;
    if (!document.getElementById("edCss")) {
      var st = document.createElement("style"); st.id = "edCss"; st.textContent = CSS; document.head.appendChild(st);
    }
    hedef.classList.add("ed");
    hedef.innerHTML = '<div class="ed-bosk">Yükleniyor…</div>';
    var v = await veriGetir(db, kod);
    if (!v.panel) {
      hedef.innerHTML = '<div class="ed-bosk">Veriler alınamadı' + (v.panelHata ? ": " + esc(v.panelHata) : "") + "</div>";
      return;
    }
    var k = kartlar(v);
    var ay = v.sunu && (v.sunu.ay || v.sunu.yil);
    hedef.innerHTML =
      '<div class="ed-bas"><h2>📋 Ekip özeti</h2><span class="ed-not">' + esc(k.meta) + '</span><button type="button" class="ed-yen" id="edYen">🔄 Yenile</button></div>' +
      '<div class="ed-kpi">' + k.html + "</div>" +
      '<div class="ed-bas"><h2>📊 Aylık vaka sayıları' + (ay ? " — " + esc(ay) : "") + '</h2><span class="ed-not">' +
      (v.sunu && v.sunu.gonderim_zamani ? "Gönderim: " + new Date(v.sunu.gonderim_zamani).toLocaleDateString("tr-TR") : "") + "</span></div>" +
      aylik(v, kod);
    var y = document.getElementById("edYen");
    if (y) y.onclick = function () { ciz(db, kod, hedef); };
    var b = hedef.querySelector(".ed-r.ben"), kap = document.getElementById("edKars");
    if (b && kap) kap.scrollTop = Math.max(0, b.offsetTop - kap.offsetTop - 60);
  }

  window.EkipDash = { ciz: ciz };
})();
