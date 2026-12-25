// Vorlesen. Je Sprache gibt es ein fertiges Tonpaket (ton/<sprache>-<prüfsumme>.bin).
// Aufbau: 4 Byte Länge, JSON { Text: [Anfang, Länge] }, danach alle MP3 hintereinander.
// Fehlt das Paket noch, springt die Stimme des Geräts ein.
const Ton = (() => {
  const LAGER = 'rd-ton';
  const STILLE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  const spieler = new Audio(); // immer dasselbe Element, damit das iPhone es nach dem ersten Tippen freigibt
  const pakete = {};
  let lauf = 0, beiEnde = null, url = null;
  try { navigator.audioSession.type = 'playback'; } catch { /* nur Safari: auch bei Stummschalter hörbar */ }

  async function hole(datei) {
    const lager = await self.caches?.open(LAGER).catch(() => null);
    let r = await lager?.match(datei);
    if (!r) {
      r = await fetch(datei);
      if (!r.ok) throw Error(datei);
      await lager?.put(datei, r.clone()).catch(() => {}); // voller Speicher: dann eben ohne Ablage
    }
    return r;
  }
  function lade(s) {
    return pakete[s.id] ||= hole(s.ton).then(r => r.arrayBuffer()).then(b => {
      const n = new DataView(b).getUint32(0);
      return { stellen: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), daten: b, ab: 4 + n };
    }).catch(() => { delete pakete[s.id]; return null; });
  }
  // Holt die Pakete aller Sprachen nacheinander, damit später alles ohne Netz geht
  async function ladeAlle(liste, melde) {
    const lager = await self.caches?.open(LAGER).catch(() => null);
    if (!lager) return;
    const soll = liste.map(s => new URL(s.ton, location).href);
    for (const k of await lager.keys()) if (!soll.includes(k.url)) await lager.delete(k);
    let da = 0;
    for (const s of liste) {
      try { if (!await lager.match(s.ton)) await hole(s.ton); da++; } catch { /* beim nächsten Start wieder */ }
      melde(da);
    }
  }

  function geraet(text, s, dies) {
    const st = window.speechSynthesis; if (!st) return Promise.resolve(false);
    const stimme = st.getVoices().filter(v => v.lang.toLowerCase().startsWith(s.id)).sort((a, b) => b.localService - a.localService)[0];
    if (!stimme) return Promise.resolve(false);
    return new Promise(fertig => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = stimme; u.lang = stimme.lang; u.rate = .9;
      u.onend = () => fertig(true); u.onerror = () => fertig(dies !== lauf);
      st.cancel(); st.speak(u);
    });
  }
  function datei(teil) {
    return new Promise(fertig => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(teil);
      spieler.onended = () => fertig(true); spieler.onerror = () => fertig(false);
      spieler.src = url;
      spieler.play().catch(() => fertig(false));
    });
  }

  function stopp() {
    lauf++; spieler.onended = spieler.onerror = null; spieler.pause(); window.speechSynthesis?.cancel();
    const f = beiEnde; beiEnde = null; f?.();
  }
  // Liest die Texte nacheinander. markiere(i) kommt vor jedem Text, ende() genau einmal am Schluss oder beim Abbruch.
  // pause(i) sagt, wie viele Millisekunden vor Text i Ruhe ist.
  // Ergebnis: false, wenn etwas nicht vorgelesen werden konnte.
  async function lies(texte, s, { markiere, ende, pause } = {}) {
    stopp(); beiEnde = ende;
    const dies = lauf;
    let paket = pakete[s.id]?.fertig;
    if (!paket) {
      spieler.src = STILLE; spieler.play().catch(() => {}); // hält die Freigabe durch das Tippen, bis das Paket da ist
      paket = await lade(s);
      if (dies !== lauf) return true;
      if (paket) pakete[s.id].fertig = paket;
    }
    let gut = true;
    for (let i = 0; i < texte.length; i++) {
      const ruhe = i ? pause?.(i) : 0;
      if (ruhe) { await new Promise(f => setTimeout(f, ruhe)); if (dies !== lauf) return true; }
      markiere?.(i);
      const x = paket?.stellen[texte[i]];
      const ok = x && await datei(new Blob([new Uint8Array(paket.daten, paket.ab + x[0], x[1])], { type: 'audio/mpeg' }));
      if (dies !== lauf) return true;
      if (!ok && !await geraet(texte[i], s, dies)) gut = false;
      if (dies !== lauf) return true;
    }
    stopp();
    return gut;
  }
  return {
    lies, stopp, ladeAlle,
    bereite: s => lade(s).then(p => { if (p) pakete[s.id].fertig = p; }),
    get spielt() { return !!beiEnde; },
  };
})();
