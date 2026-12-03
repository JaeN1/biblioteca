// Mensajes posibles, en 6 categorías. Cada carta trae una palabra de cada categoría
// y el Insider elige una. Lista propia (no son las cartas del juego original).
// Criterio: nombres conocidos por casi todo el mundo, nada rebuscado.
// Para añadir o quitar palabras, edita las listas (separadas por comas).
// La categoría se muestra a todos en el «modo casual».

const LISTAS = {
  // C · personajes de ficción
  Personaje: `Don Quijote, Sancho Panza, Sherlock Holmes, Drácula, Frankenstein, Harry Potter, Gandalf,
Darth Vader, Yoda, Batman, Superman, Spider-Man, Hulk, Iron Man, Mickey Mouse, Pato Donald,
Bugs Bunny, Homer Simpson, Bart Simpson, Bob Esponja, Pikachu, Super Mario, Pac-Man, Mortadelo,
Astérix, Obélix, Tintín, Mafalda, Pinocho, Caperucita Roja, Blancanieves, Cenicienta, Peter Pan,
Capitán Garfio, Robin Hood, Rey Arturo, Merlín, Hércules, Zeus, Thor, Papá Noel, Ratoncito Pérez,
Indiana Jones, James Bond, Rocky Balboa, King Kong, Godzilla, Shrek, Nemo, Simba, Willy Wonka,
Mary Poppins, Tarzán, El Zorro, Jack Sparrow, Gollum, Heidi, Doraemon, Goku, Popeye, Snoopy,
Garfield, Winnie the Pooh, Gato con Botas, Aladdín, Pingu, Correcaminos, Wally, Barbie, Mr. Bean,
Scooby-Doo, Pantera Rosa, Buzz Lightyear, Woody, Elsa, Papá Pitufo, Pippi Calzaslargas,
Ana de las Tejas Verdes, Marco, Tío Gilito, Pluto, Goofy, Minnie Mouse, Piolín, Silvestre,
Pato Lucas, Pedro Picapiedra, Pablo Mármol, Yogui, Tom y Jerry, Coyote, Pocoyó, Peppa Pig,
Dora la Exploradora, Bob el Constructor, Naruto, Sailor Moon, Oliver y Benji, Mazinger Z,
Wonder Woman, Capitán América, Joker, Catwoman, Robin, Lobezno, Lara Croft, Sonic, Link, Zelda,
Kirby, Donkey Kong, Lisa Simpson, Marge Simpson, Mr. Burns, Patricio Estrella, Calamardo,
Chewbacca, Luke Skywalker, Princesa Leia, R2-D2, C-3PO, Frodo, Legolas, Dumbledore, Voldemort,
Hermione, Ron Weasley, Hagrid, Cruella de Vil, Maléfica, Úrsula, Rapunzel, Bella Durmiente, Bestia,
Mufasa, Timón, Pumba, Dory, Rayo McQueen, Stitch, Olaf, Asno, Fiona, Pantera Negra, Thanos, Groot,
Zipi y Zape, Superlópez, Carpanta, Capitán Trueno, Don Juan Tenorio, Lazarillo, Celestina,
Dulcinea, Rocinante, Pegaso, Medusa, Ulises, Aquiles, Poseidón, Cupido, Wall-E`,

  // M · películas
  'Película': `Titanic, Star Wars, El Rey León, Toy Story, Jurassic Park, Tiburón, E.T., Matrix, El Padrino,
Regreso al futuro, Frozen, Los Cazafantasmas, Grease, Dirty Dancing, Pretty Woman, Forrest Gump,
Gladiator, Avatar, El Señor de los Anillos, Mamma Mia, Top Gun, Los Goonies, Solo en casa, Coco,
Up, Ocho apellidos vascos, La vida es bella, Casablanca, El mago de Oz, Pulp Fiction,
Misión imposible, Terminator, Alien, Rambo, Cadena perpetua, El exorcista, Bambi, Dumbo,
La sirenita, El libro de la selva, Mulán, Los Increíbles, Cars, Minions, Ghost, Los Vengadores,
Kill Bill, Pesadilla antes de Navidad, Psicosis, Lo que el viento se llevó, Ratatouille,
Oppenheimer, Torrente, Volver, Mar adentro, El laberinto del fauno, Los otros, Campeones, Jumanji,
Matilda, Mrs. Doubtfire, Notting Hill, Love Actually, Batman Begins, El caballero oscuro,
Black Panther, Avengers: Endgame, Las crónicas de Narnia, El Hobbit, Interstellar, Origen,
Parque Jurásico, En busca del arca perdida, Ciudadano Kane, Vértigo, Encuentros en la tercera fase,
Karate Kid, Footloose, Flashdance, Fiebre del sábado noche, Sonrisas y lágrimas, West Side Story,
La La Land, El gran showman, Moulin Rouge, Chicago, Ghostbusters, Gremlins, Beetlejuice,
Eduardo Manostijeras, Charlie y la fábrica de chocolate, Alicia en el País de las Maravillas,
La Bella y la Bestia, Pocahontas, El jorobado de Notre Dame, Lilo y Stitch, Vaiana, Enredados,
Del revés, Monstruos S.A., Kung Fu Panda, Madagascar, Ice Age, Mi vecino Totoro,
El viaje de Chihiro, Amélie, Todo sobre mi madre, Abre los ojos, Tesis, Celda 211, El orfanato,
REC, Lo imposible, Los lunes al sol, El día de la bestia, Airbag, Atraco a las tres, Bienvenido,
Mister Marshall, Padre no hay más que uno, Tadeo Jones, Arrugas, Toc toc`,

  // P · personas reales
  Persona: `Cristóbal Colón, Miguel de Cervantes, Pablo Picasso, Salvador Dalí, Frida Kahlo, Albert Einstein,
Marie Curie, Leonardo da Vinci, Napoleón, Cleopatra, Julio César, Mozart, Beethoven, Shakespeare,
Isaac Newton, Steve Jobs, Bill Gates, Walt Disney, Charles Chaplin, Marilyn Monroe, Elvis Presley,
Michael Jackson, Freddie Mercury, Madonna, Beyoncé, Rosalía, Lola Flores, Camarón,
Antonio Banderas, Penélope Cruz, Rafa Nadal, Carlos Alcaraz, Fernando Alonso, Pau Gasol,
Andrés Iniesta, Leo Messi, Cristiano Ronaldo, Maradona, Pelé, Michael Jordan, Usain Bolt,
Alexia Putellas, Gandhi, Nelson Mandela, Goya, Velázquez, Gaudí, Van Gogh, Neil Armstrong,
Tutankamón, Coco Chanel, Agatha Christie, Julio Iglesias, Alejandro Sanz, Shakira, Taylor Swift,
Bad Bunny, Los Beatles, Queen, ABBA, Leonardo DiCaprio, Brad Pitt, Tom Cruise, Karlos Arguiñano,
Isabel la Católica, Frank Sinatra, Lady Gaga, Rihanna, Adele, Ed Sheeran, Elton John, David Bowie,
Bob Marley, John Lennon, Paul McCartney, Mick Jagger, Bruce Springsteen, Whitney Houston,
Celine Dion, Britney Spears, Justin Bieber, Enrique Iglesias, Ricky Martin, Jennifer Lopez,
Luis Miguel, Juanes, Pablo Alborán, Aitana, Melendi, David Bisbal, Estopa, Joaquín Sabina,
Joan Manuel Serrat, Raphael, Rocío Jurado, Isabel Pantoja, Paco de Lucía, Sara Baras,
Antonio Gades, Alejandro Amenábar, Pedro Almodóvar, Javier Bardem, Santiago Segura, Paz Vega,
Úrsula Corberó, Mario Casas, Belén Rueda, José Mota, Chiquito de la Calzada, Martes y Trece,
Florentino Pérez, Iker Casillas, Sergio Ramos, Fernando Torres, Raúl, Xavi, Gerard Piqué,
Mireia Belmonte, Carolina Marín, Marc Márquez, Valentino Rossi, Ayrton Senna, Michael Schumacher,
Lewis Hamilton, Roger Federer, Novak Djokovic, Tiger Woods, Muhammad Ali, Mike Tyson, Kobe Bryant,
LeBron James, Diego Simeone, Pep Guardiola, José Mourinho, Zinedine Zidane, Ronaldinho,
Johan Cruyff, Di Stéfano, Kylian Mbappé, Lamine Yamal, Charles Darwin, Galileo, Nikola Tesla,
Thomas Edison, Stephen Hawking, Sigmund Freud, Karl Marx, Martin Luther King, Abraham Lincoln,
Juana de Arco, Marco Polo, Hernán Cortés, Magallanes, Elcano, El Cid, Viriato, Don Pelayo,
Felipe II, Carlos V, Isabel II de Inglaterra, Lady Di, Jane Austen, Edgar Allan Poe, Julio Verne,
Gabriel García Márquez, Federico García Lorca, Antonio Machado, Pérez-Reverte`,

  // L · lugares (reales o de ficción)
  Lugar: `Sevilla, Madrid, Barcelona, Granada, Cádiz, Málaga, Toledo, Salamanca, Bilbao, Valencia, Ibiza,
Tenerife, Mallorca, Gibraltar, Andorra, La Alhambra, La Giralda, Sagrada Familia, Puerta del Sol,
Torre del Oro, Plaza de España, Mezquita de Córdoba, Museo del Prado, Camino de Santiago,
Sierra Nevada, El Teide, Pirineos, Triana, Benidorm, Marbella, Guadalquivir, Mediterráneo, París,
Torre Eiffel, Londres, Big Ben, Roma, Coliseo, Venecia, Torre de Pisa, Vaticano, Atenas,
Nueva York, Estatua de la Libertad, Las Vegas, Hollywood, Gran Cañón, Machu Picchu, Amazonas,
Río de Janeiro, Buenos Aires, Antártida, Polo Norte, Sáhara, Pirámides de Egipto, Nilo, Taj Mahal,
Gran Muralla China, Tokio, Everest, Australia, Moscú, Muro de Berlín, Ámsterdam, Transilvania,
Atlántida, Narnia, Hogwarts, Gotham, Luna, Marte, Triángulo de las Bermudas, Alcatraz, Pompeya,
Troya, Casa Blanca, Disneyland, Isla de Pascua, Hawái, Caribe, Laponia, Santiago Bernabéu,
Camp Nou, Córdoba, Zaragoza, Murcia, Alicante, San Sebastián, Santander, Oviedo, Gijón, A Coruña,
Vigo, Santiago de Compostela, Pamplona, Logroño, Burgos, León, Segovia, Ávila, Cuenca, Cáceres,
Mérida, Badajoz, Huelva, Jerez, Almería, Jaén, Lanzarote, Fuerteventura, Gran Canaria, Menorca,
Formentera, Ceuta, Melilla, Portugal, Lisboa, Oporto, Francia, Italia, Alemania, Grecia, Suiza,
Noruega, Islandia, Irlanda, Escocia, Holanda, Bruselas, Viena, Praga, Budapest, Estambul, Dubái,
Egipto, Marruecos, Marrakech, Japón, China, India, Tailandia, Bali, Nueva Zelanda, Canadá, México,
Cuba, La Habana, Argentina, Patagonia, Chile, Perú, Brasil, Miami, California, San Francisco,
Golden Gate, Texas, Alaska, Polo Sur, Kilimanjaro, Mont Blanc, Alpes, Himalaya, Sahara, Amazonia,
Galápagos, Cataratas del Niágara, Chichén Itzá, Stonehenge, Acrópolis, Partenón, Coliseo romano,
Fontana di Trevi, Louvre, Arco del Triunfo, Notre Dame, Versalles, Montmartre, Buckingham,
Tower Bridge, Abbey Road, Wall Street, Times Square, Central Park, Broadway, Pentágono, Área 51,
Silicon Valley, Mordor, Springfield, País de Nunca Jamás, Ciudad Esmeralda, Olimpo, Infierno,
Paraíso, El Dorado, Retiro, Gran Vía, Rastro, Plaza Mayor, Montjuïc, Park Güell, Ramblas,
Alcázar de Sevilla, Caminito del Rey, Doñana, Picos de Europa, Ordesa, Costa del Sol, Costa Brava,
Rías Baixas, Lagos de Covadonga, Cabo de Gata, Montserrat, Covadonga, Atapuerca, Altamira`,

  // B · marcas
  Marca: `Coca-Cola, Fanta, Nutella, Chupa Chups, Cola Cao, Nocilla, Mercadona, El Corte Inglés, Zara, IKEA,
LEGO, Playmobil, Nintendo, PlayStation, Apple, Google, WhatsApp, Instagram, TikTok, Netflix,
YouTube, Spotify, Amazon, Disney, Ferrari, Seat, Mercedes, Tesla, Vespa, Cruzcampo, Mahou,
McDonald's, Burger King, Telepizza, Starbucks, Nike, Adidas, Puma, Converse, Kinder, Nesquik,
Danone, Bimbo, Pringles, Red Bull, Lacasitos, Donuts, Hacendado, Lidl, Primark, Decathlon,
Movistar, Iberia, Renfe, Correos, Samsung, Sony, Rolex, Ray-Ban, Louis Vuitton, Duracell,
Tupperware, Post-it, Phoskitos, Bollycao, Chocapic, Fairy, Mistol, Nespresso, Pepsi, 7Up, Sprite,
Aquarius, Trina, Kas, Schweppes, Estrella Galicia, Estrella Damm, Heineken, Corona, Moët,
Freixenet, Codorníu, Nescafé, Nestlé, Milka, Toblerone, Ferrero Rocher, Kit Kat, Twix, Mars, M&M's,
Oreo, Príncipe, Filipinos, Conguitos, Huesitos, Haribo, Mentos, Trident, Chicles Boomer, Calippo,
Magnum, Frigo, Cornetto, Big Mac, KFC, Domino's, Pizza Hut, Subway, 100 Montaditos, Rodilla,
Carrefour, Alcampo, Día, Eroski, Mango, Stradivarius, Bershka, Pull&Bear, Massimo Dutti, Desigual,
Levi's, H&M, Gucci, Prada, Versace, Dior, Zara Home, Leroy Merlin, MediaMarkt, Fnac, AliExpress,
eBay, Wallapop, Glovo, Uber, Cabify, Airbnb, Booking, Ryanair, Vueling, BlaBlaCar, Facebook,
Twitter, Telegram, Snapchat, Twitch, Microsoft, Windows, Xbox, Sega, Atari, Huawei, Xiaomi, LG,
Philips, Bosch, Dyson, Thermomix, Roomba, Volkswagen, Renault, Peugeot, Toyota, BMW, Audi, Porsche,
Lamborghini, Harley-Davidson, Cupra, Repsol, Cepsa, BBVA, CaixaBank, ONCE, Loterías, Visa,
Mastercard, PayPal, Nancy, Scalextric, Cinexin, Hot Wheels, Nerf, Furby, Nivea, Colgate, Gillette,
Kleenex, Scotch, Velcro, Tippex, Bic, Staedtler, Moleskine`,

  // W · cualquier cosa: obras, fiestas, eventos, juegos, canciones, programas…
  'Cualquier cosa': `La Gioconda, Las Meninas, El Guernica, La Biblia, Feria de Abril, Semana Santa, San Fermín,
La Tomatina, Las Fallas, Carnaval de Cádiz, Eurovisión, Juegos Olímpicos, Mundial de fútbol,
Tour de Francia, Champions League, Real Madrid, FC Barcelona, Real Betis, Sevilla FC,
Atlético de Madrid, Juego de Tronos, La Casa de Papel, Friends, Los Simpson, Operación Triunfo,
Pasapalabra, Gran Hermano, Macarena, Despacito, Bohemian Rhapsody, Cumpleaños feliz, Premios Óscar,
Premio Nobel, Balón de Oro, Excalibur, Santo Grial, Arca de Noé, Caballo de Troya, Big Bang,
Lotería de Navidad, Halloween, Nochevieja, Reyes Magos, San Valentín, Black Friday, Tetris,
Minecraft, Fortnite, Parchís, Monopoly, Trivial, Cubo de Rubik, Tamagotchi, Game Boy, Apolo 11,
Seat 600, Toro de Osborne, Mundial de 2010, Bitcoin, Wikipedia, Cuéntame, Verano Azul,
Juego de la Oca, Ajedrez, Dominó, Mus, Póker, Bingo, Cluedo, Scrabble, Pictionary, Jenga, Uno,
Twister, Catan, Carcassonne, Dixit, Virus, Dobble, Hundir la flota, Tres en raya,
Piedra papel o tijera, Escondite, Pilla pilla, Super Mario Bros, Pokémon, Los Sims, GTA,
Call of Duty, FIFA, Candy Crush, Wordle, Grand Prix, El Hormiguero, Saber y ganar, Supervivientes,
MasterChef, La Voz, Un, dos, tres, El precio justo, Barrio Sésamo, Los Fruittis, David el Gnomo,
Bola de Dragón, Médico de familia, Aquí no hay quien viva, La que se avecina, Los Serrano,
Física o Química, Élite, Stranger Things, Breaking Bad, Los Soprano, The Office, Squid Game,
Black Mirror, Lost, Prison Break, Sexo en Nueva York, Cumbres borrascosas, Romeo y Julieta, Hamlet,
La Odisea, La Ilíada, El Principito, Cien años de soledad, Platero y yo, Las mil y una noches,
Los tres cerditos, Ricitos de Oro, Cuento de Navidad, El Grinch, Ave María, Imagine, Yesterday,
Thriller, Like a Virgin, We Are the Champions, Highway to Hell, Smells Like Teen Spirit, La bamba,
Asereje, Bailando, Waka Waka, Paquito el Chocolatero, Y viva España,
Sevilla tiene un color especial, Flamenco, Sevillanas, Corpus Christi, Moros y Cristianos,
Sanfermines, Hogueras de San Juan, Batalla del Vino, Festival de Benicàssim, Primavera Sound,
Mad Cool, Rock in Rio, Woodstock, Super Bowl, Wimbledon, Roland Garros, NBA, Fórmula 1, Dakar,
Vuelta a España, Copa del Rey, Derbi sevillano, Selección española, La Roja, Mundial de Sudáfrica,
Eurocopa, Juegos de Barcelona 92, Expo 92, Cobi, Curro, Naranjito, Torre de Babel, Sputnik, Hubble,
Estación Espacial, Telescopio James Webb, Rover Curiosity, Dolly la oveja, Spotify Wrapped,
Inteligencia artificial, ChatGPT, Internet, Wifi, Bluetooth, GPS, Rayos X, Penicilina,
Teoría de la relatividad, Ley de la gravedad, Tabla periódica, Sistema Solar, Vía Láctea,
Agujero negro, Dinosaurios, Tyrannosaurus Rex, Mamut, Yeti, Monstruo del Lago Ness, Pie Grande,
Ovni`,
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
