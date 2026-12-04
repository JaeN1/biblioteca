// Reglas de Schadenfreude (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/schadenfreude/logica.js';
import assert from 'assert';

const no = (v, msg) => assert.equal(v, undefined, msg);
const B = (...xs) => xs.map(([uid, c]) => ({ uid, c }));

// ---------- cartas ----------
assert.equal(L.mazoPara(4).cartas.length, 50);
assert.equal(L.mazoPara(5).cartas.length, 50);
assert.equal(L.mazoPara(3).cartas.length, 38);
assert.ok(!L.mazoPara(3).cartas.some((c) => ['-2', '-1', '9'].includes(c.slice(1))), 'a 3 sin -2, -1 ni 9');
assert.deepEqual([3, 4, 5].map((n) => L.mazoPara(n).porJugador), [12, 12, 10]);
assert.equal(L.valorDe('r-3'), -3); assert.equal(L.valorDe('B10'), 10); assert.equal(L.paloDe('B0'), null);
assert.deepEqual(L.ordenar(['B0', 'v1', 'r9', 'r-3', 'a2']), ['r-3', 'r9', 'a2', 'v1', 'B0']);

// ---------- quién se lleva la baza (ejemplos del reglamento) ----------
// Seguir el palo: 4, 7, 9 rojos y 8 verde → gana el 7 (segunda más alta) y se lleva el 7 y el 8 verde
let g = L.ganadorDe(B(['a', 'r4'], ['b', 'r7'], ['c', 'r9'], ['d', 'v8']));
assert.equal(g.uid, 'b'); assert.deepEqual(g.recoge, ['r7', 'v8']);
// Palo único: solo A juega rojo → gana A y se lleva todas
g = L.ganadorDe(B(['a', 'r4'], ['b', 'a5'], ['c', 'n-1'], ['d', 'v3']));
assert.equal(g.uid, 'a'); assert.ok(g.unica); assert.deepEqual(g.recoge, ['r4', 'a5', 'n-1', 'v3']);
// Seguir con un Bufón: el 10 cuenta como palo de salida → el 9 es la segunda más alta
g = L.ganadorDe(B(['a', 'r4'], ['b', 'r7'], ['c', 'r9'], ['d', 'B10']));
assert.equal(g.uid, 'c'); assert.deepEqual(g.recoge, ['r9'], 'el Bufón no se recoge');
// Seguir a un Bufón: el 7 rojo fija el palo
g = L.ganadorDe(B(['a', 'B10'], ['b', 'r7'], ['c', 'r9'], ['d', 'r4']));
assert.equal(g.uid, 'c'); assert.equal(g.palo, 'r');
// El Bufón 0 puede ganar si es la segunda más alta
g = L.ganadorDe(B(['a', 'r2'], ['b', 'B0'], ['c', 'a9']));
assert.equal(g.uid, 'b'); assert.deepEqual(g.recoge, ['B0', 'a9']);
assert.match(L.porQue(L.ganadorDe(B(['a', 'r4'], ['b', 'r7'], ['c', 'r9'], ['d', 'v8']))), /segunda más alta del rojo/);
assert.equal(L.ganadorDe([]), null);

// ---------- duplicados ----------
// Ejemplo: B ya tiene un 7 y gana el 3 verde y el 7 rojo → descarta los dos 7
let p = L.anadirAPila(['a6', 'n9', 'v7'], ['v3', 'r7']);
assert.deepEqual(p.pila, ['a6', 'n9', 'v3']); assert.deepEqual(p.descartadas, ['v7', 'r7']);
// Dos iguales en la misma baza se anulan; tres, queda una
assert.deepEqual(L.anadirAPila([], ['r5', 'a5']).pila, []);
assert.deepEqual(L.anadirAPila([], ['r5', 'a5', 'n5']).pila, ['n5']);
assert.deepEqual(L.anadirAPila(['v5'], ['r5', 'a5']).pila, ['a5'], 'una ya en la pila + dos nuevas → queda una');

// ---------- qué se puede jugar ----------
const sJ = (trick) => ({ trick });
assert.deepEqual(L.jugables(sJ(''), ['r1', 'a2']), ['r1', 'a2'], 'abrir: cualquiera');
assert.deepEqual(L.jugables(sJ('x:r4'), ['r1', 'a2', 'B0']), ['r1', 'B0'], 'seguir el palo o Bufón');
assert.deepEqual(L.jugables(sJ('x:r4'), ['a2', 'v3', 'B10']), ['a2', 'v3', 'B10'], 'sin el palo: cualquiera');
assert.deepEqual(L.jugables(sJ('x:B10'), ['r1', 'a2']), ['r1', 'a2'], 'tras un Bufón: cualquiera');
assert.deepEqual(L.jugables(sJ('x:B10,y:a7'), ['r1', 'a2']), ['a2'], 'la primera carta normal fija el palo');

