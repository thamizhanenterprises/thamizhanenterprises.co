/**
 * Stylised schematic of Tamil Nadu's main lines with trains moving on them.
 * Pure SVG + SMIL animation: no JavaScript, renders on the server.
 */
// lx/ly = label offset, a = text anchor
const stations = [
  { id: "MAS", name: "Chennai", x: 452, y: 62, major: true, lx: 12, ly: 4, a: "start" },
  { id: "AJJ", name: "Arakkonam", x: 382, y: 70, lx: 0, ly: -12, a: "middle" },
  { id: "KPD", name: "Katpadi", x: 312, y: 86, lx: 0, ly: 22, a: "middle" },
  { id: "JTJ", name: "Jolarpettai", x: 238, y: 116, lx: -12, ly: 4, a: "end" },
  { id: "SA", name: "Salem", x: 204, y: 204, major: true, lx: -12, ly: 4, a: "end" },
  { id: "ED", name: "Erode", x: 142, y: 244, lx: 0, ly: -12, a: "middle" },
  { id: "CBE", name: "Coimbatore", x: 62, y: 262, major: true, lx: 0, ly: 24, a: "middle" },
  { id: "VM", name: "Villupuram", x: 412, y: 184, lx: 12, ly: 4, a: "start" },
  { id: "TPJ", name: "Trichy", x: 314, y: 276, major: true, lx: 12, ly: 4, a: "start" },
  { id: "MDU", name: "Madurai", x: 262, y: 364, major: true, lx: 12, ly: 4, a: "start" },
  { id: "TEN", name: "Tirunelveli", x: 226, y: 430, lx: 12, ly: 4, a: "start" },
] as const;

const at = (id: string) => stations.find((s) => s.id === id)!;
const line = (...ids: string[]) => ids.map((id, i) => `${i ? "L" : "M"}${at(id).x} ${at(id).y}`).join(" ");

const lines = [
  { id: "west", d: line("MAS", "AJJ", "KPD", "JTJ", "SA", "ED", "CBE"), color: "#22d3ee", dur: "11s" },
  { id: "south", d: line("MAS", "VM", "TPJ", "MDU", "TEN"), color: "#fbbf24", dur: "9s" },
  { id: "link", d: line("SA", "TPJ"), color: "#34d399", dur: "5s" },
];

export function RailMap() {
  return (
    <svg viewBox="0 0 520 470" className="h-auto w-full" role="img" aria-label="Animated map of Tamil Nadu rail lines">
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {lines.map((l) => (
          <path key={l.id} id={`rail-${l.id}`} d={l.d} />
        ))}
      </defs>

      {/* track bed */}
      {lines.map((l) => (
        <g key={l.id}>
          <path d={l.d} fill="none" stroke={l.color} strokeOpacity=".14" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />
          <path d={l.d} fill="none" stroke={l.color} strokeOpacity=".55" strokeWidth="1.6" strokeLinejoin="round" />
          <path
            d={l.d}
            fill="none"
            stroke={l.color}
            strokeWidth="1.6"
            strokeDasharray="2 18"
            strokeLinejoin="round"
            className="animate-dash"
          />
        </g>
      ))}

      {/* trains: there and back on each line */}
      {lines.map((l, i) => (
        <g key={`t-${l.id}`} filter="url(#glow)">
          <circle r="4.5" fill={l.color}>
            <animateMotion dur={l.dur} repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" begin={`${i * 0.8}s`}>
              <mpath href={`#rail-${l.id}`} />
            </animateMotion>
          </circle>
        </g>
      ))}

      {/* stations */}
      {stations.map((s) => (
        <g key={s.id}>
          <circle cx={s.x} cy={s.y} r={"major" in s ? 6 : 4} fill="#02040a" stroke="#e6ecf7" strokeWidth={"major" in s ? 2 : 1.4} />
          <text
            x={s.x + s.lx}
            y={s.y + s.ly}
            textAnchor={s.a}
            className="fill-ink-300 font-mono"
            fontSize={"major" in s ? 12 : 10.5}
            paintOrder="stroke"
            stroke="#02040a"
            strokeWidth="4"
          >
            {s.name}
          </text>
        </g>
      ))}
    </svg>
  );
}
