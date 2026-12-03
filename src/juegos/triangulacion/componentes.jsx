import { teamPlayers } from './logica.js';

export const TEAM_NAME = { A: 'Equipo A', B: 'Equipo B' };


export function TeamTag({ team, children }) {
  return <span class={`team-tag team-${team}`}>{children || TEAM_NAME[team]}</span>;
}

export function Score({ score, target }) {
  return (
    <div class="score" aria-label="Marcador">
      <span class="score-a">A {score?.A ?? 0}</span>
      <span class="score-sep">·</span>
      <span class="score-b">{score?.B ?? 0} B</span>
      {target ? <span class="score-target">(a {target})</span> : null}
    </div>
  );
}


// Tarjeta de pista. mode: 'hidden' | 'revealed' | 'pick' | 'pending' | 'own'
export function ClueCard({ letter, text, mode, onPick, ownRevealed }) {
  const clickable = mode === 'pick';
  const Tag = clickable ? 'button' : 'div';
  return (
    <Tag class={`clue clue-${mode}${ownRevealed ? ' clue-own-shown' : ''}`} onClick={clickable ? onPick : undefined}
      aria-label={clickable ? `Destapar pista ${letter}` : `Pista ${letter}`}>
      <span class="clue-letter">{letter}</span>
      <span class="clue-text">
        {mode === 'revealed' || mode === 'own' ? text : mode === 'pending' ? '…' : '?'}
      </span>
      {mode === 'own' && <span class="clue-note">{ownRevealed ? 'destapada' : 'oculta'}</span>}
      {mode === 'pick' && <span class="clue-note">tocar para destapar</span>}
    </Tag>
  );
}

export function PlayerList({ players, team, uid, highlight }) {
  const list = teamPlayers(players, team);
  return (
    <ul class="players">
      {list.map((p) => (
        <li key={p.uid} class={p.online === false ? 'offline' : ''}>
          <span class="dot" />
          {p.name || 'Sin nombre'}
          {p.uid === uid ? <em> (tú)</em> : null}
          {highlight?.[p.uid] ? <span class="badge">{highlight[p.uid]}</span> : null}
        </li>
      ))}
      {!list.length && <li class="empty">Nadie todavía</li>}
    </ul>
  );
}

