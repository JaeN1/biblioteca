// Reglas de Skull King (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/skull-king/logica.js';
import assert from 'assert';

const no = (v, msg) => assert.equal(v, undefined, msg);
const B = (...xs) => xs.map(([uid, c]) => ({ uid, c }));
const gana = (...xs) => L.ganadorDe(B(...xs));

// ---------- mazo y repartos ----------
assert.equal(L.mazoPara({}).length, 70);
assert.equal(L.mazoPara({ botin: true, kraken: true, ballena: true }).length, 74);
assert.equal(new Set(L.mazoPara({ botin: true, kraken: true, ballena: true })).size, 74);
assert.deepEqual([1, 5, 10].map((r) => L.cartasRonda({}, 6, r)), [1, 5, 10]);
assert.equal(L.cartasRonda({}, 7, 10), 10, 'a 7 caben 10 (70 cartas)');
assert.deepEqual([8, 9, 10].map((r) => L.cartasRonda({}, 8, r)), [8, 8, 8], 'a 8 se repite el 8 en las últimas rondas');
assert.equal(L.cartasRonda({ botin: true, kraken: true, ballena: true }, 8, 10), 9, '74 cartas a 8 → 9');
assert.deepEqual(L.rondasDe({ reparto: 'huracan' }), [9, 9, 7, 7, 5, 5, 3, 3, 1, 1]);
assert.equal(L.rondasDe({ reparto: 'pelea' }).length, 5);
assert.deepEqual(L.ordenar(['K', 'n3', 'H1', 'v14', 'a2', 'P2', 'S1']), ['v14', 'a2', 'n3', 'K', 'S1', 'P2', 'H1']);

// ---------- palo de salida ----------
assert.equal(L.paloSalida(B(['a', 'v7'], ['b', 'P1'])), 'v');
assert.equal(L.paloSalida(B(['a', 'H1'], ['b', 'l3'])), 'l', 'tras una huida marca el palo el siguiente');
assert.equal(L.paloSalida(B(['a', 'Th'], ['b', 'B1'], ['c', 'a5'])), 'a');
assert.equal(L.paloSalida(B(['a', 'H1'], ['b', 'P2'], ['c', 'a5'])), null, 'si sale un personaje no hay palo');
assert.equal(L.paloSalida(B(['a', 'X'], ['b', 'a5'])), null);

// ---------- quién se lleva la baza (ejemplos del reglamento) ----------
assert.equal(gana(['marina', 'v7'], ['kiara', 'v12'], ['koldo', 'v8']).uid, 'kiara');
assert.equal(gana(['marina', 'a12'], ['sergio', 'a5'], ['koldo', 'l14']).uid, 'marina', 'otro palo no gana');
assert.equal(gana(['marina', 'a12'], ['koldo', 'a5'], ['sergio', 'n2']).uid, 'sergio', 'el negro es triunfo');
assert.equal(gana(['a', 'P1'], ['b', 'P2'], ['c', 'n14']).uid, 'a', 'varios piratas: el primero');
assert.equal(gana(['a', 'S1'], ['b', 'P2']).uid, 'b', 'pirata gana a sirena');
assert.equal(gana(['a', 'S1'], ['b', 'n14'], ['c', 'S2']).uid, 'a', 'dos sirenas: la primera');
assert.equal(gana(['a', 'P1'], ['b', 'K'], ['c', 'Tp']).uid, 'b', 'el Rey gana a piratas y a la Tigresa pirata');
assert.equal(gana(['a', 'K'], ['b', 'P1'], ['c', 'S2']).uid, 'c', 'pirata + Rey + sirena: siempre la sirena');
assert.equal(gana(['a', 'H1'], ['b', 'Th'], ['c', 'B1']).uid, 'a', 'todo huidas: la primera');
assert.equal(gana(['a', 'H1'], ['b', 'v2'], ['c', 'v9']).uid, 'c');
assert.equal(gana(['a', 'Th'], ['b', 'H2'], ['c', 'v1']).uid, 'c');

