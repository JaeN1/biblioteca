// Pantallas de Regicide una vez lanzada la partida.
// El núcleo se encarga de la sala, los asientos y el lanzamiento; aquí solo vive el juego.
import { MesaRedonda } from '../../nucleo/MesaRedonda.jsx';
import { useEffect, useState } from 'preact/hooks';
import { BotonConfirmar } from '../../nucleo/ui.jsx';
import * as L from './logica.js';
import * as A from './acciones.js';
import '@fontsource/fraunces/latin-800.css';

const { PALOS, ENEMIGOS, esBufon, paloDe, rangoDe, esMascota, esFigura, valorDe, nombreCarta, etiqueta, orderOf, manoDe, nameOf, mesaDe, lista } = L;

export default function Regicide(props) {
  const { net, code, room, uid, onVolverALaSala } = props;
  const s = room.state || {};
  const juega = orderOf(s).includes(uid);
  const admin = net.member;
  return (
    <main class="screen rg">
      <Castillo s={s} />
      {s.phase === 'play' && (
        <>
          <Enemigo s={s} />
          <Jugadas s={s} room={room} />
          {juega ? <Mano net={net} code={code} s={s} room={room} uid={uid} />
            : <p class="hint center">Estás mirando la partida.</p>}
          <Companeros s={s} room={room} uid={uid} />
          <Registro s={s} />
          <Chuleta />
        </>
      )}
      {s.phase === 'gameEnd' && <FinPartida s={s} room={room} net={net} code={code} onVolverALaSala={onVolverALaSala} />}
      {admin && s.phase === 'play' && (
        <div class="center">
          <BotonConfirmar class="link" label="Empezar de nuevo" confirm="¿Empezar la partida de nuevo?" onConfirm={() => A.deNuevo(net, code, room)} />
        </div>
      )}
    </main>
  );
}

// ---------- cartas ----------

const Corona = ({ class: c }) => (
  <svg class={c} viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 L2 7 L7.5 11 L12 4 L16.5 11 L22 7 L21 18 Z M3 19.5 H21 V21.5 H3 Z" /></svg>
);
const Gorro = ({ class: c }) => (
  <svg class={c} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 17 C5 11 3 7 2 5 C6 6 9 9 12 13 C15 9 18 6 22 5 C21 7 19 11 20 17 Z M12 13 C11 9 11 5 12 2 C13 5 13 9 12 13" />
    <path d="M4 17 H20 V20 H4 Z" />
    <circle cx="2" cy="4.5" r="1.6" /><circle cx="22" cy="4.5" r="1.6" /><circle cx="12" cy="1.8" r="1.6" />
  </svg>
);
const Pata = ({ class: c }) => (
  <svg class={c} viewBox="0 0 24 24" aria-hidden="true">
    <ellipse cx="12" cy="16" rx="5" ry="4.2" /><ellipse cx="5.5" cy="10.5" rx="2" ry="2.6" /><ellipse cx="9.5" cy="6.5" rx="2" ry="2.7" />
    <ellipse cx="14.5" cy="6.5" rx="2" ry="2.7" /><ellipse cx="18.5" cy="10.5" rx="2" ry="2.6" />
  </svg>
);

export function Carta({ c, mini, sel, off, onClick, quien, enemigo }) {
  const bufon = esBufon(c);
  const p = paloDe(c);
  const cls = ['rg-carta', mini && 'mini', bufon && 'bufon', !bufon && PALOS[p].rojo && 'roja', esFigura(c) && 'figura', sel && 'sel', off && 'off'].filter(Boolean).join(' ');
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag class={cls} data-carta={c} onClick={onClick} disabled={onClick ? off : undefined} aria-label={nombreCarta(c)} title={nombreCarta(c)}>
      <span class="rg-cara">
        {bufon ? (
          <>
            <Gorro class="rg-gorro" />
            <span class="rg-pie">Bufón</span>
          </>
        ) : (
          <>
            <b class="rg-esquina">{etiqueta(c)}<i>{PALOS[p].simbolo}</i></b>
            {esFigura(c) && <Corona class="rg-corona" />}
            {esMascota(c) && <Pata class="rg-pata" />}
            <span class="rg-centro">{esMascota(c) ? PALOS[p].simbolo : etiqueta(c)}</span>
            {(esMascota(c) || (esFigura(c) && !enemigo)) && <span class="rg-pie">{esMascota(c) ? 'Mascota · 1' : `vale ${valorDe(c)}`}</span>}
          </>
        )}
      </span>
      {quien && <span class="rg-quien">{quien}</span>}
    </Tag>
  );
}

