// Reglas de Artista falso (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/artista-falso/logica.js';
import assert from 'assert';
const P = (names) => Object.fromEntries(names.map((n, i) => [n, { name: n, team: 'J', joinedAt: i }]));
const pl = P(['ana', 'beto', 'carla', 'dani', 'eva']);
let s = L.startGame(pl, { target: 5 });
assert.equal(s.phase, 'title'); assert.equal(s.qm, 'ana'); assert.equal(s.order, 'beto,carla,dani,eva');
assert.equal(new Set(Object.values(s.colors)).size, 5);
s = L.startDrawing(s, 'ana', 'Animales'); assert.equal(s.phase, 'draw'); assert.equal(s.turn, 'beto');
for (let i = 0; i < 8; i++) { assert.equal(L.advanceTurn(s, i + 1), undefined); s = L.advanceTurn(s, i); }
assert.equal(s.phase, 'vote');
assert.equal(L.vote(s, 'beto', 'beto'), undefined, 'no te votas a ti');
assert.equal(L.vote(s, 'ana', 'beto'), undefined, 'el Maestro no vota');
for (const [v, t] of [['beto', 'carla'], ['carla', 'dani'], ['dani', 'carla']]) s = L.vote(s, v, t);
assert.equal(s.phase, 'vote');
s = L.vote(s, 'eva', 'carla'); assert.equal(s.phase, 'reveal');
assert.equal(L.resolveVotes(s, 'beto', { fake: 'carla' }), undefined, 'solo el falso o el Maestro desvelan');
let g = L.resolveVotes(s, 'carla', { fake: 'carla' }); assert.equal(g.phase, 'guess');
let r = L.judgeFake(g, 'beto', false, 'León', 3);
assert.equal(r.phase, 'roundEnd'); assert.deepEqual(r.score, { ana: 0, beto: 1, carla: 0, dani: 1, eva: 1 });
assert.equal(r.result.title, 'León'); assert.ok(r.used.w3);
assert.equal(L.judgeFake(g, 'carla', true, 'x'), undefined, 'el falso no se valida a sí mismo');
let a = L.judgeFake(g, 'ana', true, 'León', -1); assert.deepEqual([a.score.ana, a.score.carla], [2, 2]);
// No pillado: otro es el más votado → se escapa, sin título hasta que alguien lo desvela
let e = L.resolveVotes(s, 'ana', { fake: 'dani' }); assert.equal(e.phase, 'roundEnd'); assert.equal(e.result.outcome, 'escapa');
assert.deepEqual([e.score.dani, e.score.ana], [2, 2]); assert.equal(e.result.title, null);
e = L.revealTitle(e, 'León', 5); assert.equal(e.result.title, 'León'); assert.equal(e.history[e.result.rk].title, 'León');
// Empate → se escapa
let t = { ...s, votes: { beto: 'carla', carla: 'dani', dani: 'carla', eva: 'dani' } };
assert.equal(L.resolveVotes(t, 'carla', { fake: 'carla' }).result.outcome, 'escapa');
// Siguiente ronda: el Maestro rota
let n2 = L.nextRound(r, pl); assert.equal(n2.qm, 'beto'); assert.equal(n2.order, 'carla,dani,eva,ana'); assert.equal(n2.round, 2);
// Fin de partida
let w = { ...g, score: { ...g.score, carla: 4, ana: 3 } };
let fin = L.judgeFake(w, 'beto', true, 'León'); assert.equal(fin.phase, 'gameEnd'); assert.equal(fin.winners, 'ana,carla');
// Sin Maestro
let au = L.startGame(pl, { autoTitulo: true }); assert.equal(au.phase, 'deal'); assert.equal(au.qm, null); assert.equal(au.order.split(',').length, 5);
au = L.claimDeal(au, 'dani'); assert.equal(L.claimDeal(au, 'eva'), undefined);
assert.equal(L.startDrawing(au, 'eva', 'X'), undefined); assert.equal(L.startDrawing(au, 'dani', 'X').phase, 'draw');
// Expulsar a un artista en plena ronda
const pl2 = { ...pl }; delete pl2.carla;
let k = L.afterPlayerLeft(g, pl2, 'carla'); assert.equal(k.phase, 'title'); assert.equal(k.retry, 1); assert.ok(!k.order.includes('carla'));
assert.equal(L.afterPlayerLeft(r, pl2, 'carla'), null, 'entre rondas no hace falta');
// Trazos
const st = { c: 7, pts: [[0, 0], [1000, 500], [12, 999]] };
assert.deepEqual(L.decodeStroke(L.encodeStroke(st)), st);
assert.deepEqual(L.strokesInOrder({ t10: 'c', t2: 'b', t0: 'a' }), ['a', 'b', 'c']);
// ---------- Variante del cómplice (falso: carla, cómplice: dani) ----------
const R = { fake: 'carla', accomplice: 'dani' };
let c = L.startDrawing({ ...L.startGame(pl, { complice: true }), dealer: 'ana' }, 'ana', 'Animales', true);
assert.equal(c.complice, true);
for (let i = 0; i < 8; i++) c = L.advanceTurn(c, i);
for (const [v, x] of [['beto', 'carla'], ['carla', 'beto'], ['dani', 'eva'], ['eva', 'carla']]) c = L.vote(c, v, x);
assert.equal(c.phase, 'reveal');
// Escapa con cómplice: falso, cómplice y Maestro +2 (lo desvela el cómplice)
let ce = L.resolveVotes({ ...c, votes: { beto: 'eva', carla: 'beto', dani: 'eva', eva: 'carla' } }, 'dani', R);
assert.equal(ce.result.outcome, 'escapa'); assert.deepEqual([ce.score.carla, ce.score.dani, ce.score.ana, ce.score.beto], [2, 2, 2, 0]);
assert.equal(ce.result.accomplice, 'dani');
// Pillado y falla: hay que desvelar al cómplice antes de repartir (no puntúa)
let cg = L.resolveVotes(c, 'carla', R); assert.equal(cg.phase, 'guess');
let cf = L.judgeFake(cg, 'beto', false, 'León', 0); assert.equal(cf.phase, 'settle');
assert.equal(L.settleAccomplice(cf, 'beto', R), undefined, 'un artista cualquiera no desvela');
cf = L.settleAccomplice(cf, 'dani', R);
assert.equal(cf.result.outcome, 'pillado'); assert.deepEqual([cf.score.beto, cf.score.eva, cf.score.dani, cf.score.carla], [1, 1, 0, 0]);
assert.equal(cf.result.title, 'León');
// Pillado y acierta: 2.ª votación (todos menos el falso)
let c2 = L.judgeFake(cg, 'beto', true, 'León', 0); assert.equal(c2.phase, 'vote2');
assert.deepEqual(L.votersOf(c2), ['beto', 'dani', 'eva']);
assert.equal(L.vote(c2, 'carla', 'dani'), undefined, 'el falso no vota al cómplice');
assert.equal(L.vote(c2, 'beto', 'carla'), undefined, 'no se vota al falso');
let c2a = ['beto', 'eva'].reduce((x, v) => L.vote(x, v, 'dani'), c2); c2a = L.vote(c2a, 'dani', 'eva');
assert.equal(c2a.phase, 'reveal2');
c2a = L.settleAccomplice(c2a, 'carla', R);
assert.equal(c2a.result.outcome, 'complicePillado'); assert.deepEqual([c2a.score.beto, c2a.score.eva, c2a.score.dani, c2a.score.ana], [1, 1, 0, 0]);
let c2b = L.vote(L.vote(L.vote(c2, 'beto', 'eva'), 'eva', 'dani'), 'dani', 'beto');
c2b = L.settleAccomplice(c2b, 'ana', R);
assert.equal(c2b.result.outcome, 'adivina', 'empate: el cómplice se salva'); assert.deepEqual([c2b.score.carla, c2b.score.dani, c2b.score.ana], [2, 2, 2]);
assert.ok(c2b.result.tally2);
// ---------- Categoría oculta ----------
let h = L.startGame(pl, { mostrarCategoria: false });
h = L.startDrawing(h, 'ana', 'Animales');
assert.equal(h.category, null, 'la categoría no va al estado');
for (let i = 0; i < 8; i++) h = L.advanceTurn(h, i);
for (const [v, x] of [['beto', 'carla'], ['carla', 'beto'], ['dani', 'carla'], ['eva', 'carla']]) h = L.vote(h, v, x);
let hp = L.judgeFake(L.resolveVotes(h, 'carla', { fake: 'carla' }), 'beto', false, 'León', 0, 'Animales');
assert.equal(hp.result.category, 'Animales'); assert.equal(hp.history[hp.result.rk].category, 'Animales');
let hs = L.resolveVotes({ ...h, votes: { beto: 'eva', carla: 'beto', dani: 'eva', eva: 'carla' } }, 'carla', { fake: 'carla' });
assert.equal(hs.result.category, null);
hs = L.revealTitle(hs, 'León', 0, 'Animales'); assert.equal(hs.result.category, 'Animales');
// Con cómplice y categoría oculta, la categoría llega al final por la 2.ª fase
let hc = L.startDrawing({ ...L.startGame(pl, { complice: true, mostrarCategoria: false }), dealer: 'ana' }, 'ana', 'Animales', true);
for (let i = 0; i < 8; i++) hc = L.advanceTurn(hc, i);
for (const [v, x] of [['beto', 'carla'], ['carla', 'beto'], ['dani', 'carla'], ['eva', 'carla']]) hc = L.vote(hc, v, x);
hc = L.settleAccomplice(L.judgeFake(L.resolveVotes(hc, 'carla', R), 'beto', false, 'León', 0, 'Animales'), 'dani', R);
assert.equal(hc.result.category, 'Animales');
// Por defecto se muestra (como en las reglas oficiales)
assert.equal(L.startDrawing(L.startGame(pl, {}), 'ana', 'Animales').category, 'Animales');
console.log('lógica OK');
