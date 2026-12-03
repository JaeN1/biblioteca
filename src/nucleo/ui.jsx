// Piezas de interfaz comunes a la biblioteca y a las salas
import { useEffect, useRef, useState } from 'preact/hooks';
import { enGrupo, grupos, hayHueco } from './asientos.js';

export function Marca() {
  return (
    <a class="brand" href="#/">
      <img src="./icon.svg" alt="" /><span>Biblioteca de juegos</span>
    </a>
  );
}

export function Mensaje({ title, text, action }) {
  return (
    <main class="screen center">
      <img class="big-icon" src="./icon.svg" alt="" />
      {title && <h1>{title}</h1>}
      <p class="hint">{text}</p>
      {action && <button class="btn btn-primary" onClick={action[1]}>{action[0]}</button>}
    </main>
  );
}

export function Modal({ onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <>
      <div class="backdrop" onClick={onClose} />
      <div class="dialog" role="dialog" aria-modal="true">
        <button class="close" onClick={onClose} aria-label="Cerrar">×</button>
        {children}
      </div>
    </>
  );
}

// Botón que pide una segunda pulsación para confirmar (acciones destructivas)
export function BotonConfirmar({ class: cls = 'btn btn-small', label, confirm, onConfirm, disabled }) {
  const [armed, setArmed] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button class={`${cls}${armed ? ' danger' : ''}`} disabled={disabled}
      onClick={() => {
        if (armed) { clearTimeout(t.current); setArmed(false); onConfirm(); return; }
        setArmed(true); t.current = setTimeout(() => setArmed(false), 4000);
      }}>
      {armed ? confirm : label}
    </button>
  );
}

// Asientos de una sala según el tipo del juego (equipos, individual, duelo)
export function Asientos({ room, ficha, uid, admin, onSit, onKick, playing, destacados = [], etiquetaDestacado = '' }) {
  const gs = grupos(ficha);
  const me = room.players?.[uid];
  const banned = room.banned?.[uid];
  const lateOk = !playing || ficha.entrarConLaPartidaEmpezada;
  return (
    <div class={`seats seats-${gs.length}`}>
      {gs.map((g) => {
        const list = enGrupo(room.players, g.id);
        const canSit = onSit && !banned && lateOk && me?.team !== g.id && hayHueco(room.players, ficha, g.id);
        return (
          <div class={`seat-col seat-${g.id}`} key={g.id}>
            <h4>
              {ficha.asientos.tipo === 'equipos' && <span class={`tag tag-${g.id}`}>{g.id}</span>}
              {g.label} <small>{list.length}/{g.max}</small>
            </h4>
            <ul>
              {list.map((p) => (
                <li key={p.uid} class={p.online === false ? 'off' : ''}>
                  <span class="dot" />
                  <span class="pname">
                    {p.name}{p.uid === uid && <em>tú</em>}
                    {playing && destacados.includes(p.uid) && <em>{etiquetaDestacado}</em>}
                  </span>
                  {admin && onKick && p.uid !== uid && (
                    <BotonConfirmar class="link" label="Expulsar"
                      confirm={playing && list.length - 1 < g.min ? '¿Expulsar? (el grupo se queda corto)' : '¿Expulsar?'}
                      onConfirm={() => onKick(p.uid)} />
                  )}
                </li>
              ))}
              {!list.length && <li class="hint">Libre</li>}
            </ul>
            {canSit && (
              <button class="btn btn-small" data-sit={g.id} onClick={() => onSit(g.id)}>
                {me ? 'Cambiarme aquí' : 'Sentarme aquí'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Opciones de la sala que define cada juego (solo las cambia el anfitrión)
export function Opciones({ ficha, settings, editable, onChange }) {
  if (!ficha.opciones?.length) return null;
  const v = { ...(ficha.opcionesPorDefecto || {}), ...(settings || {}) };
  return (
    <div class="room-opts">
      {ficha.opciones.map((o) => (o.tipo === 'si-no' ? (
        <label key={o.id} title={o.ayuda}>
          <input type="checkbox" data-opt={o.id} checked={!!v[o.id]} disabled={!editable}
            onChange={(e) => onChange(o.id, e.currentTarget.checked)} /> {o.etiqueta}
        </label>
      ) : (
        <label key={o.id}>{o.etiqueta}{' '}
          <select data-opt={o.id} value={v[o.id]} disabled={!editable} onChange={(e) => onChange(o.id, Number(e.currentTarget.value))}>
            {o.valores.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )))}
    </div>
  );
}
