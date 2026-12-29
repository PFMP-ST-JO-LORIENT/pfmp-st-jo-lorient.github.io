/* Progressions · mises à jour : bandeau bleu « nouvelle version disponible », puis confirmation verte (comme Conventions de stage). */
(function () {
  "use strict";
  const meta = n => (document.querySelector(`meta[name="${n}"]`) || {}).content || "";
  const VER = meta("prog-version"), NOTE = meta("prog-note"), CLE = "prog-vu-" + location.pathname;
  if (!VER) return;
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dateV = v => { try { return new Date(v).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return v; } };
  const box = (html, couleur) => {
    let b = document.getElementById("pMaj");
    if (!b) { b = document.createElement("div"); b.id = "pMaj"; b.setAttribute("role", "status"); document.body.appendChild(b); }
    b.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:2147483002;max-width:min(640px,94vw);background:${couleur};color:#fff;border-radius:14px;padding:12px 16px;font:600 15px/1.4 "Fira Sans",system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.28);display:flex;gap:12px;align-items:center;flex-wrap:wrap`;
    b.innerHTML = html; return b;
  };
  // 1) juste après une mise à jour : confirmation
  let vu = ""; try { vu = localStorage.getItem(CLE) || ""; localStorage.setItem(CLE, VER); } catch (e) {}
  if (vu && vu !== VER) setTimeout(() => {
    const b = box(`<span style="flex:1">✅ Application mise à jour (version du ${esc(dateV(VER))})${NOTE ? " · " + esc(NOTE) : ""}</span><button type="button" style="background:#fff;color:#1d6b2f;border:0;border-radius:8px;padding:7px 12px;font:700 14px system-ui;cursor:pointer">OK</button>`, "#1d6b2f");
    b.querySelector("button").onclick = () => b.remove(); setTimeout(() => b.remove(), 20000);
  }, 1500);
  // 2) application restée ouverte : une nouvelle version est en ligne
  let vue = false;
  async function verifier() {
    if (vue || document.hidden || navigator.onLine === false) return;
    try {
      const r = await fetch("index.html?v=" + Date.now(), { cache: "no-store" }); if (!r.ok) return;
      const t = await r.text();
      const m = /<meta name="prog-version" content="([^"]+)">/.exec(t), n = /<meta name="prog-note" content="([^"]*)">/.exec(t);
      if (!m || m[1] <= VER) return; vue = true;
      const d = document.createElement("textarea"); d.innerHTML = n ? n[1] : ""; const note = d.value;
      const b = box(`<span style="flex:1">🆕 Une nouvelle version de l'application est disponible${note ? " : " + esc(note) : ""}.<br><small style="font-weight:500">Pensez à enregistrer ce que vous êtes en train de saisir.</small></span><button type="button" id="pMajGo" style="background:#fff;color:#0a3d91;border:0;border-radius:8px;padding:8px 14px;font:700 14px system-ui;cursor:pointer">Mettre à jour</button><button type="button" id="pMajNo" style="background:transparent;color:#fff;border:1px solid #fff8;border-radius:8px;padding:8px 10px;font:600 13px system-ui;cursor:pointer">Plus tard</button>`, "#0a3d91");
      b.querySelector("#pMajGo").onclick = () => location.reload();
      b.querySelector("#pMajNo").onclick = () => b.remove();
    } catch (e) {}
  }
  setInterval(verifier, 5 * 60 * 1000); document.addEventListener("visibilitychange", verifier); setTimeout(verifier, 30000);
})();
