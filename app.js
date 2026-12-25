// Ablauf und Darstellung. Alle Inhalte liegen in data/*.json.
// Der Einsatz liegt nur auf diesem Gerät (localStorage), höchstens HALTBAR lange nach der letzten Eingabe.
const $ = s => document.querySelector(s);
const main = $('#inhalt');
let daten, sprachen, texte = {}, fragen, offen = null, installieren = null; // offen: Frage, die gerade zu sehen ist
let entwurf = null, weg = []; // entwurf: sichert eine angetippte, noch nicht bestätigte Mehrfachauswahl. weg: bisher durchlaufene Fragen
// lauf: Fragen, die gerade ohne Zwischenseite nacheinander kommen. heim: Seite, auf der es danach weitergeht
const leer = () => ({ sprache: null, bereich: null, antworten: {}, vorlesen: false, lauf: null });
let z = leer();
const HALTBAR = 4 * 60 * 60 * 1000;
const abgelaufen = () => !(Date.now() - z.stand < HALTBAR);
try { z = { ...z, ...JSON.parse(localStorage.getItem('einsatz')) }; if (abgelaufen()) { z = leer(); localStorage.removeItem('einsatz'); } } catch { /* leer beginnen */ }
const merken = () => { z.stand = Date.now(); try { localStorage.setItem('einsatz', JSON.stringify(z)); } catch { /* kein Speicher */ } };
const vergiss = () => { entwurf = null; z = leer(); try { localStorage.removeItem('einsatz'); } catch { /* kein Speicher */ } };
const hatAntworten = () => Object.keys(z.antworten).length > 0;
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
  $('#alle').hidden = $('#blaettern').hidden = ort() === 'uebersicht';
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
  zeigeStand(); bleibWach();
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
  main.classList.remove('bricht'); main.classList.add('misst');
  for (const sp of spalten) {
    let lo = min, hi = max, treffer = 0;
    while (lo <= hi) { const m = (lo + hi) >> 1; setze(m, sp); if (passt()) { treffer = m; lo = m + 1; } else hi = m - 1; }
    if (treffer && (!gut || treffer > gut[0])) gut = [treffer, sp];
  }
  main.classList.remove('misst');
  if (gut) return setze(...gut);
  main.classList.add('bricht'); setze(...roll); // reicht der Platz nicht, wird gescrollt
}
addEventListener('resize', () => nochmal?.());

// Die Zurück-Geste (Android) und das Wischen vom Rand (iPhone) gehen eine Ebene zurück: Frage, Thema, Übersicht, Start.
// Von der Übersicht geht es auch direkt zu einer Frage, darum merkt sich jeder Eintrag seinen Pfad.
const ort = () => history.state?.ort || 'start';
const pfad = () => history.state?.pfad || ['start'];
const tiefe = { start: 0, uebersicht: 1, liste: 2, frage: 3 };
const seite = { start: a => start(a), uebersicht: a => uebersicht(a), liste: a => liste(a) };
function gehe(o) { if (tiefe[o] > tiefe[ort()]) history.pushState({ ort: o, pfad: [...pfad(), o] }, ''); }
function zurueck(o) {
  if (!pfad().includes(o)) o = 'uebersicht';
  const n = pfad().lastIndexOf(o) - pfad().length + 1;
  if (n < 0) history.go(n); else seite[o]('neu');
}
addEventListener('popstate', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); (z.sprache && seite[ort()] || start)('zurueck'); });

