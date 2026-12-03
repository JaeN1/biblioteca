import { firebaseConfig } from './config.js';

// Elige el backend:
//  - ?emu        → emuladores locales de Firebase
//  - ?demo       → modo demo en el navegador (también si config.js está vacío)
//  - por defecto → Firebase real
export async function connect() {
  const params = new URLSearchParams(location.search);
  if (params.has('emu')) {
    const { createFirebaseNet } = await import('./firebase.js');
    const host = params.get('emu') || '127.0.0.1';
    return createFirebaseNet({
      apiKey: 'demo-key',
      projectId: 'demo-biblioteca',
      databaseURL: `http://${host}:9000/?ns=demo-biblioteca`,
      authDomain: 'demo-biblioteca.firebaseapp.com',
    }, { emulatorHost: host });
  }
  if (firebaseConfig.apiKey && !params.has('demo')) {
    const { createFirebaseNet } = await import('./firebase.js');
    return createFirebaseNet(firebaseConfig);
  }
  const { createDemoNet } = await import('./demo.js');
  return createDemoNet();
}
