// Reglas de Seas of Strife (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/seas-of-strife/logica.js';
import assert from 'assert';

const no = (v, msg) => assert.equal(v, undefined, msg);
const B = (...xs) => xs.map(([uid, n]) => ({ uid, n }));

// ---------- cartas ----------
assert.equal(L.mazoPara(4).cartas.length, 60);
assert.deepEqual([3, 4, 5, 6].map((n) => L.mazoPara(n).porJugador), [10, 15, 12, 10]);
assert.equal(L.mazoPara(3).primera, 31); assert.equal(L.mazoPara(3).cartas[0], 31, 'a 3 sin naranja, rojo ni gris');
assert.deepEqual([3, 4, 5, 6].map(L.limitePara), [15, 15, 12, 10]);
assert.deepEqual([0, 10, 11, 20, 21, 29, 31, 38, 47, 56, 65, 74].map(L.paloDe), [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7]);
assert.deepEqual([10, 20, 29, 38, 47, 56, 65, 74, 9, 0].map(L.esFigura), [true, true, true, true, true, true, true, true, false, false]);
assert.equal(L.rangoEnPalo(42), 2, 'el 42 es la segunda verde más baja');

// ---------- quién se lleva la baza ----------
// Ejemplo 1 del reglamento: manda el naranja, gana el 6
assert.equal(L.ganadorDe(B(['a', 0], ['b', 2], ['c', 1], ['d', 6], ['e', 42])).uid, 'd');
// Empate entre palos: gana la más alta de los empatados (53 morado frente a 11 y 13 rojos)
let g = L.ganadorDe(B(['d', 53], ['e', 11], ['a', 13], ['b', 8], ['c', 51]));
assert.equal(g.uid, 'd'); assert.deepEqual(g.mandan, [1, 5]);
// «Strife» 1: el 20 anula el rojo; manda el naranja (una carta) y gana Eva con el 2
g = L.ganadorDe(B(['a', 11], ['b', 15], ['c', 13], ['d', 20], ['e', 2]));
assert.equal(g.uid, 'e'); assert.deepEqual(g.anulados, [1]);
// …y si Eva juega la Figura naranja (10), todo anulado: gana la más alta, el 20 de David
g = L.ganadorDe(B(['a', 11], ['b', 15], ['c', 13], ['d', 20], ['e', 10]));
assert.equal(g.uid, 'd'); assert.ok(g.todosAnulados);
// «Strife» 2: el 47 anula el verde; manda el rojo y gana Anna con el 13
g = L.ganadorDe(B(['d', 43], ['e', 11], ['a', 13], ['b', 8], ['c', 47]));
assert.equal(g.uid, 'a');
assert.match(L.porQue(g), /anula el verde/);
// Baza a medias (para la ayuda)
assert.equal(L.ganadorDe(B(['a', 47])).uid, 'a', 'una sola Figura: todo anulado, gana ella');
assert.equal(L.ganadorDe([]), null);

// ---------- partida ----------
const pl = {
  ana: { name: 'Ana', team: 'J', joinedAt: 1 }, beto: { name: 'Beto', team: 'J', joinedAt: 2 },
  carla: { name: 'Carla', team: 'J', joinedAt: 3 }, dani: { name: 'Dani', team: 'J', joinedAt: 4 },
};
let s = L.startGame(pl, {});
assert.equal(s.phase, 'deal'); assert.equal(s.hand, 15); assert.equal(s.limite, 15); assert.equal(s.order, 'ana,beto,carla,dani');
assert.equal(s.cfg.ayuda, true);
no(L.claimDeal(s, 'zoe'), 'solo reparte quien juega');
s = L.claimDeal(s, 'beto'); no(L.claimDeal(s, 'ana'), 'solo reparte uno');

// Reparto con una semilla fija
let seed = 7; const azar = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const { manos, abre } = L.repartir(s, azar);
assert.deepEqual(Object.values(manos).map((m) => m.length), [15, 15, 15, 15]);
assert.equal(new Set(Object.values(manos).flat()).size, 60);
assert.ok(manos[abre].includes(0));
no(L.startPlay(s, 'ana', abre), 'solo quien reparte abre la ronda');
s = L.startPlay(s, 'beto', abre);
assert.equal(s.phase, 'play'); assert.equal(s.turn, abre); assert.equal(s.dealer, null);

// La primera carta es obligatoria
assert.deepEqual(L.jugables(s, manos[abre]), [0]);
const otra = manos[abre].find((n) => n !== 0);
no(L.jugar(s, abre, otra, manos[abre]), 'hay que abrir con el 0');
no(L.jugar(s, L.siguienteDe(s, abre), manos[L.siguienteDe(s, abre)][0], manos[L.siguienteDe(s, abre)]), 'fuera de turno');