const Mini = ({ c }) => (
  <span class={`rg-mini${esBufon(c) ? ' bufon' : PALOS[paloDe(c)].rojo ? ' roja' : ''}`} title={nombreCarta(c)}>{L.etiquetaPalo(c)}</span>
);

// ---------- piezas ----------

// Los 12 enemigos: caídos, el actual y los que quedan (solo se sabe el rango: el orden va bocabajo)
function Castillo({ s, grande }) {
  if (!s.gameId) return null;
  const caidos = lista(s.caidos);
  const quedan = lista(s.castillo);
  return (
    <div class={`rg-castillo${grande ? ' grande' : ''}`} aria-label={`${caidos.length} de 12 enemigos derrotados`}>
      {caidos.map((c) => <span key={c} class={`rg-c caido${PALOS[paloDe(c)].rojo ? ' roja' : ''}`} title={`${nombreCarta(c)} (derrotada)`}>{etiqueta(c)}{PALOS[paloDe(c)].simbolo}</span>)}
      {s.enemigo && <span class={`rg-c actual${PALOS[paloDe(s.enemigo)].rojo ? ' roja' : ''}`} title={nombreCarta(s.enemigo)}>{etiqueta(s.enemigo)}{PALOS[paloDe(s.enemigo)].simbolo}</span>}
      {quedan.map((c, i) => <span key={i} class="rg-c" title="Por descubrir">{rangoDe(c)}</span>)}
    </div>
  );
}

export function Enemigo({ s, grande }) {
  const e = s.enemigo;
  if (!e) return null;
  const d = ENEMIGOS[rangoDe(e)];
  const p = paloDe(e);
  const escudo = L.escudoDe(s);
  const vida = L.vidaRestante(s);
  return (
    <section class={`card rg-enemigo${grande ? ' grande' : ''}`} data-enemigo={e}>
      <Carta c={e} enemigo />
      <div class="rg-stats">
        <h2>{nombreCarta(e)}</h2>
        <div class="rg-barra" style={{ '--v': `${(100 * vida) / d.vida}%` }}><span /></div>
        <p class="rg-cifras">
          <span>❤ Vida <b data-vida={vida}>{vida}</b> / {d.vida}</span>
          <span>⚔ Ataque <b data-ataque={L.ataqueEfectivo(s)}>{L.ataqueEfectivo(s)}</b>{escudo > 0 && <em> ({d.ataque} − {escudo} ♠)</em>}</span>
        </p>
        <p class={`rg-inmune${s.bufon ? ' anulada' : ''}`}>
          {s.bufon ? <>🃏 Inmunidad anulada: los {PALOS[p].nombre} funcionan</>
            : <>Inmune a {PALOS[p].simbolo} {PALOS[p].nombre} ({PALOS[p].poder.toLowerCase()})</>}
        </p>
        <p class="hint rg-mazos">Taberna <b data-taberna>{lista(s.taberna).length}</b> · Descarte <b>{lista(s.descarte).length}</b>{s.solo && <> · Bufones <b>{L.COMODINES_SOLO - (s.comodines || 0)}</b></>}</p>
      </div>
    </section>
  );
}

// Lo jugado contra el enemigo actual
function Jugadas({ s, room, grande }) {
  const m = mesaDe(s);
  if (!m.length) return null;
  return (
    <section class={`card rg-jugadas${grande ? ' grande' : ''}`}>
      <h2>Contra este enemigo · daño {s.danio || 0}</h2>
      <ol>
        {m.map((j, i) => (
          <li key={i}><span>{nameOf(s, room.players, j.uid)}</span> <span>{j.cartas.map((c) => <Mini key={c} c={c} />)}</span></li>
        ))}
      </ol>
    </section>
  );
}

