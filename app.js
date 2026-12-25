// Ablauf und Darstellung. Alle Inhalte liegen in data/*.json.
// Der Stand liegt nur auf diesem Gerät und nur bis zum Schließen der App (sessionStorage).
const $ = s => document.querySelector(s);
const main = $('#inhalt');
let daten, sprachen, texte = {}, fragen, offen = null, installieren = null; // offen: Frage, die gerade zu sehen ist
let entwurf = null, weg = []; // entwurf: sichert eine angetippte, noch nicht bestätigte Mehrfachauswahl. weg: bisher durchlaufene Fragen
const leer = () => ({ sprache: null, bereich: null, antworten: {}, vorlesen: false });
let z = leer();
try { z = { ...z, ...JSON.parse(sessionStorage.getItem('einsatz')) }; } catch { /* leer beginnen */ }
const merken = () => { try { sessionStorage.setItem('einsatz', JSON.stringify(z)); } catch { /* kein Speicher */ } };
const lade = async n => { const r = await fetch(n); if (!r.ok) throw Error(n); return r.json(); };

function el(tag, eig = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (k === 'klick') e.addEventListener('click', v);
    else if (v !== null && v !== false && v !== undefined) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.filter(k => k !== null && k !== undefined));
  return e;
}
const spr = () => sprachen.find(s => s.id === z.sprache);
const t = k => texte[z.sprache][k];
const de = k => texte.de[k];
const klein = k => z.sprache === 'de' ? null : el('small', { lang: 'de', dir: 'ltr' }, de(k));
const frage = id => fragen.find(f => f.id === id);
const alsText = (f, w) => f.typ === 'skala' && typeof w[0] === 'number' ? `${w[0]} von ${f.bis}` : w.map(de).join(', ');
const istWarnung = (f, w) => w.some(x => typeof x === 'number' ? x >= f.warnung_ab : (f.warnung_bei || []).includes(x));

// Kurzer Übergang, der nichts sperrt: Der neue Inhalt ist sofort bedienbar.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const woher = { vor: 'translateX(18px)', zurueck: 'translateX(-18px)', neu: 'translateY(8px)' };
function blende(e, art) {
  if (!ruhig.matches) e.animate?.([{ opacity: 0, transform: woher[art] }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.7,.2,1)' });
}
function zeigeStand() {
  $('#zahl').textContent = Bericht.anzahl();
  $('#band').innerHTML = Bericht.band();
  $('#zurueck').hidden = $('#vor').hidden = !offen;
  if (!offen) return;
  $('#zurueck').disabled = !main.querySelector('.fertigblatt') && !vorige(offen);
  $('#vor').disabled = !naechste(offen);
}
function zeige(art, ...k) {
  Ton.stopp();
  entwurf?.(); entwurf = null;
  main.replaceChildren(...k);
  main.scrollTop = 0;
  $('#fuss').hidden = !z.sprache || ort() === 'start';
  zeigeStand();
  k.filter(x => !('fest' in x.dataset)).forEach(x => blende(x, art));
}

// Sucht die größte Schrift und die beste Spaltenzahl, bei der alles ohne Scrollen auf den Bildschirm passt.
// Das Stylesheet liest --p (Schriftgröße) und --sp (Spalten).
let nochmal = null;
function passeEin({ min, max, spalten, eng, roll = [min, spalten.at(-1)] }) {
  nochmal = () => passeEin({ min, max, spalten, eng, roll });
  const teile = [...main.querySelectorAll(eng)];
  const setze = (p, sp) => { main.style.setProperty('--p', p + 'px'); main.style.setProperty('--sp', sp); main.dataset.sp = sp; };
  const passt = () => main.scrollHeight <= main.clientHeight + 1 && teile.every(x => x.scrollWidth <= x.clientWidth + 1);
  let gut = null;
  main.classList.remove('bricht');
  for (const sp of spalten) {
    let lo = min, hi = max, treffer = 0;
    while (lo <= hi) { const m = (lo + hi) >> 1; setze(m, sp); if (passt()) { treffer = m; lo = m + 1; } else hi = m - 1; }
    if (treffer && (!gut || treffer > gut[0])) gut = [treffer, sp];
  }
  if (gut) return setze(...gut);
  main.classList.add('bricht'); setze(...roll); // reicht der Platz nicht, wird gescrollt
}
addEventListener('resize', () => nochmal?.());

// Die Zurück-Geste (Android) und das Wischen vom Rand (iPhone) gehen eine Ebene zurück: Frage, Liste, Start.
const ort = () => history.state?.ort || 'start';
const tiefe = { start: 0, liste: 1, frage: 2 };
function gehe(o) { if (tiefe[o] > tiefe[ort()]) history.pushState({ ort: o }, ''); }
function zurueck(o) { const n = tiefe[o] - tiefe[ort()]; if (n < 0) history.go(n); else if (o === 'liste') liste('neu'); else start(); }
addEventListener('popstate', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (ort() === 'start' || !z.sprache) start('zurueck'); else liste('zurueck'); });

