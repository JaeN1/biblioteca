// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';
import { elegirAlAzar, sacarTitulo } from './palabras.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

// Trazos: fuera de rooms/ para que la biblioteca (que lee todas las salas) no los descargue
export const strokesPath = (code, rk) => `jugadas/${code}/${rk}`;
export const livePath = (code) => `jugadas/${code}/live`;

// Carta de este jugador para la ronda en curso (o null si es de otra ronda)
export function myCard(secret, s) {
  return secret && s && secret.key === L.roundKey(s) ? secret : null;
}

// ---------- reparto ----------

// Escribe la carta secreta de cada artista (y la del Maestro) y empieza el dibujo
export async function deal(net, code, s, { category, title, idx = -1 }) {
  const order = L.orderOf(s);
  const fake = elegirAlAzar(order);
  const resto = order.filter((u) => u !== fake);
  const accomplice = s.cfg?.complice && order.length >= L.MIN_ARTISTAS_COMPLICE ? elegirAlAzar(resto) : null;
  const key = L.roundKey(s);
  const updates = {};
  for (const u of order) {
    updates[`secrets/${code}/${u}`] = u === fake ? { key, role: 'fake', category: L.categoriaVisible(s) ? category : null, accomplice }
      : u === accomplice ? { key, role: 'accomplice', category, title, idx, fake }
      : { key, role: 'artist', category, title, idx };
  }
  if (s.qm) updates[`secrets/${code}/${s.qm}`] = { key, role: 'qm', category, title, idx, fake, accomplice };
  await net.update(updates);
  return tx(net, code, (cur) => (cur && L.roundKey(cur) === key ? L.startDrawing(cur, net.uid, category, !!accomplice) : undefined));
}

// Sin Maestro: el primer móvil que lo consigue reparte un título del mazo
export async function autoDeal(net, code, s) {
  const claimed = await net.transaction(`rooms/${code}/state`, (cur) => L.claimDeal(cur, net.uid));
  if (!claimed.committed) return false;
  return deal(net, code, claimed.value, sacarTitulo(claimed.value.used));
}

// ---------- dibujo ----------

export async function commitStroke(net, code, s, stroke) {
  const n = s.turnIdx ?? 0;
  await net.update({ [`${strokesPath(code, L.roundKey(s))}/t${n}`]: stroke, [livePath(code)]: null });
  return tx(net, code, (cur) => (cur?.turn === net.uid ? L.advanceTurn(cur, n) : undefined));
}

export const setLive = (net, code, s, stroke) =>
  net.set(livePath(code), stroke ? `${L.roundKey(s)}|t${s.turnIdx ?? 0}|${stroke}` : null);

export const skipTurn = (net, code, n) => tx(net, code, (cur) => L.advanceTurn(cur, n));

// ---------- votación y final de ronda ----------

export const vote = (net, code, target) => tx(net, code, (cur) => L.vote(cur, net.uid, target));
export const closeVotes = (net, code) => tx(net, code, (cur) => L.closeVotes(cur));

// Papeles que conoce este móvil (o null si no conoce al falso)
export function rolesOf(card, uid) {
  if (!card) return null;
  if (card.role === 'fake') return { fake: uid, accomplice: card.accomplice || null };
  if (card.role === 'accomplice') return { fake: card.fake, accomplice: uid };
  if (card.role === 'qm' && card.fake) return { fake: card.fake, accomplice: card.accomplice || null };
  return null;
}

export function resolveVotes(net, code, card) {
  const roles = rolesOf(card, net.uid);
  return tx(net, code, (cur) => (cur && L.roundKey(cur) === card.key ? L.resolveVotes(cur, net.uid, roles) : undefined));
}

export function settleAccomplice(net, code, card) {
  const roles = rolesOf(card, net.uid);
  return tx(net, code, (cur) => (cur && L.roundKey(cur) === card.key ? L.settleAccomplice(cur, net.uid, roles) : undefined));
}

export const judgeFake = (net, code, correct, card) =>
  tx(net, code, (cur) => (cur && L.roundKey(cur) === card.key ? L.judgeFake(cur, net.uid, correct, card.title, card.idx, card.category) : undefined));

export const revealTitle = (net, code, card) =>
  tx(net, code, (cur) => (cur?.result?.rk === card.key ? L.revealTitle(cur, card.title, card.idx, card.category) : undefined));

export const nextRound = (net, code, room) => tx(net, code, (cur) => L.nextRound(cur, room.players));
