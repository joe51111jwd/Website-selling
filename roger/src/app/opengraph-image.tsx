import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Roger: Your AI agents, smarter every Monday";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const sky = await readFile(join(process.cwd(), "src/app/og-sky.jpg"));
  const bg = `data:image/jpeg;base64,${sky.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#f7fbfc" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, width: "100%" }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>Roger</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 100, fontWeight: 700, letterSpacing: -4, lineHeight: 1.02 }}>
            <span>Your AI agents,</span>
            <span>smarter every Monday.</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