// Bonificaciones (ejemplo del reglamento: Sergio 14 amarillo, Marina pirata, Kiara Rey, Óscar sirena)
let baza = B(['sergio', 'a14'], ['marina', 'P1'], ['kiara', 'K'], ['oscar', 'S1']);
let g = L.ganadorDe(baza);
assert.equal(g.uid, 'oscar'); assert.equal(L.bonusDe(baza, g).puntos, 50);
baza = B(['a', 'K'], ['b', 'P1'], ['c', 'Tp'], ['d', 'n14']);
assert.equal(L.bonusDe(baza, L.ganadorDe(baza)).puntos, 30 + 30 + 20);
baza = B(['a', 'S1'], ['b', 'P3'], ['c', 'S2']);
assert.equal(L.bonusDe(baza, L.ganadorDe(baza)).puntos, 40, '20 por cada sirena capturada por un pirata');
baza = B(['a', 'S1'], ['b', 'v14']);
assert.equal(L.bonusDe(baza, L.ganadorDe(baza)).puntos, 10, 'sirena sin rey: solo el 14');

// Kraken: nadie gana; abre quien la habría ganado
g = gana(['a', 'v3'], ['b', 'X'], ['c', 'v9']);
assert.equal(g.uid, null); assert.equal(g.abre, 'c'); assert.ok(g.destruida);
// Ballena (ejemplo del reglamento): gana el 14 amarillo de Koldo
g = gana(['marina', 'n2'], ['sergio', 'P1'], ['koldo', 'a14'], ['irene', 'K'], ['oscar', 'W']);
assert.equal(g.uid, 'koldo');
assert.equal(L.bonusDe(B(['koldo', 'a14'], ['sergio', 'P1']), g).puntos, 10, 'con la ballena solo cuentan los 14');
assert.equal(gana(['a', 'v9'], ['b', 'W'], ['c', 'a9']).uid, 'a', 'empate: la primera');
g = gana(['a', 'P1'], ['b', 'W'], ['c', 'S1']);
assert.equal(g.uid, null); assert.equal(g.abre, 'b', 'solo especiales: abre quien jugó la ballena');
// Las dos bestias: gana la que se juega después
assert.equal(gana(['a', 'X'], ['b', 'v4'], ['c', 'W']).uid, 'b', 'ballena después del kraken');
assert.equal(gana(['a', 'W'], ['b', 'v4'], ['c', 'X']).uid, null, 'kraken después de la ballena');

// Botín
baza = B(['a', 'B1'], ['b', 'v4'], ['c', 'v9']);
assert.deepEqual(L.alianzasDe(baza, L.ganadorDe(baza)), [['a', 'c']]);
baza = B(['a', 'B1'], ['b', 'H1'], ['c', 'H2']);
assert.deepEqual(L.alianzasDe(baza, L.ganadorDe(baza)), [], 'botín propio: sin alianza');

// ---------- qué se puede jugar ----------
const sv = { trick: 'x:v5' };
assert.deepEqual(L.jugables(sv, ['v2', 'n9', 'P1', 'a3']), ['v2', 'P1'], 'hay que seguir el palo (especiales siempre)');
assert.deepEqual(L.jugables(sv, ['n9', 'a3', 'H1']), ['n9', 'a3', 'H1'], 'sin el palo, cualquiera');
assert.deepEqual(L.jugables({ trick: 'x:P1' }, ['v2', 'n9']), ['v2', 'n9'], 'salida de personaje: sin palo');
assert.deepEqual(L.jugables({ trick: 'x:H1' }, ['v2', 'n9']), ['v2', 'n9']);

