import { factorLabels, type Factor } from "@/data/sample-ideas";

const order: Factor[] = ["hours", "reach", "ease", "proof", "surprise"];
const C = 100;
const R = 78;
const pt = (i: number, v: number) => {
  const a = (-90 + i * 72) * (Math.PI / 180);
  return [C + Math.cos(a) * R * (v / 10), C + Math.sin(a) * R * (v / 10)];
};
const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(",")).join(" ");

/** Cora's five scores for one idea, as a shape. The numbers sit beside it, so the shape is never the only signal. */
export function Radar({ factors }: { factors: Record<Factor, number> }) {
  const vals = order.map((k) => factors[k]);
  return (
    <svg className="radar" viewBox="0 0 200 200" role="img" aria-label={order.map((k) => `${factorLabels[k]} ${factors[k]} out of 10`).join(", ")}>
      {[2.5, 5, 7.5, 10].map((v) => <polygon key={v} className="ring" points={poly([v, v, v, v, v])} />)}
      {order.map((k, i) => {
        const [x, y] = pt(i, 10);
        return <line key={k} className="axis" x1={C} y1={C} x2={x} y2={y} />;
      })}
      <polygon className="val" points={poly(vals)} />
      {vals.map((v, i) => {
        const [x, y] = pt(i, v);
        return <circle key={i} className="dot" cx={x} cy={y} r="3.2" />;
      })}
    </svg>
  );
}

export function ScoreList({ factors }: { factors: Record<Factor, number> }) {
  return (
    <ul className="scores">
      {order.map((k) => (
        <li key={k}><span>{factorLabels[k]}</span><b className="num">{factors[k]}</b></li>
      ))}
    </ul>
  );
}
