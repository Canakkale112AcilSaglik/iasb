/* birim-sayfasi.js — "hazırlanıyor" şablonundaki birim sayfalarının ortak açılışı:
   oturum + profil denetimi, yetkisi olmayanı ana sayfaya gönderme, sayfayı gösterme.
   Sayfa kimliği <div id="ortak-ust" data-sayfa="…"> içinden ortak.js tarafından okunur. */
"use strict";
(async () => {
  if (!window.supabase) { alert("Supabase kütüphanesi yüklenemedi."); return; }
  const { data: { user } } = await db.auth.getUser();
  if (!user) { location.href = "index.html"; return; }
  const { data: p } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!p || !p.aktif) { location.href = "index.html"; return; }
  if (!ortakKullanici(p)) return;
  document.getElementById("app").classList.remove("hide");
})();