function start(art = 'neu') {
  offen = null; weg = []; nochmal = null;
  const stand = el('p', { class: 'leise', id: 'tonstand', role: 'status' });
  const appleTipp = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  zeige(art, el('section', { class: 'start' },
    el('h1', {}, 'Rettungsdienst-Übersetzer'), el('h2', {}, 'Sprache des Patienten'),
    el('div', { class: 'sprachen' }, ...sprachen.map(s => el('button', { klick: () => waehle(s.id) },
      el('i', { 'aria-hidden': 'true' }, s.zeichen), el('span', {}, el('b', { lang: s.id }, s.name), el('small', {}, s.deutsch))))),
    installieren && el('button', { klick: async () => { const x = installieren; installieren = null; await x.prompt(); start(); } }, 'App auf diesem Handy installieren'),
    appleTipp ? el('p', { class: 'leise' }, 'Als App: in Safari auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen.') : null,
    stand, el('p', { class: 'leise' }, 'Prototyp: Inhalte und Übersetzungen sind ungeprüft. Nicht im echten Einsatz verwenden.')));
  zeigeTonstand();
}
let geladen = null;
function zeigeTonstand() {
  const e = $('#tonstand'); if (!e || geladen === null) return;
  e.textContent = geladen === sprachen.length ? 'Vorlesen ist für alle Sprachen offline bereit.' : `Vorlesen offline: ${geladen} von ${sprachen.length} Sprachen geladen.`;
}
async function waehle(id) {
  try { texte[id] ||= await lade(`data/texte.${id}.json`); } catch { return fehlt(); }
  z.sprache = id; z.bereich ||= daten.bereiche[0].id; merken();
  Ton.bereite(spr());
  gehe('liste'); liste('vor');
}

let vorher = null;
function liste(art = 'neu') {
  offen = null; weg = []; gehe('liste');
  const b = daten.bereiche.find(x => x.id === z.bereich), oben = b.unter || b.id;
  const teile = daten.bereiche.filter(x => x.id === oben || x.unter === oben);
  const reiter = (x, name, an) => el('button', { 'data-b': x.id, 'aria-current': an && 'true', klick: () => {
    const i = y => daten.bereiche.indexOf(y), a = i(x) - i(b); z.bereich = x.id; merken(); liste(a < 0 ? 'zurueck' : 'vor');
  } }, name);
  const knopf = (f, klasse) => {
    const a = z.antworten[f.id];
    return el('button', { 'data-f': f.id, class: klasse + (a ? ' da' : '') + (a && istWarnung(f, a.wert) ? ' warn' : ''), klick: () => stelle(f) },
      f.kurz, a ? el('span', {}, alsText(f, a.wert)) : null);
  };
  const blatt = el('section', { class: 'blatt', 'data-b': b.id }, ...b.fragen.filter(f => !f.unter).map(h => {
    const unter = b.fragen.filter(f => f.unter === h.id);
    return el('div', { class: 'gruppe' }, knopf(h, 'hauptfrage'),
      unter.length ? el('div', { class: 'unterfragen' }, ...unter.map(f => knopf(f, 'unterfrage'))) : null);
  }));
  const fest = !!$('.reiter'); // Beim Blättern bleibt die obere Reihe ruhig stehen
  zeige(art, el('div', { class: 'reiter', 'data-fest': fest }, ...daten.bereiche.filter(x => !x.unter).map(x => reiter(x, x.name, x.id === oben))),
    ...(teile.length > 1 ? [el('div', { class: 'unterreiter', 'data-fest': fest && teile.some(x => x.id === vorher) }, ...teile.map(x => reiter(x, x.id === oben ? `${x.name} allgemein` : x.name, x === b)))] : []), blatt);
  vorher = b.id;
  passeEin({ min: 14, max: 16, spalten: [2, 3], eng: '.unterfrage, .hauptfrage' });
}

