/* karsilama.js — Personel girişinde karşılama penceresi.
   Sabah (05:00–11:59) "Günaydın", diğer saatlerde "Merhaba".
   Akış:
     Günaydın → "Bugün nasılsın?"  İyi: harika + kahve   Kötü: fıkra
     Merhaba  → "Yoğun musun?"     Evet: kahve + fıkra   Hayır: "Mükemmel…"
   Fıkralar aşağıdaki listeden rastgele seçilir. */
(function () {
  "use strict";

  var FIKRALAR = [
    "Hasta doktora: \"Doktor bey, her yerim ağrıyor.\" Doktor: \"Parmağımla şuraya bastığımda?\" Hasta: \"Aaah!\" Doktor: \"Tamam, o zaman parmağımı oradan çekeyim.\"",
    "Bilgisayar neden soğukkanlı? Çünkü içinde çok fan var.",
    "Telefon neden yorgun? Sürekli şarjda.",
    "İki arkadaş: \"Bugün çok yoğundum.\" \"Ben de.\" \"Ne yaptın?\" \"Hiçbir şey, ama çok yoruldum.\"",
    "Kalem neden mutlu? Kâğıtla iyi anlaşıyor.",
    "Matematik kitabı neden üzgündü? Çok problemi vardı.",
    "Hasta doktora: \"Doktor bey, her şeyi unutuyorum.\" Doktor: \"Ne zamandan beri?\" Hasta: \"Ne zamandan beri neyi?\"",
    "Kahve neden iyi bir arkadaş? Sabah sabah seni uyandırır.",
    "Nöbetçiye sormuşlar: \"Sistem çöktü mü?\" \"Hayır, sadece biraz uyudu.\"",
    "Bugün hava çok sıcak. \"Evet, güneş ayakkabımı bile ısıtıyor.\"",
    "Ambulans neden hiç geç kalmaz? Çünkü her zaman acil durumdadır.",
    "Termometre neden hep kendinden emindir? Çünkü derecesi vardır.",
    "Steteskop neden iyi dinleyicidir? Çünkü kalpten dinler.",
    "Serum neden hiç gerilmez? Çünkü damla damla rahatlar.",
    "Defibrilatör neden iyi motivasyon konuşmacısıdır? Herkesi tek şokta ayağa kaldırır.",
    "Tansiyon aleti neden hep gergindir? Çünkü işi insanları sıkıştırmaktır.",
    "Maske neden iyi sır tutar? Çünkü ağzı sıkıdır.",
    "Eldiven neden güvenilirdir? Çünkü hep elinin altındadır.",
    "Hemşire neden iyi bir dedektiftir? Çünkü nabzı hemen yakalar.",
    "Röntgen neden yalan söylemez? Çünkü her şeyin içyüzünü görür.",
    "Kalp neden hiç izin kullanmaz? Çünkü bir an dursa iş durur.",
    "Telsiz neden iyi arkadaştır? Çünkü hep \"tamam, anlaşıldı\" der.",
    "Nöbet devri neden zordur? Çünkü kimse uykusunu devretmiyor.",
    "Nöbetten çıkan arkadaş: \"Uyku diye bir şey duymuştum, nasıl bir şeydi?\"",
    "Truva atı neden iyi bir ekipti? Çünkü içindekiler hep göreve hazırdı.",
    "Çanakkale'de martı neden diyet yapmaz? Çünkü simit herkese yetiyor.",
    "Toplantı neden uzadı? Çünkü herkes \"kısaca\" diye söze başladı.",
    "Yazıcı neden toplantıya gelmedi? Çünkü kâğıt sıkışmıştı.",
    "Excel neden hiç yalnız değil? Çünkü hep hücre arkadaşı var.",
    "Modem neden terapiye gitti? Bağlantı sorunları yaşıyordu.",
    "Alarm saatinin neden arkadaşı yok? Çünkü sürekli \"kalk\" diyor.",
    "Sıfır sekize ne demiş? \"Kemerin güzelmiş.\"",
    "Mum neden terapiye gitmiş? Erimeye başlamış.",
    "Denize ne demişler? \"Dalga geçme.\"",
    "Domates neden kıpkırmızı olmuş? Salatalığı görünce utanmış.",
    "Kamera neden yalan söylemez? Çünkü kendisi hep objektiftir.",
    "Lamba neden hep aydınlık düşünür? Çünkü fikri parlaktır.",
    "Kitap neden hastaneye gitmiş? Sayfaları dökülüyormuş.",
    "Hasta doktora: \"Doktor bey, kendimi görünmez hissediyorum.\" Doktor: \"Sıradaki hasta!\"",
    "Hasta doktora: \"Doktor bey, sürekli kendimle konuşuyorum.\" Doktor: \"Bunda kötü bir şey yok.\" Hasta: \"Ama çok sıkıcı biriyim!\"",
    "Hemşire: \"Doktor bey, görünmez adam sizi bekliyor.\" Doktor: \"Şimdi göremeyeceğimi söyleyin.\"",
    "Hasta doktora: \"Her gün on bardak su içiyorum.\" Doktor: \"Çok iyi, şikâyetiniz ne?\" Hasta: \"Tuvaletten çıkamıyorum.\""
  ];

  function birimMetni(p) {
    if (p.rol === "admin") return "Yönetici";
    if (p.rol === "baskekim") return "Başhekim";
    return (p.birimler || []).join(", ");
  }

  function selamlama() {
    var h = new Date().getHours();
    return (h >= 5 && h < 12) ? "Günaydın" : "Merhaba";
  }

  // Üst üste aynı fıkra çıkmasın: son gösterilen sıra numarası tarayıcıda tutulur.
  function fikra() {
    var son = -1, i;
    try { son = parseInt(localStorage.getItem("ks_son_fikra"), 10); } catch (e) {}
    do { i = Math.floor(Math.random() * FIKRALAR.length); } while (i === son && FIKRALAR.length > 1);
    try { localStorage.setItem("ks_son_fikra", String(i)); } catch (e) {}
    return FIKRALAR[i];
  }

  function kutu() {
    var el = document.getElementById("karsilamaKutu");
    if (!el) {
      el = document.createElement("div");
      el.id = "karsilamaKutu";
      el.innerHTML =
        '<div class="ks-kart" role="dialog" aria-modal="true">' +
        '<div class="ks-ust"></div>' +
        '<div class="ks-icerik"></div>' +
        '<div class="ks-alt"></div>' +
        '</div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function kapat() {
    var el = document.getElementById("karsilamaKutu");
    if (el) el.remove();
  }

  // Ekrana bir metin ve düğme seti yazar
  function adim(metin, dugmeler) {
    var el = kutu();
    el.querySelector(".ks-icerik").innerHTML = metin;
    var alt = el.querySelector(".ks-alt");
    alt.innerHTML = "";
    dugmeler.forEach(function (d) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = d.sinif || "b";
      b.textContent = d.ad;
      b.onclick = d.islem;
      alt.appendChild(b);
    });
  }

  var KAPAT = { ad: "Devam et", sinif: "b g", islem: kapat };

  function sabahAkisi(p) {
    adim(
      "<p>Bugün nasılsın?</p>",
      [
        { ad: "İyiyim", sinif: "b g", islem: function () {
          adim("<p>Harika! Hadi kahveni al ve işe başlayalım ☕</p>", [KAPAT]);
        } },
        { ad: "Kötüyüm", sinif: "b am", islem: function () {
          adim("<p>Üzüldüm. Sana bir fıkra anlatayım, biraz rahat et 🙂</p><p class=\"ks-fikra\">" + esc(fikra()) + "</p>", [KAPAT]);
        } }
      ]
    );
  }

  function ogleAkisi() {
    adim(
      "<p>Günün nasıl gidiyor, yoğun musun?</p>",
      [
        { ad: "Evet", sinif: "b am", islem: function () {
          adim("<p>Bir kahve al ve senin için seçtiğim fıkraya bak ☕</p><p class=\"ks-fikra\">" + esc(fikra()) + "</p>", [KAPAT]);
        } },
        { ad: "Hayır", sinif: "b g", islem: function () {
          adim("<p>Mükemmel! Eski dosyalarını yedekle, önündeki programlarını kontrol et 😉</p>", [KAPAT]);
        } }
      ]
    );
  }

  var STIL = "#karsilamaKutu{position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}" +
    "#karsilamaKutu .ks-kart{background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);padding:22px 24px;max-width:440px;width:100%;color:#1e293b;font-family:inherit}" +
    "#karsilamaKutu .ks-baslik{margin:0 0 10px;font-size:20px;color:#0f766e}" +
    "#karsilamaKutu .ks-icerik p{margin:0 0 10px;font-size:15px;line-height:1.5}" +
    "#karsilamaKutu .ks-fikra{background:#f1f5f9;border-radius:10px;padding:12px;font-style:italic}" +
    "#karsilamaKutu .ks-alt{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}";

  function stilEkle() {
    if (document.getElementById("karsilamaStil")) return;
    var st = document.createElement("style");
    st.id = "karsilamaStil";
    st.textContent = STIL;
    document.head.appendChild(st);
  }

  function ekipGoster(p) {
    var el = kutu();
    el.querySelector(".ks-ust").innerHTML = "";
    adim(
      "<p>Merhaba " + esc(p.adsoyad || "") + " ekip arkadaşım.</p>" +
      "<p>Yoğun olduğunuzu, gece gündüz, her çağrıda ilk önce yetişmek için gösterdiğiniz gayreti biliyorum.</p>" +
      "<p>Yorulduğunuz zamanlarda bile hastalarımız için ayakta kalmanız, bu şehrin güvenliğini sizin sayenizde taşıdığımızı hatırlatıyor.</p>" +
      "<p>Bu fedakarlığınız için içtenlikle teşekkür ederiz. Kendinize de iyi bakın. 🚑</p>",
      [{ ad: "Tamam", sinif: "b g", islem: kapat }]
    );
  }

  function goster(p) {
    if (!p) return;
    stilEkle();
    if (p.rol === "ekipler") return ekipGoster(p);
    var el = kutu();
    var selam = selamlama();
    el.querySelector(".ks-ust").innerHTML = "<h3 class=\"ks-baslik\">" + selam + ", " + esc(p.adsoyad || "") +
      (birimMetni(p) ? " (" + esc(birimMetni(p)) + ")" : "") + "</h3>";
    if (selam === "Günaydın") sabahAkisi(p);
    else ogleAkisi();
  }

  window.Karsilama = { goster: goster };
})();
