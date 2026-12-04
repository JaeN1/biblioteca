// Reglas de Prey Another Day (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/prey-another-day/logica.js';
import assert from 'assert';

const players = (...ns) => Object.fromEntries(ns.map((n, i) => [n, { name: n, team: 'J', joinedAt: i }]));
const no = (v, msg) => assert.equal(v, undefined, msg);
// Firebase rechaza cualquier `undefined` dentro de lo que se escribe
function sinUndefined(v, ruta = 'state') {
  if (v === undefined) assert.fail(`undefined en ${ruta}`);
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) sinUndefined(x, `${ruta}.${k}`);
  return limpio(v);
}
// …y lo que se lee de vuelta llega sin nulos ni objetos vacíos (y los arrays como objetos)
function limpio(v) {
  if (v === null || typeof v !== 'object') return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) { const c = limpio(x); if (c !== null && c !== undefined) out[k] = c; }
  return Object.keys(out).length ? out : null;
}

// Una cacería entera: cada uno elige `elige[uid]`; el cazador elige con `presas[uid]`.
function caceria(s, elige, presas = {}) {
  for (const u of L.vivos(s)) s = sinUndefined(L.listo(s, u) ?? assert.fail(`listo ${u}`));
  assert.equal(s.phase, 'cantar');
  for (let i = 0; i < 40 && (s.phase === 'cantar' || s.phase === 'cazar'); i++) {
    if (s.phase === 'cazar') { s = L.cazar(s, s.cazador, presas[s.cazador]); assert.ok(s, 'cazar'); s = sinUndefined(s); continue; }
    const u = L.deben(s).find((x) => s.resp?.[x] === undefined);
    s = L.responder(s, u, elige[u]);
    assert.ok(s, `responder ${u}`);
    s = sinUndefined(s);
  }
  return s;
}

// ---------- presas: cualquier animal con número más alto ----------
assert.deepEqual(L.presasDe(1), [2, 3, 4, 5], 'el oso caza a todos');
assert.deepEqual(L.presasDe(2), [3, 4, 5], 'el lobo SÍ puede cazar al lince');
assert.deepEqual(L.presasDe(3), [4, 5], 'el lince: búho o ratón');
assert.deepEqual(L.presasDe(5), [], 'el ratón no caza');

// ---------- ejemplo del reglamento: Alia es el único oso y caza el búho de Ben y Carmen ----------
let s = L.startGame(players('alia', 'ben', 'carmen', 'dori'));
assert.equal(s.phase, 'elegir'); assert.equal(s.hunt, 1);
no(L.listo(s, 'zoe'), 'quien no juega no elige');
s = caceria(s, { alia: 1, ben: 4, carmen: 4, dori: 5 }, { alia: 4 });
assert.equal(s.phase, 'elegir', 'sobreviven 2: otra cacería');
assert.equal(s.hunt, 2);
assert.deepEqual(L.vivos(s), ['alia', 'dori']);
assert.equal(s.ultima.comidos, 'ben,carmen');
assert.deepEqual(L.registroDe(s.ultima).map((e) => `${e.t}${e.k}:${e.q}`), ['a1:alia', 'p4:ben,carmen', 'a2:', 'a3:', 'a4:', 'a5:dori']);
assert.deepEqual(L.manoDe(s, 'alia'), [2, 3, 4, 5], 'la carta jugada se queda en la mesa');
no(L.responder({ ...s, phase: 'cantar', llama: 2, modo: 'animal' }, 'alia', 1), 'no se puede responder con una carta ya jugada');

// ---------- 2 o más revelan el mismo animal: nadie caza y todos sobreviven ----------
s = L.startGame(players('a', 'b', 'c'));
s = caceria(s, { a: 1, b: 1, c: 1 });
assert.equal(s.phase, 'elegir'); assert.deepEqual(L.vivos(s), ['a', 'b', 'c']);
assert.equal(L.registroDe(s.ultima).length, 1, 'revelados todos: no se canta nada más');
s = caceria(s, { a: 2, b: 2, c: 4 }, { c: 5 });
assert.equal(s.ultima.comidos, '', 'dos lobos no cazan; el búho caza un ratón que no hay');

// ---------- único superviviente: la ronda acaba enseguida y se lleva 2 fichas ----------
s = L.startGame(players('a', 'b', 'c'));
s = caceria(s, { a: 2, b: 3, c: 3 }, { a: 3 });
assert.equal(s.phase, 'roundEnd');
assert.deepEqual(s.result.fichas, { a: 2 });
assert.deepEqual(s.score, { a: 2, b: 0, c: 0 });

// Cazar un animal que no ha jugado nadie: no pasa nada
s = L.startGame(players('a', 'b'));
s = caceria(s, { a: 1, b: 3 }, { a: 2, b: 4 });
assert.equal(s.phase, 'elegir'); assert.equal(s.hunt, 2);
no(L.cazar({ ...s, phase: 'cazar', cazador: 'a', llama: 3 }, 'a', 2), 'solo presas con número más alto');
no(L.cazar({ ...s, phase: 'cazar', cazador: 'a', llama: 1 }, 'b', 2), 'solo caza el cazador');

