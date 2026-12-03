// Comprueba database.rules.json con el simulador targaryen (sin emulador ni red).
// Ejecutar con: npm run test:rules
const assert = require('assert');
const targaryen = require('targaryen');
const rules = require('../database.rules.json');

const CODE = 'K7M2QX';
const now = 1_800_000_000_000;
const base = {
  rooms: {
    [CODE]: {
      host: 'ana',
      createdAt: now,
      settings: { casual: false, lastChance: false, target: 4 },
      players: {
        ana: { name: 'Ana', team: 'A', joinedAt: now, online: true },
        beto: { name: 'Beto', team: 'B', joinedAt: now + 1, online: true },
      },
      game: 'triangulacion',
      state: { phase: 'guess', turnInsider: 'beto', authority: 'beto', round: 1 },
      public: { 'g1-1-0': { A: 'Rojo' } },
    },
  },
  members: { zoe: 'Zoe' },
  secrets: { [CODE]: { beto: { key: 'g1-1', cards: '1,3,5', choice: 3, clues: { A: 'Rojo', B: 'Cuento', C: 'Bosque' } } } },
};

const db = targaryen.database(rules, base, now);
const as = (uid) => db.as(uid ? { uid, provider: 'anonymous' } : null);
let n = 0;
const ok = (res, msg) => { n++; assert.ok(res.allowed, 'DEBERÍA PERMITIR: ' + msg + '\n' + res.info); };
const no = (res, msg) => { n++; assert.ok(!res.allowed, 'DEBERÍA DENEGAR: ' + msg); };

// Lectura
no(as(null).read(`/rooms/${CODE}`), 'sin autenticar no lee salas');
ok(as('zoe').read(`/rooms/${CODE}`), 'cualquiera autenticado con el código lee la sala');
ok(as('carla').read('/rooms'), 'cualquiera con sesión ve las salas abiertas (para sentarse)');
no(as(null).read('/rooms'), 'sin sesión no se ven las salas');
ok(as('beto').read(`/secrets/${CODE}/beto`), 'el Insider lee sus secretos');
no(as('ana').read(`/secrets/${CODE}/beto`), 'otro jugador NO lee los secretos del Insider');
no(as('ana').read(`/secrets/${CODE}`), 'nadie lee todos los secretos de la sala');

// Crear sala
const NEW = 'ABCDEF';
ok(as('zoe').write(`/rooms/${NEW}/host`, 'zoe'), 'un socio crea una sala libre');
no(as('carla').write(`/rooms/${NEW}/host`, 'carla'), 'quien no es socio NO crea salas');
ok(as('zoe').read('/members/zoe'), 'un socio comprueba que es socio');
no(as('carla').read('/members/zoe'), 'nadie lee la ficha de otro socio');
no(as('carla').write('/members/carla', 'Carla'), 'nadie se da de alta como socio desde la app');
no(as('zoe').write(`/rooms/${NEW}/host`, 'otro'), 'no se crea a nombre de otro');
no(as('zoe').write(`/rooms/${CODE}/host`, 'zoe'), 'no se roba una sala existente');
no(as('zoe').write('/rooms/abc123/host', 'zoe'), 'código con formato inválido');
no(as('zoe').write('/rooms/ABCDE0/host', 'zoe'), 'código con caracteres ambiguos');
const created = as('zoe').write(`/rooms/${NEW}/host`, 'zoe').newDatabase.as({ uid: 'zoe' });
ok(created.update('/', {
  [`rooms/${NEW}/createdAt`]: now,
  [`rooms/${NEW}/players/zoe`]: { name: 'Zoe', team: 'A', joinedAt: now, online: true },
  [`rooms/${NEW}/game`]: 'triangulacion',
  [`rooms/${NEW}/settings`]: { casual: false, lastChance: false, target: 4 },
  [`rooms/${NEW}/state`]: { phase: 'lobby' },
}), 'el anfitrión inicializa la sala en una sola escritura');

// Jugadores
ok(as('carla').write(`/rooms/${CODE}/players/carla`, { name: 'Carla', team: 'A', joinedAt: now, online: true }), 'unirse');
no(as('carla').write(`/rooms/${CODE}/players/ana`, { name: 'X', team: 'A', joinedAt: now }), 'no se edita a otro jugador');
no(as('carla').write(`/rooms/${CODE}/players/carla`, { name: 'Carla', team: '', joinedAt: now }), 'asiento vacío');
no(as('carla').write(`/rooms/${CODE}/players/carla`, { name: 'x'.repeat(21), team: 'A', joinedAt: now }), 'nombre demasiado largo');
no(as('carla').write('/rooms/QQQQQQ/players/carla', { name: 'C', team: 'A', joinedAt: now }), 'no se une a una sala inexistente');
ok(as('ana').update(`/rooms/${CODE}/players/ana`, { online: false }), 'marcar desconectado');
no(as('carla').update(`/rooms/${CODE}/players/carla`, { online: false }), 'no se crea un jugador fantasma solo con online');
ok(as('ana').write(`/rooms/${CODE}/players/ana`, null), 'salir de la sala');

