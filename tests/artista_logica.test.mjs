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
assert.equal(L.resolveVotes(s, 'beto', 'carla'), undefined, 'solo el falso o el Maestro desvelan');
let g = L.resolveVotes(s, 'carla', 'carla'); assert.equal(g.phase, 'guess');
let r = L.judgeFake(g, 'beto', false, 'León', 3);
assert.equal(r.phase, 'roundEnd'); assert.deepEqual(r.score, { ana: 0, beto: 1, carla: 0, dani: 1, eva: 1 });
assert.equal(r.result.title, 'León'); assert.ok(r.used.w3);
assert.equal(L.judgeFake(g, 'carla', true, 'x'), undefined, 'el falso no se valida a sí mismo');
let a = L.judgeFake(g, 'ana', true, 'León', -1); assert.deepEqual([a.score.ana, a.score.carla], [2, 2]);
// No pillado: otro es el más votado → se escapa, sin título hasta que alguien lo desvela
let e = L.resolveVotes(s, 'ana', 'dani'); assert.equal(e.phase, 'roundEnd'); assert.equal(e.result.outcome, 'escapa');
assert.deepEqual([e.score.dani, e.score.ana], [2, 2]); assert.equal(e.result.title, null);
e = L.revealTitle(e, 'León', 5); assert.equal(e.result.title, 'León'); assert.equal(e.history[e.result.rk].title, 'León');
// Empate → se escapa
let t = { ...s, votes: { beto: 'carla', carla: 'dani', dani: 'carla', eva: 'dani' } };
assert.equal(L.resolveVotes(t, 'carla', 'carla').result.outcome, 'escapa');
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
console.log('lógica OK');
