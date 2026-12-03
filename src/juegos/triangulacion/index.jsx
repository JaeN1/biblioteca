// Pantallas de Triangulación una vez lanzada la partida.
// El núcleo se encarga de la sala, los asientos y el lanzamiento; aquí solo vive el juego.
import { useEffect, useRef } from 'preact/hooks';
import { Score } from './componentes.jsx';
import { turnKey } from './logica.js';
import { fulfilReveal } from './acciones.js';
import { WriteScreen } from './pantallas/Escribir.jsx';
import { GuessScreen } from './pantallas/Adivinar.jsx';
import { GameEnd, TurnEnd } from './pantallas/Resultados.jsx';

export default function Triangulacion(props) {
  const { net, code, room, secret } = props;
  const s = room.state || {};
  useInsiderDuty(net, code, s, secret);
  return (
    <>
      {s.score && <div class="game-score"><Score score={s.score} target={s.cfg?.target} /></div>}
      {s.phase === 'write' && <WriteScreen {...props} />}
      {s.phase === 'guess' && <GuessScreen {...props} />}
      {s.phase === 'turnEnd' && <TurnEnd {...props} />}
      {s.phase === 'gameEnd' && <GameEnd {...props} />}
    </>
  );
}

// El móvil del Insider del turno responde a las peticiones de destapar pistas.
// Es lo que mantiene las pistas en secreto sin servidor propio.
function useInsiderDuty(net, code, state, secret) {
  const busy = useRef(null);
  const req = state?.phase === 'guess' && state.turnInsider === net?.uid ? state.request?.letter : null;
  const id = req ? `${turnKey(state)}-${req}` : null;
  useEffect(() => {
    if (!id || !secret || busy.current === id) return;
    busy.current = id;
    fulfilReveal(net, code, state, secret)
      .catch((e) => console.error('[insider] reveal', e))
      .finally(() => { if (busy.current === id) busy.current = null; });
  }, [id, secret]);
}
