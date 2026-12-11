import { ImageResponse } from "next/og";

// 메신저 링크 미리보기용 공통 이미지. 카드 제목을 넣지 않아 미리보기로 카드 내용이 새지 않는다.
// 한글 폰트 파일 없이 만들 수 있도록 그림 속 글자는 영문만 쓰고, 한글 제목·설명은 메타데이터로 보낸다.
export const alt = "크리스마스 롤링페이퍼";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NOTES = [
  { left: 90, top: 70, rotate: -7, bg: "#e3efe2" },
  { left: 900, top: 60, rotate: 6, bg: "#fbf3d6" },
  { left: 80, top: 400, rotate: 5, bg: "#fbe3e4" },
  { left: 930, top: 390, rotate: -5, bg: "#e1edf7" },
];

export default function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f7f1e3",
        position: "relative",
      }}
    >
      {NOTES.map((n, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: n.left,
            top: n.top,
            width: 190,
            height: 150,
            background: n.bg,
            transform: `rotate(${n.rotate}deg)`,
            boxShadow: "0 10px 24px rgba(58,42,32,0.18)",
            display: "flex",
            flexDirection: "column",
            padding: "34px 24px",
            gap: 12,
          }}
        >
          <div style={{ width: 120, height: 8, borderRadius: 4, background: "rgba(58,42,32,0.18)" }} />
          <div style={{ width: 140, height: 8, borderRadius: 4, background: "rgba(58,42,32,0.18)" }} />
          <div style={{ width: 90, height: 8, borderRadius: 4, background: "rgba(58,42,32,0.18)" }} />
        </div>
      ))}
      <div
        style={{
          width: 560,
          height: 470,
          background: "#b3261e",
          borderRadius: 28,
          padding: 18,
          display: "flex",
          boxShadow: "0 24px 60px rgba(142,29,23,0.35)",
        }}
      >
        <div
          style={{
            flex: 1,
            border: "4px solid #c9a227",
            borderRadius: 18,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#f7f1e3",
          }}
        >
          {/* 트리 (SVG) */}
          <svg width="150" height="170" viewBox="0 0 150 170">
            <polygon points="75,22 40,72 110,72" fill="#2f7a4f" />
            <polygon points="75,46 28,108 122,108" fill="#2f7a4f" />
            <polygon points="75,78 14,148 136,148" fill="#2f7a4f" />
            <rect x="64" y="148" width="22" height="18" fill="#7a4a2a" />
            <polygon points="75,4 80,17 94,17 83,25 87,38 75,30 63,38 67,25 56,17 70,17" fill="#e8c95a" />
            <circle cx="60" cy="96" r="5" fill="#e8c95a" />
            <circle cx="92" cy="128" r="5" fill="#f7f1e3" />
            <circle cx="52" cy="134" r="5" fill="#e05a4f" />
            <circle cx="88" cy="64" r="4" fill="#f7f1e3" />
          </svg>
          <div style={{ marginTop: 34, fontSize: 26, letterSpacing: 10, color: "#e8c95a" }}>MERRY CHRISTMAS</div>
          <div style={{ marginTop: 14, fontSize: 58, fontWeight: 700 }}>Rolling Paper</div>
          <div style={{ marginTop: 18, fontSize: 24, color: "rgba(247,241,227,0.8)" }}>Leave a note for your team</div>
        </div>
      </div>
    </div>,
    { ...size },
  );
}