// Jugar la ronda entera con la primera carta jugable de cada uno
let bazas = 0;
while (s.phase === 'play') {
  const u = s.turn;
  const resto = L.manoRestante(manos[u], s, u);
  const ok = L.jugables(s, resto);
  // Seguir palo: si tiene cartas de un palo de la baza, solo valen esas
  const palos = new Set(L.bazaDe(s.trick).map((c) => L.paloDe(c.n)));
  if (L.bazaDe(s.trick).length && resto.some((n) => palos.has(L.paloDe(n)))) {
    assert.ok(ok.every((n) => palos.has(L.paloDe(n))), 'hay que seguir un palo de la baza');
    const mala = resto.find((n) => !palos.has(L.paloDe(n)));
    if (mala !== undefined) no(L.jugar(s, u, mala, manos[u]), 'no se puede renunciar');
  }
  no(L.jugar(s, u, 99, manos[u]), 'carta que no tiene');
  const antes = s.trickN;
  s = L.jugar(s, u, ok[0], manos[u]);
  assert.ok(s);
  if (s.trickN !== antes) {
    bazas++;
    assert.equal(s.last.num, bazas);
    if (s.phase === 'play') assert.equal(s.turn, s.last.winner, 'el ganador abre la siguiente');
  }
}
assert.equal(bazas, 15);
assert.equal(s.phase, 'roundEnd');
assert.equal(Object.values(s.tricks).reduce((a, b) => a + b, 0), 15);
assert.deepEqual(s.score, s.tricks, '1 punto por baza');
for (const u of L.orderOf(s)) assert.equal(L.manoRestante(manos[u], s, u).length, 0);

// Siguiente ronda: se reparte de nuevo, el marcador se mantiene
const r2 = L.nextRound(s, pl);
assert.equal(r2.phase, 'deal'); assert.equal(r2.round, 2); assert.deepEqual(r2.score, s.score);
assert.equal(r2.trick, undefined); assert.equal(r2.usadas, undefined);

// Fin de partida: al llegar al límite; gana quien menos tiene
const casi = { ...s, phase: 'play', score: { ana: 14, beto: 3, carla: 3, dani: 9 }, trickN: 14, hand: 15,
  trick: 'ana:74,beto:73,carla:72', turn: 'dani', usadas: {}, tricks: { ana: 0, beto: 0, carla: 0, dani: 0 } };
const fin = L.jugar(casi, 'dani', 71, [71]);
assert.equal(fin.last.winner, 'ana', 'el 74 es la Figura: todo anulado, gana el más alto');
assert.equal(fin.score.ana, 15);
// Beto y Carla empatan en cabeza con 3: ronda de desempate (la juegan todos)
assert.equal(fin.phase, 'roundEnd'); assert.equal(fin.desempate, 'beto,carla'); assert.deepEqual(L.winnersOf(fin), []);
let de = L.nextRound(fin, pl);
assert.equal(de.phase, 'deal'); assert.equal(de.desempate, 'beto,carla'); assert.equal(de.order, 'ana,beto,carla,dani');
// Última baza del desempate: Carla se la lleva
const finDe = (tricks) => L.jugar({ ...de, phase: 'play', trickN: 14, hand: 15, trick: 'ana:1,beto:2,carla:9', turn: 'dani', usadas: {}, tricks }, 'dani', 50, [50]);
let g2 = finDe({ ana: 5, beto: 4, carla: 5, dani: 0 });
assert.equal(g2.last.winner, 'carla');
assert.equal(g2.phase, 'gameEnd'); assert.deepEqual(L.winnersOf(g2), ['beto']); assert.deepEqual(g2.score, { ana: 20, beto: 7, carla: 9, dani: 9 });
// Puede ganar alguien que no estaba empatado: Dani se queda en 9 y Beto y Carla pasan de él
g2 = finDe({ ana: 0, beto: 8, carla: 6, dani: 0 });
assert.deepEqual(g2.score, { ana: 15, beto: 11, carla: 10, dani: 9 });
assert.equal(g2.phase, 'gameEnd'); assert.deepEqual(L.winnersOf(g2), ['dani'], 'gana quien menos tenga, aunque no estuviera empatado');
// Si vuelve a haber empate en cabeza (sea entre quien sea), otra ronda
g2 = finDe({ ana: 1, beto: 6, carla: 7, dani: 0 });
assert.equal(g2.phase, 'roundEnd'); assert.equal(g2.desempate, 'beto,dani');
// Si un empatado se va, la ronda se reparte de nuevo y sigue siendo de desempate
const sinBeto = { ana: pl.ana, carla: pl.carla, dani: pl.dani };
const de2 = L.afterPlayerLeft({ ...de, phase: 'play' }, sinBeto, 'beto');
assert.deepEqual(L.desempatados(de2), ['carla']); assert.equal(de2.phase, 'deal');
const g3 = L.jugar({ ...de2, phase: 'play', trickN: 9, hand: 10, trick: 'ana:31,carla:32', turn: 'dani', usadas: {}, tricks: { ana: 3, carla: 9, dani: 0 } }, 'dani', 33, [33]);
assert.equal(g3.phase, 'gameEnd'); assert.deepEqual(L.winnersOf(g3), ['dani']);

// A 3 jugadores
const tres = L.startGame({ ana: pl.ana, beto: pl.beto, carla: pl.carla }, {});
assert.equal(tres.hand, 10); assert.equal(tres.primera, 31);

// Si alguien se va en plena ronda, se reparte de nuevo sin él; con menos de 3, vuelta a la sala
const sinDani = { ana: pl.ana, beto: pl.beto, carla: pl.carla };
const re = L.afterPlayerLeft({ ...casi, round: 3 }, sinDani, 'dani');
assert.equal(re.phase, 'deal'); assert.equal(re.order, 'ana,beto,carla'); assert.equal(re.retry, 1); assert.equal(re.hand, 10);
assert.equal(L.afterPlayerLeft(casi, pl, 'zoe'), null);
assert.equal(L.afterPlayerLeft(re, { ana: pl.ana, beto: pl.beto }, 'carla').phase, 'lobby');

console.log('Seas of Strife: lógica OK');
