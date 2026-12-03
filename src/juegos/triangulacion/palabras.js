// Mensajes posibles: nombres propios de personas, personajes, lugares y cosas.
// Lista propia (no son las cartas del juego original). Añade o quita lo que quieras:
// basta con mantener el formato. Las categorías se muestran en el «modo casual».

const PERSONAS = `Cristóbal Colón, Miguel de Cervantes, Pablo Picasso, Salvador Dalí, Federico García Lorca,
Frida Kahlo, Albert Einstein, Marie Curie, Leonardo da Vinci, Napoleón, Cleopatra, Julio César,
Isabel la Católica, Mozart, Beethoven, Shakespeare, Charles Darwin, Isaac Newton, Galileo Galilei,
Nikola Tesla, Steve Jobs, Walt Disney, Charles Chaplin, Marilyn Monroe, Elvis Presley, Michael Jackson,
Freddie Mercury, Madonna, Rosalía, Camarón de la Isla, Lola Flores, Paco de Lucía, Rocío Jurado,
Antonio Banderas, Penélope Cruz, Pedro Almodóvar, Rafa Nadal, Fernando Alonso, Pau Gasol, Andrés Iniesta,
Leo Messi, Cristiano Ronaldo, Diego Maradona, Pelé, Michael Jordan, Usain Bolt, Serena Williams,
Seve Ballesteros, Miguel Induráin, Gandhi, Nelson Mandela, Martin Luther King, Abraham Lincoln,
Velázquez, Goya, Antonio Gaudí, Joan Miró, Van Gogh, Miguel Ángel, Ramón y Cajal, Neil Armstrong,
Yuri Gagarin, Amelia Earhart, Hernán Cortés, Juan Sebastián Elcano, Marco Polo, Tutankamón,
Alejandro Magno, Aristóteles, Sigmund Freud, Coco Chanel, Agatha Christie, Gabriel García Márquez,
Pablo Neruda, Antonio Machado, Gustavo Adolfo Bécquer, Murillo, El Cid, Julio Iglesias, Raphael,
Alejandro Sanz, Shakira, Taylor Swift, Los Beatles, Queen, Mecano, ABBA, The Rolling Stones`;

const PERSONAJES = `Don Quijote, Sancho Panza, Dulcinea, Lazarillo de Tormes, Don Juan Tenorio, Sherlock Holmes,
Drácula, Frankenstein, Harry Potter, Gandalf, Frodo, Darth Vader, Luke Skywalker, Yoda, Batman,
Superman, Spider-Man, Wonder Woman, Mickey Mouse, Pato Donald, Bugs Bunny, Homer Simpson, Bart Simpson,
Bob Esponja, Pikachu, Super Mario, Pac-Man, Lara Croft, Mortadelo, Filemón, Zipi y Zape, Astérix,
Obélix, Tintín, Mafalda, Pinocho, Caperucita Roja, Blancanieves, Cenicienta, Peter Pan, Capitán Garfio,
Robin Hood, Rey Arturo, Merlín, Hércules, Zeus, Ulises, Aquiles, Medusa, Thor, Papá Noel,
Ratoncito Pérez, Reyes Magos, Indiana Jones, James Bond, Rocky Balboa, Terminator, King Kong, Godzilla,
Shrek, Nemo, Simba, Willy Wonka, Mary Poppins, Tarzán, El Zorro, Jack Sparrow, Forrest Gump, Gollum,
Heidi, Doraemon, Goku, Popeye, Snoopy, Winnie the Pooh, Alicia en el País de las Maravillas,
Gato con Botas, Aladdín, Torrente, Pingu, Correcaminos, Wally, Barbie`;

