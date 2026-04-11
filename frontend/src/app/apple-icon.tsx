import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          borderRadius: 40,
          background: "linear-gradient(135deg, #15803d 0%, #22c55e 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontWeight: 900, fontSize: 72, color: "white", letterSpacing: "-4px", lineHeight: 1 }}>
          SL
        </div>
        <div style={{ fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.75)", marginTop: 6 }}>
          StakeLite
        </div>
      </div>
    ),
    { ...size }
  );
}
