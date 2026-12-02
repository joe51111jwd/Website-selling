type Item = { q: string; a: string };

/** Questions that open and close with no script at all (native details and summary). */
export function Questions({ items }: { items: Item[] }) {
  return (
    <div className="qa">
      {items.map((f) => (
        <details className="qa-item" key={f.q}>
          <summary className="qa-q">
            {f.q}
            <span className="pm" aria-hidden="true" />
          </summary>
          <div className="qa-a">
            <p>{f.a}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
