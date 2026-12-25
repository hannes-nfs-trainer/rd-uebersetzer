// Ablauf und Darstellung. Alle Inhalte liegen in data/*.json.
const $ = s => document.querySelector(s);
const main = $('#inhalt');
let daten, sprachen, texte, fragen, z, offen = null; // offen: Frage, die gerade zu sehen ist
const merken = () => Einsatz.merke('fragen', { bereich: z.bereich, antworten: z.antworten, vorlesen: z.vorlesen });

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
const alsText = (f, w) => f.typ === 'skala' && typeof w[0] === 'number' ? `${w[0]} von ${f.bis}` : w.map(de).join(', ');
const istWarnung = (f, w) => w.some(x => typeof x === 'number' ? x >= f.warnung_ab : (f.warnung_bei || []).includes(x));

function zeige(...k) {
  speechSynthesis?.cancel();
  main.replaceChildren(...k);
  main.scrollTop = 0;
  $('#leiste').hidden = false;
  $('#anzahl').textContent = Einsatz.anzahl();
  $('#band').innerHTML = Einsatz.leiste();
}

function liste() {
  offen = null;
  const b = daten.bereiche.find(x => x.id === z.bereich);
  zeige(
    el('h1', {}, 'Frage wählen'),
    el('div', { class: 'reiter' }, ...daten.bereiche.map(x => el('button', {
      'aria-current': x === b && 'true', klick: () => { z.bereich = x.id; merken(); liste(); }
    }, x.name))),
    el('div', { class: 'raster' }, ...b.fragen.map(f => {
      const a = z.antworten[f.id];
      return el('button', { class: a && istWarnung(f, a.wert) && 'warn', klick: () => stelle(f) },
        f.kurz, a ? el('span', {}, alsText(f, a.wert)) : null);
    })));
}

function stelle(f) {
  offen = f; z.bereich = f.bereich; merken();
  if (f.typ === 'personalwahl') {
    return zeige(el('h1', {}, f.kurz), el('div', { class: 'stapel' }, ...f.antworten.map(a => el('button', {
      klick: () => patient(f, a)
    }, de(a)))));
  }
  patient(f);
}

function patient(f, gewaehlt) {
  const s = spr(), wahl = new Set(f.typ === 'mehrere' || f.typ === 'koerper' ? z.antworten[f.id]?.wert.filter(x => f.antworten.includes(x)) : []);
  const mehrere = f.typ === 'mehrere' || f.typ === 'koerper';
  const vorlesetext = [t('frage_' + f.id), gewaehlt && t(gewaehlt)].filter(Boolean).join(' ');
  const hinweis = el('p', { class: 'leise', role: 'status', lang: 'de', dir: 'ltr', hidden: true }, 'Auf diesem Gerät gibt es für diese Sprache keine Stimme.');
  const lies = () => { hinweis.hidden = sprich(vorlesetext, s); };
  const auf = () => {
    main.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', wahl.has(b.dataset.a)));
    main.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('an', wahl.has(b.dataset.r)));
    const x = main.querySelector('.fertig'); if (x) x.disabled = !wahl.size, x.style.opacity = wahl.size ? 1 : .45;
  };
  const tippe = a => {
    if (!mehrere) return speichere(f, [a]);
    if (wahl.has(a)) wahl.delete(a);
    else {
      if (daten.schliesst_aus.includes(a)) wahl.clear();
      else daten.schliesst_aus.forEach(x => wahl.delete(x));
      wahl.add(a);
    }
    auf();
  };
  const knopf = a => el('button', { 'data-a': mehrere && a, klick: () => tippe(a) }, t(a), klein(a));
  const teil = [];
  if (f.typ === 'skala') {
    teil.push(el('div', { class: 'skala', dir: 'ltr' }, ...Array.from({ length: f.bis - f.von + 1 }, (_, i) => {
      const n = f.von + i;
      return el('button', { style: `border-bottom-color:hsl(${130 - 130 * i / (f.bis - f.von)} 65% 42%)`, klick: () => tippe(n) }, String(n));
    })));
  } else if (gewaehlt) {
    teil.push(el('p', { class: 'frage' }, t(gewaehlt)),
      el('div', { class: 'antworten' }, el('button', { klick: () => speichere(f, [gewaehlt]) }, t('verstanden'), klein('verstanden'))));
  } else {
    if (f.typ === 'koerper') teil.push(koerper(tippe));
    teil.push(el('div', { class: 'antworten' }, ...f.antworten.map(knopf)));
  }
  if (mehrere) teil.push(el('button', { class: 'haupt fertig', klick: () => speichere(f, f.antworten.filter(a => wahl.has(a))) }, t('fertig'), klein('fertig')));
  const immer = f.typ === 'info' || gewaehlt ? ['unverstanden'] : daten.immer;
  teil.push(el('div', { class: 'immer' }, ...immer.map(a => el('button', { klick: () => speichere(f, [a]) }, t(a), klein(a)))));
  zeige(el('section', { lang: s.id, dir: s.dir },
    el('div', { class: 'kopf' }, el('span', { class: 'leise', lang: 'de', dir: 'ltr' }, f.kurz),
      el('button', { klick: lies, lang: 'de', dir: 'ltr' }, '🔊 Vorlesen')),
    hinweis,
    el('p', { class: 'frage' }, t('frage_' + f.id)),
    z.sprache === 'de' ? null : el('p', { class: 'leise', lang: 'de', dir: 'ltr' }, de('frage_' + f.id)),
    ...teil));
  auf();
  if (z.vorlesen) lies();
}

