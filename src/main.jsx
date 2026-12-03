import { render } from 'preact';
import '@fontsource/permanent-marker/latin-400.css';
import './estilos.css';
import { App } from './app.jsx';

render(<App />, document.getElementById('app'));

// PWA: se puede instalar en la pantalla de inicio del móvil
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
