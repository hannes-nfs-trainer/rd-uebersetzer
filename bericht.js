// Bericht: fasst die Antworten kurz zusammen. Reihenfolge und Wortlaut stehen in data/bericht.json.
const Bericht = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let aufbau, hinweise, texte, fragen, antworten;

  function eintrag(id) {
    const a = antworten()[id], f = fragen.find(x => x.id === id);
    if (!a) return null;
    const teile = w => w.map(x => typeof x === 'number' ? `${x} von ${f.bis}` : texte[x]);
    const warn = teile(a.wert.filter(x => typeof x === 'number' ? x >= f.warnung_ab : f.warnung_bei?.includes(x)));
    return { id, nr: a.nr, zeit: a.zeit, teile: teile(a.wert), warn,
      gruppen: a.wert.flatMap(x => (f.hinweis?.[x] || []).map(g => [g, teile([x])[0]])),
      frueher: a.frueher.map(x => `${x.zeit}: ${teile(x.wert).join(', ')}`) };
  }
  const wortform = (t, x) => t.namen?.[x] || t.texte?.[x] || (t.klein ? x[0].toLowerCase() + x.slice(1) : x);
  // Antwort als kurzer Baustein, null = nicht erwähnenswert (z. B. „Verstanden“)
  function kurzform(t, teile) {
    if (teile[0] === texte.weissnicht) return `${t.thema}: weiß nicht`;
    if (teile[0] === texte.unverstanden) return `${t.thema}: Frage nicht verstanden`;
    const fest = t.texte || {}, einzeln = teile.length === 1 && teile[0] in fest;
    if (!t.kurz) return einzeln ? fest[teile[0]] : `${t.thema}: ${teile.join(', ')}`;
    if (einzeln && (!t.kurz.includes('durch {}') || fest[teile[0]].startsWith('durch'))) return fest[teile[0]];
    return t.kurz.replace('{}', teile.map(x => wortform(t, x)).join(', '));
  }
  const themen = () => aufbau.flatMap(b => b.themen.map(t => {
    const e = eintrag(t.frage);
    return e && { ...e, def: t, thema: t.thema, bereich: b.name, kurz: kurzform(t, e.teile) };
  })).filter(Boolean);

  // Nur die auffällige Antwort selbst ist rot, außer der ganze Baustein ist ein fester Text
  function baustein(t) {
    if (!t.warn.length) return esc(t.kurz);
    if (t.teile.length === t.warn.length) return `<b class="rot">${esc(t.kurz)}</b>`;
    return t.warn.map(x => esc(wortform(t.def, x))).reduce((h, w) => h.replace(w, `<b class="rot">${w}</b>`), esc(t.kurz));
  }
  // Ja/Nein-Reihe gebündelt. Unklares und nicht Gefragtes steht immer da, damit es nicht als „Nein“ gelesen wird.
  function sammlung(b, alle) {
    const wert = t => alle.find(x => x.id === t.frage)?.teile[0];
    const zeile = (name, liste, text = t => t.thema) => liste.length ? `<span>${name}: ${esc(liste.map(text).join(', '))}</span>` : '';
    const nach = w => b.themen.filter(t => wert(t) === w), ja = nach(texte.ja), nein = nach(texte.nein), offen = b.themen.filter(t => !wert(t));
    const unklar = b.themen.filter(t => ![...ja, ...nein, ...offen].includes(t));
    return (ja.length ? `<b class="rot">Ja: ${esc(ja.map(t => t.thema).join(', '))}</b>` : '')
      + (unklar.length ? `<b>${zeile('Unklar', unklar, t => `${t.thema} (${wortform({ klein: true }, wert(t))})`)}</b>` : '')
      + zeile('Nein', nein) + zeile('Nicht gefragt', offen) + '<small>Angaben des Patienten, keine Freigabe für Medikamente.</small>';
  }
  function kurzbericht(alle) {
    const haupt = alle.find(t => t.thema === 'Hauptbeschwerde');
    const nurSchmerz = !haupt || haupt.teile.join() === texte.schmerzen;
    const wohin = ['Schmerz', 'Brustschmerz'].find(n => alle.some(t => t.bereich === n));
    const ort = t => nurSchmerz && wohin && t.def.zumSchmerz ? wohin : t.bereich;
    return aufbau.map(b => {
      const hier = alle.filter(t => ort(t) === b.name);
      if (b.sammeln) return hier.length ? `<dt>${esc(b.name)}</dt><dd class="sammlung">${sammlung(b, alle)}</dd>` : '';
      const x = hier.filter(t => t.kurz && (!t.def.nurAllein || t.warn.length || hier.length === 1 || !t.teile.includes('Ja'))).map(baustein);
      return x.length ? `<dt>${esc(b.name)}</dt><dd>${x.join('; ')}</dd>` : '';
    }).join('');
  }
  // Sortiert die Brustschmerz-Antworten nach data/hinweise.json, ohne sie zu bewerten
  function einordnung(alle) {
    const brust = alle.filter(t => t.bereich === 'Brustschmerz');
    if (!brust.length) return '';
    return `<section class="karte"><h2>${esc(hinweise.titel)}</h2><dl>${hinweise.gruppen.map(g => {
      const x = [...new Set(brust.flatMap(t => t.gruppen.filter(h => h[0] === g.id).map(h => kurzform(t.def, [h[1]]))))];
      return `<dt>${esc(g.name)}</dt><dd>${x.length ? esc(x.join('; ')) : `<i>${esc(hinweise.keine)}</i>`}</dd>`;
    }).join('')}</dl><p class="leise">${esc(hinweise.text)}</p></section>`;
  }

  // Schmales Band mit den neuesten Antworten
  const band = () => themen().sort((a, b) => b.nr - a.nr).slice(0, 10)
    .map(t => `<i class="${t.warn.length ? 'warn' : ''}">${esc(t.thema)}: <b>${esc(t.teile.join(', '))}</b></i>`).join('') || 'Noch nichts angetippt';

  function seite() {
    const alle = themen(), kurz = kurzbericht(alle);
    const zeile = t => `<button data-frage="${t.id}"><span>${esc(t.thema)}</span><strong class="${t.warn.length ? 'rot' : ''}">${esc(t.teile.join(', '))}</strong><small>${t.zeit}</small>${t.frueher.map(x => `<s>${esc(x)}</s>`).join('')}</button>`;
    return `<header><h1>Bericht</h1><button class="haupt" data-zu>Schließen</button></header><div class="inhalt">
      ${kurz ? `<dl class="karte kurz">${kurz}</dl><p class="leise"><b class="rot">Rot</b>: besonders beachten.</p>` : `<p>${alle.length ? 'Noch keine Angaben zum Patienten.' : 'Noch nichts angetippt.'}</p>`}
      ${einordnung(alle)}
      ${alle.length ? `<details><summary>Einzelne Antworten ansehen und ändern (${alle.length})</summary>${aufbau.map(b => { const x = alle.filter(t => t.bereich === b.name); return x.length ? `<h3>${esc(b.name)}</h3>${x.map(zeile).join('')}` : ''; }).join('')}</details>` : ''}
      <button data-sprache>Sprache ändern</button>
      <p class="leise">Prototyp mit ungeprüften Inhalten. Die Antworten bleiben nur auf diesem Gerät. „Neuer Einsatz“ löscht sie sofort, sonst löscht die App sie beim nächsten Öffnen nach 4 Stunden.</p></div>`;
  }
  return { bereite: x => ({ aufbau, hinweise, texte, fragen, antworten } = x), anzahl: () => themen().length, band, seite };
})();
