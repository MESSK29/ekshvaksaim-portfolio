import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Ekshvak Malladi — Full-Stack & AI Automation Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#111111",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          color: "#ece6d8",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 28,
            border: "1px solid rgba(236, 230, 216, 0.35)",
            display: "flex",
          }}
        />
        <svg width="160" height="140" viewBox="0 0 64 64" style={{ marginBottom: 28 }}>
          <path
            d="M12 20 C17 11, 47 11, 52 20 C54 24, 50 28, 46 27 L42 22 C38 19, 26 19, 22 22 L18 27 C14 28, 10 24, 12 20Z"
            fill="#c8321f"
          />
          <path
            d="M20 28 L44 28 L50 50 C50 52, 48 54, 45 54 L19 54 C16 54, 14 52, 14 50Z"
            fill="#c8321f"
          />
          <circle cx="32" cy="41" r="10" fill="#ece6d8" />
          <circle cx="32" cy="41" r="4.5" fill="#111111" />
        </svg>
        <div style={{ fontSize: 56, letterSpacing: -1, marginBottom: 12 }}>
          Ekshvak Malladi
        </div>
        <div
          style={{
            fontSize: 24,
            color: "#c0bcb2",
            fontFamily: "system-ui, sans-serif",
            letterSpacing: 1,
          }}
        >
          I Build Software That Picks Up. · Full-Stack &amp; AI Automation
        </div>
      </div>
    ),
    { ...size }
  );
}
