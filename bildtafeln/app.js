// Logik und Oberfläche. Alle Inhalte kommen aus data/*.json.
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const bild = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${PIKTO[id] || PIKTO.anderes}</svg>`;
let kapitel, tafeln, sprachen, texte = {}, sprache = null, nr = 0, karte = null;
let antworten = {};            // { tafelId: { punktId: {wert, zeit, nr} } }, abgelegt über gemeinsam.js

const de = k => texte.de[k] || k;
const pt = k => texte[sprache.id][k];
// Zieltext groß, Deutsch klein. Fehlt eine Übersetzung, steht nur Deutsch da.
const paar = k => sprache.id === 'de' ? `<span class="pt" lang="de">${esc(de(k))}</span>` : (pt(k) ? `<span class="pt" lang="${sprache.id}" dir="${sprache.dir}">${esc(pt(k))}</span>` : '') + `<span class="de" lang="de" dir="ltr">${esc(de(k))}</span>`;
const zeit = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const eintrag = (t, p) => antworten[t.id]?.[p];

function istWarnung(t, p, wert) {
  if (t.typ === 'skala') return +p >= t.warnung_ab;
  const x = t.punkte?.find(q => q.id === p);
  return !!x && (x.warnung || !!x.warnung_bei?.includes(wert));
}
const merken = () => Einsatz.merke('tafeln', { antworten, nr });
function setze(t, p, wert) {
  const a = antworten[t.id] ||= {};
  if (a[p]?.wert === wert) delete a[p];                 // nochmal tippen nimmt zurück
  else {
    const extra = p === 'weissnicht' || p === 'verstehnicht';
    const allein = q => q === 'weissnicht' || q === 'verstehnicht' || t.punkte?.find(x => x.id === q)?.schliesst_aus;
    if (t.typ !== 'zeigen') for (const q in a) if (!t.mehrere || extra || allein(p) || allein(q)) delete a[q];
    a[p] = { wert, zeit: zeit(), nr: Date.now() };
  }
  if (!Object.keys(a).length) delete antworten[t.id];
  merken();
}

function sprich(k) {
  const s = window.speechSynthesis, text = pt(k);
  if (!s || !text) return melde('Vorlesen geht auf diesem Gerät nicht.');
  const passend = s.getVoices().filter(v => v.lang.toLowerCase().startsWith(sprache.id));
  const stimme = passend.find(v => v.localService && v.lang.replace('_', '-') === sprache.stimme) || passend.find(v => v.localService) || passend[0];
  if (!stimme) return melde(`Keine Stimme für ${sprache.deutsch} auf diesem Gerät gefunden.`);
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = stimme; u.lang = stimme.lang; u.rate = .85;
  u.onerror = e => { if (!/cancel|interrupt/.test(e.error)) melde('Vorlesen hat nicht geklappt.'); };
  s.speak(u);
}
let meldeUhr;
function melde(txt) { const m = $('#meldung'); m.textContent = txt; m.hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => m.hidden = true, 3500); }

const hoeren = k => `<button class="hoeren" data-sprich="${k}" aria-label="Vorlesen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
const extras = (t, p) => `<div class="extras">${['weissnicht', 'verstehnicht'].map(k => {
  const an = p ? eintrag(t, p)?.wert === k : !!eintrag(t, k);
  return `<button ${p ? `data-antwort="${k}"` : `data-wahl="${k}"`} aria-pressed="${an}">${paar(k)}</button>`; }).join('')}</div>`;