const LUGARES = `Sevilla, Madrid, Barcelona, Granada, Cádiz, Málaga, Toledo, Salamanca, Santiago de Compostela,
Bilbao, Valencia, Ibiza, Tenerife, Lanzarote, Mallorca, Gibraltar, Andorra, La Alhambra, La Giralda,
Sagrada Familia, El Escorial, Puerta del Sol, Torre del Oro, Plaza de España, Mezquita de Córdoba,
Museo del Prado, Museo Guggenheim, Camino de Santiago, Sierra Nevada, Doñana, El Teide, Pirineos,
Triana, Benidorm, Marbella, Guadalquivir, Mediterráneo, París, Torre Eiffel, Londres, Big Ben, Roma,
Coliseo, Venecia, Torre de Pisa, Vaticano, Atenas, Partenón, Nueva York, Estatua de la Libertad,
Las Vegas, Hollywood, Gran Cañón, Cataratas del Niágara, Machu Picchu, Chichén Itzá, Amazonas,
Río de Janeiro, Buenos Aires, Antártida, Polo Norte, Sáhara, Pirámides de Guiza, Nilo, Taj Mahal,
Gran Muralla China, Tokio, Monte Fuji, Everest, Ópera de Sídney, Moscú, Muro de Berlín, Ámsterdam,
Stonehenge, Transilvania, Atlántida, Narnia, Hogwarts, Mordor, Gotham, El Dorado, Luna, Marte,
Triángulo de las Bermudas, Alcatraz, Pompeya, Troya, Casa Blanca, Disneyland, Isla de Pascua`;

const COSAS = `La Gioconda, Las Meninas, El Guernica, La Biblia, Titanic, Coca-Cola, Nutella, Chupa Chups, Cola Cao,
Nocilla, Mercadona, El Corte Inglés, Zara, IKEA, LEGO, Playmobil, Monopoly, Tetris, Minecraft,
Trivial Pursuit, Parchís, Cubo de Rubik, PlayStation, iPhone, Google, WhatsApp, Instagram, Netflix,
Wikipedia, Ferrari, Seat 600, Vespa, Concorde, Apolo 11, Feria de Abril, Semana Santa, San Fermín,
La Tomatina, Las Fallas, Carnaval de Cádiz, Eurovisión, Juegos Olímpicos, Tour de Francia, Super Bowl,
Champions League, Real Madrid, FC Barcelona, Real Betis, Sevilla FC, Atlético de Madrid, Juego de Tronos,
La Casa de Papel, Star Wars, El Señor de los Anillos, Matrix, Tiburón, E.T., Toy Story, Friends,
Operación Triunfo, Pasapalabra, Verano Azul, Macarena, Despacito, Bohemian Rhapsody, Thriller,
Premios Óscar, Premio Nobel, Balón de Oro, Excalibur, Santo Grial, Arca de Noé, Caballo de Troya,
Big Bang, Lotería de Navidad, Halloween, Bitcoin, YouTube, Spotify, Tamagotchi, Game Boy, Walkman,
Kinder Sorpresa, Cruzcampo, Toro de Osborne, AVE`;

const split = (s) => s.split(',').map((w) => w.trim()).filter(Boolean);

export const CATEGORIES = ['Persona', 'Personaje', 'Lugar', 'Cosa'];

// Lista plana. `t` reparte cada categoría en dos mitades (una por equipo): así dos Insiders
// que roban a la vez nunca reciben la misma palabra y ambos ven todas las categorías.
export const WORDS = [PERSONAS, PERSONAJES, LUGARES, COSAS]
  .flatMap((list, c) => split(list).map((w, i) => ({ w, c: CATEGORIES[c], t: i % 2 })));

// Roba una carta de 6 mensajes. `used` = { w12: true, ... } con los ya jugados en la partida
export function drawCard(team, used = {}, size = 6) {
  const half = team === 'A' ? 0 : 1;
  const mine = WORDS.map((_, i) => i).filter((i) => WORDS[i].t === half);
  let pool = mine.filter((i) => !used['w' + i]);
  if (pool.length < size) pool = mine;
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Como mucho 2 por categoría para que la carta sea variada
  const count = {};
  const card = [];
  for (const i of pool) {
    const c = WORDS[i].c;
    if ((count[c] || 0) >= 2) continue;
    count[c] = (count[c] || 0) + 1;
    card.push(i);
    if (card.length === size) break;
  }
  for (const i of pool) { if (card.length >= size) break; if (!card.includes(i)) card.push(i); }
  return card;
}
