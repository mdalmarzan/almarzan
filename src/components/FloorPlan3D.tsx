import { useMemo, useState } from "react";
import { Compass, Layers, MapPin, Sparkles, X } from "lucide-react";
import {
  computeFloorPlanLayout,
  computeRoomShaderProfile,
  projectFloorPlanPoint3D,
  ROOM_ORDER,
  type ScrollSectionId,
} from "../spatial/choreography";

interface FloorPlan3DProps {
  activeRoom: string;
  scrollProgress: number;
  shadersEnabled: boolean;
  onSelectRoom: (roomId: ScrollSectionId) => void;
  variant?: "embedded" | "drawer";
  onClose?: () => void;
}

const VIEW_PRESETS = [
  { id: "iso", label: "ISO 3D", yaw: -28, pitch: 38 },
  { id: "axis", label: "AXIS", yaw: 18, pitch: 28 },
  { id: "top", label: "PLAN", yaw: 0, pitch: 72 },
] as const;

export function FloorPlan3D({
  activeRoom,
  scrollProgress,
  shadersEnabled,
  onSelectRoom,
  variant = "embedded",
  onClose,
}: FloorPlan3DProps) {
  const [yawDeg, setYawDeg] = useState(-28);
  const [pitchDeg, setPitchDeg] = useState(38);
  const [hoveredId, setHoveredId] = useState<ScrollSectionId | null>(null);

  const layout = useMemo(() => computeFloorPlanLayout(activeRoom), [activeRoom]);
  const shaderProfile = useMemo(
    () => computeRoomShaderProfile(scrollProgress, activeRoom),
    [scrollProgress, activeRoom],
  );

  const inspectedZone = useMemo(() => {
    if (hoveredId) {
      return layout.zones.find((z) => z.id === hoveredId) ?? layout.activeZone;
    }
    return layout.activeZone;
  }, [hoveredId, layout]);

  const projected = useMemo(() => {
    const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let g = -5; g <= 5; g += 2.5) {
      const a = projectFloorPlanPoint3D({ x: g, y: 0, z: -6.2 }, yawDeg, pitchDeg);
      const b = projectFloorPlanPoint3D({ x: g, y: 0, z: 3.8 }, yawDeg, pitchDeg);
      gridLines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
    for (let gz = -6; gz <= 4; gz += 2.5) {
      const a = projectFloorPlanPoint3D({ x: -5, y: 0, z: gz }, yawDeg, pitchDeg);
      const b = projectFloorPlanPoint3D({ x: 5, y: 0, z: gz }, yawDeg, pitchDeg);
      gridLines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }

    const zones = layout.zones
      .map((zone) => {
        const hw = zone.padSize[0] * 0.5;
        const hd = zone.padSize[1] * 0.5;
        const { x, z } = zone.blueprintPos;
        const corners = [
          projectFloorPlanPoint3D({ x: x - hw, y: 0, z: z - hd }, yawDeg, pitchDeg),
          projectFloorPlanPoint3D({ x: x + hw, y: 0, z: z - hd }, yawDeg, pitchDeg),
          projectFloorPlanPoint3D({ x: x + hw, y: 0, z: z + hd }, yawDeg, pitchDeg),
          projectFloorPlanPoint3D({ x: x - hw, y: 0, z: z + hd }, yawDeg, pitchDeg),
        ];
        const basePt = projectFloorPlanPoint3D(zone.blueprintPos, yawDeg, pitchDeg);
        const topPt = projectFloorPlanPoint3D(
          { x, y: zone.elevationY * 0.55, z },
          yawDeg,
          pitchDeg,
        );
        return { zone, corners, basePt, topPt };
      })
      .sort((a, b) => a.basePt.depth - b.basePt.depth);

    const byId = new Map(zones.map((item) => [item.zone.id, item]));
    const corridors = layout.corridors
      .map((c) => {
        const from = byId.get(c.from);
        const to = byId.get(c.to);
        if (!from || !to) return null;
        return {
          key: `${c.from}-${c.to}`,
          x1: from.basePt.x,
          y1: from.basePt.y,
          x2: to.basePt.x,
          y2: to.basePt.y,
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    const trajectoryPoints = ROOM_ORDER.flatMap((id) => {
      const room = byId.get(id);
      return room ? [{ x: room.basePt.x, y: room.basePt.y }] : [];
    });
    const trajectoryPath = trajectoryPoints
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");

    return { gridLines, zones, corridors, trajectoryPoints, trajectoryPath };
  }, [layout, yawDeg, pitchDeg]);

  const trajectoryMarker = useMemo(() => {
    const points = projected.trajectoryPoints;
    if (points.length < 2) return points[0] ?? { x: 260, y: 160 };

    const progress = Math.min(1, Math.max(0, scrollProgress));
    const segmentPosition = progress * (points.length - 1);
    const segmentIndex = Math.min(
      points.length - 2,
      Math.floor(segmentPosition),
    );
    const segmentProgress = segmentPosition - segmentIndex;
    const from = points[segmentIndex];
    const to = points[segmentIndex + 1];

    return {
      x: from.x + (to.x - from.x) * segmentProgress,
      y: from.y + (to.y - from.y) * segmentProgress,
    };
  }, [projected.trajectoryPoints, scrollProgress]);

  const isDrawer = variant === "drawer";

  return (
    <div
      data-testid={isDrawer ? "floor-plan-drawer" : "floor-plan-embedded"}
      className={`rounded-xl border border-white/15 bg-[#0b0e15]/95 p-4 sm:p-5 shadow-2xl ${
        isDrawer ? "w-full max-w-[780px]" : "w-full mt-8"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2ee59d] m-0">
            INTERACTIVE 3D FLOOR PLAN · SPATIAL AXONOMETRIC
          </p>
          <p className="font-mono text-xs text-[#f3f3ef] mt-1 mb-0">
            {inspectedZone.code} — {inspectedZone.title}{" "}
            <span className="text-[#8c8e94]">({inspectedZone.wing} · {inspectedZone.floorLevel})</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/5 p-0.5">
            {VIEW_PRESETS.map((preset) => {
              const activePreset = yawDeg === preset.yaw && pitchDeg === preset.pitch;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setYawDeg(preset.yaw);
                    setPitchDeg(preset.pitch);
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                    activePreset
                      ? "bg-[#2ee59d]/20 text-[#2ee59d]"
                      : "text-[#b7bcc8] hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-white/10 bg-white/5 font-mono text-[10px] text-[#c9ccd4]">
            <Compass className="w-3 h-3 text-[#2ee59d]" />
            <span>Orbit</span>
            <input
              type="range"
              min="-65"
              max="65"
              step="1"
              value={yawDeg}
              onChange={(e) => setYawDeg(Number(e.target.value))}
              aria-label="Rotate 3D floor plan azimuth"
              className="w-16 accent-[#2ee59d] cursor-pointer"
            />
          </label>

          {isDrawer && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D floor plan drawer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 bg-white/5 font-mono text-[10px] text-[#c9ccd4] hover:text-white hover:border-white/30 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 relative aspect-[520/310] w-full rounded-lg border border-white/10 bg-[#080a0f] overflow-hidden">
          <svg
            viewBox="0 0 520 310"
            className="w-full h-full block select-none"
            aria-label="3D architectural floor plan projection"
          >
            {/* Projected 3D Blueprint Reference Grid */}
            <g stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1">
              {projected.gridLines.map((line, idx) => (
                <line key={idx} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
              ))}
            </g>

            {/* Connecting Spatial Corridors */}
            <g stroke="rgba(46, 229, 157, 0.38)" strokeWidth="1.5" strokeDasharray="4 4">
              {projected.corridors.map((c) => (
                <line key={c.key} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} />
              ))}
            </g>

            <g
              data-testid="floor-plan-trajectory-path"
              aria-label="Scroll trajectory through rooms 01 to 08"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            >
              <path
                d={projected.trajectoryPath}
                stroke="rgba(46, 229, 157, 0.16)"
                strokeWidth="4"
              />
              <path
                d={projected.trajectoryPath}
                pathLength={100}
                stroke="#2ee59d"
                strokeWidth="1.8"
                strokeDasharray="100 100"
                strokeDashoffset={100 - Math.min(1, Math.max(0, scrollProgress)) * 100}
                opacity="0.9"
              />
            </g>

            {/* 3D Zone Pads, Elevation Masts, and Level Nodes */}
            {projected.zones.map(({ zone, corners, basePt, topPt }) => {
              const isFocus = zone.active || hoveredId === zone.id;
              const strokeHex = zone.accent === "uv" ? "#a78bfa" : "#2ee59d";
              const fillRgba = isFocus
                ? zone.accent === "uv"
                  ? "rgba(167, 139, 250, 0.28)"
                  : "rgba(46, 229, 157, 0.28)"
                : "rgba(22, 28, 40, 0.72)";
              const pointsAttr = corners.map((pt) => `${pt.x},${pt.y}`).join(" ");

              return (
                <g key={zone.id}>
                  <polygon
                    points={pointsAttr}
                    fill={fillRgba}
                    stroke={strokeHex}
                    strokeOpacity={isFocus ? 0.95 : 0.48}
                    strokeWidth={isFocus ? 2 : 1.15}
                  />
                  <line
                    x1={basePt.x}
                    y1={basePt.y}
                    x2={topPt.x}
                    y2={topPt.y}
                    stroke={strokeHex}
                    strokeOpacity={isFocus ? 0.95 : 0.45}
                    strokeWidth={isFocus ? 1.8 : 1.1}
                  />
                  <circle
                    cx={basePt.x}
                    cy={basePt.y}
                    r={isFocus ? 3.5 : 2.2}
                    fill={strokeHex}
                    fillOpacity={isFocus ? 0.95 : 0.55}
                  />
                </g>
              );
            })}

            <g
              data-testid="floor-plan-trajectory-position"
              aria-hidden="true"
              pointerEvents="none"
            >
              <circle
                cx={trajectoryMarker.x}
                cy={trajectoryMarker.y}
                r="5"
                fill="#2ee59d"
                fillOpacity="0.2"
              />
              <circle
                cx={trajectoryMarker.x}
                cy={trajectoryMarker.y}
                r="2.4"
                fill="#e2f8ef"
                stroke="#2ee59d"
                strokeWidth="1.2"
              />
            </g>
          </svg>

          {/* Interactive Native Button Nodes Positioned at 3D Projected Coordinates */}
          {projected.zones.map(({ zone, topPt }) => {
            const isFocus = zone.active || hoveredId === zone.id;
            const leftPct = Math.min(89, Math.max(11, (topPt.x / 520) * 100));
            const topPct = Math.min(86, Math.max(14, (topPt.y / 310) * 100));

            return (
              <button
                key={zone.id}
                type="button"
                data-testid={`floor-plan-node-${zone.id}`}
                aria-pressed={zone.active}
                onMouseEnter={() => setHoveredId(zone.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectRoom(zone.id)}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`-translate-x-1/2 -translate-y-1/2 absolute inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                  zone.active
                    ? zone.accent === "uv"
                      ? "bg-[#a78bfa] border-[#d8ccff] text-[#0b0a12] font-bold shadow-lg"
                      : "bg-[#2ee59d] border-[#9af7d0] text-[#06120d] font-bold shadow-lg"
                    : isFocus
                      ? "bg-[#151b26] border-white/60 text-white"
                      : "bg-[#0d1118]/90 border-white/20 text-[#cfd5e1] hover:border-white/50 hover:text-white"
                }`}
              >
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                <span>{zone.code}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="rounded-lg border border-white/10 bg-[#0e121b] p-3.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[#8c8e94]">
              <span className="inline-flex items-center gap-1 text-[#2ee59d]">
                <Layers className="w-3 h-3" />
                <span>Selected Zone</span>
              </span>
              <span>{inspectedZone.floorLevel}</span>
            </div>
            <p className="font-mono text-sm font-semibold text-[#f3f3ef] mt-2 mb-1">
              {inspectedZone.title}
            </p>
            <p className="text-xs text-[#9ca3b0] m-0">
              Click any 3D blueprint marker on the floor plan or inside the 3D scene deck to move
              the camera directly to that room.
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0e121b] p-3.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-[#a78bfa]">
                <Sparkles className="w-3 h-3" />
                <span>Room GLSL Shader</span>
              </span>
              <span className={shadersEnabled ? "text-[#2ee59d]" : "text-[#8c8e94]"}>
                {shadersEnabled ? "ACTIVE" : "BYPASSED"}
              </span>
            </div>
            <p
              className="font-mono text-xs font-semibold text-[#f3f3ef] mt-2 mb-1"
              data-testid="floor-plan-shader-mode"
            >
              {inspectedZone.shaderModeName}
            </p>
            <p className="font-mono text-[10px] text-[#8c8e94] m-0 tabular-nums">
              FREQ {shaderProfile.waveFrequency.toFixed(1)}Hz · PULSE {shaderProfile.pulseSpeed.toFixed(2)}x · WARP{" "}
              {Math.round(shaderProfile.gridWarp * 100)}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
