// Gemeinsamer Teil beider Versionen: Stand des Einsatzes, Wechsel, Bericht, Zurücksetzen.
// Der Stand liegt nur auf diesem Gerät und nur bis zum Schließen der App (sessionStorage).
const Einsatz = (() => {
  const wurzel = new URL('.', document.currentScript.src);
  const andere = { fragen: 'tafeln', tafeln: 'fragen' };
  const ordner = { fragen: 'fragen/', tafeln: 'bildtafeln/' };
  const name = { fragen: 'Fragen', tafeln: 'Bildtafeln' };
  const leer = () => ({ sprache: null, fragen: {}, tafeln: {} });
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let stand = leer(), version, oeffne, aufbau, hinweise, frage = {}, tafel = {};
  try { stand = { ...leer(), ...JSON.parse(sessionStorage.getItem('einsatz')) }; } catch { /* leer beginnen */ }
  const sichern = () => { try { sessionStorage.setItem('einsatz', JSON.stringify(stand)); } catch { /* kein Speicher */ } };
  const lade = async n => { const r = await fetch(new URL(n, wurzel)); if (!r.ok) throw Error(n); return r.json(); };

  const api = {
    get stand() { return stand; }, lade,
    merke(teil, werte) { stand[teil] = werte; sichern(); },
    setzeSprache(id) { stand.sprache = id; sichern(); },
    async starte(v, fn) {
      version = v; oeffne = fn;
      [aufbau, hinweise, api.sprachen, api.fragen, api.tafeln, api.texteFragen, api.texteTafeln] = await Promise.all(
        ['data/bericht.json', 'data/hinweise.json', 'data/sprachen.json', 'fragen/data/fragen.json', 'bildtafeln/data/tafeln.json', 'fragen/data/texte.de.json', 'bildtafeln/data/texte.de.json'].map(lade));
      for (const b of api.fragen.bereiche) for (const f of b.fragen) frage[f.id] = Object.assign(f, { bereich: b.id });
      for (const t of api.tafeln.tafeln) tafel[t.id] = t;
    },
    // Aus dem Bericht oder der anderen Version direkt zu einer Stelle springen
    sprungziel() { const h = decodeURIComponent(location.hash.slice(1)); if (h) { history.replaceState(null, '', location.pathname); oeffne(h); } },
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
    themen, anzahl: () => themen().length, leiste, zeigeBericht, fragNeu,
  };
  function gehe(v, stelle) {
    if (v === version) return oeffne(stelle);
    location.replace(new URL(ordner[v] + (stelle ? '#' + encodeURIComponent(stelle) : ''), wurzel));
  }

  // Antworten beider Versionen in eine gemeinsame Form bringen
  function ausFragen(id) {
    const a = stand.fragen.antworten?.[id], f = frage[id]; if (!a) return null;
    const teile = w => w.map(x => typeof x === 'number' ? `${x} von ${f.bis}` : api.texteFragen[x]);
    return { version: 'fragen', stelle: id, teile: teile(a.wert), zeit: a.zeit, nr: a.nr,
      warn: a.wert.some(x => typeof x === 'number' ? x >= f.warnung_ab : f.warnung_bei?.includes(x)),
      hinweise: a.wert.flatMap(x => (f.hinweis?.[x] || []).map(g => [g, teile([x])[0]])),
      frueher: a.frueher.map(x => `${x.zeit}: ${teile(x.wert).join(', ')}`) };
  }
  function ausTafel(stelle) {
    const [tid, pid] = stelle.split('.'), t = tafel[tid], a = stand.tafeln.antworten?.[tid]; if (!a) return null;
    const de = k => api.texteTafeln[k] || k;
    let e, teile, warn, hin;
    if (pid) {
      e = a[pid] && [a[pid]]; if (!e) return null;
      const p = t.punkte.find(x => x.id === pid);
      teile = [de(e[0].wert)]; warn = !!p.warnung_bei?.includes(e[0].wert);
      hin = (p.hinweis_bei?.[e[0].wert] || []).map(g => [g, teile[0]]);
    } else {
      const k = Object.keys(a); if (!k.length) return null;
      e = Object.values(a);
      teile = k.map(p => t.typ === 'skala' && !isNaN(p) ? `${p} von ${t.bis}` : de(p));
      warn = k.some(p => t.typ === 'skala' ? +p >= t.warnung_ab : t.punkte.find(x => x.id === p)?.warnung);
      hin = k.flatMap(p => (t.punkte?.find(x => x.id === p)?.hinweis || []).map(g => [g, de(p)]));
    }
    const neu = e.reduce((x, y) => y.nr > x.nr ? y : x);
    return { version: 'tafeln', stelle, teile, zeit: neu.zeit, nr: neu.nr, warn, hinweise: hin, frueher: [] };
  }
  function themen() {
    return aufbau.flatMap(b => b.themen.map(t => {
      let e = [t.fragen && ausFragen(t.fragen), t.tafel && ausTafel(t.tafel)].filter(Boolean);
      const gleich = x => [...x.teile].sort().join('|');
      const verschieden = e.length === 2 && gleich(e[0]) !== gleich(e[1]);
      if (e.length === 2 && !verschieden) {
        const [alt, neu] = e.sort((x, y) => x.nr - y.nr);
        e = [{ ...neu, warn: neu.warn || alt.warn, frueher: [...alt.frueher, ...neu.frueher] }];
      }
      return e.length && { bereich: b.name, thema: t.thema, eintraege: e, verschieden, warn: e.some(x => x.warn), nr: Math.max(...e.map(x => x.nr)) };
    })).filter(Boolean);
  }

  // Sortiert Antworten nach data/hinweise.json, ohne sie zu bewerten oder zusammenzuzählen
  function einordnung(alle) {
    const betroffen = alle.filter(t => (frage[t.eintraege[0].stelle]?.bereich || tafel[t.eintraege[0].stelle.split('.')[0]]?.kapitel) === 'thorax');
    if (!betroffen.length) return '';
    const gruppe = g => {
      const x = [...new Set(betroffen.flatMap(t => t.eintraege.flatMap(e => e.hinweise.filter(h => h[0] === g.id).map(h => `${t.thema}: ${h[1]}`))))];
      return `<h3>${esc(g.name)}</h3><p>${x.length ? x.map(y => `<b>${esc(y)}</b>`).join('') : esc(hinweise.keine)}</p>`;
    };
    return `<section class="ez-ordnung"><h2>${esc(hinweise.titel)}</h2>${hinweise.gruppen.map(gruppe).join('')}<p class="ez-hinweis">${esc(hinweise.text)}</p></section>`;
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
    const alle = themen(), warn = alle.filter(t => t.warn);
    const zeile = t => `<li class="${t.warn ? 'ez-warn' : ''}"><h3>${esc(t.thema)}${t.verschieden ? ' <em>Unterschiedlich beantwortet</em>' : ''}</h3>${t.eintraege.map(e =>
      `<button class="${e.warn ? 'ez-rot' : ''}" data-ez-version="${e.version}" data-ez-stelle="${e.stelle}"><strong>${esc(e.teile.join(', '))}</strong><small>${e.zeit} Uhr${t.verschieden ? `, ${name[e.version]}` : ''}<u>ändern</u></small>${e.frueher.map(x => `<s>${esc(x)}</s>`).join('')}</button>`).join('')}</li>`;
    const block = (titel, x) => x.length ? `<h2>${titel}</h2><ul>${x.map(zeile).join('')}</ul>` : '';
    dialog('ez-bericht', `<header class="ez-kopf"><h1>Bericht</h1><button class="ez-haupt">Schließen</button></header>
      <div class="ez-inhalt">${alle.length ? '' : '<p>Noch nichts angetippt.</p>'}${einordnung(alle)}${block('Warnhinweise', warn)}${aufbau.map(b => block(b.name, alle.filter(t => t.bereich === b.name && !t.warn))).join('')}
      <p class="ez-hinweis">Prototyp mit ungeprüften Inhalten. Die Antworten bleiben nur auf diesem Gerät und verschwinden mit „Neuer Einsatz“ oder beim Schließen der App.</p>
      <button data-ez="sprache">Sprache oder Version ändern</button></div>`);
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
