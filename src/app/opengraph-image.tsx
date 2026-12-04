import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

/** The picture shown when a page of the site is shared on WhatsApp, Facebook, LinkedIn or X. */
export const alt = `${site.name}: mock tests, study material and guidance for Merchant Navy aspirants`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/brand/logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(150deg, #164f88 0%, #021e4e 60%, #01143a 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", background: "#ffffff", borderRadius: 28, padding: "22px 32px", alignSelf: "flex-start" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={450} height={126} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>IMU-CET and sponsorship mock tests</div>
          <div style={{ fontSize: 32, marginTop: 20, color: "#bcd5ea" }}>
            Exam-pattern tests · detailed reports · IMU-CET book launching soon
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
