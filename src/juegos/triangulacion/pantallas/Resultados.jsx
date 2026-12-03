import { useState } from 'preact/hooks';
import { ClueCard, Score, TeamTag, TEAM_NAME } from '../componentes.jsx';
import { LETTERS, other } from '../logica.js';
import { continueAfterTurn } from '../acciones.js';

const OUTCOME = {
  interceptada: (r) => ['¡Interceptado!', `El ${TEAM_NAME[r.scorer]} lo ha adivinado antes. Punto para ellos.`],
  acertada: (r) => ['¡Acertado!', `El ${TEAM_NAME[r.team]} ha recibido el mensaje. Punto para el equipo.`],
  perdida: (r) => ['Mensaje perdido', `El ${TEAM_NAME[r.team]} ha fallado: punto para el ${TEAM_NAME[other(r.team)]}.`],
  robada: (r) => ['¡Robado en el último intento!', `Punto para el ${TEAM_NAME[r.scorer]}.`],
  nadie: () => ['Nadie puntúa', 'Ningún equipo ha acertado.'],
};

export function TurnResult({ room }) {
  const r = room.state.result;
  if (!r) return null;
  const [title, text] = (OUTCOME[r.outcome] || OUTCOME.nadie)(r);
  return (
    <section class={`card result result-${r.scorer || 'none'}`}>
      <h1>{title}</h1>
      <p>{text}</p>
      <span class="label">Mensaje de {room.players[r.insider]?.name || 'Insider'} <TeamTag team={r.team} /></span>
      <div class="secret-word">{r.message}</div>
      {r.clues && (
        <div class="clues clues-small">
          {LETTERS.map((l) => <ClueCard key={l} letter={l} text={r.clues[l]} mode="revealed" />)}
        </div>
      )}
      {r.log && (
        <ul class="guess-log">
          {Object.values(r.log).map((g, i) => (
            <li key={i}><TeamTag team={g.team} /> {g.text.startsWith('(') ? g.text : `«${g.text}»`} <span class={g.ok ? 'ok' : 'bad'}>{g.ok ? '✓' : '✗'}</span> <small>con {g.shown} {g.shown === 1 ? 'pista' : 'pistas'}</small></li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TurnEnd({ net, code, room }) {
  const s = room.state;
  const [busy, setBusy] = useState(false);
  const label = (s.turnIdx ?? 0) === 0 ? 'Siguiente mensaje' : 'Siguiente ronda';
  return (
    <main class="screen">
      <TurnResult room={room} />
      <Score score={s.score} target={s.cfg?.target} />
      <button class="btn btn-primary btn-big" disabled={busy}
        onClick={() => { setBusy(true); continueAfterTurn(net, code, room).finally(() => setBusy(false)); }}>
        {label}
      </button>
      <p class="hint center">Cualquiera puede pulsar cuando estéis listos.</p>
    </main>
  );
}

export function GameEnd({ room, onVolverALaSala }) {
  const s = room.state;
  return (
    <main class="screen">
      <section class={`card winner team-bg-${s.winner}`}>
        <span class="label">Fin de la partida</span>
        <h1>¡Gana el {TEAM_NAME[s.winner]}!</h1>
        <Score score={s.score} />
      </section>
      <TurnResult room={room} />
      {Object.keys(s.history || {}).length > 0 && (
        <details class="card history">
          <summary>Todos los mensajes de la partida</summary>
          <ul>
            {Object.values(s.history).map((h, i) => (
              <li key={i}>
                <TeamTag team={h.team} /> <b>{h.message}</b>: {h.clues ? LETTERS.map((l) => h.clues[l]).join(' · ') : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
      <button class="btn btn-primary btn-big" onClick={onVolverALaSala}>Volver a la sala para otra partida</button>
    </main>
  );
}
