// Utilidades de texto: comprobación de pistas y sugerencia de acierto.
// El veredicto final siempre lo da el Insider; esto solo avisa.

const STOP = new Set(['el', 'la', 'los', 'las', 'lo', 'de', 'del', 'y', 'e', 'a', 'al', 'en', 'un', 'una', 'the', 'of', 'and']);

export function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const tokens = (s) => normalize(s).split(' ').filter((t) => t && !STOP.has(t));

// Devuelve un aviso si la pista parece contener una palabra del mensaje (regla: no se permite)
export function clueWarning(clue, message) {
  if (!clue?.trim() || !message) return null;
  const msg = tokens(message).filter((t) => t.length >= 3);
  const flat = normalize(clue).replace(/ /g, '');
  for (const c of tokens(clue)) {
    for (const m of msg) {
      const sharesRoot = c.length >= 4 && m.length >= 4 && (c.startsWith(m.slice(0, 4)) && m.startsWith(c.slice(0, 4)));
      if (c === m || sharesRoot) return `Parece que usa «${m}», que forma parte del mensaje.`;
    }
  }
  for (const m of msg) if (m.length >= 4 && flat.includes(m)) return `Parece que contiene «${m}», que forma parte del mensaje.`;
  return null;
}

// Pista para el Insider: ¿la respuesta coincide con el mensaje?
export function looksCorrect(guess, message) {
  const g = tokens(guess).join(' ');
  const m = tokens(message).join(' ');
  if (!g || !m) return false;
  return g === m;
}