const kachel = (t, p) => {
  const e = eintrag(t, p.id);
  if (t.typ === 'zeigen') return `<button class="kachel frage" data-karte="${p.id}">${bild(p.id)}<span class="txt"><span class="wahl" lang="de" dir="ltr">${esc(p.kurz)}</span></span>${e ? `<b class="marke" lang="de" dir="ltr">${esc(de(e.wert))}</b>` : ''}</button>`;
  return `<button class="kachel" data-wahl="${p.id}" aria-pressed="${!!e}">${bild(p.id)}<span class="txt">${paar(p.id)}</span></button>`;
};
function koerper(t) {
  const da = id => t.punkte.some(p => p.id === id);
  const figur = h => k => `<figure><svg viewBox="0 0 130 ${h}" role="group" aria-label="Körper ${k.name}">${k.teile.map(([id, d, sp]) =>
    !da(id) ? `<path d="${d}" class="fest"/>` : `<path d="${d}" ${sp ? spiegel : ''} data-wahl="${id}" role="button" tabindex="0" aria-label="${esc(de(id))}" aria-pressed="${!!eintrag(t, id)}"/>`).join('')}</svg><figcaption lang="de">${k.name}</figcaption></figure>`;
  const gewaehlt = Object.keys(antworten[t.id] || {}).filter(p => t.punkte.some(q => q.id === p && !q.schliesst_aus));
  return `<div class="koerper" dir="ltr">${KOERPER.map(figur(288)).join('')}</div>
    <div class="koerper detail" dir="ltr">${DETAILS.map(figur(104)).join('')}</div>
    <div class="chips">${gewaehlt.map(p => `<button data-wahl="${p}">${paar(p)}<i aria-hidden="true">×</i></button>`).join('')}</div>
    <div class="extras eins">${t.punkte.filter(p => p.schliesst_aus).map(p => `<button data-wahl="${p.id}" aria-pressed="${!!eintrag(t, p.id)}">${paar(p.id)}</button>`).join('')}</div>`;
}
function skala(t) {
  let h = '';
  for (let n = t.von; n <= t.bis; n++) h += `<button data-wahl="${n}" aria-pressed="${!!eintrag(t, n)}" style="--n:${n}"><b>${n}</b><i></i>${n % 5 ? '' : gesicht(n)}</button>`;
  return `<div class="skala">${h}</div>`;
}
const gesicht = n => `<svg viewBox="0 0 100 100" aria-hidden="true">${n === 0 ? gross + augen + l('w', 'M30 60Q50 80 70 60') : n === 5 ? gross + augen + l('w', 'M34 68H66') : gross + l('w', 'M28 36L42 42M72 36L58 42') + l('w', 'M32 74Q50 52 68 74')}</svg>`;