// Blättern: „Vor“ folgt wie „Weiter“ den gegebenen Antworten, „Zurück“ dem Weg, auf dem man gekommen ist.
function folgefrage(f, wert) {
  return frage(wert.map(x => f.folge?.[x]).find(Boolean) || (!wert.includes('unverstanden') && f.folge?.['*']));
}
function naechste(f, wert = z.antworten[f.id]?.wert || []) {
  return folgefrage(f, wert) || frage(f.springe?.[wert[0]] || f.weiter) || fragen[fragen.indexOf(f) + 1];
}
const vorige = f => weg.at(-1) || fragen[fragen.indexOf(f) - 1];
function weiter(f) { weg.push(offen); stelle(f); }
function blaettere(vor) {
  entwurf?.(); entwurf = null; // erst sichern, denn die Antwort bestimmt, wohin es weitergeht
  if (vor) return weiter(naechste(offen));
  if (main.querySelector('.fertigblatt')) return stelle(offen, 'zurueck');
  const f = vorige(offen); weg.pop(); stelle(f, 'zurueck');
}

function stelle(f, art = 'vor') {
  offen = f; z.bereich = f.bereich; merken(); gehe('frage');
  if (f.typ !== 'personalwahl') return patient(f, undefined, art);
  nochmal = null;
  zeige(art, el('section', {}, el('h1', {}, f.kurz), el('div', { class: 'stapel' }, ...f.antworten.map(a => el('button', { klick: () => patient(f, a, 'vor') }, de(a))))));
}

