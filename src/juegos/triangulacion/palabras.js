// Mensajes posibles, en 6 categorías. Cada carta trae una palabra de cada categoría
// y el Insider elige una. Lista propia (no son las cartas del juego original).
// Criterio: nombres conocidos por casi todo el mundo, nada rebuscado.
// Para añadir o quitar palabras, edita las listas (separadas por comas).
// La categoría se muestra a todos en el «modo casual».

const LISTAS = {
  // C · personajes de ficción
  Personaje: `Don Quijote, Sancho Panza, Sherlock Holmes, Drácula, Frankenstein, Harry Potter, Gandalf,
Darth Vader, Yoda, Batman, Superman, Spider-Man, Hulk, Iron Man, Mickey Mouse, Pato Donald, Bugs Bunny,
Homer Simpson, Bart Simpson, Bob Esponja, Pikachu, Super Mario, Pac-Man, Mortadelo, Astérix, Obélix,
Tintín, Mafalda, Pinocho, Caperucita Roja, Blancanieves, Cenicienta, Peter Pan, Capitán Garfio,
Robin Hood, Rey Arturo, Merlín, Hércules, Zeus, Thor, Papá Noel, Ratoncito Pérez, Indiana Jones,
James Bond, Rocky Balboa, King Kong, Godzilla, Shrek, Nemo, Simba, Willy Wonka, Mary Poppins, Tarzán,
El Zorro, Jack Sparrow, Gollum, Heidi, Doraemon, Goku, Popeye, Snoopy, Garfield, Winnie the Pooh,
Gato con Botas, Aladdín, Pingu, Correcaminos, Wally, Barbie, Mr. Bean, Scooby-Doo, Pantera Rosa,
Buzz Lightyear, Woody, Elsa, Papá Pitufo`,

  // M · películas
  'Película': `Titanic, Star Wars, El Rey León, Toy Story, Jurassic Park, Tiburón, E.T., Matrix, El Padrino,
Regreso al futuro, Frozen, Los Cazafantasmas, Grease, Dirty Dancing, Pretty Woman, Forrest Gump,
Gladiator, Avatar, El Señor de los Anillos, Mamma Mia, Top Gun, Los Goonies, Solo en casa, Coco, Up,
Ocho apellidos vascos, La vida es bella, Casablanca, El mago de Oz, Pulp Fiction, Misión imposible,
Terminator, Alien, Rambo, Cadena perpetua, El exorcista, Bambi, Dumbo, La sirenita, El libro de la selva,
Mulán, Los Increíbles, Cars, Minions, Ghost, Los Vengadores, Kill Bill, Pesadilla antes de Navidad,
Psicosis, Lo que el viento se llevó, Ratatouille, Oppenheimer, Torrente,
Volver, Mar adentro, El laberinto del fauno, Los otros, Campeones`,

  // P · personas reales
  Persona: `Cristóbal Colón, Miguel de Cervantes, Pablo Picasso, Salvador Dalí, Frida Kahlo, Albert Einstein,
Marie Curie, Leonardo da Vinci, Napoleón, Cleopatra, Julio César, Mozart, Beethoven, Shakespeare,
Isaac Newton, Steve Jobs, Bill Gates, Walt Disney, Charles Chaplin, Marilyn Monroe, Elvis Presley,
Michael Jackson, Freddie Mercury, Madonna, Beyoncé, Rosalía, Lola Flores, Camarón, Antonio Banderas,
Penélope Cruz, Rafa Nadal, Carlos Alcaraz, Fernando Alonso, Pau Gasol, Andrés Iniesta, Leo Messi,
Cristiano Ronaldo, Maradona, Pelé, Michael Jordan, Usain Bolt, Alexia Putellas, Gandhi, Nelson Mandela,
Goya, Velázquez, Gaudí, Van Gogh, Neil Armstrong, Tutankamón, Coco Chanel, Agatha Christie,
Julio Iglesias, Alejandro Sanz, Shakira, Taylor Swift, Bad Bunny, Los Beatles, Queen, ABBA,
Leonardo DiCaprio, Brad Pitt, Tom Cruise, Karlos Arguiñano, Isabel la Católica, Frank Sinatra`,

  // L · lugares (reales o de ficción)
  Lugar: `Sevilla, Madrid, Barcelona, Granada, Cádiz, Málaga, Toledo, Salamanca, Bilbao, Valencia, Ibiza,
Tenerife, Mallorca, Gibraltar, Andorra, La Alhambra, La Giralda, Sagrada Familia, Puerta del Sol,
Torre del Oro, Plaza de España, Mezquita de Córdoba, Museo del Prado, Camino de Santiago, Sierra Nevada,
El Teide, Pirineos, Triana, Benidorm, Marbella, Guadalquivir, Mediterráneo, París, Torre Eiffel, Londres,
Big Ben, Roma, Coliseo, Venecia, Torre de Pisa, Vaticano, Atenas, Nueva York, Estatua de la Libertad,
Las Vegas, Hollywood, Gran Cañón, Machu Picchu, Amazonas, Río de Janeiro, Buenos Aires, Antártida,
Polo Norte, Sáhara, Pirámides de Egipto, Nilo, Taj Mahal, Gran Muralla China, Tokio, Everest, Australia,
Moscú, Muro de Berlín, Ámsterdam, Transilvania, Atlántida, Narnia, Hogwarts, Gotham, Luna, Marte,
Triángulo de las Bermudas, Alcatraz, Pompeya, Troya, Casa Blanca, Disneyland, Isla de Pascua, Hawái,
Caribe, Laponia, Santiago Bernabéu, Camp Nou`,

  // B · marcas
  Marca: `Coca-Cola, Fanta, Nutella, Chupa Chups, Cola Cao, Nocilla, Mercadona, El Corte Inglés, Zara, IKEA,
LEGO, Playmobil, Nintendo, PlayStation, Apple, Google, WhatsApp, Instagram, TikTok, Netflix, YouTube,
Spotify, Amazon, Disney, Ferrari, Seat, Mercedes, Tesla, Vespa, Cruzcampo, Mahou, McDonald's,
Burger King, Telepizza, Starbucks, Nike, Adidas, Puma, Converse, Kinder, Nesquik, Danone, Bimbo,
Pringles, Red Bull, Lacasitos, Donuts, Hacendado, Lidl, Primark, Decathlon, Movistar, Iberia, Renfe,
Correos, Samsung, Sony, Rolex, Ray-Ban, Louis Vuitton, Duracell, Tupperware, Post-it,
Phoskitos, Bollycao, Chocapic, Fairy, Mistol, Nespresso`,

  // W · cualquier cosa: obras, fiestas, eventos, juegos, canciones, programas…
  'Cualquier cosa': `La Gioconda, Las Meninas, El Guernica, La Biblia, Feria de Abril, Semana Santa, San Fermín,
La Tomatina, Las Fallas, Carnaval de Cádiz, Eurovisión, Juegos Olímpicos, Mundial de fútbol,
Tour de Francia, Champions League, Real Madrid, FC Barcelona, Real Betis, Sevilla FC, Atlético de Madrid,
Juego de Tronos, La Casa de Papel, Friends, Los Simpson, Operación Triunfo, Pasapalabra, Gran Hermano,
Macarena, Despacito, Bohemian Rhapsody, Cumpleaños feliz, Premios Óscar, Premio Nobel, Balón de Oro,
Excalibur, Santo Grial, Arca de Noé, Caballo de Troya, Big Bang, Lotería de Navidad, Halloween,
Nochevieja, Reyes Magos, San Valentín, Black Friday, Tetris, Minecraft, Fortnite, Parchís, Monopoly,
Trivial, Cubo de Rubik, Tamagotchi, Game Boy, Apolo 11, Seat 600, Toro de Osborne,
Mundial de 2010, Bitcoin, Wikipedia, Cuéntame, Verano Azul`,
};

const split = (s) => s.split(',').map((w) => w.trim()).filter(Boolean);

export const CATEGORIES = Object.keys(LISTAS);

// Lista plana. `t` reparte cada categoría en dos mitades (una por equipo): así dos Insiders
// que roban a la vez nunca reciben la misma palabra y ambos ven todas las categorías.
export const WORDS = Object.entries(LISTAS)
  .flatMap(([c, list]) => split(list).map((w, i) => ({ w, c, t: i % 2 })));

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Roba una carta: una palabra de cada categoría, sin repetir las ya jugadas en la partida.
// `used` = { w12: true, ... }
export function drawCard(team, used = {}) {
  const half = team === 'A' ? 0 : 1;
  const card = [];
  for (const c of shuffle([...CATEGORIES])) {
    const mine = WORDS.map((_, i) => i).filter((i) => WORDS[i].c === c && WORDS[i].t === half);
    const fresh = mine.filter((i) => !used['w' + i]);
    const pool = fresh.length ? fresh : mine;
    card.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return card;
}
