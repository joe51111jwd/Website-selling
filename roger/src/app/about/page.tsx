import type { Metadata } from "next";
import { ClosingBand } from "@/components/v3/blocks";
import { Letter } from "@/components/v3/letter";
import { home } from "@/data/v3-copy";

export const metadata: Metadata = { title: "About", description: "Roger is run by Peter Kuperman, in Toronto." };

export default function AboutPage() {
  return (
    <>
      <section className="ground-2 page-top" data-tone="ground" style={{ paddingBottom: "clamp(5rem, 12vh, 9rem)" }}>
        <div className="wrap"><Letter lead={home.letterLead} as="h1" /></div>
      </section>
      <ClosingBand line={home.closing} />
    </>
  );
}