// ---------- quién abre ----------
assert.equal(L.abreSegun(['a', 'b', 'c'], { a: 5, b: 3, c: 9 }), 'b');
assert.equal(L.abreSegun(['a', 'b', 'c', 'd'], { a: 3, b: 3, c: 9, d: 7 }), 'd', 'empate en lo más bajo: el siguiente');
assert.equal(L.abreSegun(['a', 'b', 'c'], { a: 3, b: 3, c: 3 }), null);

// ---------- ganadores ----------
assert.deepEqual(L.ganadoresDe(['a', 'b', 'c'], { a: 41, b: 38, c: 20 }), ['b']);
assert.deepEqual(L.ganadoresDe(['a', 'b', 'c', 'd'], { a: 45, b: 38, c: 38, d: 30 }), ['d'], 'empate en cabeza: eliminados');
assert.deepEqual(L.ganadoresDe(['a', 'b', 'c'], { a: 45, b: 38, c: 38 }), [], 'puede que no gane nadie');
assert.deepEqual(L.ganadoresDe(['a', 'b', 'c'], { a: 41, b: 40, c: 12 }), ['b'], '40 justo vale');
assert.deepEqual(L.ganadoresDe(['a', 'b', 'c'], { a: 45, b: 50, c: 42 }), ['b'], 'todos pasan: gana el más alto');

// ---------- partida ----------
const pl = {
  ana: { name: 'Ana', team: 'J', joinedAt: 1 }, beto: { name: 'Beto', team: 'J', joinedAt: 2 },
  carla: { name: 'Carla', team: 'J', joinedAt: 3 }, dani: { name: 'Dani', team: 'J', joinedAt: 4 },
};
let s = L.startGame(pl, {});
assert.equal(s.phase, 'deal'); assert.equal(s.hand, 12); assert.equal(s.order, 'ana,beto,carla,dani');
assert.equal(s.cfg.ayuda, true); assert.equal(s.abre, null);
no(L.claimDeal(s, 'zoe'), 'solo reparte quien juega');
s = L.claimDeal(s, 'beto'); no(L.claimDeal(s, 'ana'), 'solo reparte uno');

let seed = 7; const azar = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const { manos, abre } = L.repartir(s, azar);
assert.deepEqual(Object.values(manos).map((m) => m.length), [12, 12, 12, 12]);
assert.equal(new Set(Object.values(manos).flat()).size, 48, 'sobran 2');
no(L.startPlay(s, 'ana', abre), 'solo quien reparte abre la ronda');
s = L.startPlay(s, 'beto', abre);
assert.equal(s.phase, 'play'); assert.equal(s.turn, abre);
no(L.jugar(s, L.siguienteDe(s, abre), manos[L.siguienteDe(s, abre)][0], manos[L.siguienteDe(s, abre)]), 'fuera de turno');

// Jugar una ronda entera con la primera carta jugable; comprobar que las pilas no tienen valores repetidos
// y que la suma de la ronda es la de las pilas
function jugarRonda(s, manos) {
  let bazas = 0;
  while (s.phase === 'play') {
    const u = s.turn;
    const resto = L.manoRestante(manos[u], s, u);
    const ok = L.jugables(s, resto);
    const palo = L.paloSalida(L.bazaDe(s.trick));
    if (palo && resto.some((c) => L.paloDe(c) === palo)) {
      const mala = resto.find((c) => L.paloDe(c) && L.paloDe(c) !== palo);
      if (mala) no(L.jugar(s, u, mala, manos[u]), 'no se puede renunciar');
    }
    no(L.jugar(s, u, 'r99', manos[u]), 'carta que no tiene');
    const antes = s.trickN;
    const prev = s;
    s = L.jugar(s, u, ok[Math.floor(azar() * ok.length)], manos[u]);
    assert.ok(s);
    if (s.trickN !== antes) {
      bazas++;
      if (s.phase === 'play') {
        assert.equal(s.turn, s.last.winner, 'el ganador abre la siguiente');
        for (const v of Object.values(s.pilas)) {
          const vals = L.lista(v).map(L.valorDe);
          assert.equal(new Set(vals).size, vals.length, 'sin valores repetidos en la pila');
        }
      } else {
        for (const x of L.orderOf(prev)) {
          // la puntuación nueva = max(0, anterior + suma de la pila)
          assert.equal(s.score[x], Math.max(0, (prev.score[x] || 0) + s.result.ronda[x]));
        }
      }
    }
  }
  return { s, bazas };
}
let r = jugarRonda(s, manos);
assert.equal(r.bazas, 12);
s = r.s;
assert.ok(['roundEnd', 'gameEnd'].includes(s.phase));
for (const u of L.orderOf(s)) assert.equal(L.manoRestante(manos[u], s, u).length, 0);

