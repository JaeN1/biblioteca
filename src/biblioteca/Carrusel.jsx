// Carrusel de juegos: se desliza con el dedo (o con las flechas) y el juego del centro queda destacado.
// Al tocar una portada aparecen encima sus botones: «Ver reglas» y, para los admins, «Abrir sala».
// La portada de cada juego es la imagen `src/juegos/<id>/portada.(jpg|png|webp)`; si no hay, se dibuja una genérica.
import { useEffect, useRef, useState } from 'preact/hooks';
import { portadaDe } from '../juegos/catalogo.js';

export function Carrusel({ fichas, admin, onInfo, onOpen }) {
  const pista = useRef(null);
  const [activo, setActivo] = useState(0);
  const [abierto, setAbierto] = useState(null); // juego con los botones a la vista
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
      // Al deslizar a otro juego se recogen los botones (salvo si vamos justo al que se ha tocado)
      if (destino.current === null) setAbierto((a) => (a && a !== el.children[mejor]?.dataset.id ? null : a));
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

  // Tocar la portada: si es la del centro, muestra u oculta los botones; si es de un lado, la centra y los muestra
  const tocar = (f, i) => {
    if (i === activo && destino.current === null) setAbierto((a) => (a === f.id ? null : f.id));
    else { setAbierto(f.id); ir(i); }
  };

  const actual = () => destino.current ?? activo;
  const teclas = (e) => {
    if (e.key === 'Escape') setAbierto(null);
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual() - 1); }
  };

  return (
    <div class="carrusel">
      <div class="carrusel-pista" ref={pista} tabIndex={0} onPointerDown={() => { destino.current = null; }} onKeyDown={teclas} aria-label="Juegos" role="list">
        {fichas.map((f, i) => (
          <article class={`slide${i === activo ? ' activo' : ''}${abierto === f.id ? ' menu-abierto' : ''}`} style={{ '--game': f.color }} key={f.id} role="listitem" data-id={f.id}>
            <div class="portada-caja">
              <button class="game-open" data-juego={f.id} aria-label={f.titulo} aria-expanded={abierto === f.id}
                onClick={() => tocar(f, i)}>
                <Portada ficha={f} />
              </button>
              {abierto === f.id && (
                <div class="slide-menu" onClick={(e) => { if (e.target === e.currentTarget) setAbierto(null); }}>
                  <button class="btn btn-small" onClick={() => { setAbierto(null); onInfo(f); }}>Ver reglas</button>
                  {admin && <button class="btn btn-small btn-primary" data-open={f.id} onClick={() => { setAbierto(null); onOpen(f); }}>Abrir sala</button>}
                </div>
              )}
            </div>
            <div class="slide-texto">
              <h3>{f.titulo}</h3>
              <p class="meta"><span>👥 {f.jugadores}</span><span>⏱ {f.duracion}</span></p>
            </div>
          </article>
        ))}
        <article class={`slide soon${activo === fichas.length ? ' activo' : ''}`} role="listitem">
          <div class="portada-caja"><button class="game-open" tabIndex={-1} onClick={() => { setAbierto(null); ir(fichas.length); }}>
            <div class="portada portada-vacia"><span>¿?</span></div>
          </button></div>
          <div class="slide-texto"><h3>Próximamente</h3><p class="meta">Más juegos de la asociación</p></div>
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