// ---------- puntuación ----------
const pr = (o) => { const r = L.puntosRonda(o); return r.base + r.bonus + r.extra; };
assert.equal(pr({ puntuacion: 'calavera', puja: 3, bazas: 3, cartasRonda: 5 }), 60);
assert.equal(pr({ puntuacion: 'calavera', puja: 2, bazas: 4, cartasRonda: 5, bonus: 30 }), -20, 'fallar: sin bonus');
assert.equal(pr({ puntuacion: 'calavera', puja: 0, bazas: 0, cartasRonda: 7 }), 70);
assert.equal(pr({ puntuacion: 'calavera', puja: 0, bazas: 2, cartasRonda: 9 }), -90);
assert.equal(pr({ puntuacion: 'calavera', puja: 2, bazas: 2, cartasRonda: 5, bonus: 40, roatan: 20 }), 100);
assert.equal(pr({ puntuacion: 'calavera', puja: 2, bazas: 1, cartasRonda: 5, roatan: 20 }), -30);
assert.equal(pr({ puntuacion: 'bribon', puja: 1, bazas: 1, cartasRonda: 4 }), 40);
assert.equal(pr({ puntuacion: 'bribon', puja: 0, bazas: 1, cartasRonda: 4 }), 20, 'por los pelos');
assert.equal(pr({ puntuacion: 'bribon', puja: 4, bazas: 2, cartasRonda: 4 }), 0, 'fallo total');
assert.equal(pr({ puntuacion: 'bribon', puja: 1, bazas: 2, cartasRonda: 4, bonus: 30 }), 35, 'mitad del bonus');
assert.equal(pr({ puntuacion: 'canon', puja: 3, bazas: 3, cartasRonda: 6, canon: true }), 90);
assert.equal(pr({ puntuacion: 'canon', puja: 3, bazas: 2, cartasRonda: 6, canon: true }), 0);
assert.equal(pr({ puntuacion: 'canon', puja: 3, bazas: 2, cartasRonda: 6 }), 30, 'metralla');

// ---------- partida ----------
const pl = {
  ana: { name: 'Ana', team: 'J', joinedAt: 1 }, beto: { name: 'Beto', team: 'J', joinedAt: 2 },
  carla: { name: 'Carla', team: 'J', joinedAt: 3 }, dani: { name: 'Dani', team: 'J', joinedAt: 4 },
};
let seed = 11; const azar = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let s = L.startGame(pl, { habilidades: true, botin: true, kraken: true, ballena: true });
assert.equal(s.phase, 'deal'); assert.equal(s.hand, 1); assert.equal(s.abre, 'ana'); assert.equal(s.rondas, 10);
s = L.claimDeal(s, 'carla'); no(L.claimDeal(s, 'ana'));
let { manos, resto } = L.repartir(s, azar);
assert.equal(resto.length, 74 - 4);
s = L.startBid(s, 'carla');
assert.equal(s.phase, 'bid');
no(L.pujar(s, 'ana', 2), 'no se puede apostar más que cartas');
s = L.pujar(s, 'ana', 1); s = L.pujar(s, 'ana', 0); // se puede cambiar
s = L.pujar(s, 'beto', 1); s = L.pujar(s, 'carla', 0);
assert.equal(s.phase, 'bid');
s = L.pujar(s, 'dani', 0);
assert.equal(s.phase, 'play'); assert.equal(s.turn, 'ana');
no(L.pujar(s, 'ana', 1), 'ya no se cambia');

