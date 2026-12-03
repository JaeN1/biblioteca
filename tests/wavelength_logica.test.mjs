// Reglas de Wavelength (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/wavelength/logica.js';
import { PARES } from '../src/juegos/wavelength/pares.js';
import assert from 'assert';

const pl = {
  ana: { name: 'Ana', team: 'A', joinedAt: 1 }, beto: { name: 'Beto', team: 'A', joinedAt: 2 },
  carla: { name: 'Carla', team: 'B', joinedAt: 3 }, dani: { name: 'Dani', team: 'B', joinedAt: 4 },
};
const no = (v, msg) => assert.equal(v, undefined, msg);

// Puntos por cuña
assert.deepEqual([50, 52, 52.1, 56, 56.1, 60, 60.1].map((d) => L.puntosDe(d, 50)), [4, 4, 3, 3, 2, 2, 0]);

let s = L.startGame(pl, { pistaEscrita: true, target: 10 });
assert.equal(s.phase, 'pista'); assert.equal(s.equipo, 'A'); assert.equal(s.psiquico, 'ana');
assert.deepEqual(s.score, { A: 0, B: 1 }, 'el segundo equipo empieza con 1 punto');

// Psíquico: carta, espectro, pista
no(L.ponerCarta(s, 'beto', PARES.length), 'solo el Psíquico saca la carta');
s = L.ponerCarta(s, 'ana', PARES.length, () => 0);
assert.equal(s.carta, '0,1');
no(L.darPista(s, 'ana', 'Café', true), 'antes hay que elegir espectro');
s = L.elegirPar(s, 'ana', 0); assert.equal(L.parElegido(s), 0);
no(L.elegirPar(s, 'ana', 1), 'no se cambia de espectro');
no(L.darPista(s, 'ana', 'Café', false), 'sin objetivo guardado no hay pista');
no(L.darPista(s, 'ana', '   ', true), 'con pista escrita hace falta texto');
no(L.darPista(s, 'beto', 'Café', true), 'solo el Psíquico da la pista');
s = L.darPista(s, 'ana', '  Café   con leche ', true);
assert.equal(s.phase, 'equipo'); assert.equal(s.pista, 'Café con leche');
assert.equal(L.darPista({ ...L.elegirPar(L.ponerCarta(L.startGame(pl, { pistaEscrita: false }), 'ana', 10), 'ana', 1) }, 'ana', '', true).pista, null, 'a viva voz');

// Equipo fija el dial
no(L.fijarDial(s, 'carla', 'B', 40, pl), 'el rival no fija');
no(L.fijarDial(s, 'ana', 'A', 40, pl), 'el Psíquico no fija si tiene compañeros');
assert.equal(L.fijarDial(s, 'ana', 'A', 40, { ana: pl.ana, carla: pl.carla }).phase, 'lado', 'el Psíquico solo sí');
s = L.fijarDial(s, 'beto', 'A', 140, pl); assert.equal(s.dialFinal, 100, 'se limita a 0–100');
s = { ...s, dialFinal: 40 };

// Rival elige lado
no(L.elegirLado(s, 'beto', 'A', 'izq'), 'el equipo del Psíquico no apuesta');
no(L.elegirLado(s, 'carla', 'B', 'arriba'));
s = L.elegirLado(s, 'carla', 'B', 'der'); assert.equal(s.phase, 'revelar');

// Revelar: dial 40, objetivo 45 → 3 cuñas de distancia (d=5 → 3 puntos); el rival acierta derecha
no(L.revelar(s, 'beto', 45), 'solo el móvil del Psíquico revela');
let r = L.revelar(s, 'ana', 45);
assert.equal(r.phase, 'resultado'); assert.equal(r.result.puntos, 3); assert.equal(r.result.ladoOk, true);
assert.deepEqual(r.score, { A: 3, B: 2 }); assert.ok(r.usadas.p0 && r.usadas.p1);
assert.equal(r.result.siguiente, 'B');
// Centro: el rival no puntúa
assert.deepEqual(L.revelar(s, 'ana', 41).score, { A: 4, B: 1 });
// Fuera y rival falla
let f = L.revelar({ ...s, lado: 'izq' }, 'ana', 90); assert.deepEqual([f.result.puntos, f.result.ladoOk, f.score.B], [0, false, 1]);

