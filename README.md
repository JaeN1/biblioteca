# Biblioteca de juegos

La sala de estar común de los juegos: <https://jaen1.github.io/biblioteca/>

1. Cualquiera entra poniendo **su nombre**, sin cuenta (sesión anónima de Firebase).
2. Arriba se ve quién está **conectado** y qué hace: en espera, mirando un juego o sentado en una sala.
3. Cada juego se abre en una ventana con su descripción y sus reglas.
4. El organizador pulsa **Acceso admin** e inicia sesión con su usuario de socio.
5. El admin **abre una sala** de un juego; aparece en «Salas», debajo de los conectados.
6. Los jugadores **se sientan** en el equipo A o B (se pueden cambiar o levantar).
7. El admin ajusta las opciones y pulsa **Lanzar partida**: todos los sentados pasan al juego a la vez.

El admin también puede cerrar salas (una a una o las que no tienen a nadie conectado), expulsar
jugadores y preparar otra partida en la misma sala cuando termina. Todo esto lo controlan las
reglas de la base de datos (`database.rules.json` del repositorio `triangulacion`), no solo la web.

## Dar de alta a un socio

1. Firebase → Authentication → Usuarios → **Agregar usuario**. Correo real o inventado
   (`nombre@biblioteca.local`) y contraseña.
   - Con correo `nombre@biblioteca.local`, en la biblioteca basta con escribir `nombre` como usuario.
2. Copia su **UID** de la lista de usuarios.
3. Realtime Database → Datos → nodo `members` → añade `UID: "Nombre"`.

Para quitar a alguien, borra su entrada de `members` (o desactiva el usuario).

Si alguien entra con una cuenta que no está en `members`, la biblioteca le muestra su UID para que
se lo pase al administrador.

## Añadir un juego

Edita `src/games.js` (ficha, reglas, límites por equipo y opciones). `src/logic.js` replica el arranque de la partida de Triangulación; un juego nuevo necesitará su propia versión.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Cada push a `main` se publica con GitHub Actions.
