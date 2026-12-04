// Cambiar de juego sin cerrar la sala (solo organizadores, en la sala de espera).
// Lo usan la vista de sala y la tarjeta de sala de la portada.
import { useEffect, useState } from 'preact/hooks';
import { FICHAS, fichaDe } from '../juegos/catalogo.js';
import { grupos } from '../nucleo/asientos.js';
import { phaseOf, recolocarme } from '../nucleo/salas.js';

// Cambiar de juego sin cerrar la sala (solo organizadores, en la sala de espera)
export function CambiarJuego({ ficha, room, onChange, compacto }) {
  const [abierto, setAbierto] = useState(false);
  const n = Object.keys(room.players || {}).length;
  // ¿Cabéis todos? (con las opciones por defecto o activando las que amplían asientos, p. ej. la extensión de The Mind)
  const cabe = (f) => {
    const todoSi = Object.fromEntries((f.opciones || []).filter((o) => o.tipo === 'si-no').map((o) => [o.id, true]));
    return [f.opcionesPorDefecto, { ...(f.opcionesPorDefecto || {}), ...todoSi }].some((ops) => {
      const gs = grupos(f, ops);
      return n >= gs.reduce((s, g) => s + g.min, 0) && n <= gs.reduce((s, g) => s + g.max, 0);
    });
  };
  return (
    <section class={`cambiar-juego${compacto ? '' : ' card'}`}>
      <div class="row-between">
        {compacto ? <span class="label">Juego: {ficha.titulo}</span> : <h2>Juego: {ficha.titulo}</h2>}
        <button class="btn btn-small" data-act="cambiar-juego" onClick={() => setAbierto(!abierto)}>{abierto ? 'Cerrar' : 'Cambiar de juego'}</button>
      </div>
      {abierto && (
        <>
          <p class="hint">Mismos jugadores, mismo código y mismas pantallas. Si el juego nuevo se sienta de otra forma (equipos o individual), cada uno se recoloca solo.</p>
          <div class="juegos-sala">
            {FICHAS.map((f) => (
              <button key={f.id} class={`juego-sala${f.id === ficha.id ? ' actual' : ''}${cabe(f) ? '' : ' no-cabe'}`} data-juego-sala={f.id}
                style={{ '--game': f.color }} disabled={f.id === ficha.id}
                onClick={() => { setAbierto(false); onChange(f); }}>
                <b>{f.titulo}</b>
                <small>👥 {f.jugadores}{cabe(f) ? '' : ` · sois ${n}`}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}


// Tras un cambio de juego, cada jugador se recoloca solo si su grupo ya no existe (equipos ↔ individual…),
// esté donde esté de la app. Se monta una vez, en app.jsx.
export function useRecolocar(net, rooms) {
  const pend = Object.entries(rooms || {}).filter(([, r]) => {
    const me = r?.players?.[net.uid];
    const f = r && fichaDe(r.game);
    return me && f && phaseOf(r) === 'lobby' && !grupos(f, r.settings).some((g) => g.id === me.team);
  });
  const clave = pend.map(([c, r]) => `${c}:${r.game}`).join(',');
  useEffect(() => {
    for (const [code, r] of pend) recolocarme(net, code, r, fichaDe(r.game)).catch((e) => console.warn('[salas] recolocar', e));
  }, [clave]);
}
