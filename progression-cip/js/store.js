/* Progressions pédagogiques · stockage des données.
   En ligne : base Supabase de « Conventions de stage » (table prog_docs), mêmes comptes et même connexion.
   Sans réglages (js/config.js vide) : mode local, données dans ce navigateur seulement. */
(function () {
  "use strict";
  const COLLS = ["sequences", "pfmp", "equipe", "criteres", "classes", "remarques", "fiches", "archives"];
  const cfg = window.CONFIG || {};
  const DOMAINE = String(cfg.DOMAINE_COMPTES || "eleves.invalid").replace(/^@/, "");
  const TABLE = "prog_docs";
  // Entrée choisie sur le portail : #admin (administration) ou #prof (enseignants)
  // L'espace se choisit à l'ouverture de l'outil ; #admin ou #prof (tuiles du portail) le met seulement en avant.
  const SUGG = (location.hash.match(/^#(admin|prof)$/) || [])[1] || "";
  let ENTREE = ""; try { ENTREE = sessionStorage.getItem("prog-espace") || ""; } catch (e) {}
  if (ENTREE) { try { localStorage.setItem("prog-onglet", ENTREE); localStorage.setItem("vue", ENTREE === "admin" ? "adm" : "ens"); } catch (e) {} }
  // Écran d'accueil : choix de l'espace, à chaque ouverture (sauf lien direct #admin ou #prof)
  function choisirEspace(app) {
    return new Promise(ok => {
      const dip = app === "CAP" ? "CAP CIP" : "bac pro TRPM";
      if (!document.getElementById("cxCss")) { const s = document.createElement("style"); s.id = "cxCss"; s.textContent = CSS; document.head.appendChild(s); }
      const st = document.createElement("style");
      st.textContent = `#espace{position:fixed;inset:0;z-index:70;background:var(--bg,#f4f5f7);overflow:auto;padding:24px 16px}
      #espace .w{max-width:760px;margin:4vh auto;display:grid;gap:18px}#espace h1{margin:0;font-size:clamp(28px,5vw,40px);line-height:1.1}
      #espace .ch{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}
      #espace button{display:grid;gap:10px;justify-items:start;text-align:left;background:var(--panel,#fff);border:2px solid var(--line,#dde0e4);border-radius:20px;padding:22px;cursor:pointer;font:inherit;color:inherit}
      #espace button:hover,#espace button:focus-visible{border-color:#dc1373}#espace img.ic{width:96px;height:96px}
      #espace b{font-size:24px}#espace span{color:var(--mute,#5c6168)}`;
      document.head.appendChild(st);
      const d = document.createElement("div"); d.id = "espace";
      d.innerHTML = `<div class="w"><img src="logo.png" alt="Saint Joseph La Salle Lorient" style="height:70px"><h1>Progressions ${esc(dip)}</h1><p style="margin:0;color:var(--mute,#5c6168)">Choisissez votre espace.</p>
      <div class="ch"><button type="button" data-e="prof"${SUGG === "prof" ? ' style="border-color:#0b6bab"' : ""}><img class="ic" src="entree-prof.png" alt=""><b>Espace enseignants</b><span>Mes séquences et séances, préparation des CCF, fiche de remplacement.</span></button>
      <button type="button" data-e="admin"${SUGG === "admin" ? ' style="border-color:#dc1373"' : ""}><img class="ic" src="entree-admin.png" alt=""><b>Espace administration</b><span>DDFPT : pilotage, conformité des CCF, équipe et accès, inspection.</span></button></div></div>`;
      document.body.appendChild(d);
      d.querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
        ENTREE = b.dataset.e;
        try { sessionStorage.setItem("prog-espace", ENTREE); localStorage.setItem("prog-onglet", ENTREE); localStorage.setItem("vue", ENTREE === "admin" ? "adm" : "ens"); } catch (e) {}
        location.replace(location.pathname + "#accueil"); location.reload();
      });
    });
  }
  window.changerEspace = () => { try { sessionStorage.removeItem("prog-espace"); } catch (e) {} location.replace(location.pathname); };
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slug = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9._-]/g, "-");
  const clone = o => JSON.parse(JSON.stringify(o));
  const split = p => { const i = p.indexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
  function snap(map) {
    const docs = Object.keys(map).sort().map(id => ({ id, exists: true, data: () => map[id] }));
    return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } };
  }

  // ---------- Mode local (essai sans base) ----------
  function ouvrirLocal(app) {
    const cle = "progressions_" + app;
    let etat;
    try { etat = JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) { etat = null; }
    if (!etat) etat = clone(window["SEED_" + app] || {});
    COLLS.forEach(c => { etat[c] = etat[c] || {}; });
    const ecoute = {};
    const sauver = () => { try { localStorage.setItem(cle, JSON.stringify(etat)); } catch (e) {} };
    const prevenir = c => (ecoute[c] || []).forEach(f => f(snap(etat[c])));
    sauver();
    return {
      mode: "local",
      collection(c) { return { onSnapshot(f) { (ecoute[c] = ecoute[c] || []).push(f); setTimeout(() => f(snap(etat[c] || {})), 0); return () => {}; } }; },
      doc(p) {
        const [c, id] = split(p);
        return {
          async get() { const d = (etat[c] || {})[id]; return { id, exists: !!d, data: () => d }; },
          async set(d) { etat[c][id] = clone(d); sauver(); prevenir(c); },
          async update(d) { if (!etat[c][id]) throw { code: "invalid_argument" }; etat[c][id] = Object.assign({}, etat[c][id], clone(d)); sauver(); prevenir(c); },
          async delete() { delete etat[c][id]; sauver(); prevenir(c); }
        };
      },
      exporter() { return JSON.stringify(etat, null, 1); },
      async importer(json) { etat = JSON.parse(json); COLLS.forEach(c => { etat[c] = etat[c] || {}; prevenir(c); }); sauver(); }
    };
  }

  // ---------- Écran de connexion (mêmes identifiants que Conventions de stage) ----------
  const CSS = `#connexion{position:fixed;inset:0;z-index:60;background:var(--bg,#f4f5f7);overflow:auto;padding:24px 16px}
  #connexion .box{max-width:440px;margin:4vh auto;background:var(--panel,#fff);border:1px solid var(--line,#dde0e4);border-radius:18px;padding:26px;display:grid;gap:12px}
  #connexion h2{margin:0;font-size:26px}#connexion .tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  #connexion .tabs button{padding:10px;border-radius:10px;border:1px solid var(--line,#dde0e4);background:transparent;font:inherit;font-weight:600;cursor:pointer;color:inherit}
  #connexion .tabs button[aria-pressed=true]{background:#dc1373;border-color:#dc1373;color:#fff}
  #connexion form{display:grid;gap:10px}#connexion label{display:grid;gap:4px;font-weight:700;font-size:14px}
  #connexion input{padding:12px;border:1px solid var(--line,#dde0e4);border-radius:10px;font:inherit;font-size:16px;font-weight:400;background:transparent;color:inherit}
  #connexion .msg{color:#dc1373;font-weight:600;min-height:1.2em;margin:0}#connexion .aide{color:var(--mute,#5c6168);font-size:14px;margin:0}`;
  function ecranConnexion(sb) {
    if (!document.getElementById("cxCss")) { const s = document.createElement("style"); s.id = "cxCss"; s.textContent = CSS; document.head.appendChild(s); }
    let onglet = "prof"; try { onglet = localStorage.getItem("prog-onglet") || "prof"; } catch (e) {}
    const d = document.createElement("div"); d.id = "connexion"; document.body.appendChild(d);
    function dessiner(info) {
      const ad = onglet === "admin";
      d.innerHTML = `<div class="box"><img src="logo.png" alt="Saint Joseph La Salle Lorient" style="height:64px;justify-self:start"><h2>Connexion</h2>
      <p class="aide">Mêmes identifiants que l'application « Conventions de stage ».</p>
      <div class="tabs" role="group" aria-label="Qui êtes-vous ?"><button type="button" data-o="prof" aria-pressed="${!ad}">Professeur</button><button type="button" data-o="admin" aria-pressed="${ad}">Administration</button></div>
      <form novalidate>${ad
        ? `<label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label><label>Mot de passe<input name="mdp" type="password" autocomplete="current-password" required></label>`
        : `<label>Identifiant<input name="ident" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="nom.initiale, ex. : dupont.m" required></label><label>Mot de passe<input name="mdp" type="password" inputmode="numeric" autocomplete="current-password" placeholder="JJMMAAAA" required></label>`}
      <button class="btn" type="submit">Se connecter</button><p class="msg" role="alert"></p></form>
      ${ad ? "" : `<p class="aide">Identifiant : votre nom en minuscules, un point, l'initiale du prénom (ex. : dupont.m). Mot de passe : votre date de naissance en 8 chiffres (ex. : 07031980). Première connexion : ouvrez d'abord une fois « Conventions de stage » pour activer votre compte.</p>`}</div>`;
      const msg = d.querySelector(".msg"); if (info) msg.textContent = info;
      d.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { onglet = b.dataset.o; try { localStorage.setItem("prog-onglet", onglet); } catch (e) {} dessiner(); });
      d.querySelector("form").onsubmit = async ev => {
        ev.preventDefault();
        const f = Object.fromEntries(new FormData(ev.target)), btn = ev.target.querySelector("button");
        let email, password;
        if (onglet === "admin") { email = String(f.email || "").trim().toLowerCase(); password = f.mdp || ""; }
        else {
          const login = slug(f.ident); password = String(f.mdp || "").replace(/\D/g, "");
          if (!login || password.length !== 8) { msg.textContent = "Identifiant, puis date de naissance en 8 chiffres (ex. : 07031980)."; return; }
          email = (login === "viescolaire" ? "viescolaire@" : "prof." + login + "@") + DOMAINE;
          if (login === "viescolaire") password = String(f.mdp || "").trim().toLowerCase();
        }
        if (!email || !password) { msg.textContent = "Complétez les deux champs."; return; }
        btn.disabled = true; msg.textContent = "Connexion…";
        const { error } = await sb.auth.signInWithPassword({ email, password });
        btn.disabled = false;
        if (error) { msg.textContent = onglet === "admin" ? "Adresse ou mot de passe incorrect." : "Identifiant ou mot de passe incorrect. Première connexion ? Ouvrez d'abord « Conventions de stage »."; return; }
        location.reload();
      };
    }
    dessiner();
  }
  function ecranMessage(titre, texte, sb) {
    const d = document.createElement("div"); d.id = "connexion";
    if (!document.getElementById("cxCss")) { const s = document.createElement("style"); s.id = "cxCss"; s.textContent = CSS; document.head.appendChild(s); }
    d.innerHTML = `<div class="box"><img src="logo.png" alt="" style="height:64px"><h2>${esc(titre)}</h2><p>${esc(texte)}</p><button class="btn" id="cxSortir">Changer de compte</button></div>`;
    document.body.appendChild(d);
    d.querySelector("#cxSortir").onclick = async () => { try { await sb.auth.signOut(); } catch (e) {} location.reload(); };
  }

  // ---------- Mode en ligne (Supabase) ----------
  async function ouvrirSupabase(app) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { ecranConnexion(sb); return new Promise(() => {}); }
    const r = await sb.rpc("prog_role", { p_app: app });
    if (r.error) { ecranMessage("Base pas encore prête", "L'outil n'est pas encore installé dans la base (script progressions.sql à exécuter une fois par le DDFPT). Détail : " + r.error.message, sb); return new Promise(() => {}); }
    const role = r.data;
    if (!role) { ecranMessage("Accès non autorisé", "Votre compte n'a pas accès à cet outil. Demandez au DDFPT de vous ajouter (onglet Équipe, « Accès à l'outil »).", sb); return new Promise(() => {}); }
    const mail = session.user.email || "";
    const nom = mail.endsWith("@" + DOMAINE) ? mail.split("@")[0].replace(/^prof\./, "") : mail;
    const cache = {}, ecoute = {};
    COLLS.forEach(c => { cache[c] = {}; });
    async function charger(c) {
      const { data, error } = await sb.from(TABLE).select("id,data").eq("app", app).eq("coll", c);
      if (error) throw error;
      cache[c] = {}; (data || []).forEach(x => { cache[c][x.id] = x.data; });
      (ecoute[c] || []).forEach(f => f(snap(cache[c])));
    }
    sb.channel("prog-" + app + "-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE, filter: "app=eq." + app }, p => {
        const c = (p.new && p.new.coll) || (p.old && p.old.coll);
        (c && COLLS.includes(c) ? [c] : COLLS).forEach(x => charger(x).catch(() => {}));
      }).subscribe();
    // relecture quand on revient sur l'onglet (au cas où le direct serait coupé)
    document.addEventListener("visibilitychange", () => { if (!document.hidden) COLLS.forEach(c => charger(c).catch(() => {})); });
    const lectureSeule = role === "lecteur";
    async function ecrire(c, id, data) {
      if (lectureSeule) throw { code: "permission_denied", message: "Compte en lecture seule" };
      const { error } = await sb.from(TABLE).upsert({ app, coll: c, id, data, updated_at: new Date().toISOString() }, { onConflict: "app,coll,id" });
      if (error) throw { code: "invalid_argument", message: error.message };
      cache[c][id] = data; (ecoute[c] || []).forEach(f => f(snap(cache[c])));
    }
    const db = {
      mode: "supabase", email: nom, role,
      async deconnecter() { try { await sb.auth.signOut(); } catch (e) {} location.reload(); },
      collection(c) { return { onSnapshot(f, err) { (ecoute[c] = ecoute[c] || []).push(f); charger(c).catch(e => err && err(e)); return () => {}; } }; },
      doc(p) {
        const [c, id] = split(p);
        const lire = async () => { const { data, error } = await sb.from(TABLE).select("data").eq("app", app).eq("coll", c).eq("id", id).maybeSingle(); if (error) throw error; return data && data.data; };
        return {
          async get() { const d = await lire(); return { id, exists: !!d, data: () => d }; },
          async set(d) { await ecrire(c, id, clone(d)); },
          async update(d) { const cur = await lire(); if (!cur) throw { code: "invalid_argument" }; await ecrire(c, id, Object.assign({}, cur, clone(d))); },
          async delete() {
            if (lectureSeule) throw { code: "permission_denied" };
            const { error } = await sb.from(TABLE).delete().eq("app", app).eq("coll", c).eq("id", id);
            if (error) throw { code: "invalid_argument", message: error.message };
            delete cache[c][id]; (ecoute[c] || []).forEach(f => f(snap(cache[c])));
          }
        };
      },
      exporter() { return JSON.stringify(cache, null, 1); },
      async importer(json) {
        const e = JSON.parse(json), rows = [];
        COLLS.forEach(c => Object.keys(e[c] || {}).forEach(id => rows.push({ app, coll: c, id, data: e[c][id], updated_at: new Date().toISOString() })));
        for (let i = 0; i < rows.length; i += 200) {
          const { error } = await sb.from(TABLE).upsert(rows.slice(i, i + 200), { onConflict: "app,coll,id" });
          if (error) throw error;
        }
        await Promise.all(COLLS.map(charger));
      }
    };
    // Base vide : le DDFPT importe une fois les progressions préparées.
    const { count } = await sb.from(TABLE).select("id", { count: "exact", head: true }).eq("app", app);
    if (!count && role === "admin" && window["SEED_" + app]) proposerImport(db, app);
    if (role === "admin") panneauAcces(sb, app);
    return db;
  }

  // ---------- Gestion des accès (administration uniquement) ----------
  function panneauAcces(sb, app) {
    const sec = document.getElementById("v-equipe"); if (!sec) return;
    const box = document.createElement("div");
    box.innerHTML = `<h3 style="font-size:22px;margin:32px 0 6px">Accès à l'outil</h3>
      <p class="k">Seules les personnes listées ici ouvrent cet outil (l'administration y a toujours accès). Identifiant : celui de « Conventions de stage » (ex. : dupont.m), ou une adresse e-mail.</p>
      <form id="acForm" style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:10px 0">
        <label style="display:grid;gap:4px;font-weight:700;font-size:14px">Identifiant ou e-mail<input id="acId" autocapitalize="none" spellcheck="false" required style="padding:10px;border:1px solid var(--line);border-radius:10px;font:inherit;background:transparent;color:inherit"></label>
        <label style="display:flex;gap:6px;align-items:center;font-weight:600"><input type="checkbox" id="acMod" checked> Peut modifier</label>
        <button class="btn" type="submit">Ajouter</button><span class="k" id="acMsg" role="status"></span></form>
      <div id="acListe"></div>`;
    sec.appendChild(box);
    const msg = box.querySelector("#acMsg"), liste = box.querySelector("#acListe");
    const lisible = e => e.endsWith("@" + DOMAINE) ? e.split("@")[0].replace(/^prof\./, "") : e;
    const versEmail = t => { t = String(t || "").trim().toLowerCase(); return t.includes("@") ? t : (t ? "prof." + slug(t) + "@" + DOMAINE : ""); };
    async function charger() {
      const { data, error } = await sb.from("prog_acces").select("email,peut_modifier").eq("app", app).order("email");
      if (error) { liste.textContent = "Liste indisponible : " + error.message; return; }
      liste.innerHTML = (data || []).length ? data.map(a => `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:10px 14px;background:var(--panel);border:1px solid var(--line);border-radius:12px;margin-bottom:6px">
        <b style="flex:1 1 200px">${esc(lisible(a.email))}</b>
        <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-acm="${esc(a.email)}" ${a.peut_modifier ? "checked" : ""}> Peut modifier</label>
        <button type="button" data-acx="${esc(a.email)}" style="border:0;background:none;color:var(--brick);font-weight:700;cursor:pointer">Retirer</button></div>`).join("")
        : `<p class="k">Personne pour l'instant : ajoutez les enseignants de l'équipe.</p>`;
    }
    box.querySelector("#acForm").onsubmit = async ev => {
      ev.preventDefault();
      const email = versEmail(box.querySelector("#acId").value);
      if (!email) return;
      const { error } = await sb.from("prog_acces").upsert({ app, email, peut_modifier: box.querySelector("#acMod").checked }, { onConflict: "app,email" });
      msg.textContent = error ? "Ajout impossible : " + error.message : lisible(email) + " a maintenant accès.";
      if (!error) { box.querySelector("#acId").value = ""; charger(); }
    };
    liste.addEventListener("change", async e => {
      const m = e.target.dataset.acm; if (!m) return;
      const { error } = await sb.from("prog_acces").update({ peut_modifier: e.target.checked }).eq("app", app).eq("email", m);
      msg.textContent = error ? "Modification impossible : " + error.message : "Droits mis à jour.";
    });
    liste.addEventListener("click", async e => {
      const x = e.target.dataset.acx; if (!x) return;
      if (e.target.dataset.ok !== "1") { e.target.dataset.ok = "1"; e.target.textContent = "Confirmer le retrait"; return; }
      const { error } = await sb.from("prog_acces").delete().eq("app", app).eq("email", x);
      msg.textContent = error ? "Retrait impossible : " + error.message : lisible(x) + " n'a plus accès.";
      charger();
    });
    charger();
  }

  function proposerImport(db, app) {
    const b = document.createElement("div");
    b.style.cssText = "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--panel,#fff);border:2px solid #0b6bab;border-radius:14px;padding:14px 18px;z-index:40;max-width:min(560px,92vw);box-shadow:0 12px 30px rgb(0 0 0/.18)";
    b.innerHTML = `<p style="margin:0 0 10px"><b>La base est vide.</b> Importer les séquences, séances et PFMP préparées pour le ${app === "CAP" ? "CAP CIP" : "bac pro TRPM"} ?</p><button class="btn">Importer les données de départ</button>`;
    document.body.appendChild(b);
    b.querySelector("button").onclick = async () => {
      b.querySelector("button").disabled = true;
      try { await db.importer(JSON.stringify(window["SEED_" + app])); b.remove(); }
      catch (e) { b.querySelector("p").textContent = "Import impossible : " + (e.message || e); }
    };
  }

  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.html$/i.test(filename) ? "text/html;charset=utf-8" : "application/json;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      return { status: "saved" };
    }
  };

  window.Store = {
    downloads,
    async open(app) {
      if (!ENTREE) { await choisirEspace(app); return new Promise(() => {}); }
      if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return ouvrirLocal(app);
      if (!window.supabase) throw new Error("bibliothèque de connexion non chargée");
      return ouvrirSupabase(app);
    }
  };
})();
