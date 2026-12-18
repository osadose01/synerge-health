"use client";

import { useMemo, useState } from "react";
import { HEALTHTECH_FOCUS_AREAS, type HealthtechFocusArea } from "@/data/healthtechFocusAreas";

const PILLARS: Array<"All" | HealthtechFocusArea["pillar"]> = [
  "All",
  "Care delivery",
  "Health-system infrastructure",
  "Clinical intelligence",
];

const ORBIT_R = 132;

function polarToXY(angleDeg: number, r: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * r, y: Math.sin(rad) * r };
}

export function NodeGraph() {
  const [activePillar, setActivePillar] = useState<"All" | HealthtechFocusArea["pillar"]>("All");
  const [selectedId, setSelectedId] = useState<string>(HEALTHTECH_FOCUS_AREAS[0].id);

  const visibleAreas = useMemo(
    () =>
      activePillar === "All"
        ? HEALTHTECH_FOCUS_AREAS
        : HEALTHTECH_FOCUS_AREAS.filter((area) => area.pillar === activePillar),
    [activePillar],
  );

  const selectedArea =
    HEALTHTECH_FOCUS_AREAS.find((area) => area.id === selectedId) ?? visibleAreas[0] ?? HEALTHTECH_FOCUS_AREAS[0];

  const relatedSet = new Set(selectedArea.relatedAreas);

  const handlePillarChange = (pillar: "All" | HealthtechFocusArea["pillar"]) => {
    setActivePillar(pillar);
    const firstMatch =
      pillar === "All"
        ? HEALTHTECH_FOCUS_AREAS[0]
        : HEALTHTECH_FOCUS_AREAS.find((area) => area.pillar === pillar);
    if (firstMatch) setSelectedId(firstMatch.id);
  };

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="label-mono">Focus Areas</p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl text-[#F8FAFC] leading-[1.15]">
            Eight connected healthcare areas
          </h2>
          <p className="text-sm leading-relaxed text-[#8FA39A]">
            Explore care delivery, health-system infrastructure, and clinical intelligence, and see how each area connects.
          </p>
        </div>

        <div
          className="flex flex-nowrap overflow-x-auto max-w-full whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:inline-flex sm:flex-wrap items-center gap-1 p-1 rounded-full bg-[#060B09] border border-white/[0.08] shrink-0 self-stretch sm:self-start lg:self-end"
          role="group"
          aria-label="Filter focus areas by pillar"
        >
          {PILLARS.map((pillar) => {
            const isActive = activePillar === pillar;
            return (
              <button
                key={pillar}
                type="button"
                aria-pressed={isActive}
                onClick={() => handlePillarChange(pillar)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full font-mono text-[11px] tracking-wide transition-colors duration-200 ${
                  isActive
                    ? "bg-[#1A2B24] text-[#F8FAFC] font-semibold border border-white/[0.12]"
                    : "text-[#8FA39A] border border-transparent hover:text-[#F8FAFC]"
                }`}
              >
                {pillar}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch">
        <div className="lg:col-span-5 hidden md:flex flex-col items-center justify-between h-full rounded-2xl border border-white/[0.08] bg-[#060B09] p-6">
          <svg viewBox="-185 -185 370 370" className="w-full max-w-[340px] h-auto my-auto" role="img" aria-label="Interactive healthtech focus network">
            <circle cx="0" cy="0" r={ORBIT_R} fill="none" stroke="var(--graph-ring)" strokeDasharray="3 4" />
            <circle cx="0" cy="0" r="28" fill="var(--graph-node-bg)" stroke="var(--graph-accent)" strokeOpacity="0.45" strokeWidth="1.5" />
            <text x="0" y="3" textAnchor="middle" fill="var(--graph-accent)" fontSize="8.5" fontWeight="600" letterSpacing="1.2">
              SYNERGE
            </text>

            {HEALTHTECH_FOCUS_AREAS.map((area) => {
              const p1 = polarToXY(area.angle, ORBIT_R);
              return area.relatedAreas.map((relId) => {
                const target = HEALTHTECH_FOCUS_AREAS.find((a) => a.id === relId);
                if (!target || area.id > target.id) return null;
                const p2 = polarToXY(target.angle, ORBIT_R);
                const isHighlighted =
                  (area.id === selectedArea.id && relatedSet.has(target.id)) ||
                  (target.id === selectedArea.id && relatedSet.has(area.id));
                return (
                  <line
                    key={`${area.id}-${target.id}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={isHighlighted ? "var(--graph-accent)" : "var(--graph-line)"}
                    strokeWidth={isHighlighted ? 1.8 : 1}
                  />
                );
              });
            })}

            {HEALTHTECH_FOCUS_AREAS.map((area) => {
              const { x, y } = polarToXY(area.angle, ORBIT_R);
              const isSelected = area.id === selectedArea.id;
              const isRelated = relatedSet.has(area.id);
              const isDimmed = activePillar !== "All" && area.pillar !== activePillar;
              return (
                <g
                  key={area.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(area.id)}
                  onMouseEnter={() => setSelectedId(area.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${area.graphLabel} — ${area.label}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(area.id);
                    }
                  }}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 11 : 7}
                    fill={isSelected ? "var(--graph-accent)" : isRelated ? "var(--graph-node-related)" : "var(--graph-node-bg)"}
                    stroke={isSelected || isRelated ? "var(--graph-accent)" : "var(--graph-node-stroke)"}
                    strokeWidth={isSelected ? 2 : 1.2}
                    opacity={isDimmed ? 0.35 : 1}
                  />
                  <text
                    x={x}
                    y={y + (y > 20 ? 22 : y < -20 ? -16 : 20)}
                    textAnchor="middle"
                    fill={isSelected ? "var(--graph-text-active)" : isRelated ? "var(--graph-accent)" : "var(--graph-text)"}
                    fontSize="9.5"
                    fontWeight={isSelected ? "600" : "500"}
                    opacity={isDimmed ? 0.4 : 1}
                  >
                    {area.graphLabel}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="font-mono text-[11px] text-[#8FA39A] pt-3">
            Select or hover any node to explore connections
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="order-2 lg:order-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visibleAreas.map((area) => {
              const isSelected = area.id === selectedArea.id;
              const isRelated = relatedSet.has(area.id);
              return (
                <button
                  key={area.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(area.id)}
                  className={`text-left rounded-xl border p-4 transition-colors duration-200 ${
                    isSelected
                      ? "border-[#2BE0B0] bg-[#0D1815]"
                      : isRelated
                        ? "border-white/[0.16] bg-[#0A120F]"
                        : "border-white/[0.08] bg-[#060B09] hover:border-white/[0.18]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8FA39A] truncate">
                      {area.pillar}
                    </span>
                    {isRelated && !isSelected && (
                      <span className="shrink-0 font-mono text-[10px] text-[#2BE0B0]">Connected</span>
                    )}
                  </div>
                  <p className="mt-1.5 font-display font-semibold text-sm text-[#F8FAFC] leading-snug">
                    {area.label}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="order-1 lg:order-2 rounded-xl border border-white/[0.1] bg-[#0D1815] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#2BE0B0]">
                {selectedArea.pillar}
              </span>
              <span className="font-mono text-[11px] text-[#8FA39A]">Selected Focus Area</span>
            </div>
            <h3 className="font-display font-bold text-lg text-[#F8FAFC]">{selectedArea.label}</h3>
            <p className="text-sm text-[#C2D1CB] leading-relaxed">{selectedArea.desc}</p>
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                <span className="font-mono text-[11px] text-[#8FA39A]">Connects with:</span>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedArea.relatedAreas.map((relId) => {
                    const rel = HEALTHTECH_FOCUS_AREAS.find((a) => a.id === relId);
                    if (!rel) return null;
                    return (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => {
                          setActivePillar("All");
                          setSelectedId(rel.id);
                        }}
                        className="px-3 py-1 rounded-full border border-white/[0.12] bg-[#060B09] text-xs text-[#F8FAFC] hover:border-[#2BE0B0] hover:text-[#2BE0B0] transition-colors"
                      >
                        {rel.graphLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <a
                href="/founders#apply"
                className="font-mono text-xs text-[#2BE0B0] hover:underline"
              >
                {`Apply to build in ${selectedArea.graphLabel} →`}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