function patient(f, gewaehlt, art) {
  const s = spr(), wahl = new Set(f.typ === 'mehrere' || f.typ === 'koerper' ? z.antworten[f.id]?.wert.filter(x => f.antworten.includes(x)) : []);
  const mehrere = f.typ === 'mehrere' || f.typ === 'koerper';
  const texteFrage = [t('frage_' + f.id), gewaehlt && t(gewaehlt)].filter(Boolean);
  const liste = !gewaehlt && (f.typ === 'eine' || f.typ === 'mehrere') ? f.antworten : [];
  const meldung = el('p', { class: 'leise', role: 'status', lang: 'de', dir: 'ltr', hidden: true }, `Für ${s.deutsch} ist noch kein Ton geladen. Bitte die App einmal mit Internet öffnen.`);
  // Liest vor und hebt dabei hervor, was gerade zu hören ist. Noch einmal tippen hält an.
  const lies = (k, mitAntworten) => {
    if (k.classList.contains('spielt')) return Ton.stopp();
    const alle = mitAntworten ? liste : [], zeig = e => { main.querySelectorAll('.liest').forEach(x => x.classList.remove('liest')); e?.classList.add('liest'); };
    meldung.hidden = true;
    // Mit Antworten: erst die Frage, dann die Ansage der Handzeichen, dann die Antworten mit Zeit zum Reagieren
    const vorweg = alle.length ? [...texteFrage, t('ansage')] : texteFrage, deutsch = main.querySelector('.deutsch');
    if (alle.length && deutsch) deutsch.textContent = `Ansage an den Patienten: ${s.geste}`;
    const lauf = Ton.lies([...vorweg, ...alle.map(t)], s, {
      pause: i => i < texteFrage.length ? 300 : i <= vorweg.length ? 1200 : 2200,
      markiere: i => { const e = i < vorweg.length ? null : main.querySelector(`.antworten [data-a="${alle[i - vorweg.length]}"]`); zeig(e); e?.scrollIntoView({ block: 'nearest' }); },
      ende: () => { k.classList.remove('spielt'); zeig(); if (deutsch) deutsch.textContent = de('frage_' + f.id); },
    });
    k.classList.add('spielt');
    lauf.then(gut => { if (!gut) meldung.hidden = false; });
  };
  const hoeren = (name, alle) => el('button', { class: 'hoeren', klick: ev => lies(ev.currentTarget, alle) }, name);
  const gegeben = z.antworten[f.id]?.wert || [];
  const auf = () => {
    if (mehrere) main.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', wahl.has(b.dataset.a)));
    main.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('an', wahl.has(b.dataset.r)));
    main.querySelector('.chips')?.replaceChildren(...f.antworten.filter(a => wahl.has(a)).map(a =>
      el('button', { 'data-a': a, klick: () => tippe(a) }, t(a), klein(a), el('i', { 'aria-hidden': 'true' }, '×'))));
    const x = main.querySelector('.fertig'); if (x) x.disabled = !wahl.size, x.style.opacity = wahl.size ? 1 : .45;
  };
  const tippe = a => {
    if (!mehrere) return speichere(f, [a]);
    entwurf = () => { if (wahl.size) sichere(f, f.antworten.filter(x => wahl.has(x))); };
    if (wahl.has(a)) wahl.delete(a);
    else {
      if (daten.schliesst_aus.includes(a)) wahl.clear();
      else daten.schliesst_aus.forEach(x => wahl.delete(x));
      wahl.add(a);
    }
    auf();
  };
  const knopf = a => el('button', { 'data-a': a, 'aria-pressed': !mehrere && String(gegeben.includes(a)), klick: () => tippe(a) }, t(a), klein(a));
  const teil = [];
  if (f.typ === 'skala') {
    teil.push(el('div', { class: 'skala', dir: 'ltr' }, ...Array.from({ length: f.bis - f.von + 1 }, (_, i) => {
      const n = f.von + i;
      return el('button', { 'aria-pressed': String(gegeben.includes(n)), style: `border-bottom-color:hsl(${130 - 130 * i / (f.bis - f.von)} 30% 52%)`, klick: () => tippe(n) }, String(n));
    })));
  } else if (gewaehlt) {
    teil.push(el('p', { class: 'frage ziel' }, t(gewaehlt)),
      el('div', { class: 'antworten' }, el('button', { klick: () => speichere(f, [gewaehlt]) }, t('verstanden'), klein('verstanden'))));
  } else {
    if (f.typ === 'koerper') teil.push(koerper(tippe), el('div', { class: 'chips' }));
    else teil.push(el('div', { class: 'antworten' }, ...f.antworten.map(knopf)));
  }
  if (mehrere) teil.push(el('button', { class: 'haupt fertig', klick: () => speichere(f, f.antworten.filter(a => wahl.has(a))) }, t('fertig'), klein('fertig')));
  const immer = f.typ === 'info' || gewaehlt ? ['unverstanden'] : daten.immer;
  teil.push(el('div', { class: 'immer' }, ...immer.map(a => el('button', { 'aria-pressed': String(gegeben.includes(a)), klick: () => speichere(f, [a]) }, t(a), klein(a)))));
  zeige(art, el('section', { class: 'patient', lang: s.id, dir: s.dir },
    el('div', { class: 'kopf', lang: 'de', dir: 'ltr' }, hoeren('Vorlesen'), liste.length ? hoeren('mit Antworten', true) : null, el('span', { class: 'leise' }, f.kurz)),
    meldung,
    el('p', { class: 'frage' }, t('frage_' + f.id)),
    z.sprache === 'de' ? null : el('p', { class: 'deutsch', lang: 'de', dir: 'ltr' }, de('frage_' + f.id)),
    ...teil));
  auf();
  passeEin({ min: 16, max: f.typ === 'koerper' ? 26 : 54, spalten: f.typ === 'koerper' ? [1] : [1, 2, 3], eng: '.antworten button, .fertig, .frage', roll: [f.typ === 'koerper' ? 16 : 19, f.typ === 'koerper' ? 1 : 2] });
  if (z.vorlesen) lies(main.querySelectorAll('.hoeren')[liste.length ? 1 : 0], true);
}

