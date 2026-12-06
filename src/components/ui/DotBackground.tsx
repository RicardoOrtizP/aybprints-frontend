const dotStyles = `
@keyframes dots-drift {
  from { background-position: 0 0; }
  to { background-position: 28px 28px; }
}
@keyframes glow-pulse {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.8; }
}
@keyframes float-dot {
  0%, 100% { transform: translateY(0); opacity: 0.35; }
  50% { transform: translateY(-14px); opacity: 0.9; }
}
@media (prefers-reduced-motion: reduce) {
  .landing-dots, .landing-glow, .landing-float-dot { animation: none !important; }
}
`;

// Puntos que flotan sobre la rejilla: posición, tamaño, color y ritmo
// propios para que no se muevan todos igual.
const FLOATING_DOTS = [
  {
    left: "8%",
    top: "22%",
    size: 10,
    color: "#FF2E7E",
    duration: "7s",
    delay: "0s",
  },
  {
    left: "16%",
    top: "68%",
    size: 7,
    color: "#00C6FF",
    duration: "9s",
    delay: "1s",
  },
  {
    left: "28%",
    top: "14%",
    size: 6,
    color: "#FFC400",
    duration: "8s",
    delay: "0.5s",
  },
  {
    left: "42%",
    top: "78%",
    size: 9,
    color: "#FF2E7E",
    duration: "10s",
    delay: "2s",
  },
  {
    left: "55%",
    top: "12%",
    size: 7,
    color: "#00C6FF",
    duration: "7.5s",
    delay: "1.5s",
  },
  {
    left: "68%",
    top: "70%",
    size: 10,
    color: "#FFC400",
    duration: "9.5s",
    delay: "0.3s",
  },
  {
    left: "78%",
    top: "24%",
    size: 6,
    color: "#FF2E7E",
    duration: "8.5s",
    delay: "1.2s",
  },
  {
    left: "88%",
    top: "60%",
    size: 8,
    color: "#00C6FF",
    duration: "7s",
    delay: "2.5s",
  },
  {
    left: "92%",
    top: "34%",
    size: 6,
    color: "#FFC400",
    duration: "10.5s",
    delay: "0.8s",
  },
  {
    left: "36%",
    top: "40%",
    size: 5,
    color: "#00C6FF",
    duration: "9s",
    delay: "1.8s",
  },
];

export function DotBackground() {
  return (
    <>
      <style>{dotStyles}</style>

      {/* Fondo de puntos: rejilla que se desliza despacio. La máscara
          radial la desvanece detrás del contenido para que se lea bien. */}
      <div
        data-testid="dot-pattern"
        aria-hidden
        className="landing-dots absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.16) 1px, transparent 1.5px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 90% 80% at 50% 40%, black 30%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 80% at 50% 40%, black 30%, transparent 78%)",
          animation: "dots-drift 40s linear infinite",
        }}
      />

      {/* Brillos de marca: rosa arriba a la izquierda, cian abajo a la
          derecha, respirando despacio. */}
      <div
        aria-hidden
        className="landing-glow absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(420px circle at 15% 10%, rgba(255,46,126,0.28), transparent 70%), radial-gradient(480px circle at 85% 90%, rgba(0,198,255,0.22), transparent 70%)",
          animation: "glow-pulse 8s ease-in-out infinite",
        }}
      />

      {/* Puntos flotantes sueltos, cada uno con su propio ritmo. */}
      {FLOATING_DOTS.map((dot, i) => (
        <span
          key={i}
          aria-hidden
          className="landing-float-dot absolute rounded-full"
          style={{
            left: dot.left,
            top: dot.top,
            width: dot.size,
            height: dot.size,
            backgroundColor: dot.color,
            boxShadow: `0 0 12px ${dot.color}`,
            animation: `float-dot ${dot.duration} ease-in-out ${dot.delay} infinite`,
          }}
        />
      ))}
    </>
  );
}
