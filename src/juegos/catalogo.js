// Catálogo de juegos. Para añadir uno: crea su carpeta con ficha.js e index.jsx y regístralo aquí.
import triangulacion from './triangulacion/ficha.js';

export const FICHAS = [triangulacion];

// Las pantallas de cada juego se cargan solo al entrar en una partida suya
const CARGADORES = {
  triangulacion: () => import('./triangulacion/index.jsx'),
};

// Las salas antiguas no guardaban `game`: eran todas de Triangulación
export const fichaDe = (id) => FICHAS.find((f) => f.id === (id || 'triangulacion'));
export const cargarJuego = (id) => CARGADORES[id || 'triangulacion']().then((m) => m.default);
