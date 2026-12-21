/* Birim ve hastane verisi: Supabase tablolarından okunur.
   birimler  -> birim adları, nöbet/SKKM bayrakları, sıra, aktif
   hastaneveri -> hastane ve bölge ili kayıtları (kısa ad dahil)
   Sayfalar girişten sonra birimVerisiYukle(db) çağırır. */
(function () {
  "use strict";
  window.BIRIMLER = [];
  window.NOBET = [];
  window.MESAI = [];
  window.SKM = "SKKM Birimi";
  window.HASTANELER = [];
  window.BOLGE_ILLERI = [];

  window.birimVerisiYukle = async function (db) {
    const { data: br, error: e1 } = await db.from("birimler")
      .select("ad,nobet,skkm,sira,aktif").eq("aktif", true).order("sira");
    if (e1) throw e1;
    BIRIMLER.length = 0; NOBET.length = 0; MESAI.length = 0;
    br.forEach(function (r) {
      BIRIMLER.push(r.ad);
      if (r.nobet) NOBET.push(r.ad);
      if (r.skkm) window.SKM = r.ad;
    });
    MESAI.push.apply(MESAI, BIRIMLER.filter(function (b) { return !NOBET.includes(b); }));

    const { data: hv, error: e2 } = await db.from("hastaneveri")
      .select("kategori,ad,il,kisa_ad,sira,aktif").eq("aktif", true).order("sira");
    if (e2) throw e2;
    HASTANELER.length = 0; BOLGE_ILLERI.length = 0;
    hv.forEach(function (r) { (r.kategori === "hastane" ? HASTANELER : BOLGE_ILLERI).push(r); });
  };
})();