function sichere(f, wert) {
  const alt = z.antworten[f.id];
  if (alt && alsText(f, alt.wert) === alsText(f, wert)) return;
  const frueher = alt ? [...alt.frueher, { wert: alt.wert, zeit: alt.zeit }] : [];
  z.antworten[f.id] = { wert, frueher, nr: Date.now(), zeit: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) };
  if (f.vorlesen_bei) z.vorlesen = wert.includes(f.vorlesen_bei);
  merken();
}
function speichere(f, wert) {
  entwurf = null; sichere(f, wert);
  // Manche Antworten öffnen sofort eine Folgefrage, z. B. „Drogen“. In einer Reihe kommt gleich die nächste Frage.
  const b = daten.bereiche.find(x => x.id === f.bereich);
  const folge = folgefrage(f, wert) || (b.reihe && !wert.includes('unverstanden') && b.fragen[b.fragen.indexOf(f) + 1]);
  if (folge) weiter(folge); else ergebnis(f, wert);
}

function ergebnis(f, wert) {
  const next = naechste(f, wert);
  const extra = Object.entries(f.angebot || {}).filter(([a]) => wert.includes(a)).map(([, id]) => frage(id));
  nochmal = null;
  zeige('vor', el('section', { class: 'fertigblatt' }, el('div', { class: 'ergebnis' + (istWarnung(f, wert) ? ' warn' : ''), role: 'status' },
      el('p', {}, f.kurz), el('p', { class: 'gross' }, alsText(f, wert))),
    el('div', { class: 'stapel' },
      ...extra.map(x => el('button', { class: 'haupt', klick: () => weiter(x) }, `Weiter zu ${daten.bereiche.find(b => b.id === x.bereich).name}`)),
      next ? el('button', { class: 'haupt', klick: () => weiter(next) }, `Weiter: ${next.kurz}`) : null,
      el('button', { klick: () => stelle(f, 'zurueck') }, 'Frage noch einmal stellen'),
      el('button', { klick: () => zurueck('liste') }, 'Andere Frage wählen'))));
}

// Links und rechts sind aus Sicht des Patienten gemeint.
function koerper(tippe) {
  const figur = (vorne) => {
    const [li, re] = vorne ? ['r', 'l'] : ['l', 'r'];
    const formen = [
      ['kopf', '<ellipse cx="80" cy="30" rx="21" ry="26"/>'],
      vorne ? null : ['nacken', '<rect x="66" y="54" width="28" height="24" rx="5"/>'],
      ['arm_' + li, '<path d="M44 80 L26 88 L12 190 L30 194 L46 120 Z"/>'],
      ['arm_' + re, '<path d="M116 80 L134 88 L148 190 L130 194 L114 120 Z"/>'],
      vorne ? ['brust', '<path d="M46 78 L114 78 L112 132 L48 132 Z"/>'] : ['ruecken', '<path d="M46 78 L114 78 L110 176 L50 176 Z"/>'],
      ...(vorne ? [['bauch_ro', '<path d="M48 132H80V154H49Z"/>'], ['bauch_lo', '<path d="M80 132H112L111 154H80Z"/>'],
        ['bauch_ru', '<path d="M49 154H80V176H50Z"/>'], ['bauch_lu', '<path d="M80 154H111L110 176H80Z"/>']] : []),
      ['becken', '<path d="M50 176 L110 176 L116 212 L44 212 Z"/>'],
      ['bein_' + li, '<path d="M44 212 L79 212 L74 350 L50 350 Z"/>'],
      ['bein_' + re, '<path d="M81 212 L116 212 L110 350 L86 350 Z"/>'],
    ].filter(Boolean);
    const fig = el('figure');
    fig.innerHTML = `<svg viewBox="0 0 160 358" aria-hidden="true">${vorne ? '<path d="M70 54h20v24h-20z" fill="none" stroke="currentColor" stroke-width="2.5"/>' : ''}${
      formen.map(([r, f]) => f.replace('/>', ` data-r="${r}"/>`)).join('')}${
      vorne ? '<g fill="currentColor" pointer-events="none"><circle cx="72" cy="27" r="2.5"/><circle cx="88" cy="27" r="2.5"/><path d="M72 40q8 6 16 0" fill="none" stroke="currentColor" stroke-width="2.5"/></g>' : ''}</svg>`;
    fig.querySelectorAll('[data-r]').forEach(p => p.addEventListener('click', () => tippe(p.dataset.r)));
    return fig;
  };
  // Vergrößerte Ausschnitte, damit kleine Stellen auch mit Handschuhen zu treffen sind
  const detail = (titel, formen) => {
    const fig = el('figure', { lang: 'de' });
    fig.innerHTML = `<svg viewBox="0 0 130 104" aria-hidden="true">${formen.map(([r, d]) => `<path data-r="${r}" d="${d}"/>`).join('')}</svg><figcaption class="leise">${titel}</figcaption>`;
    fig.querySelectorAll('[data-r]').forEach(p => p.addEventListener('click', () => tippe(p.dataset.r)));
    return fig;
  };
  return el('div', { class: 'karten' }, el('div', { class: 'koerper' }, figur(true), figur(false)), el('div', { class: 'koerper detail' },
    detail('Kopf von vorne', [['ohr_r', 'M32 34C12 24 8 44 14 62C18 76 28 80 35 72Z'], ['ohr_l', 'M98 34C118 24 122 44 116 62C112 76 102 80 95 72Z'], ['kopf', 'M65 7C88 7 96 26 95 50C94 76 80 98 65 98S36 76 35 50C34 26 42 7 65 7Z'], ['nase', 'M65 34L82 72Q65 82 48 72Z']]),
    detail('Bauch von vorne', [['bauch_ro', 'M10 6H65V52H12Z'], ['bauch_lo', 'M65 6H120L118 52H65Z'], ['bauch_ru', 'M12 52H65V98H16Z'], ['bauch_lu', 'M65 52H118L114 98H65Z']])));
}

