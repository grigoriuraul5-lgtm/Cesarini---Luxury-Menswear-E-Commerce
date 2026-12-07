/**
 * Traducerea site-ului în engleză și italiană (româna e limba de bază a conținutului).
 *
 * Dicționarul unei limbi are două părți:
 *  - `e`: texte exacte (cheia = textul românesc cu spațiile normalizate);
 *  - `s`: șabloane în care numerele, prețurile și codurile de model sunt înlocuite cu <N0>, <P0>, <K0>,
 *    ca să se traducă și variantele care nu au fost întâlnite la construirea dicționarului (ex. „Mărime 52”).
 * La ele se adaugă REGULI pentru mesajele compuse la rulare (validări, etichete cu numele piesei).
 *
 * Funcțiile sunt pure, ca să poată fi testate fără DOM.
 */
export type Lang = 'en' | 'it';
export type Dict = { e: Record<string, string>; s: Record<string, string> };

const WS = /\s+/g;
const EDGES = /^(\s*)([\s\S]*?)(\s*)$/;
/** 1.599 lei · 299 lei · 3.425 lei */
const PRICE = /(\d{1,3}(?:\.\d{3})+|\d+)\s*lei\b/g;

/** Prețurile se afișează în RON; în engleză separatorul de mii e virgula, în italiană rămâne punctul. */
export function localizePrices(text: string, lang: Lang): string {
  if (!/lei\b/.test(text)) return text;
  return text
    .replace(PRICE, (_m, n: string) => `${lang === 'en' ? n.replace(/\./g, ',') : n} RON`)
    .replace(/\blei\b/g, 'RON');
}

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Șablon: numerele/prețurile/codurile de model -> <N0>/<P0>/<K0> (aceleași reguli ca la construirea dicționarului). */
function skeletonize(key: string): { sk: string; vals: Record<'K' | 'P' | 'N', string[]> } {
  const vals = { K: [] as string[], P: [] as string[], N: [] as string[] };
  const rep = (kind: 'K' | 'P' | 'N') => (m: string) => `<${kind}${vals[kind].push(m) - 1}>`;
  const sk = key
    .replace(/\b[BC]\d{2}(?:-\d)?\b/g, rep('K'))
    .replace(/\d[\d.,]*\s*lei/g, rep('P'))
    .replace(/\b\d+(?:[,.]\d+)?/g, rep('N'));
  return { sk, vals };
}

const SLOT_WORDS: Record<Lang, Record<string, string>> = {
  en: { costumul: 'the suit', cămașa: 'the shirt', pantofii: 'the shoes', cureaua: 'the belt', șosetele: 'the socks' },
  it: { costumul: "l'abito", cămașa: 'la camicia', pantofii: 'le scarpe', cureaua: 'la cintura', șosetele: 'i calzini' },
};
const FIELD_LABELS: Record<Lang, Record<string, string>> = {
  en: {
    'înălțime totală': 'total height', greutate: 'weight', 'circumferință gât': 'neck circumference',
    'circumferință piept': 'chest circumference', 'talie / abdomen': 'waist / abdomen',
    'circumferință șold / șezut': 'hip / seat circumference', 'lățime umeri': 'shoulder width',
    'circumferință biceps': 'biceps circumference', 'lungime mânecă': 'sleeve length',
    'lungime pantalon (interior)': 'trouser length (inside leg)',
  },
  it: {
    'înălțime totală': 'altezza totale', greutate: 'peso', 'circumferință gât': 'circonferenza del collo',
    'circumferință piept': 'circonferenza del torace', 'talie / abdomen': 'vita / addome',
    'circumferință șold / șezut': 'circonferenza dei fianchi / del sedere', 'lățime umeri': 'larghezza delle spalle',
    'circumferință biceps': 'circonferenza del bicipite', 'lungime mânecă': 'lunghezza della manica',
    'lungime pantalon (interior)': 'lunghezza dei pantaloni (interno)',
  },
};
const SHORT: Record<Lang, Record<string, string>> = {
  en: { Gât: 'Neck', Piept: 'Chest', Talie: 'Waist', Șold: 'Hip', Umeri: 'Shoulders', Biceps: 'Biceps', Mânecă: 'Sleeve', Înălțime: 'Height', Greutate: 'Weight' },
  it: { Gât: 'Collo', Piept: 'Torace', Talie: 'Vita', Șold: 'Fianchi', Umeri: 'Spalle', Biceps: 'Bicipite', Mânecă: 'Manica', Înălțime: 'Altezza', Greutate: 'Peso' },
};