const PASO = { atacar: 'jugar o pasar', defender: 'recibir daño', elegir: 'elegir quién sigue' };
const pasoDe = (s) => (s.paso === 'atacar' && !L.puedePasar(s) ? 'jugar' : PASO[s.paso]);

function Mano({ net, code, s, room, uid }) {
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const miTurno = s.turn === uid;
  const mano = manoDe(s, uid);
  const paso = miTurno ? s.paso : null;
  useEffect(() => { setSel([]); }, [s.turn, s.paso, s.enemigo, s.manos?.[uid]]);
  useEffect(() => { if (miTurno) navigator.vibrate?.(80); }, [miTurno, s.paso]);
  const toggle = (c) => setSel((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const hacer = async (fn) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };

  const dmg = L.ataqueEfectivo(s);
  const suma = L.sumaMano(sel);
  const valida = paso === 'atacar' ? L.esJugadaValida(sel) : paso === 'defender' ? L.defensaValida(sel, dmg) : false;
  const total = L.sumaMano(mano);

  // Qué cartas se pueden añadir a la selección (para atacar)
  const posibles = (c) => {
    if (paso === 'defender') return true;
    if (paso !== 'atacar') return false;
    if (sel.includes(c)) return true;
    const con = [...sel, c];
    if (L.esJugadaValida(con)) return true;
    // Un combo a medias también vale si puede acabar siendo válido
    return con.length <= 4 && !con.some(esBufon) && !con.some(esMascota) && con.every((x) => rangoDe(x) === rangoDe(con[0]) && !esFigura(x)) && L.valorJugada(con) <= 10;
  };

  const p = paso === 'atacar' && valida ? L.previsualizar(s, sel) : null;
  return (
    <section class={`card rg-mano${miTurno ? ' activa' : ''}`}>
      <h2>Tu mano · {mano.length}/{s.max} {miTurno && <span class="rg-tetoca">· te toca {pasoDe(s)}</span>}</h2>
      {!miTurno && <p class="hint">Le toca a <b>{nameOf(s, room.players, s.turn)}</b>: {pasoDe(s)}.</p>}
      {paso === 'defender' && (
        <p class="rg-aviso" data-dano={dmg}>
          ⚔ Recibes <b>{dmg}</b> de daño. Elige cartas que sumen al menos {dmg} (tienes {total} en total).
        </p>
      )}
      {mano.length > 0 ? (
        <div class="rg-cartas mano">
          {mano.map((c) => (
            <Carta key={c} c={c} sel={sel.includes(c)} off={!!paso && paso !== 'elegir' && !posibles(c)}
              onClick={paso === 'atacar' || paso === 'defender' ? () => toggle(c) : undefined} />
          ))}
        </div>
      ) : <p class="hint center">Sin cartas en la mano.</p>}

      {paso === 'atacar' && (
        <>
          {s.cfg?.ayuda && p && <Prevision p={p} />}
          {mano.length > 0 && (
            <button class="btn btn-primary btn-big" data-act="atacar" disabled={!valida || busy} onClick={() => hacer(() => A.atacar(net, code, sel))}>
              {!sel.length ? 'Elige carta(s) para atacar' : valida ? `Atacar con ${sel.map(L.etiquetaPalo).join(' + ')} (${L.valorJugada(sel)})` : 'Esa combinación no vale'}
            </button>
          )}
          {L.puedePasar(s) && (
            <BotonConfirmar class="btn" label="Pasar (recibir el ataque sin jugar)" confirm={`¿Pasar? Recibirás ${dmg} de daño`} onConfirm={() => hacer(() => A.pasar(net, code))} />
          )}
          {!s.solo && !L.puedePasar(s) && <p class="hint">No puedes pasar: todos los demás han pasado en su último turno.</p>}
        </>
      )}
      {paso === 'defender' && (
        <button class="btn btn-primary btn-big" data-act="defender" disabled={!valida || busy || total < dmg} onClick={() => hacer(() => A.defender(net, code, sel))}>
          {total < dmg ? 'No te llega: da la vuelta a un Bufón'
            : !sel.length ? `Elige cartas por ${dmg}`
            : suma < dmg ? `Llevas ${suma} de ${dmg}`
            : valida ? `Descartar (${suma})` : `Sobran cartas (${suma}): quita alguna`}
        </button>
      )}
      {paso === 'elegir' && <Elegir net={net} code={code} s={s} room={room} uid={uid} />}
      {miTurno && L.quedanComodines(s) && (paso === 'atacar' || paso === 'defender') && (
        <BotonConfirmar class="btn" label={`🃏 Dar la vuelta a un Bufón: descartar la mano y robar ${s.max} (quedan ${L.COMODINES_SOLO - (s.comodines || 0)})`}
          confirm="¿Descartar tu mano y robar otra?" onConfirm={() => hacer(() => A.comodin(net, code))} />
      )}
    </section>
  );
}

function Prevision({ p }) {
  const poderes = p.activos.map((x) => ({ h: `cura ${p.valor}`, d: `robáis ${p.valor}`, c: 'daño doble', s: `escudo ${p.valor}` })[x]);
  return (
    <p class="rg-ayuda" data-ayuda>
      Ataque <b>{p.valor}</b> → daño <b>{p.danio}</b>
      {poderes.length > 0 && <> · {poderes.join(', ')}</>}
      {p.inmunes.length > 0 && <> · {p.inmunes.map((x) => PALOS[x].simbolo).join('')} sin efecto (inmune)</>}
      <br />
      {p.derrota ? (p.justo ? '✓ Lo derrotas con daño exacto: se une a la taberna.' : '✓ Lo derrotas.')
        : p.recibe > 0 ? `No lo derrotas: después recibirás ${p.recibe} de daño.` : 'No lo derrotas, pero su ataque queda a 0.'}
    </p>
  );
}

// Tras el Bufón, quien lo jugó elige quién va después (se habla en voz alta)
function Elegir({ net, code, s, room, uid }) {
  const [busy, setBusy] = useState(false);
  return (
    <div class="rg-elegir">
      <p class="hint">Podéis decir en voz alta si tenéis una buena jugada o preferís no ir (sin revelar cartas). ¿Quién va ahora?</p>
      <div class="rg-botones">
        {orderOf(s).map((u) => (
          <button key={u} class="btn" data-elegir={nameOf(s, room.players, u)} disabled={busy}
            onClick={() => { setBusy(true); A.elegir(net, code, u).finally(() => setBusy(false)); }}>
            {u === uid ? 'Yo' : nameOf(s, room.players, u)} · 🂠 {manoDe(s, u).length}
          </button>
        ))}
      </div>
    </div>
  );
}

function Companeros({ s, room, uid }) {
  const o = orderOf(s);
  if (o.length < 2) return null;
  return (
    <section class="card rg-companeros">
      <ol>
        {o.map((u) => (
          <li key={u} class={`${s.turn === u ? 'turno' : ''}${room.players?.[u]?.online === false ? ' off' : ''}`} data-jugador={nameOf(s, room.players, u)}>
            <span>{nameOf(s, room.players, u)}{u === uid && <em> tú</em>}</span>
            <span class="hint">🂠 {manoDe(s, u).length}/{s.max}</span>
          </li>
        ))}
      </ol>
      <p class="hint">Recordad: no se puede decir nada de vuestras cartas, solo información pública.</p>
    </section>
  );
}

function Registro({ s, grande }) {
  const log = L.logDe(s);
  if (!log.length) return null;
  return (
    <section class={`card rg-registro${grande ? ' grande' : ''}`}>
      <ol>{log.slice(grande ? -5 : -4).map((x, i) => <li key={i}>{x}</li>)}</ol>
    </section>
  );
}

function Chuleta() {
  return (
    <details class="card rg-chuleta">
      <summary>📜 Chuleta</summary>
      <ul>
        <li><b class="roja">♥</b> Cura desde el descarte · <b class="roja">♦</b> Roba del mazo · <b>♣</b> Daño doble · <b>♠</b> Reduce el ataque enemigo</li>
        <li>Turno: 1) jugar o pasar · 2) poder del palo · 3) hacer daño · 4) recibir daño.</li>
        <li>Jota 10/20 · Reina 15/30 · Rey 20/40 (ataque/vida). En la mano valen 10, 15 y 20.</li>
        <li><b>Inmunidad:</b> cada enemigo es inmune a los poderes de su palo.</li>
        <li><b>Bufón:</b> anula la inmunidad; quien lo juega elige al siguiente. Si se juega después de Picas, esas Picas empiezan a proteger.</li>
        <li><b>Mascotas (A):</b> solas o con otra carta (no el Bufón); suman 1 y aplican los dos poderes por el total.</li>
        <li><b>Combos:</b> 2, 3 o 4 cartas del mismo número que sumen 10 o menos; los poderes van por el total.</li>
        <li>Daño exacto: el enemigo va encima de la taberna.</li>
      </ul>
    </details>
  );
}