// Siguiente ronda: abre el de menos puntos
const r2 = L.nextRound({ ...s, phase: 'roundEnd', score: { ana: 5, beto: 2, carla: 2, dani: 8 } }, pl);
assert.equal(r2.phase, 'deal'); assert.equal(r2.round, 2); assert.equal(r2.abre, 'ana');
assert.equal(r2.pilas, undefined); assert.equal(r2.usadas, undefined);
assert.equal(L.repartir(r2, azar).abre, 'ana');

// Fin de partida: la última baza lleva a Ana de 36 a 43
const casi = { ...s, phase: 'play', score: { ana: 36, beto: 30, carla: 12, dani: 0 }, trickN: 11, hand: 12,
  pilas: { ana: 'r4,a2', dani: 'n-3,v-2' }, trick: 'ana:r1,beto:r6,carla:a8', turn: 'dani', usadas: {} };
const fin = L.jugar(casi, 'dani', 'r9', ['r9']);
assert.equal(fin.last.winner, 'beto', 'el 6 es la segunda más alta');
assert.deepEqual(L.lista(fin.pilas.beto), ['r6', 'a8']);
assert.deepEqual(fin.result.ronda, { ana: 6, beto: 14, carla: 0, dani: -5 });
assert.deepEqual(fin.score, { ana: 42, beto: 44, carla: 12, dani: 0 }, 'Dani no baja de 0');
assert.equal(fin.phase, 'gameEnd'); assert.deepEqual(L.winnersOf(fin), ['carla']);
assert.equal(L.clasificacion(fin)[0].uid, 'carla');
// Sin pasar de 40: otra ronda
const sigue = L.jugar({ ...casi, score: { ana: 10, beto: 10, carla: 12, dani: 0 } }, 'dani', 'r9', ['r9']);
assert.equal(sigue.phase, 'roundEnd');

// A 3 y a 5 jugadores
assert.equal(L.startGame({ ana: pl.ana, beto: pl.beto, carla: pl.carla }, {}).hand, 12);
assert.equal(L.startGame({ ...pl, eva: { name: 'Eva', team: 'J', joinedAt: 5 } }, {}).hand, 10);

// Si alguien se va en plena ronda, se reparte de nuevo sin él; con menos de 3, vuelta a la sala
const sinDani = { ana: pl.ana, beto: pl.beto, carla: pl.carla };
const re = L.afterPlayerLeft({ ...casi, round: 3 }, sinDani, 'dani');
assert.equal(re.phase, 'deal'); assert.equal(re.order, 'ana,beto,carla'); assert.equal(re.retry, 1);
assert.equal(L.afterPlayerLeft(casi, pl, 'zoe'), null);
assert.equal(L.afterPlayerLeft(re, { ana: pl.ana, beto: pl.beto }, 'carla').phase, 'lobby');

// Partidas enteras al azar a 3, 4 y 5: siempre terminan y nadie gana con más de 40
for (let k = 0; k < 150; k++) {
  const n = 3 + (k % 3);
  const jug = Object.fromEntries(Array.from({ length: n }, (_, i) => [`j${i}`, { name: `J${i}`, team: 'J', joinedAt: i }]));
  let st = L.startGame(jug, {});
  for (let ronda = 0; ronda < 60 && st.phase !== 'gameEnd'; ronda++) {
    st = L.claimDeal(st, 'j0');
    const rep = L.repartir(st, azar);
    st = L.startPlay(st, 'j0', rep.abre);
    st = jugarRonda(st, rep.manos).s;
    if (st.phase === 'roundEnd') st = L.nextRound(st, jug);
  }
  assert.equal(st.phase, 'gameEnd', 'la partida termina');
  const total = L.orderOf(st).filter((u) => st.score[u] > L.LIMITE);
  assert.ok(total.length > 0);
  for (const w of L.winnersOf(st)) assert.ok(st.score[w] <= L.LIMITE || total.length === n);
}

console.log('Schadenfreude: lógica OK');
