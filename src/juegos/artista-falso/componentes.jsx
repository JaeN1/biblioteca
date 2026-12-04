import { useEffect, useState } from 'preact/hooks';
import { Lienzo } from './Lienzo.jsx';
import { colorOf, countVotes, nameOf, orderOf, roundKey, strokesInOrder, voteKey, votersOf } from './logica.js';
import { livePath, strokesPath } from './acciones.js';

// ---------- datos de los trazos ----------

export function useTrazos(net, code, rk) {
  const [list, setList] = useState([]);
  useEffect(() => {
    setList([]);
    if (!rk) return;
    return net.subscribe(strokesPath(code, rk), (v) => setList(strokesInOrder(v)));
  }, [code, rk]);
  return list;
}

export function useVivo(net, code) {
  const [v, setV] = useState(null);
  useEffect(() => net.subscribe(livePath(code), setV), [code]);
  return v;
}

// Cuadro de la ronda en curso (trazos guardados + el que se está haciendo), solo para mirar
export function Cuadro({ net, code, s }) {
  const rk = roundKey(s);
  const trazos = useTrazos(net, code, rk);
  const vivo = useVivo(net, code);
  const prefix = `${rk}|t${s.turnIdx ?? 0}|`;
  const extra = s.phase === 'draw' && vivo?.startsWith(prefix) && trazos.length <= (s.turnIdx ?? 0) ? [vivo.slice(prefix.length)] : [];
  return <Lienzo trazos={trazos} extra={extra} label={`Cuadro de la ronda ${s.round}`} />;
}

// ---------- piezas ----------

export function Punto({ s, uid }) {
  const c = colorOf(s, uid);
  return <span class="af-punto" style={{ background: c.hex }} title={`Rotulador ${c.nombre}`} />;
}

export function Jugador({ s, players, uid, yo }) {
  return <span class="af-jugador"><Punto s={s} uid={uid} />{nameOf(s, players, uid)}{yo === uid && <em> (tú)</em>}</span>;
}

// Orden de los turnos de dibujo, con el turno actual resaltado
export function Turnos({ s, players, uid }) {
  const votando = s.phase === 'vote' || s.phase === 'vote2';
  const list = votando ? votersOf(s) : orderOf(s);
  const votos = s[voteKey(s)] || {};
  const cur = s.phase === 'draw' ? s.turn : null;
  return (
    <ol class="af-turnos">
      {list.map((u) => (
        <li key={u} class={`${u === cur ? 'actual' : ''}${players?.[u]?.online === false ? ' off' : ''}`}>
          <Jugador s={s} players={players} uid={u} yo={uid} />
          {votando && <span class={votos[u] ? 'ok' : 'pending'}>{votos[u] ? '✓ ha votado' : 'votando…'}</span>}
        </li>
      ))}
    </ol>
  );
}

// Carta secreta: se toca para verla y para taparla (los vecinos miran)
export function Carta({ card, s, players }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [card?.key]);
  if (!card) return <div class="card af-carta"><p class="hint">Repartiendo cartas…</p></div>;
  return (
    <button class={`card af-carta${open ? ' abierta' : ''}${card.role === 'fake' && open ? ' falso' : ''}`} onClick={() => setOpen(!open)}
      aria-label={open ? 'Tapar mi carta' : 'Ver mi carta'}>
      {!open ? (
        <span class="af-carta-tapa">🂠 Toca para ver tu carta</span>
      ) : card.role === 'fake' ? (
        <>
          <span class="label">Tu carta</span>
          <span class="af-x">✗</span>
          <b>Eres el artista falso</b>
          <small>No sabes el título. Disimula: dibuja como si lo supieras.</small>
          {!card.category && <small>Ni siquiera sabes la categoría: fíjate bien en los trazos de los demás.</small>}
          {card.accomplice && <small>Tu cómplice es <b>{nameOf(s, players, card.accomplice)}</b> 🤝: sabe el título y te echará una mano.</small>}
        </>
      ) : (
        <>
          <span class="label">{card.role === 'qm' ? 'Eres el Maestro · título' : card.role === 'accomplice' ? 'Eres el cómplice · título' : 'Título'}</span>
          <span class="secret-word">{card.title}</span>
          {card.role === 'qm' && card.fake && <small>Artista falso: <b>{nameOf(s, players, card.fake)}</b>{card.accomplice ? <> · cómplice: <b>{nameOf(s, players, card.accomplice)}</b></> : null} 🤫</small>}
          {card.role === 'accomplice' && <small>Ayuda a <b>{nameOf(s, players, card.fake)}</b>, el artista falso: dibuja trazos que le den pistas y aparta las sospechas de él, sin que se note.</small>}
          {card.role === 'artist' && <small>No lo digas: el falso no lo sabe.</small>}
        </>
      )}
    </button>
  );
}