function dialog(klasse, html, klick) {
  const d = el('dialog', { class: klasse, lang: 'de' });
  d.innerHTML = html;
  d.addEventListener('close', () => setTimeout(() => d.remove(), 250)); // Zeit zum Ausblenden
  d.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { d.close(); klick(b); } });
  document.body.append(d); d.showModal();
}
function zeigeBericht() {
  Ton.stopp(); entwurf?.(); zeigeStand();
  dialog('voll', Bericht.seite(), b => { if (b.dataset.frage) weg = [], stelle(frage(b.dataset.frage)); else if ('sprache' in b.dataset) zurueck('start'); });
}
function fragNeu() {
  dialog('klein', '<h2>Alle Antworten löschen?</h2><p>Das lässt sich nicht rückgängig machen.</p><button class="gefahr" data-neu>Löschen und neu beginnen</button><button>Abbrechen</button>',
    b => { if (!('neu' in b.dataset)) return; entwurf = null; z = leer(); merken(); zurueck('start'); });
}
$('#zurueck').onclick = () => blaettere(false);
$('#vor').onclick = () => blaettere(true);
$('#alle').onclick = () => zurueck('liste');
$('#bericht').onclick = $('#band').onclick = zeigeBericht;
$('#neu').onclick = fragNeu;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installieren = e; if (sprachen && ort() === 'start') start(); });
addEventListener('pagehide', () => Ton.stopp());
document.addEventListener('visibilitychange', () => { if (document.hidden) Ton.stopp(); });

const fehlt = () => { main.textContent = 'Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internet öffnen.'; };
(async () => {
  let aufbau, hinweise;
  try {
    [daten, sprachen, texte.de, aufbau, hinweise] = await Promise.all(['fragen', 'sprachen', 'texte.de', 'bericht', 'hinweise'].map(n => lade(`data/${n}.json`)));
    if (z.sprache) texte[z.sprache] ||= await lade(`data/texte.${z.sprache}.json`);
  } catch { return fehlt(); }
  for (const b of daten.bereiche) for (const f of b.fragen) f.bereich = b.id;
  fragen = daten.bereiche.flatMap(b => b.fragen);
  Bericht.bereite({ aufbau, hinweise, texte: texte.de, fragen, antworten: () => z.antworten });
  if (!z.sprache) history.replaceState(null, '');
  if (ort() === 'start') start(); else { Ton.bereite(spr()); liste(); }
  navigator.storage?.persist?.().catch(() => {});
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  if (!navigator.connection?.saveData) Ton.ladeAlle(sprachen, n => { geladen = n; zeigeTonstand(); }).catch(() => {});
})();
