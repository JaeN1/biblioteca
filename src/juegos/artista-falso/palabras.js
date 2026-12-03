// Mazo de títulos para la opción «La app elige el título» (y el botón «Sacar del mazo» del Maestro).
// Cosas fáciles de dibujar: así el falso tiene alguna oportunidad, como piden las reglas.
const MAZO = {
  Animales: 'león, elefante, jirafa, serpiente, pulpo, tortuga, pingüino, caracol, mariposa, cocodrilo, conejo, búho, tiburón, araña, camello, caballo, rana, ballena, cerdo, gallina, murciélago, canguro',
  Comida: 'pizza, plátano, hamburguesa, helado, huevo frito, zanahoria, sandía, tarta de cumpleaños, perrito caliente, piña, uvas, palomitas, cruasán, churros, sushi, fresa, queso, brócoli, paella, magdalena',
  'En casa': 'lámpara, sofá, cama, bañera, reloj, tijeras, paraguas, tetera, escalera, ventana, televisor, nevera, plancha, llave, vela, espejo, cepillo de dientes, silla, bombilla, percha',
  Transportes: 'bicicleta, avión, barco, tren, helicóptero, cohete, globo aerostático, submarino, moto, autobús, tractor, patinete, camión de bomberos, ambulancia, velero, tranvía, camión, monopatín, teleférico, platillo volante',
  Lugares: 'playa, castillo, faro, iglesia, pirámide, isla desierta, volcán, estadio, hospital, granja, iglú, circo, puente, cueva, selva, desierto, noria, colegio, gasolinera, cementerio',
  Profesiones: 'bombero, médico, cocinero, astronauta, pirata, payaso, policía, peluquero, pintor, jardinero, mago, futbolista, buzo, cartero, dentista, vaquero, fotógrafo, piloto, carpintero, socorrista',
  Deportes: 'fútbol, baloncesto, tenis, golf, natación, esquí, boxeo, ciclismo, surf, bolos, ajedrez, béisbol, tiro con arco, escalada, judo, voleibol, patinaje, pesca, hockey, salto de longitud',
  Naturaleza: 'arcoíris, tormenta, sol, luna, nube, árbol, flor, cactus, montaña, río, estrella, copo de nieve, tornado, cascada, hoja, seta, palmera, rayo, ola, girasol',
  'Ropa y complementos': 'sombrero, gafas, bufanda, zapato, corbata, guante, calcetín, bolso, mochila, pendientes, corona, chancla, bañador, pijama, gorra, cinturón, botas de agua, capa, collar, zapatillas',
  Música: 'guitarra, piano, tambor, trompeta, violín, flauta, arpa, batería, micrófono, acordeón, saxofón, maracas, xilófono, castañuelas, auriculares, gaita, triángulo, pandereta, director de orquesta, altavoz',
  Fiestas: 'árbol de Navidad, calabaza de Halloween, roscón de Reyes, caseta de feria, nazareno, fuegos artificiales, piñata, tarta de boda, Papá Noel, disfraz de carnaval, uvas de Nochevieja, belén, globos, confeti, cabalgata',
  'Juegos y juguetes': 'cometa, yoyó, peonza, muñeca, dados, puzle, balón, cubo de Rubik, columpio, tobogán, coche teledirigido, oso de peluche, castillo de arena, pompas de jabón, dominó, cartas, canica, robot, tren eléctrico, rayuela',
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
