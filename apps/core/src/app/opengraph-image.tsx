import { ImageResponse } from "next/og";
import { profile } from "@portfolio/content";

export const alt = `${profile.name} — ${profile.headline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0b0d12", color: "#eceef2" }}>
        <div style={{ display: "flex", fontSize: 24, color: "#a1a8b5", letterSpacing: 3 }}>{profile.location.toUpperCase()} · {profile.roles[0]?.toUpperCase()}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>{profile.name}</div>
          <div style={{ fontSize: 38, marginTop: 16, color: "#8aa4ff" }}>{profile.headline}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a1a8b5" }}>React · Next.js · TypeScript · Spring Boot · Oracle</div>
      </div>
    ),
    size,
  );
}
