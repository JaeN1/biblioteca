// Vista de tele sin emparejar (#/tv o …/tv): enseña un código de 4 letras en grande.
// Un socio lo escribe en la sala («📺 Pantallas» → «Conectar tele») y la app la lleva sola a #/pantalla/CODIGO.
import { useEffect, useState } from 'preact/hooks';
import { cleanName, nuevoPin } from '../nucleo/salas.js';

export function Tele({ net, name }) {
  const [pin, setPin] = useState(null);

  // Modo pantalla: ocupa todo el ancho y sin cabecera
  useEffect(() => { document.body.classList.add('modo-pantalla'); return () => document.body.classList.remove('modo-pantalla'); }, []);

  // Reserva un código libre en emparejar/{PIN} (se borra solo al desconectarse)
  useEffect(() => {
    let entry = null, unsub = null, intentos = 0, vivo = true;
    const parar = () => { unsub?.(); unsub = null; entry?.stop(); entry = null; };
    const empezar = () => {
      if (!vivo || ++intentos > 8) return;
      const p = nuevoPin();
      entry = net.presenceEntry(`emparejar/${p}`, { uid: net.uid, name: cleanName(name) || 'Tele' });
      unsub = net.subscribe(`emparejar/${p}`, (v) => {
        if (!vivo) return;
        if (v?.uid === net.uid) setPin(p);
        else if (v?.uid) { parar(); setPin(null); empezar(); } // ese código ya lo tiene otra tele
      });
    };
    empezar();
    return () => { vivo = false; parar(); };
  }, [net]);

  const dir = `${location.host}${location.pathname.replace(/index\.html$/, '').replace(/tv\/?$/i, '')}tv`;
  return (
    <main class="board board-lobby tele">
      <div class="tele-box">
        <p class="label">LudotecAPP · código de esta tele</p>
        <div class="big-code board-code" data-pin={pin || ''}>{pin || '····'}</div>
        <p class="tele-help">En el móvil del organizador: abre la sala → <b>📺 Pantallas</b> → escribe este código → <b>Conectar tele</b>.</p>
        <p class="hint">Guarda <b>{dir}</b> en los favoritos de la tele y no tendrás que volver a escribirla.</p>
      </div>
    </main>
  );
}