// Simulación de partidas completas con cartas al azar (sin habilidades interactivas)
function simular(n, cfg, semilla) {
  seed = semilla;
  const players = Object.fromEntries(Array.from({ length: n }, (_, i) => [`j${i}`, { name: `J${i}`, team: 'J', joinedAt: i }]));
  let st = L.startGame(players, cfg);
  let rondas = 0;
  while (st.phase !== 'gameEnd') {
    st = L.claimDeal(st, 'j0');
    const r = L.repartir(st, azar);
    const total = Object.values(r.manos).flat();
    assert.equal(new Set(total).size, total.length, 'sin cartas repetidas');
    st = L.startBid(st, 'j0');
    for (const u of L.orderOf(st)) st = L.pujar(st, u, Math.floor(azar() * (st.hand + 1)));
    if (st.phase === 'canon') for (const u of L.orderOf(st)) st = L.elegirCanon(st, u, azar() < 0.5 ? 'm' : 'c');
    assert.equal(st.phase, 'play');
    let jugadas = 0;
    while (st.phase === 'play') {
      if (st.hab) {
        const { uid, p } = st.hab;
        const d = { P1: L.orderOf(st)[0], P2: 0, P3: 10, P4: undefined, P5: 0 }[p];
        st = L.resolverHab(st, uid, d);
        assert.ok(st, `habilidad ${p}`);
        continue;
      }
      const u = st.turn;
      const ok = L.jugables(st, L.manoRestante(r.manos[u], st, u));
      let c = ok[Math.floor(azar() * ok.length)];
      if (c === 'T') c = azar() < 0.5 ? 'Tp' : 'Th';
      const nx = L.jugar(st, u, c, r.manos[u]);
      assert.ok(nx, `jugar ${c}`);
      st = nx; jugadas++;
    }
    assert.equal(jugadas, n * st.result.hand);
    const ganadas = Object.values(st.result.res).reduce((t, x) => t + x.bazas, 0);
    assert.ok(ganadas <= st.result.hand);
    rondas++;
    if (st.phase === 'roundEnd') st = L.nextRound(st, players);
  }
  assert.equal(rondas, L.rondasDe(st.cfg).length);
  assert.ok(L.winnersOf(st).length >= 1);
  return st;
}
for (let k = 0; k < 40; k++) {
  const n = 3 + (k % 6);
  const cfg = {
    puntuacion: ['calavera', 'bribon', 'canon'][k % 3],
    reparto: Object.keys(L.REPARTOS)[k % 7],
    kraken: k % 2 === 0, ballena: k % 3 === 0, botin: k % 4 < 2, habilidades: k % 5 !== 0,
  };
  simular(n, cfg, 1000 + k);
}

// Habilidades: Harry cambia la apuesta tras la última baza; Rosie elige quién abre
s = { ...L.startGame(pl, { habilidades: true }), hand: 2 };
s = L.startBid(L.claimDeal(s, 'ana'), 'ana');
for (const u of ['ana', 'beto', 'carla', 'dani']) s = L.pujar(s, u, 1);
const m = { ana: ['P5', 'v2'], beto: ['v3', 'v4'], carla: ['a3', 'a4'], dani: ['l3', 'P1'] };
s = L.jugar(s, 'ana', 'v2', m.ana); s = L.jugar(s, 'beto', 'v3', m.beto); s = L.jugar(s, 'carla', 'a3', m.carla);
s = L.jugar(s, 'dani', 'P1', m.dani);
assert.deepEqual(s.hab, { uid: 'dani', p: 'P1', sig: 'dani', fin: false });
no(L.jugar(s, 'dani', 'l3', m.dani), 'hay que resolver antes la habilidad');
s = L.resolverHab(s, 'dani', 'ana');
assert.equal(s.turn, 'ana');
s = L.jugar(s, 'ana', 'P5', m.ana); s = L.jugar(s, 'beto', 'v4', m.beto); s = L.jugar(s, 'carla', 'a4', m.carla);
s = L.jugar(s, 'dani', 'l3', m.dani);
assert.equal(s.hab.p, 'P5'); assert.ok(s.hab.fin, 'Harry sí funciona tras la última baza');
no(L.resolverHab(s, 'ana', 2));
s = L.resolverHab(s, 'ana', 0);
assert.equal(s.phase, 'roundEnd');
assert.equal(s.result.res.ana.total, 20); assert.equal(s.result.res.dani.total, 20); assert.equal(s.result.res.beto.total, -10);

// Bendt: mano nueva
const sb = { usadas: { a: 'v1' } };
assert.deepEqual(L.manoTrasBendt(['v1', 'v2', 'K'], sb, 'a', ['n3', 'S1'], ['v2', 'n3']), ['v1', 'K', 'S1']);
assert.equal(L.manoTrasBendt(['v1', 'v2', 'K'], sb, 'a', ['n3'], ['v1', 'n3']), null, 'no se descarta una ya jugada');

// Salir en plena ronda: se reparte de nuevo
const pl3 = { ...pl }; delete pl3.dani;
s = L.afterPlayerLeft({ ...L.startGame(pl, {}), phase: 'play' }, pl3, 'dani');
assert.equal(s.phase, 'deal'); assert.equal(s.order, 'ana,beto,carla'); assert.equal(s.retry, 1);

console.log('Skull King: lógica OK');
