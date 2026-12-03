# Biblioteca de juegos

Web estática con acceso de socios: eliges un juego y creas la sala. Publicada en
<https://jaen1.github.io/biblioteca/>.

- Usa el mismo proyecto de Firebase que los juegos (`triangulacion-bb1cb`) y el mismo dominio,
  así que la sesión iniciada aquí la reconocen los juegos.
- **Solo los socios crean salas.** No basta con tener cuenta: las reglas de la base de datos exigen
  estar en `members/{uid}`. Los invitados entran a las partidas sin cuenta, con el enlace o el código.

## Dar de alta a un socio

1. Firebase → Authentication → Usuarios → **Agregar usuario**. Correo real o inventado
   (`nombre@biblioteca.local`) y contraseña.
   - Con correo `nombre@biblioteca.local`, en la biblioteca basta con escribir `nombre` como usuario.
2. Copia su **UID** de la lista de usuarios.
3. Realtime Database → Datos → nodo `members` → añade `UID: "Nombre"`.

Para quitar a alguien, borra su entrada de `members` (o desactiva el usuario).

Si alguien entra con una cuenta que no está en `members`, la biblioteca le muestra su UID para que
se lo pase al administrador.

## Panel de salas

Debajo del catálogo, los socios ven las salas abiertas en tiempo real: fase, ronda, marcador y
jugadores (conectados o no). Desde ahí se puede:

- **Cerrar sala**: se borra para todos, junto con sus pistas secretas. Los jugadores ven «Sala cerrada».
- **Cerrar las salas sin nadie conectado**: limpieza rápida.
- **Expulsar** a un jugador: sale de la sala y no puede volver a entrar en ella. Si era el Insider de la
  ronda en curso, la ronda vuelve a empezar con otro Insider (las cartas se reparten de nuevo).

Las acciones piden pulsar dos veces para confirmar. Las reglas de la base de datos solo las permiten a socios.

## Añadir un juego

Edita `src/games.js`. El juego recibe `?crear` en la URL y crea la sala con la sesión iniciada.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Cada push a `main` se publica con GitHub Actions.
