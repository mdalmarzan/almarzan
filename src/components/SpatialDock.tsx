import {
  ArrowDown,
  ArrowUp,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  Map as MapIcon,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
} from "lucide-react";

interface SpatialDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  explodeValue: number;
  isManualExplode: boolean;
  onExplodeChange: (val: number) => void;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
  wireframe: boolean;
  onToggleWireframe: () => void;
  tiltEnabled: boolean;
  onToggleTilt: () => void;
  dustEnabled: boolean;
  onToggleDust: () => void;
  ambientLightEnabled: boolean;
  onToggleAmbientLight: () => void;
  bloomEnabled: boolean;
  onToggleBloom: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  shadersEnabled: boolean;
  onToggleShaders: () => void;
  floorPlanOpen: boolean;
  onToggleFloorPlan: () => void;
  scrollPercentage: number;
  canStepPrev: boolean;
  canStepNext: boolean;
  onStepRoom: (direction: "prev" | "next") => void;
  onScrollToTop: () => void;
  onResetView: () => void;
  activeRoomLabel: string;
}

export function SpatialDock({
  collapsed,
  onToggleCollapse,
  explodeValue,
  isManualExplode,
  onExplodeChange,
  autoOrbit,
  onToggleAutoOrbit,
  wireframe,
  onToggleWireframe,
  tiltEnabled,
  onToggleTilt,
  dustEnabled,
  onToggleDust,
  ambientLightEnabled,
  onToggleAmbientLight,
  bloomEnabled,
  onToggleBloom,
  soundEnabled,
  onToggleSound,
  shadersEnabled,
  onToggleShaders,
  floorPlanOpen,
  onToggleFloorPlan,
  scrollPercentage,
  canStepPrev,
  canStepNext,
  onStepRoom,
  onScrollToTop,
  onResetView,
  activeRoomLabel,
}: SpatialDockProps) {
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center pointer-events-none"
      style={{ width: "min(1380px, 97vw)" }}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Show 3D spatial controls" : "Hide 3D spatial controls"}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md border border-white/15 bg-[#10131a]/95 text-[11px] font-mono text-[#c9ccd4] hover:text-white hover:border-[#2ee59d]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? "Show 3D Controls" : "Hide 3D Controls"}</span>
        <span className="text-[#2ee59d] ml-1 tabular-nums">{activeRoomLabel}</span>
      </button>

      <div
        className={`pointer-events-auto w-full rounded-xl border border-white/15 bg-[#0e1118]/95 px-3 py-2 shadow-2xl transition-transform duration-300 ${
          collapsed ? "translate-y-[140%] opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
        }`}
        role="region"
        aria-label="3D spatial scene controls"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-mono text-[#c9ccd4] whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-[#2ee59d] shrink-0" />
              <span>Spread</span>
              <input
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                value={explodeValue}
                onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
                aria-label="3D stack explode spread"
                className="w-16 xl:w-20 accent-[#2ee59d] cursor-pointer"
              />
              <span className="w-8 text-right tabular-nums text-[10px] text-[#8c8e94]">
                {isManualExplode ? `${Math.round(explodeValue * 100)}%` : "AUTO"}
              </span>
            </label>

            <div
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 p-0.5"
              role="group"
              aria-label="Room scroll controls"
            >
              <button
                type="button"
                onClick={() => onStepRoom("prev")}
                disabled={!canStepPrev}
                aria-label="Scroll to previous room"
                className="inline-flex items-center justify-center p-1 rounded text-[#c9ccd4] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-default cursor-pointer transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onScrollToTop}
                aria-label={`Scroll depth ${scrollPercentage} percent, jump to top`}
                data-testid="dock-scroll-depth"
                className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-[#2ee59d] hover:text-white cursor-pointer transition-colors whitespace-nowrap"
              >
                {scrollPercentage}%
              </button>
              <button
                type="button"
                onClick={() => onStepRoom("next")}
                disabled={!canStepNext}
                aria-label="Scroll to next room"
                className="inline-flex items-center justify-center p-1 rounded text-[#c9ccd4] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-default cursor-pointer transition-colors"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFloorPlan}
              aria-pressed={floorPlanOpen}
              aria-label="Toggle 3D floor plan"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                floorPlanOpen
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Floor Plan</span>
            </button>

            <button
              type="button"
              onClick={onToggleShaders}
              aria-pressed={shadersEnabled}
              aria-label="Toggle room-specific shaders"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                shadersEnabled
                  ? "bg-[#a78bfa]/15 border-[#a78bfa]/60 text-[#d8ccff]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Shaders</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoOrbit}
              aria-pressed={autoOrbit}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoOrbit
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Orbit</span>
            </button>

            <button
              type="button"
              onClick={onToggleWireframe}
              aria-pressed={wireframe}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wireframe
                  ? "bg-[#a78bfa]/15 border-[#a78bfa]/60 text-[#a78bfa]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Wireframe</span>
            </button>

            <button
              type="button"
              onClick={onToggleDust}
              aria-pressed={dustEnabled}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dustEnabled
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>3D Dust</span>
            </button>

            <button
              type="button"
              onClick={onToggleAmbientLight}
              aria-pressed={ambientLightEnabled}
              aria-label="Toggle ambient light"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ambientLightEnabled
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-[#a78bfa]/15 border-[#a78bfa]/60 text-[#a78bfa]"
              }`}
            >
              {ambientLightEnabled ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>Ambient</span>
            </button>

            <button
              type="button"
              onClick={onToggleBloom}
              aria-pressed={bloomEnabled}
              aria-label="Toggle bloom effect"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bloomEnabled
                  ? "bg-[#a78bfa]/15 border-[#a78bfa]/60 text-[#d8ccff]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bloom</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label="Toggle spatial soundscape"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                soundEnabled
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>Sound</span>
            </button>

            <button
              type="button"
              onClick={onToggleTilt}
              aria-pressed={tiltEnabled}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tiltEnabled
                  ? "bg-[#2ee59d]/15 border-[#2ee59d]/60 text-[#2ee59d]"
                  : "bg-white/5 border-white/10 text-[#c9ccd4] hover:text-white"
              }`}
            >
              <span>3D Tilt</span>
            </button>

            <button
              type="button"
              onClick={onResetView}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-mono border border-white/10 bg-white/5 text-[#c9ccd4] hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Reset 3D camera and stack"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