const MEDALLA = { oro: '🥇 Victoria de oro', plata: '🥈 Victoria de plata', bronce: '🥉 Victoria de bronce' };

function FinPartida({ s, room, net, code, onVolverALaSala }) {
  const r = s.result || {};
  return (
    <>
      <section class={`card winner rg-fin${r.gana ? ' gana' : ' pierde'}`}>
        <span class="label">Fin de la partida</span>
        <Resultado s={s} />
      </section>
      <Registro s={s} />
      <button class="btn btn-primary btn-big" data-act="otra" onClick={() => A.deNuevo(net, code, room)}>Otra partida con los mismos</button>
      <button class="btn btn-big" onClick={onVolverALaSala}>Volver a la sala</button>
    </>
  );
}

function Resultado({ s }) {
  const r = s.result || {};
  const n = L.totalCaidos(s);
  return (
    <>
      <h1 class="rg-titulo">{r.gana ? '¡Regicidio completado!' : 'El castillo resiste…'}</h1>
      {r.gana && r.medalla && <p class="rg-medalla">{MEDALLA[r.medalla]}</p>}
      <p>{r.gana ? 'Habéis derrotado a los 12 enemigos.' : `Habéis derrotado a ${n} de 12 enemigos.`}</p>
      {!r.gana && <p class="hint">{r.motivo === 'defensa' ? 'No se pudo aguantar el ataque del enemigo.' : 'Alguien no podía jugar ni pasar.'}</p>}
      <Castillo s={s} />
    </>
  );
}

