// Reglas de Secret Hitler y del máster (funciones puras). Ejecutar con: npm run test:logica
import * as L from '../src/juegos/secret-hitler/logica.js';
import * as M from '../src/juegos/secret-hitler/maestro.js';
import assert from 'assert';

const no = (v, msg) => assert.equal(v, undefined, msg);
const jug = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${i}`, { name: `J${i}`, team: 'J', joinedAt: i }]));
const cero = () => 0;

// ---------- preparación ----------
no(L.startGame(jug(4), {}), '4 no');
no(L.startGame(jug(11), {}), '11 no');
for (let n = 5; n <= 10; n++) {
  const s = L.startGame(jug(n), {});
  assert.equal(s.phase, 'reparto'); assert.equal(s.mazo, 17); assert.equal(s.pres, s.turno);
  const m = M.crearMaestro(s);
  assert.equal(m.roles.length, n);
  assert.equal([...m.roles].filter((r) => r === 'H').length, 1);
  assert.equal([...m.roles].filter((r) => r === 'F').length, L.FASCISTAS[n]);
  assert.equal([...m.mazo].filter((r) => r === 'L').length, 6);
  assert.equal([...m.mazo].filter((r) => r === 'F').length, 11);
}
assert.equal(L.tableroDe(5), 'pequeno'); assert.equal(L.tableroDe(8), 'mediano'); assert.equal(L.tableroDe(9), 'grande');

// Quién conoce a quién
{
  const s = L.startGame(jug(5), {});
  const m = { ...M.crearMaestro(s), roles: 'LFHLL' };
  assert.equal(M.cartaDe(s, m, 'u0').equipo, '');
  assert.equal(M.cartaDe(s, m, 'u1').equipo, 'u2:H');
  assert.equal(M.cartaDe(s, m, 'u2').equipo, 'u1:F', 'a 5, Hitler conoce al fascista');
  const s7 = L.startGame(jug(7), {});
  const m7 = { ...M.crearMaestro(s7), roles: 'LFHFLLL' };
  assert.equal(M.cartaDe(s7, m7, 'u2').equipo, '', 'a 7, Hitler no sabe nada');
  assert.equal(M.cartaDe(s7, m7, 'u1').equipo, 'u2:H,u3:F');
  assert.equal(M.partidoDe('H'), 'F');
}

// ---------- máster: elección, claim y relevo ----------
{
  const s = L.startGame(jug(5), {});
  no(L.claimMaster(s, 'x'), 'solo los sentados');
  const c = L.claimMaster(s, 'u3', 'tele');
  assert.equal(c.dealer, 'tele'); assert.equal(c.authority, 'tele');
  no(L.claimMaster(c, 'u1'), 'ya hay máster');
  no(L.tomarMaster(c, 'u1', 'otra'));
  const t = L.tomarMaster(c, 'u1', 'tele');
  assert.equal(t.dealer, 'u1'); assert.equal(t.intento, 2);
}

// ---------- elegibles y rotación ----------
{
  let s = { ...L.startGame(jug(7), {}, cero), phase: 'nominar' };
  assert.equal(s.pres, 'u0');
  s = { ...s, ultimoPres: 'u3', ultimoCanc: 'u4' };
  assert.deepEqual(L.elegibles(s), ['u1', 'u2', 'u5', 'u6']);
  s = { ...s, muertos: 'u1,u2' };
  assert.deepEqual(L.elegibles(s), ['u3', 'u5', 'u6'], 'con 5 vivos el último presidente vuelve a ser elegible');
  assert.equal(L.siguienteVivo(s, 'u0'), 'u3');
  assert.equal(L.siguienteVivo(s, 'u6'), 'u0');
  // Elecciones especiales: después se vuelve al turno normal
  let e = L.nuevaRonda({ ...s, turno: 'u0', pres: 'u0' }, 'u5');
  assert.equal(e.pres, 'u5'); assert.equal(e.turno, 'u0');
  e = L.nuevaRonda(e);
  assert.equal(e.pres, 'u3');
}

// ---------- votación ----------
{
  let s = { ...L.startGame(jug(5), {}, cero), phase: 'nominar' };
  no(L.nominar(s, 'u1', 'u2'), 'solo el presidente');
  no(L.nominar(s, 'u0', 'u0'));
  s = L.nominar(s, 'u0', 'u2');
  s = L.votar(s, 'u0', true); s = L.votar(s, 'u1', true); s = L.votar(s, 'u2', false); s = L.votar(s, 'u3', false);
  assert.equal(s.phase, 'votar');
  s = L.votar(s, 'u3', true); // cambia el voto antes de que vote el último
  s = L.votar(s, 'u4', false);
  assert.equal(s.phase, 'gobierno'); assert.ok(s.voto.ok); assert.equal(s.voto.ja, 'u0,u1,u3');
  assert.equal(s.ultimoCanc, 'u2'); assert.equal(s.pide.tipo, 'gobierno'); assert.equal(s.pide.hitler, false);

  // Empate (con un muerto) = rechazado; tres rechazos = caos
  let r = { ...L.startGame(jug(5), {}, cero), phase: 'nominar', muertos: 'u4' };
  for (let k = 0; k < 3; k++) {
    r = L.nominar(r, r.pres, L.elegibles(r)[0]);
    const v = L.vivos(r);
    v.forEach((u, i) => { r = L.votar(r, u, i % 2 === 0); });
    if (k < 2) { assert.equal(r.phase, 'nominar'); assert.equal(r.tracker, k + 1); }
  }
  assert.equal(r.phase, 'caos'); assert.equal(r.pide.tipo, 'caos');
  const c = L.resolver(r, r.pide.n, 'F');
  assert.equal(c.fas, 1); assert.equal(c.tracker, 0); assert.equal(c.ultimoPres, null); assert.equal(c.mazo, 16);
  assert.equal(c.phase, 'nominar', 'el caos no da poderes');
}

// ---------- Hitler canciller ----------
{
  const s = { ...L.startGame(jug(5), {}, cero), phase: 'nominar', fas: 3 };
  let v = L.nominar(s, 'u0', 'u1');
  for (const u of L.vivos(v)) v = L.votar(v, u, true);
  assert.equal(v.pide.hitler, true);
  const m = { ...M.crearMaestro(v), roles: 'LHFLL', hecho: 0 };
  const r = M.procesar(v, m);
  assert.equal(r.publico[`r${v.pide.n}`], 'H');
  const f = L.resolver(v, v.pide.n, 'H');
  assert.equal(f.phase, 'gameEnd'); assert.equal(f.ganador, 'fascistas'); assert.equal(f.motivo, 'hitlerCanciller');
}

// ---------- simulación de partidas completas con el máster ----------
function partida(n, semilla) {
  let x = semilla;
  const azar = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const elige = (xs) => xs[Math.floor(azar() * xs.length)];
  let s = L.startGame(jug(n), {}, azar);
  s = L.claimMaster(s, 'u0', 'tele');
  let m = null;
  const secretos = {};
  const publico = {};
  for (let paso = 0; paso < 500; paso++) {
    // El máster atiende
    const res = M.procesar(s, m, azar);
    if (res) {
      m = res.m;
      for (const [u, c] of Object.entries(res.secretos)) secretos[u] = { ...(secretos[u] || {}), ...c };
      Object.assign(publico, res.publico);
      continue;
    }
    if (s.phase === 'gameEnd') {
      assert.equal(publico.roles, m.roles);
      return s;
    }
    // Lo que no está en una mano es coherente: mazo del máster = mazo público
    if (['nominar', 'votar'].includes(s.phase)) {
      assert.equal(s.mazo === m.mazo.length || (s.mazo === 17 - s.lib - s.fas && m.mazo.length < 3), true, `mazo ${s.mazo} vs ${m.mazo.length}`);
      assert.equal(s.mazo + s.desc + s.lib + s.fas, 17);
    }
    if (L.esperaRespuesta(s)) {
      const v = publico[`r${s.pide.n}`];
      assert.ok(v != null, `falta respuesta ${s.pide.tipo}`);
      s = L.resolver(s, s.pide.n, v);
      continue;
    }
    const pres = s.pres;
    let t;
    switch (s.phase) {
      case 'nominar': t = L.nominar(s, pres, elige(L.elegibles(s))); break;
      case 'votar': {
        const falta = L.vivos(s).filter((u) => !s.votos?.[u]);
        t = L.votar(s, falta[0], azar() < 0.7);
        break;
      }
      case 'legPres': {
        const mano = secretos[pres].mano;
        assert.equal(mano.n, s.pide.n); assert.equal(mano.cartas.length, 3);
        t = L.descartarPres(s, pres, Math.floor(azar() * 3));
        break;
      }
      case 'legCanc': {
        const mano = secretos[s.canc]?.mano;
        if (!mano || mano.n !== s.pide.n) { assert.fail('el canciller no tiene cartas'); }
        assert.equal(mano.cartas.length, 2);
        if (s.fas >= 5 && !s.vetoRechazado && azar() < 0.4) t = L.pedirVeto(s, s.canc);
        else t = L.aprobar(s, s.canc, mano.cartas[Math.floor(azar() * 2)]);
        break;
      }
      case 'veto': t = L.responderVeto(s, pres, azar() < 0.5); break;
      case 'poder': {
        if (s.poder === 'ver') {
          assert.equal(secretos[pres].ver.n, s.pide.n);
          assert.equal(secretos[pres].ver.cartas, m.mazo.slice(0, 3), 'prever = las 3 de arriba');
          t = L.terminarPoder(s, pres);
        } else if (s.poder === 'investigar' && s.objetivo) {
          const inv = secretos[pres].inv;
          assert.equal(inv.uid, s.objetivo);
          assert.equal(inv.partido, M.partidoDe(M.rolDe(s, m, s.objetivo)));
          t = L.terminarPoder(s, pres);
        } else {
          const objs = L.vivos(s).filter((u) => L.puedeSer(s, pres, u));
          const o = elige(objs);
          t = s.poder === 'investigar' ? L.investigar(s, pres, o) : s.poder === 'especial' ? L.especial(s, pres, o) : L.ejecutar(s, pres, o);
        }
        break;
      }
      default: assert.fail(`fase inesperada ${s.phase}`);
    }
    assert.ok(t, `acción inválida en ${s.phase}`);
    s = t;
  }
  assert.fail('la partida no termina');
}

const motivos = {};
for (let n = 5; n <= 10; n++) {
  for (let k = 1; k <= 60; k++) {
    const s = partida(n, n * 1000 + k);
    motivos[s.motivo] = (motivos[s.motivo] || 0) + 1;
    if (s.motivo === 'politicas') assert.ok(s.lib === 5 || s.fas === 6);
    if (s.motivo === 'hitlerEjecutado') assert.equal(s.ganador, 'liberales');
  }
}
for (const mot of ['politicas', 'hitlerCanciller', 'hitlerEjecutado']) assert.ok(motivos[mot] > 0, `nunca acaba por ${mot}`);

// ---------- abandono ----------
{
  const s = { ...L.startGame(jug(6), {}), phase: 'votar' };
  const f = L.afterPlayerLeft(s, {}, 'u3');
  assert.equal(f.phase, 'gameEnd'); assert.equal(f.motivo, 'abandono'); assert.equal(f.ganador, null);
  assert.equal(L.afterPlayerLeft(s, {}, 'zz'), null);
}

console.log('Secret Hitler: lógica OK', motivos);
