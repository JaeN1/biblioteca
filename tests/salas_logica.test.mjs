// Recolocar a los jugadores al cambiar de juego en la sala. Ejecutar con: npm run test:logica
import assert from 'assert';
import { recolocar, sePuedeLanzar } from '../src/nucleo/asientos.js';
import tri from '../src/juegos/triangulacion/ficha.js';
import mind from '../src/juegos/the-mind/ficha.js';
import sh from '../src/juegos/secret-hitler/ficha.js';

const sala = (n, team) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${i}`, { name: `J${i}`, team: typeof team === 'function' ? team(i) : team, joinedAt: i }]));
// Cada uno se mueve cuando le toca (en cualquier orden) y el resultado es el mismo
function aplicar(players, ficha, orden) {
  let p = { ...players };
  for (const u of orden) {
    const g = recolocar(p, ficha, ficha.opcionesPorDefecto, u);
    if (g === false) { p = { ...p }; delete p[u]; } else if (g) p = { ...p, [u]: { ...p[u], team: g } };
  }
  return p;
}

// Individual → equipos: equipos equilibrados, se muevan en el orden que se muevan
for (const orden of [['u0', 'u1', 'u2', 'u3', 'u4'], ['u4', 'u2', 'u0', 'u3', 'u1']]) {
  const p = aplicar(sala(5, 'J'), tri, orden);
  const a = Object.values(p).filter((x) => x.team === 'A').length;
  assert.ok(Math.abs(a - (5 - a)) <= 1, `equilibrado ${a}`);
  assert.ok(sePuedeLanzar(p, tri, tri.opcionesPorDefecto));
}
// Equipos → individual: todos a «J»
const p2 = aplicar(sala(6, (i) => (i % 2 ? 'A' : 'B')), sh, ['u0', 'u1', 'u2', 'u3', 'u4', 'u5']);
assert.ok(Object.values(p2).every((x) => x.team === 'J'));
assert.ok(sePuedeLanzar(p2, sh, {}));
// Si no caben, los últimos en llegar se levantan
const p3 = aplicar(sala(6, (i) => (i % 2 ? 'A' : 'B')), mind, ['u5', 'u0', 'u1', 'u2', 'u3', 'u4']);
assert.deepEqual(Object.keys(p3).sort(), ['u0', 'u1', 'u2', 'u3']);
// Quien ya está en un grupo válido no se mueve
assert.equal(recolocar(sala(3, 'J'), mind, {}, 'u1'), null);
console.log('Salas: recolocar OK');