/** Mesaje compuse la rulare (nu pot fi toate enumerate în dicționar). `t` traduce o bucată (ex. numele unei piese). */
function byRule(core: string, lang: Lang, t: (s: string) => string): string | null {
  const en = lang === 'en';
  let m: RegExpExecArray | null;
  if ((m = /^Completează (.+)\.$/.exec(core))) {
    const f = FIELD_LABELS[lang][m[1]];
    return f ? (en ? `Fill in ${f}.` : `Compila ${f}.`) : null;
  }
  if ((m = /^Verifică valoarea: de obicei e între (\d+) și (\d+) (cm|kg)\.$/.exec(core)))
    return en ? `Check the value: it is usually between ${m[1]} and ${m[2]} ${m[3]}.` : `Controlla il valore: di solito è tra ${m[1]} e ${m[2]} ${m[3]}.`;
  if ((m = /^Alege mărimea pentru: (.+)\.$/.exec(core))) {
    const items = m[1].split(', ').map((x) => SLOT_WORDS[lang][x] ?? x);
    return en ? `Choose a size for: ${items.join(', ')}.` : `Scegli la taglia per: ${items.join(', ')}.`;
  }
  if ((m = /^(.+): fotografia (\d+) din (\d+)$/.exec(core)))
    return `${t(m[1])}: ${en ? 'photo' : 'foto'} ${m[2]} ${en ? 'of' : 'di'} ${m[3]}`;
  if ((m = /^Mărește fotografia (\d+): (.+)$/.exec(core)))
    return `${en ? 'Enlarge photo' : 'Ingrandisci la foto'} ${m[1]}: ${t(m[2])}`;
  if ((m = /^Fotografia (\d+)$/.exec(core))) return `${en ? 'Photo' : 'Foto'} ${m[1]}`;
  if ((m = /^Cantitate pentru (.+)$/.exec(core))) return `${en ? 'Quantity for' : 'Quantità per'} ${lc(t(m[1]))}`;
  if ((m = /^Inițiale pentru (.+)$/.exec(core))) return `${en ? 'Initials for' : 'Iniziali per'} ${lc(t(m[1]))}`;
  if ((m = /^Plătește (.+)$/.exec(core))) return `${en ? 'Pay' : 'Paga'} ${m[1]}`;
  if ((m = /^Adaugă în coș · (.+)$/.exec(core))) return `${en ? 'Add to cart' : 'Aggiungi al carrello'} · ${m[1]}`;
  if ((m = /^Croit pe măsură · (\d+(?:\/\d+)?) măsuri$/.exec(core))) return `${en ? 'Made to measure' : 'Su misura'} · ${m[1]} ${en ? 'measurements' : 'misure'}`;
  if ((m = /^Pe măsurile tale · (\+.+)$/.exec(core))) return `${en ? 'To your measurements' : 'Sulle tue misure'} · ${m[1]}`;
  if ((m = /^Pentru orice întrebare: (.+)$/.exec(core))) return `${en ? 'For any questions' : 'Per qualsiasi domanda'}: ${m[1]}`;
  if ((m = /^(\S+) din 5 · (\d+) recenzii Google$/.exec(core)))
    return en ? `${m[1].replace(',', '.')} out of 5 · ${m[2]} Google reviews` : `${m[1]} su 5 · ${m[2]} recensioni Google`;
  if (/^(Gât|Piept|Talie|Șold|Umeri|Biceps|Mânecă|Înălțime|Greutate) \d/.test(core))
    return core.replace(/(^| · )(Gât|Piept|Talie|Șold|Umeri|Biceps|Mânecă|Înălțime|Greutate)(?= \d)/g, (_s, sep: string, w: string) => sep + SHORT[lang][w]);
  return null;
}

function lookup(core: string, dict: Dict, lang: Lang, depth = 0): string | undefined {
  const key = core.replace(WS, ' ');
  const hit = dict.e[key];
  if (hit !== undefined) return hit;
  const { sk, vals } = skeletonize(key);
  if (sk !== key) {
    const tpl = dict.s[sk];
    if (tpl !== undefined)
      return tpl.replace(/<([KPN])(\d+)>/g, (_m, k: 'K' | 'P' | 'N', i: string) => {
        const v = vals[k][Number(i)] ?? '';
        return k === 'N' && lang === 'en' ? v.replace(/^(\d+),(\d+)$/, '$1.$2') : v;
      });
  }
  if (depth > 1) return undefined;
  return byRule(key, lang, (s) => lookup(s, dict, lang, depth + 1) ?? s) ?? undefined;
}

/** Textul tradus al unui nod, păstrând spațiile de la margini; null când nu e nimic de schimbat. */
export function translateText(raw: string, dict: Dict, lang: Lang): string | null {
  const m = EDGES.exec(raw);
  if (!m || !m[2]) return null;
  const core = m[2];
  let out = lookup(core, dict, lang);
  if (out === undefined && core.includes('\n')) {
    // paragrafe separate prin rând nou (white-space: pre-line): traducem fiecare paragraf în parte
    const parts = core.split(/(\s*\n\s*)/);
    let ok = true;
    const mapped = parts.map((p, i) => {
      if (i % 2) return p;
      const t = lookup(p.trim(), dict, lang);
      if (t === undefined) ok = false;
      return t ?? p;
    });
    if (ok) out = mapped.join('');
  }
  const result = localizePrices(out ?? core, lang);
  if (result === core) return null;
  return m[1] + result + m[3];
}
