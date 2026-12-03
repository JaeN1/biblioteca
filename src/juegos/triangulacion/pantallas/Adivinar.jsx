import { useEffect, useState } from 'preact/hooks';
import { ClueCard, TeamTag, TEAM_NAME } from '../componentes.jsx';
import { LETTERS, guessStep, guessingTeam, insiderAlone, insiderTeam, other, revealedOf, turnKey } from '../logica.js';
import { judge, judgeAloud, lockGuess, requestReveal, secretInfo, soloRevealLast, soloVerdict } from '../acciones.js';
import { looksCorrect } from '../texto.js';

const STAGE_TEXT = {
  opp1: (T) => `Los rivales (${TEAM_NAME[other(T)]}) intentan interceptar · 1.er intento`,
  opp2: (T) => `Los rivales (${TEAM_NAME[other(T)]}) intentan interceptar · 2.º intento`,
  team: (T) => `Turno del ${TEAM_NAME[T]}: con las 3 pistas`,
  last: (T) => `Última oportunidad para el ${TEAM_NAME[other(T)]}`,
};

const REVEAL_PROMPT = {
  opp1: 'Elegid qué pista queréis ver primero.',
  opp2: 'Habéis fallado. Elegid una segunda pista.',
  team: 'Destapad la última pista.',
};

