// La rueda de Wavelength: semicírculo con el espectro, la diana (si se ve) y la aguja roja.
// Valores de 0 (izquierda) a 100 (derecha).
import { useEffect, useRef, useState } from 'preact/hooks';
import { CUNA } from './logica.js';

const CX = 100, CY = 100, R = 92;
const ang = (v) => Math.PI - (v / 100) * Math.PI;
const pt = (v, r = R) => [CX + r * Math.cos(ang(v)), CY - r * Math.sin(ang(v))];
const f = (n) => n.toFixed(2);

function sector(a, b) {
  const [x1, y1] = pt(a);
  const [x2, y2] = pt(b);
  return `M${CX} ${CY} L${f(x1)} ${f(y1)} A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)} Z`;
}

// Cuñas de la diana: [desde, hasta, puntos]
const CUNAS = [[-2.5, -1.5, 2], [-1.5, -0.5, 3], [-0.5, 0.5, 4], [0.5, 1.5, 3], [1.5, 2.5, 2]];

function Diana({ objetivo }) {
  return (
    <g class="wl-diana">
      {CUNAS.map(([d, h, p]) => {
        const a = Math.max(0, objetivo + d * CUNA);
        const b = Math.min(100, objetivo + h * CUNA);
        if (b <= a) return null;
        const [tx, ty] = pt((a + b) / 2, R * 0.8);
        return (
          <g key={d}>
            <path d={sector(a, b)} class={`wl-cuna wl-cuna-${p}`} />
            {b - a > CUNA * 0.6 && <text x={f(tx)} y={f(ty)} class="wl-cuna-n">{p}</text>}
          </g>
        );
      })}
    </g>
  );
}

export function Dial({ izq, der, valor = 50, objetivo = null, editable = false, onMover, onSoltar, oculto = false, lado = null }) {
  const svg = useRef(null);
  const [local, setLocal] = useState(null);
  const arrastrando = local !== null;
  const v = arrastrando ? local : valor;

  const valorDe = (e) => {
    const el = svg.current;
    const p = el.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(el.getScreenCTM().inverse());
    let deg = (Math.atan2(CY - q.y, q.x - CX) * 180) / Math.PI;
    if (deg < 0) deg = q.x < CX ? 180 : 0;
    return Math.max(0, Math.min(100, ((180 - deg) / 180) * 100));
  };
  const down = (e) => {
    if (!editable) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const n = valorDe(e); setLocal(n); onMover?.(n);
  };
  const move = (e) => { if (arrastrando) { const n = valorDe(e); setLocal(n); onMover?.(n); } };
  const up = () => { if (arrastrando) { onSoltar?.(local); setLocal(null); } };

  // Teclado: flechas para afinar
  const key = (e) => {
    if (!editable) return;
    const paso = e.shiftKey ? 5 : 1;
    const n = e.key === 'ArrowLeft' ? v - paso : e.key === 'ArrowRight' ? v + paso : null;
    if (n === null) return;
    e.preventDefault();
    const c = Math.max(0, Math.min(100, n));
    onMover?.(c); onSoltar?.(c);
  };

  const deg = -90 + (v / 100) * 180;
  return (
    <div class={`wl-dial${editable ? ' editable' : ''}`}>
      <svg ref={svg} viewBox="0 -4 200 116" role={editable ? 'slider' : 'img'} tabIndex={editable ? 0 : -1}
        aria-label={`Dial entre ${izq || 'izquierda'} y ${der || 'derecha'}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(v)}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <path d={`M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY} Z`} class="wl-fondo" />
        {objetivo !== null && <Diana objetivo={objetivo} />}
        {oculto && objetivo === null && <path d={`M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY} Z`} class="wl-pantalla" />}
        <g class={`wl-aguja${arrastrando ? ' viva' : ''}`} style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          <line x1={CX} y1={CY} x2={CX} y2={CY - R + 4} />
          <circle cx={CX} cy={CY - R + 10} r="4" />
        </g>
        <circle cx={CX} cy={CY} r="9" class="wl-eje" />
        {lado && (
          <text x={lado === 'izq' ? 14 : 186} y={CY + 11} class="wl-lado">{lado === 'izq' ? '◀' : '▶'}</text>
        )}
      </svg>
      <div class="wl-extremos"><span>{izq}</span><span>{der}</span></div>
    </div>
  );
}

// Envía el dial a ráfagas (cada ~90 ms) para no saturar la red mientras se arrastra
export function useEnvioDial(enviar) {
  const t = useRef(0);
  const pend = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flush = () => { timer.current = null; t.current = Date.now(); if (pend.current !== null) { enviar(pend.current); pend.current = null; } };
  return {
    mover(v) {
      pend.current = v;
      const espera = 90 - (Date.now() - t.current);
      if (espera <= 0) flush();
      else if (!timer.current) timer.current = setTimeout(flush, espera);
    },
    soltar(v) { clearTimeout(timer.current); timer.current = null; pend.current = v; flush(); },
  };
}