// El ratón solo: no caza
s = L.startGame(players('a', 'b'));
s = caceria(s, { a: 5, b: 4 }, { b: 5 });
assert.equal(s.ultima.comidos, 'a', 'el búho solo se come al ratón');

// ---------- tres cacerías y reparto por puntos (ejemplo del reglamento: Alia 11, Ben 6, Carmen 10, Dori comida) ----------
s = L.startGame(players('alia', 'ben', 'carmen', 'dori'));
s = caceria(s, { alia: 2, ben: 1, carmen: 1, dori: 5 }, { alia: 3 });   // dos osos: nadie caza; Alia (lobo) caza un lince que no hay
s = caceria(s, { alia: 4, ben: 2, carmen: 4, dori: 3 }, { ben: 3 });     // Ben único lobo: se come el lince de Dori
assert.deepEqual(L.vivos(s), ['alia', 'ben', 'carmen']);
s = caceria(s, { alia: 5, ben: 3, carmen: 5 }, { ben: 4 });              // Ben único lince caza búho: nadie
assert.equal(s.phase, 'roundEnd');
assert.deepEqual(s.result.puntos, { alia: 11, ben: 6, carmen: 10 });
assert.deepEqual(s.result.fichas, { alia: 2, ben: 1, carmen: 1 });
assert.equal(s.score.dori, 0);

// Empate en puntos: todos los empatados se llevan 2
assert.deepEqual(L.repartoComida({ order: 'a,b,c', usadas: { a: '1,2,3', b: '3,2,1', c: '1,2,4' } }).fichas, { a: 1, b: 1, c: 2 });
assert.deepEqual(L.repartoComida({ order: 'a,b,c', usadas: { a: '1,2,5', b: '3,4,1', c: '1,2,4' } }).fichas, { a: 2, b: 2, c: 1 });

// ---------- fin de la partida ----------
assert.deepEqual(L.ganadores({ a: 5, b: 3 }), ['a']);
assert.deepEqual(L.ganadores({ a: 6, b: 5 }), ['a'], 'llegan varios a 5: gana el que más tiene');
assert.deepEqual(L.ganadores({ a: 5, b: 5 }), [], 'empate en cabeza: se sigue jugando');
assert.deepEqual(L.ganadores({ a: 4, b: 4 }), []);
s = { ...L.startGame(players('a', 'b')), score: { a: 4, b: 4 } };
s = caceria(s, { a: 1, b: 2 }, { a: 2 });
assert.equal(s.phase, 'gameEnd'); assert.equal(s.winners, 'a');
s = { ...L.startGame(players('a', 'b')), score: { a: 3, b: 5 } };
s = caceria(s, { a: 1, b: 2 }, { a: 2 });
assert.equal(s.phase, 'roundEnd', '5 y 5: sigue'); assert.ok(s.result.empate);
s = L.nextRound(s, players('a', 'b'));
assert.equal(s.round, 2); assert.equal(s.comidos, null); assert.deepEqual(s.score, { a: 5, b: 5 });

// ---------- sale alguien en plena ronda: se repite sin él ----------
s = L.startGame(players('a', 'b', 'c'));
s = L.listo(s, 'a');
const sin = players('a', 'b');
const r = L.afterPlayerLeft(s, sin, 'c');
assert.equal(r.phase, 'elegir'); assert.equal(r.retry, 1); assert.equal(r.order, 'a,b');
assert.equal(L.afterPlayerLeft(L.startGame(players('a', 'b')), players('a'), 'b').phase, 'lobby');

// ---------- partidas al azar: invariantes ----------
let rnd = 7;
const azar = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
const elegirAl = (xs) => xs[Math.floor(azar() * xs.length)];
for (let p = 0; p < 300; p++) {
  const n = 2 + (p % 4);
  const ps = players(...'abcde'.slice(0, n).split(''));
  s = L.startGame(ps);
  let rondas = 0;
  while (s.phase !== 'gameEnd' && rondas < 200) {
    if (s.phase === 'roundEnd') { s = sinUndefined(L.nextRound(s, ps)); rondas++; continue; }
    const elige = Object.fromEntries(L.vivos(s).map((u) => [u, elegirAl(L.manoDe(s, u))]));
    const presas = Object.fromEntries(L.vivos(s).map((u) => [u, elegirAl(L.presasDe(elige[u])) ?? 5]));
    const antes = L.vivos(s).length;
    s = caceria(s, elige, presas);
    assert.ok(L.vivos(s).length >= 1, 'siempre sobrevive alguien');
    assert.ok(L.vivos(s).length <= antes);
    if (s.phase === 'roundEnd' || s.phase === 'gameEnd') {
      const f = s.result.fichas;
      assert.ok(Object.values(f).includes(2), 'alguien se lleva 2');
      if (!s.result.solo) for (const u of Object.keys(f)) assert.equal(L.usadasDe(s, u).length, 3, 'con varios supervivientes, 3 cartas cada uno');
    }
  }
  assert.equal(s.phase, 'gameEnd', 'la partida termina');
  const w = L.winnersOf(s)[0];
  assert.ok(s.score[w] >= 5 && Object.entries(s.score).every(([u, v]) => u === w || v < s.score[w]));
}

console.log('Prey Another Day: lógica OK');
