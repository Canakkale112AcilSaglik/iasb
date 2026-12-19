/* ekibe-gonder.js — Ekiplere / bültene veri gönderme işlerinin ortak kodu.
   Sayfadaki pencere (modal) ve hazırlanan veriler sayfaya özeldir; gönderim adımları burada TEK yerde:

     EkibeGonder.gonder({ db, rpc, kayitlar:[{ekip, satirlar}], kullanici, dosya, tarih?, gonderenId?, profilKontrol?, sifirAtlanir? })
        -> { gonderilen, guncellenen, atlanan:[] }    (her ekip için bir RPC çağrısı; hata olursa error.giden = o ana kadar gönderilen)
     EkibeGonder.basariMetni(sonuc)                   -> "✓ Başarıyla gönderildi (x yeni, y gün içi güncelleme). Atlanan …"
     EkibeGonder.kayitliKodlar(db)                    -> Set (ekip_profil tablosundaki ekip kodları)
     EkibeGonder.sunuGonder(db, veri, kullanici)      -> {error}   (ekip_sunu tek satır, yenisi eskinin yerine geçer)
     EkibeGonder.bultenHaftasi(db, yedekHafta)        -> {week, rangeTxt}   (aktif bülten dönemi)
     EkibeGonder.bultenYaz(db, {week, unit, ad, doldur(merged)})   (bülten kaydına yalnızca ilgili hücreleri yazar)
   Sayfalara ortaklar/yardimci.js'ten sonra eklenir:  <script src="ortaklar/ekibe-gonder.js?v=1"></script> */
(function () {
  "use strict";
  var EG = {};

  EG.kayitliKodlar = async function (db) {
    var r = await db.from("ekip_profil").select("ekip_kodu");
    if (r.error) throw r.error;
    return new Set((r.data || []).map(function (x) { return String(x.ekip_kodu).trim(); }));
  };

  EG.gonder = async function (o) {
    var kayitlar = (o.kayitlar || []).map(function (k) { return { ekip: String(k.ekip).trim(), satirlar: k.satirlar }; });
    var atlanan = [];
    if (o.profilKontrol) {
      var kod = await EG.kayitliKodlar(o.db);   // ekip_profil'de olmayan kod FK hatası verir; yalnızca kayıtlılar gönderilir
      kayitlar = kayitlar.filter(function (k) { if (kod.has(k.ekip)) return true; atlanan.push(k.ekip); return false; });
      if (!kayitlar.length) throw new Error("Gönderilecek kayıtlı ekip bulunamadı" + (atlanan.length ? " (ekip_profil'de olmayan kodlar: " + atlanan.join(", ") + ")" : "") + ".");
    }
    var kul = o.kullanici || {}, gonderilen = 0, guncellenen = 0;
    for (var i = 0; i < kayitlar.length; i++) {
      var k = kayitlar[i], p = { p_ekip: k.ekip, p_satirlar: k.satirlar };
      if (o.tarih) p.p_tarih = o.tarih;
      if (o.gonderenId) p.p_gonderen = kul.id;
      p.p_gonderen_ad = kul.adsoyad || "";
      p.p_dosya = o.dosya || "";
      var r = await o.db.rpc(o.rpc, p);
      if (r.error) { var e = r.error; e.giden = gonderilen; throw e; }
      if (o.sifirAtlanir && !Number(r.data)) { atlanan.push(k.ekip); continue; }   // RPC 0 döndürürse ekip kayıtlı değil
      gonderilen++;
      if (Number(r.data) > 1) guncellenen++;
    }
    if (o.sifirAtlanir && !gonderilen) throw new Error("Gönderilecek kayıtlı ekip bulunamadı" + (atlanan.length ? " (ekip_profil'de olmayan kodlar: " + atlanan.join(", ") + ")" : "") + ".");
    return { gonderilen: gonderilen, guncellenen: guncellenen, atlanan: atlanan };
  };

  EG.basariMetni = function (s) {
    return "✓ Başarıyla gönderildi (" + (s.gonderilen - s.guncellenen) + " yeni, " + s.guncellenen + " gün içi güncelleme)." +
      (s.atlanan.length ? " Atlanan (ekip_profil'de yok): " + s.atlanan.join(", ") : "");
  };

  EG.sunuGonder = function (db, veri, kullanici) {
    return db.from("ekip_sunu").upsert({
      id: 1,
      veri: veri,
      gonderen_ad: (kullanici && kullanici.adsoyad) || "",
      gonderim_zamani: new Date().toISOString()
    });
  };

  EG.bultenHaftasi = async function (db, yedekHafta) {
    var r = await db.from("bulten_kayit").select("data").eq("week", "_config").eq("unit", "_meta").maybeSingle();
    var c = r.data && r.data.data;
    return { week: (c && c.week) ? c.week : yedekHafta, rangeTxt: (c && c.range) ? " (" + c.range + ")" : "" };
  };

  EG.bultenYaz = async function (db, o) {
    var g = await db.from("bulten_kayit").select("*").eq("week", o.week).eq("unit", o.unit).maybeSingle();
    if (g.error) throw g.error;
    var cur = g.data, merged = Object.assign({}, (cur && cur.data) || {});
    o.doldur(merged);
    var now = new Date().toISOString();
    merged._by = o.ad || "ASOS"; merged._at = now;
    if (!merged._cby) { merged._cby = merged._by; merged._cat = now; }
    var u = await db.from("bulten_kayit").upsert({ week: o.week, unit: o.unit, data: merged, status: (cur && cur.status) || "draft", updated_at: now }, { onConflict: "week,unit" });
    if (u.error) throw u.error;
  };

  window.EkibeGonder = EG;
})();
