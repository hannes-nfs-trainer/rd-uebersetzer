// Vorlesen. Je Sprache gibt es mehrere kleine Tonpakete (ton/<sprache>-<nr>-<prüfsumme>.bin).
// Aufbau: 4 Byte Länge, JSON { Text: [Anfang, Länge] }, danach alle MP3 hintereinander.
// Jedes Paket wird nur einmal geladen. Fehlt noch eines, springt die Stimme des Geräts ein.
const Ton = (() => {
  const LAGER = 'rd-ton';
  const STILLE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  const spieler = new Audio(); // immer dasselbe Element, damit das iPhone es nach dem ersten Tippen freigibt
  const laeuft = {}, fertig = {}; // laufende Downloads je Datei, geladener Ton je Sprache
  let lauf = 0, beiEnde = null, url = null;
  try { navigator.audioSession.type = 'playback'; } catch { /* nur Safari: auch bei Stummschalter hörbar */ }

  const oeffne = async () => self.caches?.open(LAGER).catch(() => null);
  let voll = false; // Das Gerät konnte ein Paket nicht ablegen
  function hole(datei) {
    return laeuft[datei] ||= (async () => {
      const lager = await oeffne(), da = await lager?.match(datei);
      if (da) return da.arrayBuffer();
      const r = await fetch(datei, { signal: AbortSignal.timeout?.(90000) });
      if (!r.ok) throw Error(datei);
      const b = await r.arrayBuffer(); // bricht der Download ab, wird nichts Halbes abgelegt
      await lager?.put(datei, new Response(b)).catch(() => { voll = true; });
      return b;
    })().finally(() => { delete laeuft[datei]; });
  }
  const adresse = d => new URL(d, location).href;
  function lies1(b, ziel) {
    const n = new DataView(b).getUint32(0);
    for (const [text, [von, lang]] of Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))))) ziel[text] ||= new Uint8Array(b, 4 + n + von, lang);
  }
  // Ergebnis: { Text: MP3 }. Solange Pakete fehlen, hilft der vorige Stand aus, der bis dahin liegen bleibt.
  async function lade(s) {
    if (fertig[s.id]) return fertig[s.id];
    const ton = {}, teile = await Promise.allSettled(s.ton.map(hole));
    for (const t of teile) if (t.status === 'fulfilled') lies1(t.value, ton);
    if (teile.every(t => t.status === 'fulfilled')) return fertig[s.id] = ton;
    const lager = await oeffne();
    for (const k of await lager?.keys() || []) if (k.url.startsWith(adresse(`ton/${s.id}-`))) lies1(await (await lager.match(k)).arrayBuffer(), ton);
    return ton;
  }
  // Holt alle fehlenden Pakete. Nach einer Unterbrechung geht es von selbst dort weiter, wo es aufgehört hat.
  let holtAlle = false;
  async function ladeAlle(liste, zuerst, melde) {
    const lager = await oeffne();
    if (!lager || holtAlle) return;
    holtAlle = true; voll = false;
    const soll = liste.flatMap(s => s.ton);
    for (let warte = 5000; ; warte = Math.min(warte * 2, 60000)) {
      const da = new Set((await lager.keys()).map(k => k.url));
      const offen = soll.filter(d => !da.has(adresse(d)));
      let zahl = soll.length - offen.length, gescheitert = false;
      const sage = () => melde({ zahl, gesamt: soll.length, stockt: gescheitert, voll });
      sage();
      const naechster = () => { const id = zuerst(), i = offen.findIndex(d => d.startsWith(`ton/${id}-`)); return offen.splice(Math.max(i, 0), 1)[0]; };
      await Promise.all([1, 2, 3].map(async () => {
        while (offen.length && !gescheitert && !voll) {
          try { await hole(naechster()); if (!voll) zahl++; } catch { gescheitert = true; }
          sage();
        }
      }));
      if (zahl === soll.length) { const gut = new Set(soll.map(adresse)); for (const k of await lager.keys()) if (!gut.has(k.url)) await lager.delete(k); break; }
      if (voll) break;
      await new Promise(f => { // weiter, sobald wieder Netz da ist, die App nach vorne kommt oder nach einer Pause
        const los = () => { clearTimeout(t); removeEventListener('online', los); document.removeEventListener('visibilitychange', los); f(); };
        const t = setTimeout(los, warte); addEventListener('online', los); document.addEventListener('visibilitychange', los);
      });
    }
    holtAlle = false;
  }

  function geraet(text, s, dies) {
    const st = window.speechSynthesis; if (!st) return Promise.resolve(false);
    const stimme = st.getVoices().filter(v => v.lang.toLowerCase().startsWith(s.id)).sort((a, b) => b.localService - a.localService)[0];
    if (!stimme) return Promise.resolve(false);
    return new Promise(fertig => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = stimme; u.lang = stimme.lang; u.rate = .9;
      u.onend = () => fertig(true); u.onerror = () => fertig(dies !== lauf);
      setTimeout(() => fertig(false), 8000 + text.length * 200); // manche Geräte melden das Ende nie
      st.cancel(); st.speak(u);
    });
  }
  function datei(teil) {
    return new Promise(fertig => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(teil);
      spieler.onended = () => fertig(true); spieler.onerror = () => fertig(false);
      spieler.onpause = () => { if (!spieler.ended) stopp(); }; // z. B. Anruf: sauber beenden statt hängen bleiben
      spieler.src = url;
      spieler.play().catch(() => fertig(false));
    });
  }

  function stopp() {
    lauf++; spieler.onended = spieler.onerror = spieler.onpause = null; spieler.pause(); window.speechSynthesis?.cancel();
    const f = beiEnde; beiEnde = null; f?.();
  }
  // Liest die Texte nacheinander. markiere(i) kommt vor jedem Text, ende() genau einmal am Schluss oder beim Abbruch.
  // pause(i) sagt, wie viele Millisekunden vor Text i Ruhe ist.
  // Ergebnis: false, wenn etwas nicht vorgelesen werden konnte.
  async function lies(texte, s, { markiere, ende, pause } = {}) {
    stopp(); beiEnde = ende;
    const dies = lauf;
    let paket = fertig[s.id];
    if (!paket) {
      spieler.src = STILLE; spieler.play().catch(() => {}); // hält die Freigabe durch das Tippen, bis das Paket da ist
      paket = await Promise.race([lade(s), new Promise(f => setTimeout(f, 6000))]); // bei schlechtem Netz nicht ewig warten
      if (dies !== lauf) return true;
    }
    let gut = true;
    for (let i = 0; i < texte.length; i++) {
      const ruhe = i ? pause?.(i) : 0;
      if (ruhe) { await new Promise(f => setTimeout(f, ruhe)); if (dies !== lauf) return true; }
      markiere?.(i);
      const x = paket?.[texte[i]];
      const ok = x && await datei(new Blob([x], { type: 'audio/mpeg' }));
      if (dies !== lauf) return true;
      if (!ok && !await geraet(texte[i], s, dies)) gut = false;
      if (dies !== lauf) return true;
    }
    stopp();
    return gut;
  }
  return {
    lies, stopp, ladeAlle,
    bereite: s => lade(s).catch(() => {}),
    get spielt() { return !!beiEnde; },
  };
})();
