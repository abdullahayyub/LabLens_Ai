import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_SANS } from "./theme";

export const SceneShell = ({
  chapter,
  stepIndex,
  totalSteps = 7,
  children,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Gentle fade-in and fade-out at scene boundaries
  const fadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 14, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: COLORS.bg,
        fontFamily: FONT_SANS,
        color: COLORS.ink,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        opacity,
      }}
    >
      {/* Subtle clinical grid background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "34px 34px",
          opacity: 0.35,
          pointerEvents: "none",
        }}
      />

      {/* Top persistent header bar */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          height: 78,
          backgroundColor: "rgba(255,255,255,0.95)",
          borderBottom: `1px solid ${COLORS.border}`,
          padding: "0 56px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: COLORS.teal,
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 22,
            }}
          >
            L
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
            LabLens <span style={{ color: COLORS.teal }}>AI</span>
          </div>
          <div
            style={{
              marginLeft: 18,
              padding: "5px 14px",
              borderRadius: 999,
              backgroundColor: COLORS.tealSoft,
              border: `1px solid ${COLORS.tealBorder}`,
              color: COLORS.tealDark,
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {stepIndex} / {totalSteps} · {chapter}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "#f1f5f9",
            border: `1px solid ${COLORS.border}`,
            fontSize: 16,
            fontWeight: 600,
            color: COLORS.tealDark,
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              backgroundColor: "#10b981",
            }}
          />
          lablensaii.vercel.app
        </div>
      </div>

      {/* Main scene content */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          padding: "42px 64px 54px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {children}
      </div>

      {/* Bottom progress strip */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          backgroundColor: "#e2e8f0",
          zIndex: 5,
        }}
      >
        <div
          style={{
            width: `${(frame / Math.max(1, durationInFrames)) * 100}%`,
            height: "100%",
            backgroundColor: COLORS.teal,
          }}
        />
      </div>
    </div>
  );
};

export const AnimatedCard = ({ delay = 0, style = {}, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 18, stiffness: 110 },
  });
  const translateY = interpolate(progress, [0, 1], [28, 0]);

  return (
    <div
      style={{
        backgroundColor: COLORS.surface,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 18,
        boxShadow: "0 8px 26px rgba(15, 23, 42, 0.05)",
        opacity: progress,
        transform: `translateY(${translateY}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const FlagPill = ({ flag }) => {
  const map = {
    normal: { bg: COLORS.normalBg, fg: COLORS.normalText, bd: COLORS.normalBorder, label: "Normal" },
    high: { bg: COLORS.highBg, fg: COLORS.highText, bd: COLORS.highBorder, label: "High" },
    low: { bg: COLORS.lowBg, fg: COLORS.lowText, bd: COLORS.lowBorder, label: "Low" },
    no_range: { bg: "#f1f5f9", fg: "#475569", bd: "#cbd5e1", label: "No range on report" },
  };
  const cfg = map[flag] || map.normal;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "5px 14px",
        borderRadius: 999,
        fontSize: 15,
        fontWeight: 700,
        backgroundColor: cfg.bg,
        color: cfg.fg,
        border: `1px solid ${cfg.bd}`,
      }}
    >
      {cfg.label}
    </span>
  );
};
