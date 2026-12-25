// Eigene Piktogramme, 100 x 100. Schlüssel = id aus data/tafeln.json.
// i = Figur (Tinte), r = Hinweis (Rot), b = Hilfsmittel (Blau), w = Aussparung (Kachelfarbe)
const l = (c, d, w = 5) => `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (c, d) => `<path d="${d}" fill="var(--${c})"/>`;
const o = (c, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--${c})"/>`;
const t = (c, x, y, s, txt) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="800" text-anchor="middle" fill="var(--${c})">${txt}</text>`;
const re = (c, x, y, w, h, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--${c})"/>`;

const kopf = o('i', 50, 34, 20), schultern = f('i', 'M12 98C12 70 28 60 50 60S88 70 88 98Z');
const bueste = kopf + schultern;
const gross = o('i', 50, 50, 38);                       // großes Gesicht
const augen = o('w', 37, 43, 4.5) + o('w', 63, 43, 4.5);
const zu = l('w', 'M31 43h12M57 43h12', 4);
const steht = o('i', 50, 15, 10) + l('i', 'M50 34V60M50 60L40 92M50 60L60 92', 13) + l('i', 'M46 34L31 58M54 34L69 58', 8);
const liegt = o('i', 17, 60, 10) + l('i', 'M36 64H60L90 66', 13) + l('b', 'M6 80H94', 5);
const sitzt = o('i', 42, 18, 10) + l('i', 'M42 38V62H64V90', 12) + l('b', 'M28 40V92M28 72H52V92', 5);
const herz = (c = 'r', s = 1, x = 50, y = 50) => `<g transform="translate(${x} ${y}) scale(${s})">${f(c, 'M0 32C-44 4-34-30-14-30C-6-30 0-24 0-18C0-24 6-30 14-30C34-30 44 4 0 32Z')}</g>`;
const blitz = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${f('r', 'M6-18L-10 4H-1L-6 18L10-4H1Z')}</g>`;
const tropfen = (c, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${f(c, 'M0-14C6-4 10 1 10 7A10 10 0 0 1-10 7C-10 1-6-4 0-14Z')}</g>`;
const flamme = f('r', 'M50 8C56 26 78 36 78 62A28 28 0 0 1 22 62C22 50 30 44 34 34C40 40 42 44 43 50C50 40 52 24 50 8Z') + f('w', 'M50 56C54 64 62 66 62 76A12 12 0 0 1 38 76C38 68 46 66 50 56Z');
const uhr = (von, bis) => { // roter Sektor in Grad ab 12 Uhr
  const p = g => [50 + 32 * Math.sin(g * Math.PI / 180), 50 - 32 * Math.cos(g * Math.PI / 180)].map(n => n.toFixed(1)).join(' ');
  return o('i', 50, 50, 42) + o('w', 50, 50, 35) + (bis - von >= 360 ? o('r', 50, 50, 32) : f('r', `M50 50L${p(von)}A32 32 0 ${bis - von > 180 ? 1 : 0} 1 ${p(bis)}Z`)) + l('i', 'M50 50V26M50 50H64', 5);
};
const kalender = n => re('i', 12, 18, 76, 70, 7) + re('w', 18, 38, 64, 44, 3) + l('i', 'M32 10V26M68 10V26', 7) + n;
const nein = l('r', 'M26 26L74 74M74 26L26 74', 11);
const pille = f('r', 'M28 50L50 28A15.5 15.5 0 0 1 72 50L61 61L39 39Z') + f('i', 'M39 39L61 61L50 72A15.5 15.5 0 0 1 28 50Z');
const tabletten = `<g transform="translate(-14 -14)">${pille}</g>` + o('b', 72, 70, 15) + l('w', 'M62 70H82', 4);
const klein = s => `<g transform="translate(46 44) scale(.54)">${s}</g>`;
const lunge = f('i', 'M45 34C28 26 12 54 14 80C15 90 40 86 45 74Z') + f('i', 'M55 34C72 26 88 54 86 80C85 90 60 86 55 74Z') + l('i', 'M50 8V34L40 46M50 34L60 46', 6);
const hirn = f('i', 'M50 16C38 6 22 14 22 28C8 34 8 54 20 60C20 78 40 84 50 76C60 84 80 78 80 60C92 54 92 34 78 28C78 14 62 6 50 16Z') + l('w', 'M50 20V74M34 32C42 32 42 42 36 44M66 32C58 32 58 42 64 44M32 60C40 62 42 54 40 52M68 60C60 62 58 54 60 52', 4);
const haus = re('i', 16, 26, 68, 64, 4) + re('w', 43, 68, 14, 22, 1) + [24, 64].map(x => re('w', x, 66, 12, 12, 1)).join('');
const klinik = s => haus + s;
const wagen = f('i', 'M6 32H62V74H6ZM64 42H80L94 58V74H64Z') + f('w', 'M69 47H78L86 58H69Z') + o('i', 25, 76, 11) + o('w', 25, 76, 5) + o('i', 76, 76, 11) + o('w', 76, 76, 5) + re('b', 46, 22, 14, 9, 3) + l('w', 'M34 40V64M24 46L44 58M44 46L24 58', 5);
const spritze = l('b', 'M28 72L62 38', 17) + l('w', 'M33 67L57 43', 8) + l('i', 'M10 90L24 76M66 34L82 18M74 10L90 26M54 30L70 46', 5);
const arm = f('i', 'M4 42H62C70 42 72 36 80 36C92 36 98 44 98 54S90 70 80 70H4Z');
const rennt = o('i', 60, 14, 10) + l('i', 'M54 34L46 58L64 70L60 92M46 58L34 76L14 78', 11) + l('i', 'M54 34L72 48L86 40M52 34L34 40L28 54', 7);
const faellt = o('i', 74, 30, 10) + l('i', 'M60 42L38 56M38 56L14 44M38 56L20 72', 12) + l('i', 'M58 42L80 62M58 42L54 22', 7) + l('b', 'M6 92H94', 5) + l('r', 'M52 76V84M66 72L70 82M38 76L34 84', 5);
const bett = l('b', 'M8 30V86M8 74H92V86', 6) + o('i', 24, 56, 9) + f('i', 'M36 50H80C88 50 90 56 90 66H36Z');