// Opciones
ok(as('ana').write(`/rooms/${CODE}/settings/target`, 3), 'el anfitrión cambia opciones');
no(as('beto').write(`/rooms/${CODE}/settings/target`, 3), 'otro jugador no cambia opciones');
no(as('ana').write(`/rooms/${CODE}/settings/target`, { x: 1 }), 'opción con valor no válido');
no(as('beto').write(`/rooms/${CODE}/game`, 'otro'), 'nadie cambia el juego de una sala');

// Estado de la partida
ok(as('ana').write(`/rooms/${CODE}/state`, { phase: 'guess', turnInsider: 'beto', request: { letter: 'B', by: 'ana' } }), 'un jugador actualiza el estado');
no(as('carla').write(`/rooms/${CODE}/state`, { phase: 'lobby' }), 'alguien de fuera no toca el estado');

// Pistas destapadas: solo el Insider del turno
ok(as('beto').write(`/rooms/${CODE}/public/g1-1-0/B`, 'Cuento'), 'la autoridad del turno (el Insider) publica una pista');
no(as('ana').write(`/rooms/${CODE}/public/g1-1-0/B`, 'Falsa'), 'otro jugador no publica');
no(as('beto').write(`/rooms/${CODE}/public/g1-1-0/B`, { x: 1 }), 'solo textos');

// Secretos
ok(as('beto').write(`/secrets/${CODE}/beto/clues`, { A: '1', B: '2', C: '3' }), 'el Insider guarda sus pistas');
no(as('ana').write(`/secrets/${CODE}/beto/clues`, { A: 'x' }), 'nadie escribe los secretos de otro');

// Panel de la biblioteca (socios)
ok(as('zoe').read('/rooms'), 'un socio ve todas las salas');
ok(as('zoe').write(`/rooms/${CODE}`, null), 'un socio cierra una sala');
ok(as('zoe').write(`/secrets/${CODE}`, null), 'un socio borra los secretos de una sala cerrada');
no(as('ana').write(`/rooms/${CODE}`, null), 'un jugador normal no cierra la sala');
no(as('zoe').write(`/rooms/${CODE}`, { host: 'zoe' }), 'el permiso de socio solo sirve para borrar la sala, no para reescribirla');
no(as('zoe').read(`/secrets/${CODE}/beto`), 'un socio tampoco lee las pistas ocultas');
ok(as('zoe').update('/', {
  [`rooms/${CODE}/players/beto`]: null,
  [`rooms/${CODE}/banned/beto`]: true,
  [`rooms/${CODE}/state`]: { phase: 'write', round: 1 },
}), 'un socio expulsa a un jugador y reinicia la ronda');
no(as('ana').write(`/rooms/${CODE}/banned/beto`, true), 'un jugador normal no expulsa');
no(as('ana').write(`/rooms/${CODE}/players/beto`, null), 'un jugador normal no saca a otro');
const banned = as('zoe').write(`/rooms/${CODE}/banned/beto`, true).newDatabase.as({ uid: 'beto' });
no(banned.write(`/rooms/${CODE}/players/beto`, { name: 'Beto', team: 'B', joinedAt: now }), 'un expulsado no puede volver a entrar');

// Presencia en la biblioteca
ok(as('carla').write('/lobby/carla', { name: 'Carla', status: 'espera', at: now }), 'aparecer como conectado');
ok(as('carla').read('/lobby'), 'ver quién está conectado');
no(as(null).read('/lobby'), 'sin sesión no se ve quién está');
no(as('carla').write('/lobby/ana', { name: 'Falsa' }), 'no se suplanta a otro');
no(as('carla').write('/lobby/carla', { name: '' }), 'nombre vacío');
no(as('carla').write('/lobby/carla', { name: 'C', admin: true }), 'campos inventados');
ok(as('zoe').write('/lobby/carla', null), 'un socio puede quitar a alguien de la lista');

// Pantallas (dispositivos de visualización)
ok(as('tv').write(`/rooms/${CODE}/screens/tv`, { name: 'TV salón', approved: false, at: now }), 'una pantalla pide entrar');
no(as('tv').write(`/rooms/${CODE}/screens/tv`, { name: 'TV salón', approved: true, at: now }), 'una pantalla no se aprueba a sí misma');
no(as('tv').write(`/rooms/${CODE}/screens/otra`, { name: 'X', approved: false }), 'no se registra otra pantalla ajena');
ok(as('zoe').write(`/rooms/${CODE}/screens/tv`, { name: 'TV salón', approved: true }), 'un socio aprueba la pantalla');
no(as('ana').write(`/rooms/${CODE}/screens/tv`, { name: 'TV salón', approved: true }), 'un jugador normal no aprueba pantallas');
ok(as('zoe').update('/', { [`rooms/${CODE}/players/beto`]: null, [`rooms/${CODE}/screens/beto`]: { name: 'Beto', approved: true } }), 'un socio convierte a un jugador en pantalla');
ok(as('zoe').write(`/rooms/${CODE}/screens/tv`, null), 'un socio quita una pantalla');

console.log(`Reglas OK: ${n} comprobaciones`);
