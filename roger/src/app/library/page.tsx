import type { Metadata } from "next";
import { LibraryBand } from "@/components/v3/blocks";
import { LibraryList } from "@/components/v3/library-list";
import { librarySample } from "@/data/library-sample";
import { library } from "@/data/v3-copy";

export const metadata: Metadata = { title: "Use cases", description: library.intro };

// In this preview the rows are a snapshot from the live library. On meetroger.ai they are
// read from `use_cases`, the count is read live, and cards never link to the old setup page.
export default function LibraryPage() {
  return (
    <>
      <section className="ground page-top" data-tone="ground" style={{ paddingBottom: "clamp(4rem, 10vh, 7rem)" }}>
        <div className="wrap">
          <div className="two-col" style={{ alignItems: "end", gap: "clamp(1.5rem, 5vw, 4rem)" }}>
            <h1 className="t-display" style={{ maxWidth: "9ch" }}>{library.title}</h1>
            <p className="t-lead ink-2">{library.intro}</p>
          </div>
          <p className="t-meta ink-2" style={{ marginTop: "2.5rem" }}>Showing a sample of {librarySample.length} from the live library.</p>
          <LibraryList items={librarySample} />
        </div>
      </section>
      <LibraryBand />
    </>
  );
}
