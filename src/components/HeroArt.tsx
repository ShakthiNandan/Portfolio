// A security camera, the edge box it talks to, and a wireframe cube for the 3D side.
const HeroArt = () => (
  <svg className="hero-art" viewBox="0 0 480 400" role="img" aria-label="A security camera linked to an edge device, beside a 3D cube">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--teal)" stopOpacity="0.22" />
        <stop offset="1" stopColor="var(--teal)" stopOpacity="0.04" />
      </linearGradient>
      <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--panel)" />
        <stop offset="1" stopColor="var(--line)" />
      </linearGradient>
    </defs>

    <circle cx="250" cy="200" r="190" fill="url(#sky)" />

    {/* wall and bracket */}
    <rect x="40" y="70" width="22" height="120" rx="4" fill="var(--ink)" opacity="0.85" />
    <path d="M62 112 h58 v16 h-58z" fill="var(--ink)" opacity="0.85" />

    {/* camera */}
    <g transform="rotate(14 200 120)">
      <rect x="112" y="88" width="190" height="64" rx="14" fill="url(#body)" stroke="var(--ink)" strokeWidth="3" />
      <rect x="112" y="128" width="190" height="24" rx="10" fill="var(--ink)" opacity="0.08" />
      <rect x="290" y="96" width="34" height="48" rx="8" fill="var(--ink)" />
      <circle cx="307" cy="120" r="12" fill="var(--teal)" />
      <circle cx="303" cy="116" r="4" fill="#fff" opacity="0.8" />
      <rect x="128" y="76" width="160" height="14" rx="6" fill="var(--ink)" opacity="0.9" />
      <circle cx="140" cy="108" r="5" fill="var(--claret)" />
    </g>

    {/* view cone */}
    <path d="M330 150 L452 250 L370 300 Z" fill="var(--teal)" opacity="0.14" />

    {/* link from camera to edge box */}
    <path d="M160 168 C160 230 120 250 120 286" fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />

    {/* edge box */}
    <g>
      <ellipse cx="128" cy="356" rx="92" ry="10" fill="var(--ink)" opacity="0.12" />
      <rect x="44" y="286" width="168" height="66" rx="10" fill="var(--ink)" />
      <rect x="44" y="286" width="168" height="10" rx="5" fill="#fff" opacity="0.12" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={62 + i * 22} y="318" width="14" height="8" rx="2" fill="#fff" opacity="0.35" />
      ))}
      <circle cx="176" cy="322" r="6" fill="var(--teal)" />
      <circle cx="194" cy="322" r="6" fill="var(--claret)" />
    </g>

    {/* signal arcs */}
    <g fill="none" stroke="var(--teal)" strokeWidth="4" strokeLinecap="round">
      <path d="M232 300 a22 22 0 0 1 0 30" />
      <path d="M246 290 a38 38 0 0 1 0 50" opacity="0.7" />
      <path d="M260 280 a54 54 0 0 1 0 70" opacity="0.4" />
    </g>

    {/* wireframe cube */}
    <g fill="none" stroke="var(--claret)" strokeWidth="3" strokeLinejoin="round">
      <path d="M350 300 l50 -26 l50 26 l-50 26 z" fill="var(--claret)" fillOpacity="0.12" />
      <path d="M350 300 v58 l50 26 v-58" />
      <path d="M450 300 v58 l-50 26" />
    </g>
  </svg>
);

export default HeroArt;
