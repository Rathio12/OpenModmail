import styles from "./chart.module.css";

export interface TooltipRow {
  label: string;
  value: string;
  color: string;
}

/** Positioned inside the chart wrapper (position: relative). Purely visual: data is in the sr-only table. */
export function ChartTooltip({
  x,
  y,
  title,
  rows,
}: {
  x: number;
  y: number;
  title: string;
  rows: TooltipRow[];
}) {
  return (
    <div className={styles.tip} style={{ left: x, top: y }} aria-hidden="true">
      <div className={styles.tipTitle}>{title}</div>
      {rows.map((r) => (
        <div key={r.label} className={styles.tipRow}>
          <span className={styles.swatch} style={{ background: r.color }} />
          <span>
            {r.label}: <strong>{r.value}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}
