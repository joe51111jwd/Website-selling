import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { Fragment } from "react";
import { letter } from "@/data/v3-copy";
import { Mark } from "./mark";

/** Shows the file when it is in public/media and a quiet fallback when it is not. */
const hasFile = (src: string) => existsSync(join(process.cwd(), "public", src));

/** Peter's letter, on paper, beside his portrait. Without the photo file there is no
    placeholder (Peter's rule): just his facts. The signature falls back to his name. */
export function Letter({ lead, more, as: H = "h2" }: { lead: string; more?: boolean; as?: "h1" | "h2" }) {
  const photo = hasFile("media/peter.jpg");
  const signature = hasFile("media/peter-signature.svg");
  const facts = letter.byline.split(" · ").slice(1);
  return (
    <div className="founder-grid">
      <div className="founder-side">
        {photo ? (
          <div className="portrait">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/peter.jpg" alt="Peter Kuperman" />
          </div>
        ) : null}
        <ul className="facts">
          {/* the spaces between items keep the words apart when the page is read as plain text */}
          {[...facts, "Toronto"].map((f) => (
            <Fragment key={f}>
              <li>{f}</li>{" "}
            </Fragment>
          ))}
        </ul>
      </div>
      <div>
        <div><H className="t-h2" style={{ marginBottom: "clamp(1.75rem, 4vh, 2.5rem)", maxWidth: "20ch" }}>{lead}</H></div>
        <div className="letter-paper paper letter">
          <div className="letterhead">
            <span className="brand"><Mark size={20} />Roger</span>{" "}
            <span>Toronto</span>
          </div>
          <p>{letter.greeting}</p>
          {letter.paragraphs.map((p) => <p key={p}>{p}</p>)}
          <p>{letter.signoff}</p>
          <p className="signature">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {signature ? <img src="/media/peter-signature.svg" alt="Peter" /> : "Peter"}
          </p>
        </div>
        {more && (
          <p style={{ marginTop: "1.75rem" }}>
            <Link href="/about" className="link">About Roger</Link>
          </p>
        )}
      </div>
    </div>
  );
}
