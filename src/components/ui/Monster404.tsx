// Monster404 = monstruito de la página 404 (SVG puro, sin assets).
// Flota, parpadea y saluda con la mano: es el que "se comió" la página
// que buscas.
export const Monster404 = () => {
  return (
    <div className="monster-float" role="img" aria-label="Monstruito saludando">
      <style>{`
        @keyframes monster-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .monster-float { animation: monster-float 3s ease-in-out infinite; }
        @keyframes monster-wave {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-18deg); }
        }
        .monster-wave {
          animation: monster-wave 1.2s ease-in-out infinite;
          transform-box: view-box;
          transform-origin: 168px 118px;
        }
        @keyframes monster-blink {
          0%, 90%, 98%, 100% { transform: scaleY(1); }
          94% { transform: scaleY(0.08); }
        }
        .monster-blink {
          animation: monster-blink 4s ease-in-out infinite;
          transform-box: view-box;
          transform-origin: 110px 100px;
        }
        @keyframes monster-twinkle {
          0%, 100% { opacity: 0.25; }
          50% { opacity: 1; }
        }
        .monster-twinkle { animation: monster-twinkle 2s ease-in-out infinite; }
      `}</style>
      <svg
        width="220"
        height="200"
        viewBox="0 0 220 200"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="monster-twinkle"
          d="M28 52 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5 z"
          fill="#FFC400"
        />
        <path
          className="monster-twinkle"
          style={{ animationDelay: "0.7s" }}
          d="M192 66 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z"
          fill="#00C6FF"
        />
        <circle
          className="monster-twinkle"
          style={{ animationDelay: "1.3s" }}
          cx="40"
          cy="128"
          r="4"
          fill="#00C6FF"
        />
        <circle
          className="monster-twinkle"
          style={{ animationDelay: "0.4s" }}
          cx="188"
          cy="140"
          r="4"
          fill="#FFC400"
        />

        <path d="M62 46 L74 12 L90 42 Z" fill="#FFC400" />
        <path d="M130 42 L146 12 L158 46 Z" fill="#FFC400" />

        <ellipse cx="82" cy="176" rx="17" ry="9" fill="#D61E69" />
        <ellipse cx="138" cy="176" rx="17" ry="9" fill="#D61E69" />

        <path
          d="M52 122 C38 132 36 146 48 152"
          stroke="#FF2E7E"
          strokeWidth="11"
          strokeLinecap="round"
        />

        <g className="monster-wave">
          <path
            d="M168 118 C184 104 192 88 194 72"
            stroke="#FF2E7E"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <circle cx="195" cy="66" r="11" fill="#FF2E7E" />
          <path
            d="M189 56 L187 48 M195 54 L195 45 M201 56 L204 48"
            stroke="#FF2E7E"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>

        <ellipse cx="110" cy="116" rx="64" ry="60" fill="#FF2E7E" />
        <ellipse cx="110" cy="142" rx="40" ry="30" fill="#FF6FA5" />

        <g className="monster-blink">
          <circle cx="88" cy="100" r="17" fill="#FFFFFF" />
          <circle cx="132" cy="100" r="17" fill="#FFFFFF" />
          <circle cx="90" cy="102" r="8" fill="#16262E" />
          <circle cx="130" cy="102" r="8" fill="#16262E" />
          <circle cx="93" cy="99" r="3" fill="#FFFFFF" />
          <circle cx="133" cy="99" r="3" fill="#FFFFFF" />
        </g>

        <circle cx="66" cy="122" r="8" fill="#FF8FB8" opacity="0.7" />
        <circle cx="154" cy="122" r="8" fill="#FF8FB8" opacity="0.7" />

        <ellipse cx="110" cy="134" rx="9" ry="11" fill="#7A1030" />
      </svg>
    </div>
  );
};
