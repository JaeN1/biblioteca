// Reglas de Regicide (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/regicide/logica.js';
import assert from 'assert';

const no = (v, msg) => assert.equal(v, undefined, msg);
// Generador determinista para las partidas al azar
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const players = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${i}`, { name: `J${i}`, team: 'J', joinedAt: i }]));

// Estado a medida: mano de cada uno, enemigo, taberna, descarte…
function estado(o = {}) {
  const order = o.order || ['a', 'b', 'c'];
  return {
    phase: 'play', gameId: 'g', cfg: {}, order: order.join(','), names: Object.fromEntries(order.map((u) => [u, u.toUpperCase()])),
    solo: order.length === 1, max: L.MESA[order.length][1],
    enemigo: o.enemigo || 'hJ', castillo: o.castillo ?? 'dJ,cJ,sJ', caidos: '', taberna: o.taberna ?? 'c2,c3,c4,c5,c6,c7,c8,c9',
    descarte: o.descarte ?? '', manos: o.manos || { a: 'h5', b: 'd3', c: 's2' }, mesa: o.mesa ?? '', danio: o.danio ?? 0,
    bufon: !!o.bufon, turn: o.turn || order[0], paso: o.paso || 'atacar', pases: o.pases ?? 0, comodines: o.comodines ?? 0, log: '', result: null,
  };
}
const total = (s) => L.lista(s.taberna).length + L.lista(s.descarte).length + L.lista(s.castillo).length + (s.enemigo ? 1 : 0)
  + Object.values(s.manos).reduce((t, m) => t + L.lista(m).length, 0) + L.mesaDe(s).reduce((t, j) => t + j.cartas.length, 0);

// ---------- cartas ----------
assert.equal(L.valorDe('h1'), 1); assert.equal(L.valorDe('X1'), 0); assert.equal(L.valorDe('sJ'), 10); assert.equal(L.valorDe('dQ'), 15); assert.equal(L.valorDe('cK'), 20);
assert.equal(L.nombreCarta('d1'), 'Mascota de Diamantes'); assert.equal(L.nombreCarta('sQ'), 'Reina de Picas');

// ---------- preparación ----------
for (const n of [1, 2, 3, 4]) {
  const s = L.startGame(players(n), {}, rng(n));
  const [bufones, max] = L.MESA[n];
  assert.equal(s.max, max);
  for (const u of L.orderOf(s)) assert.equal(L.manoDe(s, u).length, max);
  const todas = [s.taberna, ...Object.values(s.manos)].flatMap(L.lista);
  assert.equal(todas.length, 40 + bufones); assert.equal(new Set(todas).size, todas.length);
  assert.equal(todas.filter(L.esBufon).length, bufones);
  // Castillo: 4 Jotas, 4 Reinas, 4 Reyes
  const c = [s.enemigo, ...L.lista(s.castillo)].map(L.rangoDe).join('');
  assert.equal(c, 'JJJJQQQQKKKK');
  assert.equal(total(s), 52 + bufones);
  assert.equal(s.solo, n === 1);
}
assert.equal(L.startGame(players(5), {}).phase, 'lobby');

// ---------- jugadas válidas ----------
assert.ok(L.esJugadaValida(['h7']));
assert.ok(L.esJugadaValida(['X1']));
assert.ok(L.esJugadaValida(['c1', 'd8']), 'Mascota + carta');
assert.ok(L.esJugadaValida(['c1', 'dK']), 'Mascota + figura en la mano');
assert.ok(L.esJugadaValida(['c1', 'd1']), 'dos Mascotas');
assert.ok(!L.esJugadaValida(['c1', 'X1']), 'Mascota + Bufón no');
assert.ok(!L.esJugadaValida(['c1', 'd1', 'h1']), 'tres Mascotas no');
assert.ok(!L.esJugadaValida(['c1', 'd3', 'h3']), 'Mascota en un combo no');
assert.ok(L.esJugadaValida(['d5', 's5']) && L.esJugadaValida(['d3', 's3', 'c3']) && L.esJugadaValida(['d2', 's2', 'c2', 'h2']));
assert.ok(!L.esJugadaValida(['d6', 's6']), 'combo de más de 10');
assert.ok(!L.esJugadaValida(['d4', 's4', 'c4']), 'trío de 4 suma 12');
assert.ok(!L.esJugadaValida(['dJ', 'sJ']), 'figuras en combo no');
assert.ok(!L.esJugadaValida(['d4', 's5']));

// ---------- poderes (ejemplos del reglamento) ----------
// 8♦ + Mascota ♣ contra J♥: ataque 9, se roban 9 y 18 de daño
let s = estado({ manos: { a: 'd8,c1', b: '', c: '' }, taberna: 'h2,h3,h4,h5,h6,h7,h8,h9,h10,s2' });
let p = L.previsualizar(s, ['d8', 'c1']);
assert.equal(p.valor, 9); assert.equal(p.danio, 18); assert.ok(p.derrota === false && p.recibe === 10);
let t = L.atacar(s, 'a', ['d8', 'c1'], rng(1));
assert.equal(t.danio, 18);
assert.deepEqual([t.manos.a, t.manos.b, t.manos.c].map((m) => L.lista(m).length), [3, 3, 3], 'roban 9 por turnos');
assert.equal(L.lista(t.taberna).length, 1);
assert.equal(t.paso, 'defender'); assert.equal(L.ataqueEfectivo(t), 10);
// Robar se salta a quien tiene la mano llena (a 3, máximo 6)
s = estado({ manos: { a: 'd4', b: 'h2,h3,h4,h5,h6,h7', c: '' }, taberna: 'c2,c3,c4,c5,c6,c7' });
t = L.atacar(s, 'a', ['d4']);
assert.equal(L.lista(t.manos.b).length, 6); assert.equal(L.lista(t.manos.a).length, 2); assert.equal(L.lista(t.manos.c).length, 2);
// Sin cartas en la taberna no pasa nada
s = estado({ manos: { a: 'd4,h10', b: '', c: '' }, taberna: '', enemigo: 'cJ' });
t = L.atacar(s, 'a', ['d4']); assert.equal(t.paso, 'defender');

// Tríos: 3♦ 3♠ 3♣ → roban 9, escudo 9, daño 18
s = estado({ enemigo: 'hQ', manos: { a: 'd3,s3,c3,h9', b: '', c: '' }, taberna: 'c2,c4,c5,c6,c7,c8,c9,c10,d2,d5' });
t = L.atacar(s, 'a', ['d3', 's3', 'c3']);
assert.equal(t.danio, 18); assert.equal(L.escudoDe(t), 9); assert.equal(L.ataqueEfectivo(t), 6);
// Corazones: cura N cartas del descarte debajo de la taberna
s = estado({ manos: { a: 'h5', b: '', c: '' }, enemigo: 'sJ', descarte: 'c2,c3,c4,c5,c6,c7,c8', taberna: 'd9' });
t = L.atacar(s, 'a', ['h5'], rng(3));
assert.equal(L.lista(t.taberna).length, 6); assert.equal(L.lista(t.taberna)[0], 'd9', 'debajo de la taberna'); assert.equal(L.lista(t.descarte).length, 2);
// Corazones antes que Diamantes: con el descarte curado se puede robar
s = estado({ manos: { a: 'h2,d2', b: '', c: '' }, enemigo: 'sJ', descarte: 'c2,c3', taberna: '' });
t = L.atacar(s, 'a', ['h2', 'd2'], rng(2));
assert.equal(L.lista(t.manos.a).length + L.lista(t.manos.b).length + L.lista(t.manos.c).length, 2, 'cura 2 y roba esas 2');

// ---------- inmunidad y Bufón ----------
s = estado({ enemigo: 'dJ', manos: { a: 'd7', b: '', c: '' } });
t = L.atacar(s, 'a', ['d7']);
assert.equal(t.danio, 7); assert.equal(L.lista(t.taberna).length, 8, 'J♦ inmune a robar');
s = estado({ enemigo: 'cJ', manos: { a: 'c7', b: '', c: '' } });
assert.equal(L.atacar(s, 'a', ['c7']).danio, 7, 'J♣ inmune al doble');
s = estado({ enemigo: 'sJ', manos: { a: 's7,h10', b: '', c: '' } });
t = L.atacar(s, 'a', ['s7']);
assert.equal(L.ataqueEfectivo(t), 10, 'Picas contra J♠ no protegen');
// Bufón: las Picas jugadas antes empiezan a proteger
t = { ...t, paso: 'atacar', manos: { ...t.manos, b: 'X1' }, turn: 'b' };
let u = L.atacar(t, 'b', ['X1']);
assert.equal(u.paso, 'elegir'); assert.ok(u.bufon); assert.equal(L.ataqueEfectivo(u), 3); assert.equal(u.danio, 7, 'el Bufón no hace daño');
no(L.atacar(u, 'b', ['s2']), 'tras el Bufón hay que elegir');
no(L.elegirSiguiente(u, 'a', 'c'), 'elige quien jugó el Bufón');
u = L.elegirSiguiente(u, 'b', 'a');
assert.equal(u.turn, 'a'); assert.equal(u.paso, 'atacar');
// …pero los Tréboles de antes no cuentan doble
s = estado({ enemigo: 'cJ', manos: { a: 'c6,h10', b: 'X1', c: 'c5,s9' } });
t = L.atacar(s, 'a', ['c6']); t = { ...t, paso: 'atacar', turn: 'b' };
t = L.elegirSiguiente(L.atacar(t, 'b', ['X1']), 'b', 'c');
assert.equal(t.danio, 6);
t = L.atacar(t, 'c', ['c5']); assert.equal(t.danio, 16, 'ahora sí doble');
no(L.atacar(estado({ manos: { a: 'X1,h2', b: '', c: '' } }), 'a', ['X1', 'h2']), 'el Bufón siempre solo');

// ---------- derrotar ----------
// Daño exacto: la Jota va encima de la taberna
s = estado({ enemigo: 'hJ', danio: 14, manos: { a: 'c3,s2', b: '', c: '' }, mesa: 'b:d7,c:s7', taberna: 'd9' });
t = L.atacar(s, 'a', ['c3']);
assert.equal(t.enemigo, 'dJ'); assert.equal(L.lista(t.taberna)[0], 'hJ'); assert.equal(t.turn, 'a'); assert.equal(t.paso, 'atacar');
assert.deepEqual(L.lista(t.descarte).sort(), ['c3', 'd7', 's7']); assert.equal(t.danio, 0); assert.equal(t.mesa, '');
// De más: al descarte
s = estado({ enemigo: 'hJ', danio: 14, manos: { a: 'c4', b: '', c: '' }, taberna: 'd9' });
t = L.atacar(s, 'a', ['c4']);
assert.ok(L.lista(t.descarte).includes('hJ')); assert.equal(L.lista(t.taberna)[0], 'd9');
// Figura en la mano vale 10/15/20
s = estado({ enemigo: 'hQ', manos: { a: 'sJ', b: '', c: '' } });
assert.equal(L.atacar(s, 'a', ['sJ']).danio, 10);
// Victoria al derrotar al último Rey
s = estado({ enemigo: 'hK', castillo: '', danio: 39, manos: { a: 'c5', b: '', c: '' } });
t = L.atacar(s, 'a', ['c5']);
assert.equal(t.phase, 'gameEnd'); assert.ok(t.result.gana); assert.equal(t.result.medalla, null);

// ---------- defenderse ----------
s = estado({ enemigo: 'hJ', manos: { a: 'c2,s10,d1,h9', b: '', c: '' } });
t = L.atacar(s, 'a', ['c2']);
assert.equal(t.paso, 'defender');
no(L.defender(t, 'a', ['h9']), 'no llega');
no(L.defender(t, 'a', ['s10', 'h9', 'd1']), 'sobran cartas');
assert.ok(L.defensaValida(['h9', 's10'], 10), 'el 9 primero y luego el 10');
assert.ok(L.defensaValida(['d1', 's10'], 10), 'el 1 primero y luego el 10');
const d = L.defender(t, 'a', ['s10']);
assert.equal(d.turn, 'b'); assert.equal(d.paso, 'atacar'); assert.ok(L.lista(d.descarte).includes('s10'));
// No poder cubrir el daño = derrota
s = estado({ enemigo: 'hJ', manos: { a: 'c2,s3', b: 'h4', c: '' } });
t = L.atacar(s, 'a', ['c2']);
assert.equal(t.phase, 'gameEnd'); assert.equal(t.result.motivo, 'defensa');
// Escudo total: sin daño, turno del siguiente
s = estado({ enemigo: 'hJ', manos: { a: 's10', b: 'h4', c: 'h5' } });
t = L.atacar(s, 'a', ['s10']);
assert.equal(t.turn, 'b'); assert.equal(t.paso, 'atacar');

// ---------- pasar ----------
s = estado({ manos: { a: 'h9,s10', b: 'h10', c: 'c10' } });
t = L.pasar(s, 'a'); assert.equal(t.paso, 'defender'); assert.equal(t.pases, 1);
t = L.defender(t, 'a', ['s10']);
t = L.pasar(t, 'b'); t = L.defender(t, 'b', ['h10']);
assert.equal(t.turn, 'c'); assert.equal(t.pases, 2);
no(L.pasar(t, 'c'), 'los otros dos han pasado');
t = L.atacar(t, 'c', ['c10']);
assert.equal(t.pases, 0);
no(L.pasar(estado({ order: ['a'], manos: { a: 'h5' } }), 'a'), 'en solitario no se pasa');
// Sin cartas y sin poder pasar = derrota
t = L.pasar(estado({ manos: { a: 's10', b: 'h5', c: '' }, turn: 'b' }), 'b');
assert.equal(t.phase, 'gameEnd', 'pasar con 5 contra 10'); assert.equal(t.result.motivo, 'defensa');
s = estado({ manos: { a: 's10', b: '', c: 'h2' }, enemigo: 'hJ', pases: 2, turn: 'a', paso: 'defender' });
t = L.defender(s, 'a', ['s10']);
assert.equal(t.phase, 'gameEnd', 'b sin cartas y sin poder pasar'); assert.equal(t.result.motivo, 'sinJugada');

// ---------- solitario ----------
s = estado({ order: ['a'], manos: { a: 'h2' }, taberna: 'c2,c3,c4,c5,c6,c7,c8,c9,c10,d2', enemigo: 'sJ' });
t = L.atacar(s, 'a', ['h2'], rng(1));
assert.equal(t.paso, 'defender', 'mano 0 < 10 pero quedan Bufones');
t = L.usarComodin(t, 'a');
assert.equal(t.comodines, 1); assert.equal(L.manoDe(t, 'a').length, 8); assert.equal(t.paso, 'defender');
no(L.usarComodin({ ...t, comodines: 2 }, 'a'));
s = estado({ order: ['a'], manos: { a: 'h2' }, taberna: '', enemigo: 'sJ', comodines: 1 });
t = L.usarComodin(L.atacar(s, 'a', ['h2']), 'a');
assert.equal(t.phase, 'gameEnd', 'mano nueva vacía y sin más Bufones');
s = estado({ order: ['a'], enemigo: 'hK', castillo: '', danio: 39, manos: { a: 'c5' }, comodines: 1 });
assert.equal(L.atacar(s, 'a', ['c5']).result.medalla, 'plata');

// ---------- salir ----------
s = L.startGame(players(3), {}, rng(9));
t = L.afterPlayerLeft(s, players(3), 'u1');
assert.equal(L.orderOf(t).length, 2); assert.equal(t.max, 7);
assert.equal(L.afterPlayerLeft(s, players(3), 'zz'), null);

// ---------- partidas al azar ----------
const sinUndefined = (o, ruta = 's') => {
  for (const [k, v] of Object.entries(o)) {
    assert.notStrictEqual(v, undefined, `${ruta}.${k} undefined`);
    if (v && typeof v === 'object') sinUndefined(v, `${ruta}.${k}`);
  }
};
function jugadasPosibles(mano) {
  const out = mano.map((c) => [c]);
  for (let i = 0; i < mano.length; i++) for (let j = i + 1; j < mano.length; j++) {
    if (L.esJugadaValida([mano[i], mano[j]])) out.push([mano[i], mano[j]]);
    for (let k = j + 1; k < mano.length; k++) if (L.esJugadaValida([mano[i], mano[j], mano[k]])) out.push([mano[i], mano[j], mano[k]]);
  }
  return out;
}
const stats = { gana: 0, pierde: 0, caidos: 0 };
for (let n = 1; n <= 4; n++) {
  for (let g = 0; g < 150; g++) {
    const az = rng(1000 * n + g);
    let st = L.startGame(players(n), {}, az);
    const bufones = L.MESA[n][0];
    for (let paso = 0; paso < 2000 && st.phase === 'play'; paso++) {
      const u = st.turn;
      const mano = L.manoDe(st, u);
      let nuevo;
      if (st.paso === 'elegir') nuevo = L.elegirSiguiente(st, u, L.orderOf(st)[Math.floor(az() * n)]);
      else if (st.paso === 'defender') {
        const dmg = L.ataqueEfectivo(st);
        if (L.sumaMano(mano) < dmg) nuevo = L.usarComodin(st, u);
        else {
          // Descartar de menor a mayor hasta llegar
          const sel = []; let sum = 0;
          for (const c of [...mano].sort((x, y) => L.valorDe(x) - L.valorDe(y))) { if (sum >= dmg) break; sel.push(c); sum += L.valorDe(c); }
          nuevo = L.defender(st, u, sel);
        }
      } else if (!mano.length) nuevo = L.puedePasar(st) ? L.pasar(st, u) : L.usarComodin(st, u);
      else if (L.puedePasar(st) && az() < 0.1) nuevo = L.pasar(st, u);
      else {
        const ops = jugadasPosibles(mano);
        // Preferir lo que más daño hace (para llegar más lejos)
        ops.sort((x, y) => L.previsualizar(st, y).danio - L.previsualizar(st, x).danio);
        nuevo = L.atacar(st, u, ops[az() < 0.6 ? 0 : Math.floor(az() * ops.length)], az);
      }
      assert.ok(nuevo, `acción imposible n=${n} g=${g} paso=${st.paso}`);
      st = nuevo;
      sinUndefined(st);
      assert.equal(total(st), 52 + bufones, `se pierden cartas n=${n} g=${g}`);
      for (const v of L.orderOf(st)) assert.ok(L.manoDe(st, v).length <= st.max, 'mano por encima del máximo');
    }
    assert.equal(st.phase, 'gameEnd', `partida sin acabar n=${n} g=${g}`);
    stats[st.result.gana ? 'gana' : 'pierde']++;
    stats.caidos += L.totalCaidos(st);
  }
}
console.log(`Regicide: 600 partidas al azar (${stats.gana} victorias, media ${(stats.caidos / 600).toFixed(1)} enemigos)`);
console.log('Regicide: lógica OK');
