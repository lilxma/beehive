const COLORS: Record<string, string> = {
  k: "#3b2112", y: "#ffd23f", o: "#e58a12", w: "#fffdf2", p: "#ff8a8a",
  g: "#3f9b4b", b: "#8a4b17", c: "#fff0b8", r: "#e8545c",
};

function Pixels({ rows, className }: { rows: string[]; className?: string }) {
  return (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} className={className} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => COLORS[ch] && <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={COLORS[ch]} />),
      )}
    </svg>
  );
}

const BEE = [
  "...kk..kk.....",
  "..kwwkkwwk....",
  "..kwwwkwwk....",
  "...kwwkwk.....",
  "..kkkkkkkkk...",
  ".kyykyykyyyk..",
  "kyyykyykykyyk.",
  "kyyykyykyyyyk.",
  "kyyykyykyypyk.",
  ".kyykyykyyyk..",
  "..kkkkkkkkk...",
];

const SCROLL = [".kkkkkk.", "kccrcccb", "kccrcccb", ".kkkkkk."];

const HIVE = [
  "..ggg..bbbbbbbbbbb..ggg..",
  ".grrgg.....bb......ggrrg.",
  "..rcrg...kkkkkk....grcr..",
  "..grr..kkyyyyyykk..grrg..",
  ".......kyyccyyyyk........",
  "......koooooooooook......",
  ".....kyyccccyyyyyyyk.....",
  ".....kyyyyyyyyyyyyyk.....",
  "....kooooooooooooooook...",
  "...kyyccccyyyyyyyyyyyk...",
  "...kyyyyyyyyyyyyyyyyyk...",
  "...koooooooooooooooook...",
  "...kyyccyyykkkkyyyyyyk...",
  "....kyyyyykkkkkkyyyyk....",
  "....kooooookkkkooooook...",
  ".....kyyyyykkkkyyyyk.....",
  "......kkyyyyyyyyykk......",
  "........kkkkkkkkk........",
];

export const Bee = ({ className = "w-12" }) => <Pixels rows={BEE} className={className} />;
export const Scroll = ({ className = "w-8" }) => <Pixels rows={SCROLL} className={className} />;

export function Hive({ wiggle = false }) {
  return (
    <div className="relative mx-auto w-64" role="img" aria-label="Beehive with bees flying around it">
      <Pixels rows={HIVE} className={`w-full ${wiggle ? "wiggle" : ""}`} />
      {[0, 1, 2].map((i) => (
        <div key={i} className={`orbit orbit-${i}`}><Bee className="w-10" /></div>
      ))}
    </div>
  );
}

export const Screen = ({ children }: { children: React.ReactNode }) => (
  <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center gap-5 px-5 py-8 text-center">
    <h1 className="title text-5xl">Busy Bees</h1>
    {children}
  </main>
);