export function Categoria({ s }) {
  if (s.category) return <span class="category af-categoria">Categoría: {s.category}</span>;
  if (s.cfg?.mostrarCategoria === false && s.phase && s.phase !== 'title' && s.phase !== 'deal') return <span class="category af-categoria af-oculta">Categoría oculta 🤐</span>;
  return null;
}

// Marcador individual, de más a menos puntos
export function Marcador({ s, players, uid, target }) {
  const rows = Object.entries(s.score || {}).sort(([, a], [, b]) => b - a);
  return (
    <ul class="af-marcador" aria-label="Marcador">
      {rows.map(([u, n]) => (
        <li key={u} class={u === uid ? 'yo' : ''}>
          <Jugador s={s} players={players} uid={u} yo={uid} />
          <b>{n}</b>
          {s.result?.gained?.[u] && (s.phase === 'roundEnd' || s.phase === 'gameEnd') ? <small class="af-gana">+{s.result.gained[u]}</small> : null}
        </li>
      ))}
      {target ? <li class="hint">Gana quien llega a {target}</li> : null}
    </ul>
  );
}

export function Votos({ s, players, clave = 'votes', titulo }) {
  const { tally } = countVotes(s, clave);
  const rows = Object.entries(tally).sort(([, a], [, b]) => b - a);
  if (!rows.length) return null;
  return (
    <>
      {titulo && <h2>{titulo}</h2>}
      <ul class="af-votos">
        {rows.map(([u, n]) => (
          <li key={u}><Jugador s={s} players={players} uid={u} /> <b>{n} {n === 1 ? 'voto' : 'votos'}</b></li>
        ))}
      </ul>
    </>
  );
}

const ganan = (f, a, qm) => [f, a && `su cómplice ${a}`, qm && `${qm} (Maestro)`].filter(Boolean);
const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0]);
const OUTCOME = {
  escapa: (f, a, qm) => ['¡Se ha escapado!', `No habéis pillado a ${f}: ${lista(ganan(f, a, qm))} ${ganan(f, a, qm).length > 1 ? 'ganan' : 'gana'} 2 puntos.`],
  adivina: (f, a, qm) => ['¡Pillado… pero lo ha adivinado!', `${f} ha dicho el título${a ? ' y nadie ha descubierto a su cómplice' : ''}: ${lista(ganan(f, a, qm))} ${ganan(f, a, qm).length > 1 ? 'ganan' : 'gana'} 2 puntos.`],
  pillado: (f) => ['¡Pillado!', `${f} no ha adivinado el título: cada artista gana 1 punto.`],
  complicePillado: (f, a) => ['¡Cómplice descubierto!', `${f} había acertado el título, pero habéis pillado a su cómplice, ${a}: pierden los dos y cada artista gana 1 punto.`],
};

export function Resultado({ s, players }) {
  const r = s.result;
  if (!r) return null;
  const f = nameOf(s, players, r.fake);
  const a = r.accomplice ? nameOf(s, players, r.accomplice) : null;
  const qm = r.qm ? nameOf(s, players, r.qm) : null;
  const [h, p] = OUTCOME[r.outcome](f, a, qm);
  return (
    <section class={`card result af-resultado af-${r.outcome}`}>
      <h1>{h}</h1>
      <p>{p}</p>
      <span class="label">El título era</span>
      <div class="secret-word">{r.title || '…'}</div>
      <p class="hint">Categoría: {r.category || '…'} · Artista falso: <Jugador s={s} players={players} uid={r.fake} />
        {r.accomplice && <> · Cómplice: <Jugador s={s} players={players} uid={r.accomplice} /></>}</p>
      {r.judgedBy && <p class="hint">Título validado por {nameOf(s, players, r.judgedBy)}</p>}
    </section>
  );
}