// Siguiente turno: equipo B, Psíquico Carla; luego A con Beto
let t = L.siguienteTurno(r, pl); assert.equal(t.equipo, 'B'); assert.equal(t.psiquico, 'carla'); assert.equal(t.turno, 2);
assert.equal(t.carta, undefined); assert.equal(t.dial, 50);
t = L.siguienteTurno({ ...t, phase: 'resultado', result: { siguiente: 'A' } }, pl); assert.equal(t.psiquico, 'beto');
// Las cartas usadas no vuelven a salir
for (let i = 0; i < 20; i++) {
  const c = L.ponerCarta({ ...t, usadas: { p0: true, p1: true } }, 'beto', 4).carta.split(',');
  assert.ok(c[0] !== c[1] && c.every((x) => x === '2' || x === '3'));
}

// Remontada: el A da en el centro y sigue perdiendo → repite
let rem = L.revelar({ ...s, score: { A: 2, B: 8 } }, 'ana', 40);
assert.equal(rem.result.remontada, 'A'); assert.equal(rem.result.siguiente, 'A');
let rem2 = L.siguienteTurno(rem, pl); assert.equal(rem2.equipo, 'A'); assert.equal(rem2.psiquico, 'beto', 'con otro Psíquico');

// Fin: llegar a 10 con ventaja
let fin = L.revelar({ ...s, score: { A: 7, B: 5 } }, 'ana', 40);
assert.equal(fin.phase, 'gameEnd'); assert.equal(fin.winner, 'A');
// Empate en 10 → muerte súbita
let emp = L.revelar({ ...s, score: { A: 6, B: 9 } }, 'ana', 45); // A +3 = 9, B +1 = 10
assert.equal(emp.phase, 'gameEnd'); assert.equal(emp.winner, 'B');
emp = L.revelar({ ...s, score: { A: 7, B: 9 } }, 'ana', 45); // A 10, B 10
assert.equal(emp.phase, 'resultado'); assert.deepEqual(emp.desempate, { A: 10, B: 10, jugados: 0 }); assert.ok(emp.result.desempate);
let md = L.siguienteTurno(emp, pl); assert.equal(md.equipo, 'B');
// Turno del B en muerte súbita: +2
md = { ...md, phase: 'revelar', carta: '3,4', par: 0, dialFinal: 50, lado: 'izq' };
md = L.revelar(md, md.psiquico, 58); assert.equal(md.result.puntos, 2); assert.equal(md.phase, 'resultado');
assert.equal(md.desempate.jugados, 1); assert.equal(md.result.remontada, null, 'sin remontada en muerte súbita');
// Turno del A: +2 también y el B acierta el lado → gana el B (2+1 contra 2)… salvo que el lado sea del B
let md2 = L.siguienteTurno(md, pl); assert.equal(md2.equipo, 'A');
md2 = { ...md2, phase: 'revelar', carta: '5,6', par: 0, dialFinal: 50, lado: 'der' };
let end = L.revelar(md2, md2.psiquico, 58); // A +2; B acierta derecha +1 → A 2 vs B 2+1
assert.equal(end.phase, 'gameEnd'); assert.equal(end.winner, 'B');
let again = L.revelar({ ...md2, lado: 'izq' }, md2.psiquico, 58); // A +2, B 2 → empate otra vez
assert.equal(again.phase, 'resultado'); assert.equal(again.desempate.jugados, 0);

// Repetir turno y salida del Psíquico
let rep = L.repetirTurno(s, pl); assert.equal(rep.equipo, 'A'); assert.equal(rep.psiquico, 'beto'); assert.equal(rep.score, s.score);
const sinAna = { beto: pl.beto, carla: pl.carla, dani: pl.dani };
assert.equal(L.afterPlayerLeft(s, sinAna, 'ana').psiquico, 'beto');
assert.equal(L.afterPlayerLeft(s, sinAna, 'carla'), null);
// Equipo vacío: el turno pasa al otro
assert.equal(L.repetirTurno(s, { carla: pl.carla }).equipo, 'B');

console.log('Wavelength: lógica OK');
