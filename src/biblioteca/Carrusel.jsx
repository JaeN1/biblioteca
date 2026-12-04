// Carrusel de juegos: se desliza con el dedo (o con las flechas) y el juego del centro queda destacado.
// La portada de cada juego es la imagen `src/juegos/<id>/portada.(jpg|png|webp)`; si no hay, se dibuja una genérica.
import { useEffect, useRef, useState } from 'preact/hooks';
import { portadaDe } from '../juegos/catalogo.js';

export function Carrusel({ fichas, admin, onInfo, onOpen }) {
  const pista = useRef(null);
  const [activo, setActivo] = useState(0);
  const destino = useRef(null); // a dónde va el desplazamiento suave en curso (para pulsar varias veces seguidas)
  const total = fichas.length + 1; // + «Próximamente»

  // Efecto coverflow: cada carta se encoge y se apaga según lo lejos que esté del centro
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let frame = 0;
    const pintar = () => {
      frame = 0;
      const centro = el.scrollLeft + el.clientWidth / 2;
      let mejor = 0, menor = Infinity;
      [...el.children].forEach((s, i) => {
        const d = (s.offsetLeft + s.offsetWidth / 2 - centro) / s.offsetWidth;
        const a = Math.min(Math.abs(d), 1.5);
        s.style.setProperty('--k', a.toFixed(3));
        s.style.setProperty('--lado', Math.sign(d));
        if (Math.abs(d) < menor) { menor = Math.abs(d); mejor = i; }
      });
      setActivo(mejor);
      if (destino.current === mejor) destino.current = null;
    };
    const alMover = () => { if (!frame) frame = requestAnimationFrame(pintar); };
    pintar();
    el.addEventListener('scroll', alMover, { passive: true });
    const ro = new ResizeObserver(alMover);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', alMover); ro.disconnect(); cancelAnimationFrame(frame); };
  }, [fichas.length]);

  const ir = (i) => {
    const el = pista.current;
    i = Math.max(0, Math.min(total - 1, i));
    const s = el?.children[i];
    destino.current = i;
    if (s) el.scrollTo({ left: s.offsetLeft + s.offsetWidth / 2 - el.clientWidth / 2, behavior: 'smooth' });
  };

  const actual = () => destino.current ?? activo;
  const teclas = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual() - 1); }
  };

  return (
    <div class="carrusel">
      <div class="carrusel-pista" ref={pista} tabIndex={0} onPointerDown={() => { destino.current = null; }} onKeyDown={teclas} aria-label="Juegos" role="list">
        {fichas.map((f, i) => (
          <article class={`slide${i === activo ? ' activo' : ''}`} style={{ '--game': f.color }} key={f.id} role="listitem">
            <button class="game-open" aria-label={`${f.titulo}: ver reglas`}
              onClick={() => (i === activo ? onInfo(f) : ir(i))}>
              <Portada ficha={f} />
            </button>
            <div class="slide-texto">
              <h3>{f.titulo}</h3>
              <p class="meta"><span>👥 {f.jugadores}</span><span>⏱ {f.duracion}</span></p>
              <p class="slide-resumen">{f.resumen}</p>
              <div class="slide-botones">
                <button class="btn btn-small" onClick={() => onInfo(f)}>Ver reglas</button>
                {admin && <button class="btn btn-small btn-primary" data-open={f.id} onClick={() => onOpen(f)}>Abrir sala</button>}
              </div>
            </div>
          </article>
        ))}
        <article class={`slide soon${activo === fichas.length ? ' activo' : ''}`} role="listitem">
          <button class="game-open" tabIndex={-1} onClick={() => ir(fichas.length)}>
            <div class="portada portada-vacia"><span>¿?</span></div>
          </button>
          <div class="slide-texto"><h3>Próximamente</h3><p class="slide-resumen">Más juegos de la asociación.</p></div>
        </article>
      </div>

      <div class="carrusel-nav">
        <button class="flecha" aria-label="Juego anterior" disabled={activo === 0} onClick={() => ir(actual() - 1)}>‹</button>
        <div class="puntos">
          {Array.from({ length: total }, (_, i) => (
            <button key={i} class={i === activo ? 'on' : ''} aria-label={`Ir al juego ${i + 1}`} onClick={() => ir(i)} />
          ))}
        </div>
        <button class="flecha" aria-label="Juego siguiente" disabled={activo === total - 1} onClick={() => ir(actual() + 1)}>›</button>
      </div>
    </div>
  );
}

export function Portada({ ficha }) {
  const src = portadaDe(ficha.id);
  if (src) return <img class="portada" src={src} alt={`Portada de ${ficha.titulo}`} loading="lazy" draggable={false} />;
  return (
    <div class="portada portada-generica" aria-hidden="true">
      <span>{ficha.titulo}</span>
    </div>
  );
}