function zeichne(oben) {
  const t = tafeln[nr], k = kapitel.find(x => x.id === t.kapitel), drin = tafeln.filter(x => x.kapitel === k.id);
  const buch = $('#buch');
  buch.dataset.kapitel = k.id;
  merken();
  Einsatz.zeigeStand();
  $('#frage').innerHTML = `<h1>${paar('q_' + t.id)}</h1>${hoeren('q_' + t.id)}`;
  const s = $('#seite');
  s.dir = sprache.dir;
  s.innerHTML = (t.typ === 'koerper' ? koerper(t) : t.typ === 'skala' ? skala(t) : `<div class="raster n${t.punkte.length}">${t.punkte.map(p => kachel(t, p)).join('')}</div>`)
    + (t.typ === 'zeigen' || t.ohne_extra ? '' : extras(t));
  if (oben) s.scrollTop = 0;
  $('#wo').innerHTML = `<b>${esc(t.kurz)}</b><span>${k.name}, Tafel ${drin.indexOf(t) + 1} von ${drin.length}</span>`;
  $('#zurueck').disabled = nr === 0; $('#weiter').disabled = nr === tafeln.length - 1;
  zeichneRand(t, k);
  Einsatz.passeEin(s, { min: 14, max: t.typ === 'zeigen' ? 22 : 34, spalten: t.typ === 'koerper' || t.typ === 'skala' ? [1] : [1, 2, 3], eng: '.kachel, .wahl, .pt, .de' });
}
// Rand: alle Kapitel, darunter die Tafeln des offenen Kapitels. Unterkapitel stehen eingerückt beim Oberkapitel.
function zeichneRand(t, k) {
  const oben = k.unter || k.id, rand = $('#register');
  const reiter = x => `<button data-kap="${x.id}" class="${x.unter ? 'unterkapitel' : ''}" ${x === k ? 'aria-current="true"' : ''}>${esc(x.name)}</button>`;
  const seiten = x => x === k ? `<div class="seiten" data-kap-farbe="${x.id}">${tafeln.filter(y => y.kapitel === x.id).map(y =>
    `<button data-tafel="${y.id}" class="${antworten[y.id] ? 'da' : ''}" ${y === t ? 'aria-current="page"' : ''}>${esc(y.rand || y.kurz)}</button>`).join('')}</div>` : '';
  rand.innerHTML = kapitel.filter(x => !x.unter).map(x => reiter(x) + seiten(x)
    + (x.id === oben ? kapitel.filter(u => u.unter === x.id).map(u => reiter(u) + seiten(u)).join('') : '')).join('');
  const an = rand.querySelector('[aria-current=page]');
  rand.scrollTop = an.offsetTop - rand.offsetTop - rand.clientHeight / 2;
}
const dialogZu = d => { if (d.open) d.close(); };
function zeigeKarte() {
  const t = tafeln[nr], p = t.punkte.find(x => x.id === karte), e = eintrag(t, p.id), d = $('#karte');
  d.dataset.kapitel = t.kapitel;
  d.innerHTML = `<div class="kopf"><button data-zu aria-label="Schließen">×</button><button data-bericht lang="de">Bericht <b>${Einsatz.anzahl()}</b></button>${hoeren(p.id)}</div>
    <div class="gross">${bild(p.id)}<p class="${(pt(p.id) || '').length > 150 ? 'lang' : ''}">${paar(p.id)}</p></div>
    <div class="antworten" dir="${sprache.dir}">${p.antworten.map(a => `<button data-antwort="${a}" class="${a}" aria-pressed="${e?.wert === a}">${paar(a)}</button>`).join('')}</div>${extras(t, p.id)}`;
  if (!d.open) d.showModal();
  Einsatz.passeEin(d.querySelector('.gross'), { min: 20, max: 60, spalten: [1], eng: 'p' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-wahl]'); if (!b) return;
  const d = b.dataset, t = tafeln?.[nr];
  if (d.sprich) sprich(d.sprich);
  else if (d.wahl) { setze(t, d.wahl, true); zeichne(); }
  else if (d.karte) { karte = d.karte; zeigeKarte(); }
  else if (d.antwort) { setze(t, karte, d.antwort); dialogZu($('#karte')); zeichne(); }
  else if (d.tafel) { nr = tafeln.findIndex(x => x.id === d.tafel); zeichne(true); }
  else if (d.kap) { nr = tafeln.findIndex(x => x.kapitel === d.kap); zeichne(true); }
  else if ('zu' in d) dialogZu(b.closest('dialog'));
  else if (b.id === 'zurueck' || b.id === 'weiter') { nr += b.id === 'weiter' ? 1 : -1; zeichne(true); }
  else if ('bericht' in d) Einsatz.zeigeBericht();
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('path[data-wahl]')) { e.preventDefault(); const id = e.target.dataset.wahl; setze(tafeln[nr], id, true); zeichne(); $(`path[data-wahl="${id}"]`)?.focus(); }
});
window.speechSynthesis?.getVoices();

// Stelle, an der man gerade ist, damit der Wechsel zur passenden Frage führt
const hier = () => { const t = tafeln[nr]; return t.typ === 'zeigen' ? `${t.id}.${t.punkte[0].id}` : t.id; };
function oeffne(stelle) {
  const [t, p] = stelle.split('.'), i = tafeln.findIndex(x => x.id === t);
  if (i < 0) return;
  nr = i; dialogZu($('#karte')); zeichne(true);
  if (p) { karte = p; zeigeKarte(); }
}

(async () => {
  try { await Einsatz.starte('tafeln', { oeffne, hier: () => [hier(), tafeln[nr].typ === 'zeigen'], heim() { $('#seite').scrollTop = 0; } }); }
  catch { document.body.textContent = 'Die Inhalte konnten nicht geladen werden. Bitte einmal mit Internet öffnen.'; return; }
  const stand = Einsatz.stand;
  if (!stand.sprache) return location.replace('../');
  sprachen = Einsatz.sprachen; ({ kapitel, tafeln } = Einsatz.tafeln); texte.de = Einsatz.texteTafeln;
  sprache = sprachen.find(s => s.id === stand.sprache);
  if (sprache.id !== 'de') texte[sprache.id] = await Einsatz.lade(`bildtafeln/data/texte.${sprache.id}.json`);
  antworten = stand.tafeln.antworten || {}; nr = stand.tafeln.nr || 0;
  $('#buch').hidden = false; zeichne(true);
  Einsatz.sprungziel();
})();
}