const PIKTO = {
  rettungsdienst: wagen,
  zeigen: re('i', 24, 6, 52, 78, 7) + re('w', 30, 14, 40, 58, 2) + re('b', 34, 18, 14, 14) + re('b', 52, 18, 14, 14) + re('b', 34, 37, 14, 14) + re('r', 52, 37, 14, 14) + l('i', 'M62 48L74 76', 15) + l('w', 'M62 48L74 76', 8) + o('i', 78, 86, 13),
  ruhig: gross + zu + l('w', 'M34 62Q50 76 66 62'),
  nichtbewegen: bueste + l('b', 'M12 22V46M88 22V46', 9) + l('r', 'M18 34H26M82 34H74', 5),
  lesen: f('i', 'M6 22Q30 12 48 24V86Q30 74 6 84ZM94 22Q70 12 52 24V86Q70 74 94 84Z') + l('w', 'M15 36Q28 31 39 37M15 50Q28 45 39 51M15 64Q28 59 39 65M85 36Q72 31 61 37M85 50Q72 45 61 51M85 64Q72 59 61 65', 4),
  dolmetscher: f('i', 'M16 14L32 8L42 30L32 38Q40 58 60 68L70 58L92 68L86 84Q78 94 64 90Q22 76 10 34Q8 20 16 14Z') + re('b', 52, 8, 42, 30, 7) + f('b', 'M60 34L56 50L74 36Z') + l('w', 'M61 19H85M61 28H77', 4),
  schmerzen: gross + l('w', 'M28 36L42 42M72 36L58 42', 5) + l('w', 'M34 70Q50 54 66 70') + blitz(86, 18, 1),
  atemnot: bueste + `<g transform="translate(27 56) scale(.46)">${lunge.replaceAll('--i', '--r')}</g>` + o('w', 50, 42, 5) + l('b', 'M76 38H92M76 28Q84 22 92 28', 4),
  schwindel: `<g transform="translate(0 14) scale(1 .86)">${bueste}</g>` + l('r', 'M20 20C30 4 70 4 80 18C84 28 40 32 34 22C32 16 58 12 64 18', 5),
  uebelkeit: gross + l('w', 'M30 40L42 44M70 40L58 44') + o('w', 50, 65, 9) + f('r', 'M44 65H56L62 98H38Z'),
  blutung: arm + f('w', 'M22 50L52 56L22 60Z') + f('r', 'M22 52L48 56L22 59Z') + tropfen('r', 28, 82, .9) + tropfen('r', 46, 90, .6),
  sturz: faellt, sturz2: faellt,
  laehmung: gross + o('w', 35, 42, 5) + l('w', 'M58 46H70') + l('w', 'M32 62Q44 70 54 64L66 74') + `<path d="M52 12A38 38 0 0 1 52 88Z" fill="var(--r)" opacity=".5"/>`,
  allergie: gross + augen + l('w', 'M36 66H64') + [[24, 34], [50, 24], [70, 28], [26, 58], [74, 58], [50, 54], [44, 78], [62, 78]].map(p => o('r', ...p, 5)).join(''),
  anderes: [22, 50, 78].map(x => o('i', x, 50, 9)).join(''),
  fieber: bueste + re('w', 74, 4, 20, 66, 10) + l('i', 'M84 14V52', 12) + l('r', 'M84 24V54', 6) + o('i', 84, 58, 11) + o('r', 84, 58, 7) + tropfen('b', 24, 22, .5),
  herzrasen: herz('r', 1.15, 50, 46) + l('w', 'M18 46H36L43 30L54 62L61 46H82', 5) + l('i', 'M10 18Q4 28 8 38M90 18Q96 28 92 38'),
  schweiss: gross + l('w', 'M32 45H42M58 45H68M36 68Q50 60 64 68') + tropfen('b', 24, 24, .85) + tropfen('b', 78, 26, .85) + tropfen('b', 12, 62, .7) + tropfen('b', 88, 64, .7),
  keine: nein, keineallergie: nein, keinekrankheit: nein, nichts: nein, nichtsdavon: nein, nein_keine_stelle: nein,
  minuten: uhr(0, 30), u1h: uhr(0, 330), h1_4: uhr(0, 90) + t('i', 50, 76, 17, '1–4'), h4_24: uhr(0, 360) + t('w', 50, 77, 17, '4–24'),
  tage: kalender([26, 44].map(x => re('r', x, 46, 12, 12)).join('') + re('r', 62, 46, 12, 12) + re('b', 26, 64, 12, 12)),
  lange: kalender([26, 44, 62].map(x => re('r', x, 44, 12, 14) + re('r', x, 63, 12, 14)).join('')),
  ploetzlich: l('i', 'M10 82H46V20H90', 7) + blitz(24, 40, 1.4),
  langsam: l('i', 'M10 82C50 80 66 60 90 20', 7),
  schlimmer: l('r', 'M12 80L40 56L54 64L86 22M64 20H88V44', 8),
  gleich: l('i', 'M12 38H88M12 62H88', 9),
  besser: l('b', 'M12 20L40 44L54 36L86 78M64 80H88V56', 8),
  ohneunfall: steht + l('r', 'M20 14L30 20M80 14L70 20M18 32H28M82 32H72', 5),
  verkehr: f('i', 'M4 62V48L16 44L24 28H46L56 46V62Z') + o('i', 18, 64, 8) + o('w', 18, 64, 3) + o('i', 44, 64, 8) + o('w', 44, 64, 3) + f('w', 'M26 33H42L48 45H22Z') + f('r', 'M66 26L70 42L84 34L76 48L94 54L77 60L84 76L70 66L64 80L60 64L58 54Z') + l('b', 'M4 80H94'),
  gewalt: f('i', 'M2 40H34V34Q34 26 44 26H62Q72 26 72 36V62Q72 72 60 72H44Q34 72 34 64H2Z') + l('w', 'M46 40H70M46 50H70M46 60H68', 3) + l('r', 'M80 30L94 20M82 49H98M80 68L94 78', 6),
  verbrennung: flamme,
  schnitt: f('b', 'M8 14L70 58L58 70Q22 50 8 14Z') + l('i', 'M66 66L88 88', 13) + tropfen('r', 28, 76, 1.1),
  ohnmacht: liegt + t('r', 40, 40, 26, '?') + l('i', 'M60 34L68 26M72 40L82 34', 4),
  schonmal: kalender(l('r', 'M64 52A15 15 0 1 0 66 64M66 46V54H57', 5)),
  stechend: l('i', 'M12 12L56 56', 9) + f('i', 'M50 62L72 72L62 50Z') + o('r', 78, 78, 9) + l('r', 'M92 62L96 58M62 92L58 96M94 84H98'),
  drueckend: bueste + l('r', 'M2 82H28M20 74L29 82L20 90M98 82H72M80 74L71 82L80 90', 6) + l('w', 'M38 72V92M62 72V92', 4),
  brennend: flamme,
  dumpf: o('r', 50, 50, 14) + `<circle cx="50" cy="50" r="26" fill="none" stroke="var(--r)" stroke-width="7" opacity=".6"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--r)" stroke-width="7" opacity=".3"/>`,
  krampf: l('r', 'M6 72C16 72 16 24 28 24S40 72 50 72S60 24 72 24S84 72 94 72', 8),
  reissend: f('i', 'M8 14H46L38 34L50 48L40 66L48 86H8Z') + f('i', 'M92 14H60L52 34L64 48L54 66L62 86H92Z') + l('r', 'M53 10L45 34L57 48L47 66L55 90', 5),
  ruhe_tat: sitzt, ruhe: bett,
  anstrengung: rennt, beianstrengung: rennt,
  gegessen: l('i', 'M24 12V32Q24 40 32 40Q40 40 40 32V12M32 12V90', 6) + f('i', 'M64 90V10Q82 20 80 56H71V90Z'),
  aufgewacht: bett + blitz(62, 26, 1) + l('i', 'M22 38V32M34 42L38 36M12 42L8 36', 4),
  bewegen: steht + l('r', 'M18 34Q8 48 18 62M82 34Q92 48 82 62M12 56L18 63L24 55M76 55L82 63L88 56', 5),
  einatmen: lunge + l('r', 'M26 6V22M19 16L26 24L33 16', 5),
  druck: f('i', 'M4 72Q50 60 96 72V96H4Z') + l('b', 'M50 8V50', 17) + l('r', 'M28 58L20 48M72 58L80 48M36 80Q50 86 64 80', 5),
  haltung: o('i', 34, 28, 10) + l('i', 'M38 46Q42 62 34 74H62L70 92', 11) + l('i', 'M42 48L66 52V72', 7) + l('b', 'M18 46V92M18 84H50V92', 5),
  medikamente: tabletten, medregel: tabletten, gegenschmerz: tabletten,
  antibiotika: `<g transform="translate(-16 -16)">${pille}</g>` + l('b', 'M62 60L74 72', 15) + o('b', 78, 34, 7) + l('b', 'M78 20V24M78 44V48M64 34H68M88 34H92', 4),
  schmerzmittel: `<g transform="translate(-14 6)">${pille}</g>` + blitz(80, 28, 1.3),
  latex: f('b', 'M22 92V56L12 38Q12 30 19 32L30 46V14Q34 6 39 14V40V10Q44 3 49 10V40V14Q54 7 58 14V44V24Q63 18 67 25V64L60 92Z') + `<g transform="translate(76 72) rotate(-35)">${re('r', -22, -8, 44, 16, 8)}${re('w', -7, -5, 14, 10, 1)}</g>`,
  lebensmittel: f('r', 'M36 36C20 28 8 42 12 62C16 82 28 90 38 84C48 90 60 82 62 62C64 42 52 28 36 36Z') + l('i', 'M37 36Q36 22 46 16', 5) + f('i', 'M68 54C68 38 76 30 82 30S96 38 96 54S88 72 82 72S68 68 68 54Z'),
  insekten: `<ellipse cx="50" cy="60" rx="17" ry="25" fill="var(--i)"/>` + o('i', 50, 28, 11) + l('w', 'M36 52H64M34 64H66M38 76H62', 5) + `<ellipse cx="22" cy="46" rx="18" ry="9" transform="rotate(20 22 46)" fill="var(--b)"/><ellipse cx="78" cy="46" rx="18" ry="9" transform="rotate(-20 78 46)" fill="var(--b)"/>` + l('i', 'M44 18L38 8M56 18L62 8', 3) + l('r', 'M50 86V97', 5),
  medzeigen: re('i', 14, 6, 56, 84, 6) + re('w', 20, 12, 44, 72, 2) + l('i', 'M27 26H57M27 40H57M27 54H45', 4) + `<g transform="translate(36 34) scale(.72)">${pille}</g>`,
  medheute: kalender(`<g transform="translate(17 27) scale(.66)">${pille}</g>`),
  potenz: f('b', 'M50 20L90 50L50 80L10 50Z') + t('w', 50, 60, 28, '♂'),
  blutverduenner: tropfen('r', 34, 44, 2.2) + klein(pille),
  bluthochdruck: o('i', 48, 54, 38) + o('w', 48, 54, 30) + `<path d="M48 31A23 23 0 0 1 71 54" fill="none" stroke="var(--r)" stroke-width="8"/>` + l('i', 'M48 54L62 40', 6) + l('r', 'M90 40V10M82 19L90 9L98 19', 5),
  herz: herz('r', 1.2, 50, 48), herzkrank: herz('r', 1.2, 50, 48),
  infarkt: herz('r', 1.2, 50, 48) + f('w', 'M54 14L40 42H52L42 68L66 36H54L64 16Z'),
  diabtab: tropfen('r', 34, 44, 2.2) + klein(o('b', 50, 50, 30) + l('w', 'M28 50H72', 7)),
  insulin: `<g transform="translate(4 0)">${spritze}</g>` + tropfen('r', 82, 78, 1.1),
  diabetes: arm + tropfen('r', 82, 22, 1) + re('b', 8, 52, 30, 0) + re('b', 10, 74, 40, 22, 4) + t('w', 30, 91, 15, '250'),
  lunge: lunge, asthma: lunge + f('b', 'M6 14H22V26H36V38H6Z') + re('r', 8, 2, 12, 10, 3),
  epilepsie: hirn + blitz(50, 48, 1.7),
  psyche: hirn + `<g transform="translate(76 78) scale(.6)">${o('b', 0, 0, 30)}${l('w', 'M-12 14Q0 2 12 14M-10-8V-6M10-8V-6', 6)}</g>`,
  schlaganfall: hirn + o('r', 66, 44, 12),
  niere: f('i', 'M40 18C14 10 4 40 12 64C20 88 42 86 44 70C45 60 32 58 32 48S48 34 40 18Z') + f('i', 'M60 18C86 10 96 40 88 64C80 88 58 86 56 70C55 60 68 58 68 48S52 34 60 18Z') + l('r', 'M36 50Q48 56 48 92M64 50Q52 56 52 92', 4),
  krebs: `<circle cx="50" cy="50" r="38" fill="none" stroke="var(--i)" stroke-width="6"/>` + [[42, 42, 12], [60, 46, 11], [48, 62, 11], [64, 64, 7]].map(p => o('r', ...p)).join(''),
  op: bueste + l('w', 'M50 68V94', 4) + l('r', 'M42 72H58M42 81H58M42 90H58', 4),
  schwanger: o('i', 46, 14, 10) + f('i', 'M38 28H54Q58 40 70 48Q80 60 62 72V94H36V60Q30 44 38 28Z') + herz('r', .28, 60, 58),
  alkohol: f('i', 'M22 92V44L30 32V8H42V32L50 44V92Z') + re('w', 27, 54, 18, 20, 1) + f('b', 'M58 46H90L86 70Q84 78 78 78V88H86V94H62V88H70V78Q64 78 62 70Z'),
  ansteckend: o('r', 50, 50, 22) + [0, 45, 90, 135, 180, 225, 270, 315].map(g => `<g transform="rotate(${g} 50 50)">${l('r', 'M50 28V14', 5)}${o('r', 50, 12, 6)}</g>`).join('') + o('w', 43, 44, 4) + o('w', 57, 54, 5),
  u2h: uhr(0, 60), h2_6: uhr(60, 180), m6h: uhr(180, 360),
  untersuchen: bueste + l('b', 'M6 10Q2 60 40 66Q58 68 56 78', 5) + o('b', 56, 84, 9) + o('w', 56, 84, 4),
  blutdruck: arm + re('b', 14, 36, 32, 40, 5) + l('b', 'M30 38Q30 14 56 16', 4) + o('i', 68, 18, 14) + o('w', 68, 18, 9) + l('r', 'M68 18L74 12', 4),
  ekg: bueste + [[36, 74], [50, 80], [64, 74]].map(p => o('w', ...p, 5)).join('') + l('b', 'M64 74L92 50M50 80L92 58', 3) + re('b', 72, 20, 28, 30, 4) + l('w', 'M76 36H81L85 26L89 44L92 36H96', 3),
  blutzucker: f('i', 'M2 62H50Q64 62 64 74T50 86H2Z') + tropfen('r', 66, 44, .9) + l('b', 'M94 10L76 30', 9),
  sauerstoff: gross + zu + f('b', 'M32 58Q50 44 68 58L62 84Q50 90 38 84Z') + l('b', 'M12 52L32 60M88 52L68 60', 4) + t('w', 50, 76, 17, 'O₂'),
  zugang: arm + l('b', 'M40 14V28Q40 52 28 54', 4) + re('w', 16, 48, 22, 14, 3) + l('b', 'M20 55H34', 5) + f('b', 'M28 2H52V20Q40 28 28 20Z'),
  medgeben: spritze,
  halskrause: o('i', 50, 28, 22) + f('i', 'M10 98C10 80 24 72 50 72S90 80 90 98Z') + f('b', 'M30 46Q50 58 70 46L73 70Q50 78 27 70Z'),
  tiefatmen: bueste + l('b', 'M74 36H96M88 28L97 36L88 44M26 36H4M12 28L3 36L12 44', 5) + l('w', 'M38 80Q50 70 62 80', 4),
  mund: gross + augen + `<ellipse cx="50" cy="66" rx="12" ry="15" fill="var(--w)"/>` + `<ellipse cx="50" cy="74" rx="8" ry="6" fill="var(--r)"/>`,
  laecheln: gross + augen + f('w', 'M28 58H72Q68 80 50 80T28 58Z') + l('i', 'M39 58V76M50 58V80M61 58V76M30 67H70', 2),
  arme: o('i', 30, 18, 11) + l('i', 'M30 40V66M30 66L26 94M30 66L36 94', 13) + l('i', 'M32 40H84', 8) + l('r', 'M66 26H90M82 18L91 26L82 34', 5),
  hand: f('i', 'M2 38H34L52 46Q58 50 54 58L48 64H2Z') + f('b', 'M98 34H66L46 44Q42 54 52 56L62 52V66H98Z') + l('r', 'M50 28V16M36 32L30 22M64 28L70 18', 5),
  hinlegen: liegt + l('r', 'M50 18V42M41 34L50 44L59 34', 6),
  karte: re('b', 6, 22, 88, 58, 7) + re('w', 14, 32, 24, 28, 2) + o('i', 26, 42, 6) + f('i', 'M16 60Q16 50 26 50T36 60Z') + l('w', 'M48 38H84M48 50H76M16 70H60', 5),
  transport: `<g transform="translate(0 32) scale(.62)">${wagen}</g><g transform="translate(58 8) scale(.42)">${haus}${t('w', 50, 58, 34, 'H')}</g>` + l('r', 'M10 24H44M36 15L46 24L36 33', 5),
  gehen: o('i', 52, 13, 10) + l('i', 'M50 32L48 58M48 58L62 74L64 94M48 58L40 78L28 92', 12) + l('i', 'M50 34L34 46L30 60M52 34L64 48L76 52', 7),
  angehoerige: o('i', 28, 34, 13) + f('i', 'M4 90Q4 52 28 52T52 90Z') + o('i', 72, 46, 10) + f('i', 'M52 90Q52 60 72 60T94 90Z') + f('b', 'M46 4H90V26H64L54 36V26H46Z') + l('w', 'M54 15H82', 4),
  ablehnung: f('r', 'M50 6L96 90H4Z') + re('w', 45, 34, 10, 30, 5) + o('w', 50, 76, 6),
  uniklinik: klinik(t('w', 50, 56, 30, 'U')), josef: klinik(t('w', 50, 56, 30, 'J')), diakonie: klinik(t('w', 50, 56, 30, 'D')), loretto: klinik(t('w', 50, 56, 30, 'L')), zfp: klinik(t('w', 50, 56, 30, 'E')), psychamb: klinik(t('w', 50, 56, 30, 'P')), andereklinik: klinik(t('w', 50, 56, 30, 'H')),
};

