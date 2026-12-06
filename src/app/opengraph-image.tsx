import { ImageResponse } from "next/og";

export const alt = "A&B Studio — Software Simple para Negocios que Crecen";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 20% 20%, #1e1b4b 0%, #090d16 55%, #062822 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #4f46e5, #059669)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: "24px",
                color: "#ffffff",
              }}
            >
              AB
            </div>
            <span style={{ fontSize: "28px", fontWeight: 800 }}>
              A&amp;B Studio
            </span>
          </div>
          <div
            style={{
              fontSize: "18px",
              padding: "10px 20px",
              borderRadius: "999px",
              border: "1px solid rgba(129, 140, 248, 0.4)",
              background: "rgba(79, 70, 229, 0.2)",
              color: "#c7d2fe",
              fontWeight: 600,
            }}
          >
            TRUJILLO, PERÚ · PYMES &amp; SOFTWARE
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
            }}
          >
            Software simple para que te dediques a atender y vender.
          </div>
          <div style={{ fontSize: "26px", color: "#cbd5e1", lineHeight: 1.4 }}>
            Apps móviles, reservas, menús QR y webs comerciales con prueba
            piloto gratis de 15 días y soporte real por WhatsApp.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(148, 163, 184, 0.2)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#94a3b8",
          }}
        >
          <span>100% Móvil · Yape / Plin · Soporte L–D</span>
          <span style={{ color: "#34d399", fontWeight: 700 }}>abstudio.pe</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