function start(art = 'neu') {
  if (neuerStand && !hatAntworten()) return location.reload();
  offen = null; weg = []; nochmal = null; z.lauf = null;
  const stand = el('div', { class: 'leise', id: 'tonstand' });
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
// Einmaliges Laden für den Betrieb ohne Internet
let geladen = null; // { zahl, gesamt, stockt, voll } aus ton.js
function zeigeTonstand() {
  const e = $('#tonstand'); if (!e) return;
  const g = geladen, anteil = g && Math.floor(100 * g.zahl / g.gesamt);
  if (!g) return navigator.connection?.saveData ? e.replaceChildren(el('button', { klick: ladeTon }, 'Alle Sprachen für offline laden (30 MB)')) : undefined;
  if (g.zahl === g.gesamt) return e.replaceChildren('Alles geladen: Die App und alle Sprachen sind ohne Internet bereit.');
  e.replaceChildren(g.voll ? `Der Speicher des Handys ist voll. ${anteil} % sind geladen. Bitte Platz schaffen und die App neu öffnen.`
    : g.stockt ? `Keine Verbindung. ${anteil} % sind geladen, der Rest folgt von selbst.`
    : `Wird einmalig für offline geladen: ${anteil} %. Bitte die App so lange offen lassen.`, el('progress', { max: g.gesamt, value: g.zahl, 'aria-hidden': 'true' }));
}
const ladeTon = () => Ton.ladeAlle(sprachen, () => z.sprache, g => { geladen = g; zeigeTonstand(); }).catch(() => {});
async function waehle(id) {
  try { texte[id] ||= await lade(`data/texte.${id}.json`); } catch { return fehlt(); }
  z.sprache = id; z.bereich ||= daten.bereiche[0].id; merken();
  Ton.bereite(spr());
  gehe('uebersicht'); uebersicht('vor');
}

const symbol = (d, klasse = '') => { const e = el('span', { class: `symbol ${klasse}`, 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; return e; };
const pfeil = { links: 'M15 5l-7 7 7 7', rechts: 'M9 5l7 7-7 7', haken: 'M5 12.5l4.5 4.5L19 7', los: 'M5 12h14M13 6l6 6-6 6' };
const beantwortet = f => !!z.antworten[f.id];
const teileVon = id => daten.bereiche.filter(b => b.id === id || b.unter === id);
function fortschritt(id) {
  const f = teileVon(id).flatMap(b => b.fragen), n = f.filter(beantwortet).length;
  return `${n} von ${f.length}`;
}

// Übersicht nach der Sprachauswahl, nur für das Personal
function uebersicht(art = 'neu') {
  offen = null; weg = []; nochmal = null; z.lauf = null; merken();
  const sampler = daten.sampler.map(frage), naechsteOffene = sampler.find(f => !beantwortet(f) && !entfaellt(f));
  const letzte = fragen.filter(beantwortet).sort((a, b) => z.antworten[b.id].nr - z.antworten[a.id].nr)[0];
  const [titel, text] = !naechsteOffene ? ['SAMPLER ist fertig', 'Noch einmal von vorn durchgehen']
    : sampler.some(beantwortet) ? ['Weiter mit SAMPLER', `Nächste Frage: ${naechsteOffene.kurz}`]
    : ['Der Reihe nach fragen', `Die ${sampler.length} wichtigsten Fragen nach SAMPLER`];
  const schritt = (name, was) => el('li', {}, el('b', {}, name), was);
  zeige(art, el('section', { class: 'uebersicht' },
    el('div', { class: 'titel' }, el('h1', {}, 'Was möchtest du fragen?'), el('button', { class: 'sprachwahl', 'aria-label': `Sprache ändern, jetzt ${spr().deutsch}`, klick: () => zurueck('start') }, `${spr().deutsch} ▾`)),
    letzte ? el('p', { class: 'letzte' }, el('small', {}, 'Zuletzt geantwortet'), `${letzte.kurz}: `, el('b', { class: istWarnung(letzte, z.antworten[letzte.id].wert) && 'rot' }, alsText(letzte, z.antworten[letzte.id].wert)))
      : el('ol', { class: 'schritte' }, schritt('1. Wählen', 'Thema und Frage antippen'), schritt('2. Zeigen', 'Handy dem Patienten geben'), schritt('3. Lesen', 'Antwort steht auf Deutsch da')),
    el('button', { class: 'haupt los', klick: () => laufe(daten.sampler, 'uebersicht') }, el('span', {}, el('b', {}, titel), el('small', {}, text)), symbol(pfeil.los)),
    el('div', { class: 'themen' }, ...daten.bereiche.filter(b => !b.unter).map(b => el('button', { 'data-b': b.id, klick: () => { z.bereich = b.id; liste('vor'); } },
      el('span', { class: 'oben' }, symbol(b.symbol), el('b', {}, fortschritt(b.id))), el('span', {}, el('b', {}, b.name), el('small', {}, b.text)))))));
}

// Ein Thema mit seinen Fragen, nur für das Personal
let vorher = null;
function liste(art = 'neu') {
  offen = null; weg = []; nochmal = null; z.lauf = null; merken(); gehe('liste');
  const b = daten.bereiche.find(x => x.id === z.bereich), oben = b.unter || b.id, teile = teileVon(oben);
  const kopf = daten.bereiche.find(x => x.id === oben);
  // Lange Wörter nur an der Wortfuge trennen
  const trenne = x => x.replace(/(Medikamenten|Herzklappen|Begleit|Leber|Nieren|Versicherten|Haupt|Dauer|Bewusst|Neuro|Schwanger|Verschlechte)(?=[a-zäöü]{4,})/, '$1\u00ad');
  const kachel = id => {
    const f = frage(id), a = z.antworten[id];
    return el('button', { 'data-f': id, class: 'kachel' + (a ? ' da' : '') + (a && istWarnung(f, a.wert) ? ' warn' : ''), klick: () => { z.lauf = null; stelle(f); } },
      el('span', { class: 'oben' }, symbol(f.symbol), a ? symbol(pfeil.haken) : null), el('span', {}, trenne(f.kurz), a ? el('small', {}, alsText(f, a.wert)) : null));
  };
  const fest = !!$('.themenkopf') && teile.some(x => x.id === vorher); // Beim Wechsel im Thema bleibt der Kopf ruhig stehen
  zeige(art, el('div', { class: 'themenkopf', 'data-b': oben, 'data-fest': fest },
      el('button', { 'aria-label': 'Zurück zur Übersicht', klick: () => zurueck('uebersicht') }, symbol(pfeil.links)), el('h1', {}, kopf.name), el('b', {}, fortschritt(oben))),
    ...(teile.length > 1 ? [el('div', { class: 'teile', 'data-b': oben, 'data-fest': fest }, ...teile.map(x => el('button', { 'data-teil': x.id, 'aria-current': x === b && 'true',
      klick: () => { z.bereich = x.id; liste(teile.indexOf(x) < teile.indexOf(b) ? 'zurueck' : 'vor'); } }, x.id === oben ? 'Allgemein' : x.name)))] : []),
    el('section', { class: 'blatt', 'data-b': b.id },
      b.einzeln ? null : el('button', { class: 'alle', klick: () => laufe(b.fragen.map(f => f.id), 'liste') }, `Alle ${b.fragen.length} nacheinander fragen`, symbol(pfeil.los)),
      ...b.gruppen.map(g => el('section', { class: 'gruppe' }, el('h2', {}, g.name), el('div', { class: 'kacheln' }, ...g.fragen.map(kachel))))));
  vorher = b.id;
}

// Lauf: stellt mehrere Fragen nacheinander, beginnend bei der ersten offenen. Sind alle beantwortet, kommen alle noch einmal.
function laufe(ids, heim) {
  const erste = ids.map(frage).find(f => !beantwortet(f) && !entfaellt(f));
  z.lauf = { ids, heim, alle: !erste }; weg = [];
  stelle(erste || frage(ids[0]));
}
// Fragen, die nach den bisherigen Antworten keinen Sinn ergeben, z. B. der Ort bei „keine Schmerzen“
function entfaellt(f) {
  const i = fragen.indexOf(f), wert = q => z.antworten[q.id]?.wert || [];
  return Object.entries(f.erledigt || {}).some(([id, a]) => wert(frage(id)).includes(a)) // schon beantwortet, z. B. „Schmerzen“ als Hauptbeschwerde
    || fragen.some((q, j) => j < i && q.springe && i < fragen.indexOf(frage(q.springe[wert(q)[0]])))
    || fragen.some(q => Object.values(q.folge || {}).includes(f.id) && folgefrage(q, wert(q)) !== f);
}
const laufstelle = () => Math.max(...[...weg, offen].map(f => z.lauf.ids.indexOf(f?.id)));
const imLauf = nurOffene => z.lauf.ids.slice(laufstelle() + 1).map(frage).find(f => !entfaellt(f) && (!nurOffene || z.lauf.alle || !beantwortet(f)));

// Blättern: „Vor“ folgt wie „Weiter“ den gegebenen Antworten, „Zurück“ dem Weg, auf dem man gekommen ist.
function folgefrage(f, wert) {
  return frage(wert.map(x => f.folge?.[x]).find(Boolean) || (!wert.includes('unverstanden') && f.folge?.['*']));
}
function naechste(f, wert = z.antworten[f.id]?.wert || []) {
  if (z.lauf) return folgefrage(f, wert) || imLauf(false);
  return folgefrage(f, wert) || frage(f.springe?.[wert[0]] || f.weiter) || fragen[fragen.indexOf(f) + 1];
}
function vorige(f) {
  if (weg.length || !z.lauf) return weg.at(-1) || fragen[fragen.indexOf(f) - 1];
  return z.lauf.ids.slice(0, Math.max(z.lauf.ids.indexOf(f.id), 0)).map(frage).findLast(x => !entfaellt(x));
}
function weiter(f) { weg.push(offen); stelle(f); }
// Nach einer Antwort kommt sofort die nächste Frage. Ein versehentlicher Doppeltipp darf sie nicht gleich mit beantworten.
let gesperrt = 0;
function gleich(f) { weiter(f); gesperrt = performance.now() + 400; }
main.addEventListener('click', e => { if (performance.now() < gesperrt) e.stopPropagation(); }, true);
function blaettere(vor) {
  entwurf?.(); entwurf = null; // erst sichern, denn die Antwort bestimmt, wohin es weitergeht
  if (vor) return weiter(naechste(offen));
  if (main.querySelector('.fertigblatt')) return stelle(offen, 'zurueck');
  const f = vorige(offen); weg.pop(); stelle(f, 'zurueck');
}

function stelle(f, art = 'vor') {
  offen = f; z.bereich = f.bereich; z.frage = f.id; merken(); gehe('frage');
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
  const knopf = a => el('button', { 'data-a': a, 'aria-pressed': !mehrere && String(gegeben.includes(a)), klick: () => tippe(a) }, t(a), f.marken?.[a] ? el('span', { class: 'marke', dir: 'ltr' }, f.marken[a]) : null, klein(a));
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
    el('div', { class: 'kopf', lang: 'de', dir: 'ltr' }, hoeren('Vorlesen'), liste.length ? hoeren('mit Antworten', true) : null, el('span', { class: 'leise' }, f.kurz, z.lauf ? el('b', {}, `${laufstelle() + 1} von ${z.lauf.ids.length}`) : null)),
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
  if (z.lauf && !wert.includes('unverstanden') && !angebote(f, wert).length) {
    const next = folgefrage(f, wert) || imLauf(true);
    return next ? gleich(next) : zurueck(z.lauf.heim);
  }
  const folge = folgefrage(f, wert) || (b.reihe && !wert.includes('unverstanden') && b.fragen[b.fragen.indexOf(f) + 1]);
  if (!z.lauf && folge) gleich(folge); else ergebnis(f, wert);
}

// Weiterführendes Thema zu einer Antwort, z. B. „Brustschmerz“ beim Ort „Brust“
const angebote = (f, wert) => Object.entries(f.angebot || {}).filter(([a]) => wert.includes(a)).map(([, id]) => daten.bereiche.find(b => b.id === frage(id).bereich));
function ergebnis(f, wert) {
  const next = z.lauf ? imLauf(true) : naechste(f, wert);
  nochmal = null;
  zeige('vor', el('section', { class: 'fertigblatt' }, el('div', { class: 'ergebnis' + (istWarnung(f, wert) ? ' warn' : ''), role: 'status' },
      el('p', {}, f.kurz), el('p', { class: 'gross' }, alsText(f, wert))),
    el('div', { class: 'stapel' },
      ...angebote(f, wert).map(b => el('button', { class: 'haupt', klick: () => laufe(b.fragen.map(x => x.id), 'uebersicht') }, `Weiter zu ${b.name}`)),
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
  dialog('voll', Bericht.seite(), b => { if (b.dataset.frage) weg = [], z.lauf = null, stelle(frage(b.dataset.frage)); else if ('sprache' in b.dataset) zurueck('start'); });
}
function fragNeu() {
  dialog('klein', '<h2>Alle Antworten löschen?</h2><p>Das lässt sich nicht rückgängig machen.</p><button class="gefahr" data-neu>Löschen und neu beginnen</button><button>Abbrechen</button>',
    b => { if (!('neu' in b.dataset)) return; vergiss(); zurueck('start'); });
}
// Nach einem Neustart der App: nie stillschweigend mit den Antworten des vorigen Patienten weitermachen
function fragFortsetzen() {
  const n = Bericht.anzahl(), um = new Date(z.stand).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  dialog('klein', `<h2>Einsatz fortsetzen?</h2><p>${spr().deutsch}, ${n === 1 ? '1 Antwort' : `${n} Antworten`}, zuletzt um ${um} Uhr.</p><button class="haupt" data-fort>Fortsetzen</button><button data-neu>Neuer Einsatz</button>`,
    b => { if ('neu' in b.dataset) { vergiss(); start(); } else waehle(z.sprache); });
  $('dialog').addEventListener('cancel', e => e.preventDefault()); // hier muss man sich entscheiden
}
$('#zurueck').onclick = () => blaettere(false);
$('#vor').onclick = () => blaettere(true);
$('#alle').onclick = () => zurueck('uebersicht');
$('#bericht').onclick = $('#band').onclick = zeigeBericht;
$('#neu').onclick = fragNeu;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installieren = e; if (sprachen && ort() === 'start') start(); });
addEventListener('pagehide', () => Ton.stopp());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return Ton.stopp();
  if (z.sprache && abgelaufen()) { vergiss(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); zurueck('start'); }
  bleibWach(); navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => {});
});

// Der Bildschirm bleibt an, solange ein Einsatz läuft, damit das Handy beim Lesen nicht sperrt.
let wach = null;
async function bleibWach() {
  if (ort() === 'start') { wach?.release().catch(() => {}); wach = null; return; }
  if (document.hidden || (wach && !wach.released)) return;
  try { wach = await navigator.wakeLock.request('screen'); } catch { /* nicht unterstützt oder Stromsparmodus */ }
}

// Ein neuer Stand der App wird nur auf der Startseite übernommen, nie mitten im Einsatz.
let neuerStand = false, hatteStand = !!navigator.serviceWorker?.controller;
navigator.serviceWorker?.addEventListener('controllerchange', () => {
  if (hatteStand) { neuerStand = true; if (ort() === 'start' && !hatAntworten()) location.reload(); }
  hatteStand = true;
});

const fehlt = () => main.replaceChildren(el('p', {}, 'Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internet öffnen.'), el('button', { class: 'haupt', klick: () => location.reload() }, 'Erneut versuchen'));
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
  // Nach dem Neuladen geht es genau dort weiter, wo man war
  if (ort() !== 'start') Ton.bereite(spr());
  if (ort() === 'frage') { if (frage(z.frage)) stelle(frage(z.frage), 'neu'); else zurueck('uebersicht'); } else (seite[ort()] || start)('neu');
  if (ort() === 'start' && z.sprache && hatAntworten()) fragFortsetzen();
  navigator.storage?.persist?.().catch(() => {});
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  if (navigator.connection?.saveData) zeigeTonstand(); else ladeTon();
  // Alle Texte gleich holen, dann wechselt die Sprache ohne Wartezeit und passt immer zum Stand der App
  for (const s of sprachen) try { texte[s.id] ||= await lade(`data/texte.${s.id}.json`); } catch { /* wird beim Wählen noch einmal versucht */ }
})();
