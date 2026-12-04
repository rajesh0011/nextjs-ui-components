import { ImageResponse } from "next/og";
import { getLiveModules, getModuleBySlug } from "./modules";
import { SITE_CONFIG } from "./site";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export const OG_IMAGE_CONTENT_TYPE = "image/png";

const ACCENT_HEX: Record<string, { primary: string; secondary: string }> = {
  todo: { primary: "#6366f1", secondary: "#0ea5e9" },
  "emi-calculator": { primary: "#14b8a6", secondary: "#10b981" },
  "data-grid": { primary: "#f59e0b", secondary: "#f97316" },
  "kanban-board": { primary: "#10b981", secondary: "#06b6d4" },
  "command-palette": { primary: "#a855f7", secondary: "#6366f1" },
  "form-builder": { primary: "#f43f5e", secondary: "#ec4899" },
  "json-inspector": { primary: "#0ea5e9", secondary: "#3b82f6" },
};

export function createHubOgImage(): ImageResponse {
  const liveCount = getLiveModules().length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #090d16 0%, #111827 60%, #1e1b4b 100%)",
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
              gap: "14px",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #4f46e5, #0ea5e9)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
              }}
            >
              UI
            </div>
            <span>{SITE_CONFIG.name}</span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              color: "#6ee7b7",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            {liveCount} Live Modules • Unit Tested
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            Interactive Next.js UI Component Suite
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#94a3b8",
              lineHeight: 1.4,
              maxWidth: "960px",
            }}
          >
            Dedicated SEO-optimized pages built with React 19, TypeScript,
            Tailwind CSS, and Vitest.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "14px",
            fontSize: "18px",
            color: "#cbd5e1",
          }}
        >
          {["Todo", "EMI Calculator", "Data Grid", "Kanban", "Ctrl+K Palette", "Forms", "JSON Lab"].map(
            (label) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  padding: "8px 16px",
                  borderRadius: "10px",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.14)",
                }}
              >
                {label}
              </div>
            )
          )}
        </div>
      </div>
    ),
    OG_IMAGE_SIZE
  );
}

export function createModuleOgImage(slug: string): ImageResponse {
  const mod = getModuleBySlug(slug);
  const colors = ACCENT_HEX[slug] ?? { primary: "#6366f1", secondary: "#0ea5e9" };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: `linear-gradient(135deg, #090d16 0%, #111827 65%, ${colors.primary}33 100%)`,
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
              gap: "14px",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
              }}
            >
              UI
            </div>
            <span>{SITE_CONFIG.name}</span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              fontSize: "19px",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "999px",
                background: `${colors.primary}29`,
                border: `1px solid ${colors.primary}80`,
                color: "#e2e8f0",
              }}
            >
              {mod?.category ?? "UI Module"}
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.08)",
                color: "#cbd5e1",
              }}
            >
              {mod?.complexity ?? "Interactive"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "66px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            {mod?.name ?? "UI Module"}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#94a3b8",
              lineHeight: 1.4,
              maxWidth: "980px",
            }}
          >
            {mod?.shortDescription ?? SITE_CONFIG.description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#cbd5e1",
          }}
        >
          <span>{mod?.href ?? "/"}</span>
          <span>Next.js 16 • React 19 • TypeScript • Vitest</span>
        </div>
      </div>
    ),
    OG_IMAGE_SIZE
  );
}