export function GuessScreen({ net, code, room, uid, secret }) {
  const s = room.state;
  const me = room.players[uid];
  const T = insiderTeam(s);
  const G = guessingTeam(s);
  const amInsider = s.turnInsider === uid;
  const insiderName = room.players[s.turnInsider]?.name || 'el Insider';
  const insiderOnline = room.players[s.turnInsider]?.online !== false;
  const shown = revealedOf(s);
  const texts = room.public?.[turnKey(s)] || {};
  const step = guessStep(s);
  const canAct = !amInsider && me.team === G;
  const own = amInsider && secret ? secretInfo(secret) : null;
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(null);
  const [slow, setSlow] = useState(false);

  // Si el móvil del Insider tarda en responder, avisa
  useEffect(() => {
    setSlow(false);
    if (step !== 'waitReveal' && step !== 'waitVerdict') return;
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, [step, s.request?.letter, s.guess?.text]);

  useEffect(() => setAnswer(''), [s.stage]);

  const act = (fn) => fn().catch((e) => setError(e.message || String(e)));

  const cardMode = (l) => {
    if (amInsider) return 'own';
    if (shown.includes(l)) return 'revealed';
    if (s.request?.letter === l) return 'pending';
    if (canAct && step === 'reveal') return 'pick';
    return 'hidden';
  };

  return (
    <main class="screen guess">
      <p class="turn-of">
        Mensaje de <b>{insiderName}</b> <TeamTag team={T} />
        {s.cfg?.casual && s.categories?.[T] ? <span class="category">Categoría: {s.categories[T]}</span> : null}
      </p>

      {amInsider && own && (
        <div class="card secret-card">
          <span class="label">Tu mensaje</span>
          <div class="secret-word">{own.message}</div>
        </div>
      )}

      <div class="clues">
        {LETTERS.map((l) => (
          <ClueCard key={l} letter={l} mode={cardMode(l)}
            text={amInsider ? own?.clues?.[l] : texts[l]} ownRevealed={amInsider && shown.includes(l)}
            onPick={() => act(() => requestReveal(net, code, me.team, l))} />
        ))}
      </div>

      <div class={`stage-banner team-bg-${G}`}>{STAGE_TEXT[s.stage]?.(T)}</div>

      {Object.values(s.log || {}).length > 0 && (
        <ul class="guess-log">
          {Object.values(s.log).map((g, i) => (
            <li key={i}><TeamTag team={g.team} /> {g.text.startsWith('(') ? g.text : `«${g.text}»`} <span class={g.ok ? 'ok' : 'bad'}>{g.ok ? '✓' : '✗'}</span></li>
          ))}
        </ul>
      )}

      {/* Panel de acción según el papel de cada jugador */}
      {amInsider && s.stage === 'team' && insiderAlone(s, room.players) ? (
        <div class="card verdict">
          <p>Eres el único móvil de tu equipo: tu equipo responde <b>en voz alta</b>.</p>
          {shown.length < 3 ? (
            <button class="btn btn-primary" onClick={() => act(() => soloRevealLast(net, code, s, room.players, secret))}>
              Destapar la última pista
            </button>
          ) : (
            <>
              <p class="hint">Escucha su respuesta y decide. Vale una forma cercana sin ambigüedad.</p>
              <div class="row">
                <button class="btn btn-bad" onClick={() => act(() => soloVerdict(net, code, room.players, false, secret))}>✗ Han fallado</button>
                <button class="btn btn-good" onClick={() => act(() => soloVerdict(net, code, room.players, true, secret))}>✓ Han acertado</button>
              </div>
            </>
          )}
        </div>
      ) : amInsider && s.cfg?.vivaVoz && step === 'guess' ? (
        <div class="card verdict">
          <p><TeamTag team={G} /> responde en voz alta con {shown.length} {shown.length === 1 ? 'pista' : 'pistas'}:</p>
          <p class="hint">Escucha su respuesta y decide. Vale una forma cercana sin ambigüedad («Coca» por «Coca-Cola»), pero no otra cosa.</p>
          <div class="row">
            <button class="btn btn-bad" onClick={() => act(() => judgeAloud(net, code, false, secret))}>✗ Incorrecta</button>
            <button class="btn btn-good" onClick={() => act(() => judgeAloud(net, code, true, secret))}>✓ Correcta</button>
          </div>
        </div>
      ) : amInsider ? (
        s.guess ? (
          <div class="card verdict">
            <p><TeamTag team={s.guess.team} /> responde{s.guess.name ? ` (${s.guess.name})` : ''}:</p>
            <div class="guess-text">«{s.guess.text}»</div>
            {own && looksCorrect(s.guess.text, own.message) && <p class="hint">Parece que coincide con tu mensaje.</p>}
            <div class="row">
              <button class="btn btn-bad" onClick={() => act(() => judge(net, code, false, secret))}>✗ Incorrecta</button>
              <button class="btn btn-good" onClick={() => act(() => judge(net, code, true, secret))}>✓ Correcta</button>
            </div>
            <p class="hint">Vale una forma cercana sin ambigüedad («Coca» por «Coca-Cola»), pero no otra cosa («Coca-Cola Zero»).</p>
          </div>
        ) : (
          <p class="hint center">
            {step === 'waitReveal' ? 'Destapando pista…' : `Esperando a que el ${TEAM_NAME[G]} ${step === 'reveal' ? 'elija pista' : 'responda'}.`}
            <br />No digas nada: tu equipo y tus rivales solo pueden usar las pistas.
          </p>
        )
      ) : canAct ? (
        <div class="card action">
          {step === 'reveal' && <p class="prompt">{REVEAL_PROMPT[s.stage] || 'Elegid una pista para destaparla.'}</p>}
          {step === 'waitReveal' && (
            <p class="hint">Destapando la pista {s.request.letter}…{slow && !insiderOnline ? ` ${insiderName} parece desconectado.` : slow ? ` Esperando al móvil de ${insiderName}.` : ''}</p>
          )}
          {step === 'guess' && s.cfg?.vivaVoz && (
            <p class="prompt">Decid vuestra respuesta en voz alta: {insiderName} dirá si es correcta.</p>
          )}
          {step === 'guess' && !s.cfg?.vivaVoz && (
            <form class="answer" onSubmit={(e) => { e.preventDefault(); act(() => lockGuess(net, code, me.team, me.name, answer)); }}>
              <label class="field">
                <span>Vuestra respuesta (un solo intento con {shown.length} {shown.length === 1 ? 'pista' : 'pistas'})</span>
                <input value={answer} maxLength={60} autocomplete="off" placeholder="Nombre propio…"
                  onInput={(e) => setAnswer(e.currentTarget.value)} />
              </label>
              <button class="btn btn-primary" disabled={!answer.trim()}>Bloquear respuesta</button>
              <small class="hint">Hablad entre vosotros; cualquiera del equipo puede bloquearla.</small>
            </form>
          )}
          {step === 'waitVerdict' && (
            <p class="hint">Respuesta bloqueada: «{s.guess.text}». Esperando el veredicto de {insiderName}…{slow && !insiderOnline ? ' (parece desconectado)' : ''}</p>
          )}
        </div>
      ) : (
        <p class="hint center">
          {me.team === T
            ? s.stage === 'last'
              ? 'Los rivales tienen un último intento.'
              : 'Los rivales intentan interceptar vuestro mensaje. Si fallan, os toca a vosotros.'
            : 'Turno del otro equipo. Atentos a las pistas.'}
        </p>
      )}
      {error && <p class="error" role="alert">{error}</p>}
    </main>
  );
}
