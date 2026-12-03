// Pega aquí la configuración web de tu proyecto Firebase
// (Consola de Firebase → Configuración del proyecto → Tus apps → App web).
//
// Estos valores NO son secretos: van en el código del navegador en cualquier app web
// con Firebase. Lo que protege los datos son las reglas de database.rules.json.
//
// Mientras apiKey esté vacío (o con ?demo en la URL), la app arranca en MODO DEMO: todo funciona en un
// mismo navegador, abriendo varias pestañas (cada pestaña es un jugador).
export const firebaseConfig = {
  apiKey: 'AIzaSyA6NK2g4oqGU1zQGlooAEspxnETjwUW2dU',
  authDomain: 'triangulacion-bb1cb.firebaseapp.com',
  databaseURL: 'https://triangulacion-bb1cb-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'triangulacion-bb1cb',
  appId: '1:570398927193:web:70629038de48ba30550448',
};
