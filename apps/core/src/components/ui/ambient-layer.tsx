/**
 * Capa de fondo ambiental (`data-ambient`): degradado, burbujas o aurora detrás de todo el
 * contenido. Marcado estático del servidor y sólo CSS: sin JavaScript, sin eventos y con
 * `pointer-events: none`. Las burbujas animan únicamente `transform` (compositor) y quedan
 * quietas con movimiento reducido. Oculta con `effects=none` y en modo lectura.
 */
const BUBBLES = [
  { x: "6%", y: "12%", s: "7rem", d: "38s", delay: "-4s" },
  { x: "18%", y: "58%", s: "3.5rem", d: "29s", delay: "-17s" },
  { x: "34%", y: "30%", s: "10rem", d: "46s", delay: "-30s" },
  { x: "52%", y: "75%", s: "4.5rem", d: "33s", delay: "-9s" },
  { x: "66%", y: "20%", s: "8rem", d: "42s", delay: "-22s" },
  { x: "80%", y: "62%", s: "5.5rem", d: "31s", delay: "-13s" },
  { x: "91%", y: "38%", s: "3rem", d: "27s", delay: "-5s" },
  { x: "44%", y: "90%", s: "6rem", d: "36s", delay: "-26s" },
];

export function AmbientLayer() {
  return (
    <div className="ambient-layer no-print" aria-hidden="true">
      {BUBBLES.map((b) => (
        <span key={b.x} className="ambient-bubble" style={{ "--x": b.x, "--y": b.y, "--s": b.s, "--d": b.d, "--delay": b.delay } as React.CSSProperties} />
      ))}
    </div>
  );
}