// ---------- Tablero para pantallas (tele, tablet en la mesa) ----------
// Solo información pública: el enemigo, lo jugado contra él y cuántas cartas tiene cada uno.
export function Tablero({ room }) {
  const s = room.state || {};
  const nom = (u) => nameOf(s, room.players, u);
  if (s.phase === 'gameEnd') {
    return (
      <div class="board rg-board">
        <div class="board-winner rg-fin"><Resultado s={s} /></div>
        <Registro s={s} grande />
      </div>
    );
  }
  if (s.phase !== 'play') return <div class="board rg-board" />;
  const asientos = orderOf(s).map((u) => ({
    id: u,
    nombre: nom(u),
    clase: [s.turn === u && 'turno', room.players?.[u]?.online === false && 'off'].filter(Boolean).join(' '),
    datos: <span>🂠 {manoDe(s, u).length}/{s.max}{s.turn === u && <> · {pasoDe(s)}</>}</span>,
  }));
  return (
    <div class="board rg-board">
      <div class="board-top">
        <span class="board-round">Regicide</span>
        <Castillo s={s} grande />
      </div>
      <div class="rg-board-main">
        <MesaRedonda asientos={asientos} clase="rg-mesa-redonda" centro={<Enemigo s={s} grande />} />
        <aside class="rg-board-lado"><Jugadas s={s} room={room} grande /><Registro s={s} grande /></aside>
      </div>
    </div>
  );
}