function sprich(text, s) {
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const stimmen = speechSynthesis.getVoices();
  const stimme = stimmen.find(v => v.lang.replace('_', '-') === s.stimme) || stimmen.find(v => v.lang.startsWith(s.id));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = s.stimme; u.rate = .9;
  if (stimme) u.voice = stimme;
  speechSynthesis.speak(u);
  return !stimmen.length || !!stimme; // Eine leere Liste heißt nur: noch nicht geladen.
}

function speichere(f, wert) {
  const alt = z.antworten[f.id];
  const frueher = alt ? [...alt.frueher] : [];
  if (alt && alsText(f, alt.wert) !== alsText(f, wert)) frueher.push({ wert: alt.wert, zeit: alt.zeit });
  z.antworten[f.id] = { wert, frueher, nr: Date.now(), zeit: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) };
  if (f.vorlesen_bei) z.vorlesen = wert.includes(f.vorlesen_bei);
  merken();
  ergebnis(f, wert);
}

function ergebnis(f, wert) {
  const ziel = f.springe?.[wert[0]];
  const next = ziel ? fragen.find(x => x.id === ziel) : fragen[fragen.indexOf(f) + 1];
  zeige(el('div', { class: 'ergebnis' + (istWarnung(f, wert) ? ' warn' : ''), role: 'status' },
      el('p', {}, f.kurz), el('p', { class: 'gross' }, alsText(f, wert))),
    el('div', { class: 'stapel' },
      next ? el('button', { class: 'haupt', klick: () => stelle(next) }, `Weiter: ${next.kurz}`) : null,
      el('button', { klick: () => stelle(f) }, 'Frage noch einmal stellen'),
      el('button', { klick: liste }, 'Andere Frage wählen')));
}

$('#zurListe').onclick = liste;
$('#zurUebersicht').onclick = $('#band').onclick = () => Einsatz.zeigeBericht();
$('#neu').onclick = () => Einsatz.fragNeu();
$('#wechsel').onclick = () => Einsatz.wechsle((offen || daten.bereiche.find(b => b.id === z.bereich).fragen[0]).id);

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
      vorne ? ['bauch', '<path d="M48 132 L112 132 L110 176 L50 176 Z"/>'] : null,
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
  return el('div', { class: 'koerper' }, figur(true), figur(false));
}

(async () => {
  try {
    await Einsatz.starte('fragen', id => stelle(fragen.find(f => f.id === id)));
    if (!Einsatz.stand.sprache) return location.replace('../');
    ({ sprachen } = Einsatz); daten = Einsatz.fragen;
    texte = { de: Einsatz.texteFragen };
    const s = Einsatz.stand.sprache;
    if (s !== 'de') texte[s] = await Einsatz.lade(`fragen/data/texte.${s}.json`);
    z = { sprache: s, bereich: daten.bereiche[0].id, antworten: {}, vorlesen: false, ...Einsatz.stand.fragen };
  } catch { main.textContent = 'Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internet öffnen.'; return; }
  fragen = daten.bereiche.flatMap(b => b.fragen);
  liste();
  Einsatz.sprungziel();
})();
