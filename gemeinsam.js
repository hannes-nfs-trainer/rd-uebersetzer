// Gemeinsamer Teil beider Versionen: Stand des Einsatzes, Wechsel, Bericht, Zurücksetzen.
// Der Stand liegt nur auf diesem Gerät und nur bis zum Schließen der App (sessionStorage).
const Einsatz = (() => {
  const wurzel = new URL('.', document.currentScript.src);
  const andere = { fragen: 'tafeln', tafeln: 'fragen' };
  const ordner = { fragen: 'fragen/', tafeln: 'bildtafeln/' };
  const name = { fragen: 'Fragen', tafeln: 'Bildtafeln' };
  const leer = () => ({ sprache: null, fragen: {}, tafeln: {} });
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let stand = leer(), version, seite, aufbau, hinweise, frage = {}, tafel = {};
  try { stand = { ...leer(), ...JSON.parse(sessionStorage.getItem('einsatz')) }; } catch { /* leer beginnen */ }
  const sichern = () => { try { sessionStorage.setItem('einsatz', JSON.stringify(stand)); } catch { /* kein Speicher */ } };
  const $ = id => document.getElementById(id);
  const lade = async n => { const r = await fetch(new URL(n, wurzel)); if (!r.ok) throw Error(n); return r.json(); };

  const api = {
    get stand() { return stand; }, lade,
    merke(teil, werte) { stand[teil] = werte; sichern(); },
    setzeSprache(id) { stand.sprache = id; sichern(); },
    // s: { oeffne(stelle), hier() => [stelle, ohneFrage], heim() }
    async starte(v, s) {
      version = v; seite = s; baueNav();
      [aufbau, hinweise, api.sprachen, api.fragen, api.tafeln, api.texteFragen, api.texteTafeln] = await Promise.all(
        ['data/bericht.json', 'data/hinweise.json', 'data/sprachen.json', 'fragen/data/fragen.json', 'bildtafeln/data/tafeln.json', 'fragen/data/texte.de.json', 'bildtafeln/data/texte.de.json'].map(lade));
      for (const b of api.fragen.bereiche) for (const f of b.fragen) frage[f.id] = Object.assign(f, { bereich: b.id });
      for (const t of api.tafeln.tafeln) tafel[t.id] = t;
    },
    // Aus dem Bericht oder der anderen Version direkt zu einer Stelle springen
    sprungziel() { const h = decodeURIComponent(location.hash.slice(1)); if (h) { history.replaceState(null, '', location.pathname); seite.oeffne(h); } },
    // ohneFrage: Es war keine einzelne Frage offen, also nur zum passenden Bereich wechseln
    wechsle(stelle, ohneFrage) {
      const ziel = andere[version], schl = { fragen: 'fragen', tafeln: 'tafel' };
      const thema = aufbau.flatMap(b => b.themen).find(x => x[schl[version]] === stelle);
      let dort = thema?.[schl[ziel]];
      if (ohneFrage && dort) {
        if (ziel === 'tafeln') dort = dort.split('.')[0];
        else { stand.fragen = { ...stand.fragen, bereich: frage[dort].bereich }; sichern(); dort = null; }
      }
      gehe(ziel, dort);
    },
    anzahl: () => themen().length, zeigeBericht, passeEin,
    zeigeStand() { $('ez-zahl').textContent = api.anzahl(); $('ez-streifen').innerHTML = leiste(); },
  };
  function gehe(v, stelle) {
    if (v === version) return seite.oeffne(stelle);
    location.replace(new URL(ordner[v] + (stelle ? '#' + encodeURIComponent(stelle) : ''), wurzel));
  }

  // Sucht die größte Schrift und die beste Spaltenzahl, bei der alles ohne Scrollen auf den Bildschirm passt.
  // Das Stylesheet liest --p (Schriftgröße des Patiententextes) und --sp (Spalten).
  let zuletzt;
  function passeEin(feld, { min = 20, max = 54, spalten = [1, 2], eng = 'button' } = {}) {
    zuletzt = () => passeEin(feld, { min, max, spalten, eng });
    const teile = feld.querySelectorAll(eng);
    const setze = (p, sp) => { feld.style.setProperty('--p', p + 'px'); feld.style.setProperty('--sp', sp); feld.dataset.sp = sp; };
    const passt = () => feld.scrollHeight <= feld.clientHeight + 1 && feld.scrollWidth <= feld.clientWidth + 1 && [...teile].every(x => x.scrollWidth <= x.clientWidth + 1);
    let gut = null;
    feld.classList.remove('bricht');
    for (const sp of spalten) {
      let lo = min, hi = max, treffer = 0;
      while (lo <= hi) { const m = (lo + hi) >> 1; setze(m, sp); if (passt()) { treffer = m; lo = m + 1; } else hi = m - 1; }
      if (treffer && (!gut || treffer > gut[0])) gut = [treffer, sp];
    }
    if (gut) return setze(...gut);
    feld.classList.add('bricht'); setze(min, spalten.at(-1)); // reicht der Platz nicht, wird gescrollt
  }
  addEventListener('resize', () => zuletzt?.());

  // Untere Leiste, in beiden Versionen gleich
  function baueNav() {
    const n = document.createElement('div');
    n.className = 'ez-fuss'; n.lang = 'de'; n.dir = 'ltr';
    n.innerHTML = `<button id="ez-streifen" aria-label="Bericht öffnen"></button><nav aria-label="Personal">
      <div class="ez-umschalter" role="group" aria-label="Version">${['fragen', 'tafeln'].map(v => `<button id="ez-${v}" class="ez-v-${v}" ${v === version ? 'aria-current="true"' : ''}>${name[v]}</button>`).join('')}</div>
      <button id="ez-bericht">Bericht <b id="ez-zahl">0</b></button><button id="ez-neu">Neuer Einsatz</button></nav>`;
    document.body.append(n);
    for (const v of ['fragen', 'tafeln']) $('ez-' + v).onclick = () => v === version ? seite.heim() : api.wechsle(...seite.hier());
    $('ez-bericht').onclick = $('ez-streifen').onclick = zeigeBericht;
    $('ez-neu').onclick = fragNeu;
  }

  // Antworten beider Versionen in eine gemeinsame Form bringen
  function ausFragen(id) {
    const a = stand.fragen.antworten?.[id], f = frage[id]; if (!a) return null;
    const teile = w => w.map(x => typeof x === 'number' ? `${x} von ${f.bis}` : api.texteFragen[x]);
    return { version: 'fragen', stelle: id, teile: teile(a.wert), zeit: a.zeit, nr: a.nr,
      ...warnung(a.wert.filter(x => typeof x === 'number' ? x >= f.warnung_ab : f.warnung_bei?.includes(x)), x => teile([x])[0]),
      hinweise: a.wert.flatMap(x => (f.hinweis?.[x] || []).map(g => [g, teile([x])[0]])),
      frueher: a.frueher.map(x => `${x.zeit}: ${teile(x.wert).join(', ')}`) };
  }
  const warnung = (liste, text) => ({ warn: liste.length > 0, warnTeile: liste.map(text) });
  function ausTafel(stelle) {
    const [tid, pid] = stelle.split('.'), t = tafel[tid], a = stand.tafeln.antworten?.[tid]; if (!a) return null;
    const de = k => api.texteTafeln[k] || k;
    let e, teile, warn, hin; // warn: Liste der Antworten, die ein Warnhinweis sind
    if (pid) {
      e = a[pid] && [a[pid]]; if (!e) return null;
      const p = t.punkte.find(x => x.id === pid);
      teile = [de(e[0].wert)]; warn = p.warnung_bei?.includes(e[0].wert) ? [teile[0]] : [];
      hin = (p.hinweis_bei?.[e[0].wert] || []).map(g => [g, teile[0]]);
    } else {
      const k = Object.keys(a); if (!k.length) return null;
      e = Object.values(a);
      teile = k.map(p => t.typ === 'skala' && !isNaN(p) ? `${p} von ${t.bis}` : de(p));
      warn = teile.filter((_, i) => t.typ === 'skala' ? +k[i] >= t.warnung_ab : t.punkte.find(x => x.id === k[i])?.warnung);
      hin = k.flatMap(p => (t.punkte?.find(x => x.id === p)?.hinweis || []).map(g => [g, de(p)]));
    }
    const neu = e.reduce((x, y) => y.nr > x.nr ? y : x);
    return { version: 'tafeln', stelle, teile, zeit: neu.zeit, nr: neu.nr, ...warnung(warn, x => x), hinweise: hin, frueher: [] };
  }
  // Antwort als kurzer Baustein für den Bericht, null = nicht erwähnenswert (z. B. „Verstanden“)
  function kurzform(t, teile) {
    if (teile[0] === api.texteFragen.weissnicht) return `${t.thema}: weiß nicht`;
    if (teile[0] === api.texteFragen.unverstanden) return `${t.thema}: Frage nicht verstanden`;
    const fest = t.texte || {};
    if (!t.kurz || (teile.length === 1 && teile[0] in fest && !t.kurz.includes('durch {}') && !(t.klein && t.kurz === '{}'))) {
      return teile[0] in fest ? fest[teile[0]] : `${t.thema}: ${teile.join(', ')}`;
    }
    if (teile.length === 1 && fest[teile[0]] && fest[teile[0]].startsWith('durch')) return fest[teile[0]];
    return t.kurz.replace('{}', teile.map(x => wortform(t, x)).join(', '));
  }
  const wortform = (t, x) => t.texte?.[x] || (t.klein ? x[0].toLowerCase() + x.slice(1) : x);
  function themen() {
    return aufbau.flatMap(b => b.themen.map(t => {
      let e = [t.fragen && ausFragen(t.fragen), t.tafel && ausTafel(t.tafel)].filter(Boolean);
      for (const x of e) x.kurz = kurzform(t, x.teile);
      const gleich = x => (x.kurz ? x.kurz.split(/, | und /) : x.teile).sort().join('|');
      const verschieden = e.length === 2 && gleich(e[0]) !== gleich(e[1]);
      if (e.length === 2 && !verschieden) {
        const [alt, neu] = e.sort((x, y) => x.nr - y.nr);
        e = [{ ...neu, warn: neu.warn || alt.warn, frueher: [...alt.frueher, ...neu.frueher] }];
      }
      return e.length && { bereich: b.name, thema: t.thema, def: t, eintraege: e, verschieden, warn: e.some(x => x.warn), nr: Math.max(...e.map(x => x.nr)) };
    })).filter(Boolean);
  }

  // Sortiert Antworten nach data/hinweise.json, ohne sie zu bewerten oder zusammenzuzählen
  function einordnung(alle) {
    const betroffen = alle.filter(t => t.bereich === 'Brustschmerz');
    if (!betroffen.length) return '';
    return `<section class="ez-ordnung"><h2>${esc(hinweise.titel)}</h2><dl>${hinweise.gruppen.map(g => {
      const x = [...new Set(betroffen.flatMap(t => t.eintraege.flatMap(e => e.hinweise.filter(h => h[0] === g.id).map(h => kurzform(t.def, [h[1]])))))];
      return `<dt>${esc(g.name)}</dt><dd>${x.length ? esc(x.join('; ')) : `<i>${esc(hinweise.keine)}</i>`}</dd>`;
    }).join('')}</dl><p class="ez-hinweis">${esc(hinweise.text)}</p></section>`;
  }

  // Ein Thema als Textbaustein, Warnungen rot, Widersprüche zwischen den Versionen benannt
  function baustein(t) {
    const x = t.eintraege.filter(e => e.kurz);
    // Nur die Antwort selbst rot, außer der ganze Baustein ist ein fester Text
    const text = e => {
      if (!e.warn) return esc(e.kurz);
      if (e.teile.length === e.warnTeile.length) return `<b class="ez-rot">${esc(e.kurz)}</b>`;
      return e.warnTeile.map(x => wortform(t.def, x)).reduce((h, w) => h.replace(esc(w), `<b class="ez-rot">${esc(w)}</b>`), esc(e.kurz));
    };
    return t.verschieden && x.length ? `<mark>${x.map(e => `${text(e)} (${name[e.version]})`).join(' oder ')}</mark>` : x.map(text).join('');
  }
  function kurzbericht(alle) {
    const haupt = alle.find(t => t.thema === 'Hauptbeschwerde');
    const nurSchmerz = !haupt || haupt.eintraege.every(e => e.teile.join() === api.texteFragen.schmerzen);
    const verschieben = nurSchmerz && alle.some(t => t.bereich === 'Schmerz' || t.bereich === 'Brustschmerz');
    const wohin = alle.some(t => t.bereich === 'Schmerz') ? 'Schmerz' : 'Brustschmerz';
    const ort = t => verschieben && t.def.zumSchmerz ? wohin : t.bereich;
    return aufbau.map(b => {
      const hier = alle.filter(t => ort(t) === b.name);
      const x = hier.filter(t => !t.def.nurAllein || t.warn || t.verschieden || hier.length === 1 || !t.eintraege[0].teile.includes('Ja')).map(baustein).filter(Boolean);
      return x.length ? `<dt>${esc(b.name)}</dt><dd>${x.join('; ')}</dd>` : '';
    }).join('');
  }

  // Schmales Band mit den neuesten Antworten, bleibt immer sichtbar
  function leiste() {
    const x = themen().sort((a, b) => b.nr - a.nr).slice(0, 10);
    return `<span class="ez-band">${x.length ? x.map(t => `<i class="${t.warn ? 'ez-warn' : ''}">${esc(t.thema)}: <b>${esc(t.eintraege.map(e => e.teile.join(', ')).join(' / '))}</b></i>`).join('') : 'Noch nichts angetippt'}</span>`;
  }

  function dialog(klasse, html) {
    const d = document.createElement('dialog');
    d.className = 'ez ' + klasse; d.lang = 'de'; d.dir = 'ltr'; d.innerHTML = html;
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      ev.stopPropagation();
      if (b.dataset.ezVersion) { d.close(); gehe(b.dataset.ezVersion, b.dataset.ezStelle); }
      else if (b.dataset.ez === 'neu') neu();
      else if (b.dataset.ez === 'sprache') location.replace(wurzel);
      else d.close();
    });
    document.body.append(d); d.showModal();
  }
  function zeigeBericht() {
    const alle = themen();
    const kurz = kurzbericht(alle);
    const zeile = t => t.eintraege.map(e => `<button data-ez-version="${e.version}" data-ez-stelle="${e.stelle}"><span>${esc(t.thema)}</span><strong class="${e.warn ? 'ez-rot' : ''}">${esc(e.teile.join(', '))}</strong><small>${e.zeit}${t.verschieden ? ` ${name[e.version]}` : ''}</small>${e.frueher.map(x => `<s>${esc(x)}</s>`).join('')}</button>`).join('');
    dialog('ez-bericht', `<header class="ez-kopf"><h1>Bericht</h1><button class="ez-haupt">Schließen</button></header>
      <div class="ez-inhalt">${kurz ? `<dl class="ez-kurz">${kurz}</dl><p class="ez-hinweis"><b class="ez-rot">Rot</b>: besonders beachten. Gelb: in beiden Versionen unterschiedlich beantwortet.</p>` : `<p>${alle.length ? 'Noch keine Angaben zum Patienten.' : 'Noch nichts angetippt.'}</p>`}
      ${einordnung(alle)}
      ${alle.length ? `<details><summary>Einzelne Antworten ansehen und ändern (${alle.length})</summary>${aufbau.map(b => { const x = alle.filter(t => t.bereich === b.name); return x.length ? `<h3>${esc(b.name)}</h3>${x.map(zeile).join('')}` : ''; }).join('')}</details>` : ''}
      <button data-ez="sprache">Sprache ändern</button>
      <p class="ez-hinweis">Prototyp mit ungeprüften Inhalten. Die Antworten bleiben nur auf diesem Gerät und verschwinden mit „Neuer Einsatz“ oder beim Schließen der App.</p></div>`);
  }
  function fragNeu() {
    dialog('ez-klein', '<h2>Alle Antworten löschen?</h2><p>Das gilt für Fragen und Bildtafeln und lässt sich nicht rückgängig machen.</p><button data-ez="neu" class="ez-gefahr">Löschen und neu beginnen</button><button>Abbrechen</button>');
  }
  function neu() {
    stand = leer(); window.speechSynthesis?.cancel();
    try { sessionStorage.removeItem('einsatz'); } catch { /* nichts gespeichert */ }
    location.replace(wurzel);
  }
  // Aus dem Zurück-Speicher geholte Seiten zeigen sonst einen alten Stand
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  navigator.serviceWorker?.register(new URL('sw.js', wurzel)).catch(() => {});
  return api;
})();