// Körperkarte: vorne und hinten. Aus Sicht des Patienten, vorne ist sein rechter Arm links im Bild.
const ARM = 'M35 62Q21 65 19 86L9 156Q8 170 17 169Q24 168 25 158L37 104Z', BEIN = 'M38 180L64 188L61 278Q50 286 42 278Z';
const spiegel = 'transform="translate(130 0) scale(-1 1)"';
const KOERPER = [
  { name: 'vorne', teile: [['kopf', 'M65 4C80 4 83 16 82 27C81 40 73 48 65 48S49 40 48 27C47 16 50 4 65 4Z'], ['hals', 'M55 46Q65 53 75 46V60H55Z'], ['brust', 'M38 63Q65 56 92 63L90 108H40Z'], ['bauch_ro', 'M40 111H64V129H41Z'], ['bauch_lo', 'M66 111H90L89 129H66Z'], ['bauch_ru', 'M41 131H64V148H42Z'], ['bauch_lu', 'M66 131H89L88 148H66Z'], ['becken', 'M42 151H88L92 178L65 185L38 178Z'], ['arm_r', ARM], ['arm_l', ARM, 1], ['bein_r', BEIN], ['bein_l', BEIN, 1]] },
  { name: 'hinten', teile: [['kopf', 'M65 4C80 4 83 16 82 27C82 34 79 38 77 42H53C51 38 48 34 48 27C47 16 50 4 65 4Z'], ['nacken', 'M54 44H76V60H54Z'], ['ruecken', 'M38 63Q65 56 92 63L88 148H42Z'], ['becken', 'M42 151H88L92 178L65 185L38 178Z'], ['arm_l', ARM], ['arm_r', ARM, 1], ['bein_l', BEIN], ['bein_r', BEIN, 1]] },
];
// Vergrößerte Ausschnitte, damit kleine Stellen auch mit Handschuhen zu treffen sind
const DETAILS = [
  { name: 'Kopf von vorne', teile: [['ohr_r', 'M32 34C12 24 8 44 14 62C18 76 28 80 35 72Z'], ['ohr_l', 'M98 34C118 24 122 44 116 62C112 76 102 80 95 72Z'], ['kopf', 'M65 7C88 7 96 26 95 50C94 76 80 98 65 98S36 76 35 50C34 26 42 7 65 7Z'], ['nase', 'M65 34L82 72Q65 82 48 72Z']] },
  { name: 'Bauch von vorne', teile: [['bauch_ro', 'M10 6H64V51H12Z'], ['bauch_lo', 'M66 6H120L118 51H66Z'], ['bauch_ru', 'M12 53H64V98H16Z'], ['bauch_lu', 'M66 53H118L114 98H66Z']] },
];
Object.assign(PIKTO, {
  ekg_ruhig: sitzt + `<g transform="translate(58 4) scale(.4)">${lunge}</g>`,
  th_druck: PIKTO.drueckend, th_klein: bueste + o('r', 62, 80, 6) + l('r', 'M62 66V70M76 80H72M52 70L55 73', 4),
  th_gross: bueste + `<ellipse cx="50" cy="83" rx="27" ry="13" fill="var(--r)"/>`,
  th_sek: uhr(0, 12), th_u20: uhr(0, 120), th_ue20: uhr(0, 240),
  th_husten: gross + augen + `<ellipse cx="62" cy="66" rx="10" ry="9" fill="var(--w)"/>` + l('b', 'M78 66H96M76 76L92 86M76 56L92 48', 5),
  th_bluthusten: gross + augen + `<ellipse cx="62" cy="66" rx="10" ry="9" fill="var(--w)"/>` + tropfen('r', 84, 60, .7) + tropfen('r', 88, 84, .7) + tropfen('r', 70, 90, .6),
  th_belastung: PIKTO.anstrengung, th_atmen: PIKTO.einatmen, th_druecken: PIKTO.druck,
  th_vorbeugen: o('i', 60, 24, 10) + l('i', 'M52 40Q38 50 34 72H64L70 92', 11) + l('i', 'M52 44L70 60', 7) + l('b', 'M14 46V92M14 84H46V92', 5) + l('r', 'M34 20Q46 6 60 8M52 2L61 8L55 16', 4),
  th_sodbrennen: bueste + `<g transform="translate(35 62) scale(.3)">${flamme}</g>` + l('r', 'M50 62V48M44 53L50 46L56 53', 4),
  th_bein: l('i', 'M30 8V88H42', 13) + l('i', 'M66 8V88H80', 13) + `<ellipse cx="66" cy="56" rx="17" ry="26" fill="var(--r)"/>`,
  th_verletzung: bueste + blitz(50, 80, 1), th_infarkt: PIKTO.infarkt,
});
