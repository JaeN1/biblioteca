// Mazo de títulos para la opción «La app elige el título» (y el botón «Sacar del mazo» del Maestro).
// Solo cosas concretas y fáciles de dibujar con unos pocos trazos: así el falso tiene alguna
// oportunidad, como piden las reglas. Nada abstracto, ni acciones, ni profesiones difíciles de reconocer.
const MAZO = {
  Animales: 'león, elefante, jirafa, serpiente, pulpo, tortuga, pingüino, caracol, mariposa, cocodrilo, conejo, búho, tiburón, araña, camello, caballo, rana, ballena, cerdo, gallina, pez, pato',
  Comida: 'pizza, plátano, hamburguesa, helado, huevo frito, zanahoria, sandía, tarta, perrito caliente, piña, uvas, palomitas, churros, fresa, queso, pera, manzana, cereza, galleta, piruleta',
  'En casa': 'lámpara, sofá, cama, bañera, reloj, tijeras, paraguas, tetera, escalera, ventana, televisor, nevera, llave, vela, espejo, silla, bombilla, taza, tenedor, puerta',
  Transportes: 'bicicleta, avión, barco, tren, helicóptero, cohete, globo aerostático, submarino, moto, autobús, tractor, patinete, velero, camión, coche, monopatín, platillo volante, ambulancia',
  Lugares: 'playa, castillo, faro, pirámide, isla, volcán, iglú, circo, puente, cueva, casa, tienda de campaña, noria, molino, iglesia, desierto',
  Naturaleza: 'arcoíris, sol, luna, nube, árbol, flor, cactus, montaña, río, estrella, copo de nieve, tornado, cascada, hoja, seta, palmera, rayo, ola, girasol, lluvia',
  Ropa: 'sombrero, gafas, bufanda, zapato, corbata, guante, calcetín, bolso, mochila, corona, chancla, pantalón, camiseta, gorra, cinturón, bota, vestido, collar',
  Música: 'guitarra, piano, tambor, trompeta, violín, micrófono, maracas, auriculares, nota musical, altavoz, pandereta, flauta, triángulo',
  Deporte: 'balón de fútbol, raqueta, canasta, portería, bolo, palo de golf, trofeo, medalla, pesa, patines, esquís, tabla de surf, guante de boxeo, diana',
  Fiestas: 'árbol de Navidad, calabaza, regalo, fuegos artificiales, piñata, Papá Noel, globo, tarta de cumpleaños, gorro de fiesta, muñeco de nieve, fantasma, bruja, máscara',
  Juguetes: 'cometa, yoyó, peonza, muñeca, dado, puzle, pelota, columpio, tobogán, oso de peluche, castillo de arena, pompas de jabón, canica, robot, carta',
  Personajes: 'pirata, payaso, astronauta, bombero, cocinero, mago, vaquero, rey, princesa, sirena, vampiro, superhéroe, ninja, caballero',
};

// Lista plana: { c: categoría, w: título }
export const TITULOS = Object.entries(MAZO).flatMap(([c, ws]) => ws.split(',').map((w) => ({ c, w: w.trim() })));
export const CATEGORIAS = Object.keys(MAZO);

const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

// Saca un título que no haya salido en la partida (used = { w12: true, … })
export function sacarTitulo(used, categoria = null) {
  const libres = TITULOS.map((t, i) => ({ ...t, i }))
    .filter((t) => !used?.['w' + t.i] && (!categoria || t.c === categoria));
  const pool = libres.length ? libres : TITULOS.map((t, i) => ({ ...t, i }));
  const t = pool[rnd(pool.length)];
  return { category: t.c, title: t.w, idx: t.i };
}

export const elegirAlAzar = (list) => list[rnd(list.length)];
