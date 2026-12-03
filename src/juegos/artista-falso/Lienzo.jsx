// Lienzo compartido: pinta los trazos guardados, el que se está haciendo en directo
// y, si es tu turno, recoge tu trazo (un solo trazo, sin levantar el dedo).
import { useEffect, useRef, useState } from 'preact/hooks';
import { COLORES, MAX_POINTS, decodeStroke, encodeStroke } from './logica.js';

const MIN_STEP = 5; // en unidades de 0 a 1000: ignora movimientos diminutos

function paint(canvas, strokes) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * 0.013);
  const k = size / 1000;
  for (const st of strokes) {
    if (!st?.pts?.length) continue;
    const color = COLORES[st.c % COLORES.length].hex;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    const [x0, y0] = st.pts[0];
    if (st.pts.length === 1) {
      ctx.beginPath();
      ctx.arc(x0 * k, y0 * k, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(x0 * k, y0 * k);
    for (const [x, y] of st.pts.slice(1)) ctx.lineTo(x * k, y * k);
    ctx.stroke();
  }
}

// trazos: textos codificados ya guardados; extra: trazos codificados que se pintan encima (en directo, pendiente)
export function Lienzo({ trazos = [], extra = [], editable = false, color = 0, onTrazo, onVivo, label = 'Lienzo' }) {
  const ref = useRef(null);
  const cur = useRef(null);
  const frame = useRef(0);
  const [px, setPx] = useState(0);
  const decoded = useRef([]);
  decoded.current = [...trazos, ...extra].map(decodeStroke).filter(Boolean);

  const redraw = () => {
    const c = ref.current;
    if (!c || !c.width) return;
    paint(c, cur.current ? [...decoded.current, cur.current] : decoded.current);
  };

  useEffect(() => {
    const c = ref.current;
    const ro = new ResizeObserver(([e]) => setPx(Math.round(e.contentRect.width * (window.devicePixelRatio || 1))));
    ro.observe(c);
    return () => { ro.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);
  useEffect(() => {
    const c = ref.current;
    if (px && c.width !== px) { c.width = px; c.height = px; }
    redraw();
  }, [px, trazos.join('\n'), extra.join('\n')]);

  const point = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)]
      .map((v) => Math.max(0, Math.min(1000, v)));
  };
  const schedule = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(redraw);
  };

  const down = (e) => {
    if (!editable || cur.current) return;
    e.preventDefault();
    ref.current.setPointerCapture?.(e.pointerId);
    cur.current = { c: color, pts: [point(e)], id: e.pointerId };
    schedule();
    onVivo?.(encodeStroke(cur.current));
  };
  const move = (e) => {
    const st = cur.current;
    if (!st || st.id !== e.pointerId || st.pts.length >= MAX_POINTS) return;
    const p = point(e);
    const [lx, ly] = st.pts[st.pts.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_STEP) return;
    st.pts.push(p);
    schedule();
    onVivo?.(encodeStroke(st));
  };
  const up = (e) => {
    const st = cur.current;
    if (!st || st.id !== e.pointerId) return;
    cur.current = null;
    onTrazo?.(encodeStroke(st));
  };

  return (
    <div class={`lienzo${editable ? ' lienzo-activo' : ''}`}>
      <canvas ref={ref} role="img" aria-label={label}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
    </div>
  );
}
