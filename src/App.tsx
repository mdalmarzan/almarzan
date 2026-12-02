import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { SpatialSoundscapeEngine } from "./audio/soundscape";
import {
  About,
  Contact,
  Expertise,
  Hero,
  Integrations,
  Intelligence,
  Journey,
  Nav,
  Systems,
  Work,
} from "./components/PortfolioRooms";
import { SpatialDock } from "./components/SpatialDock";
import type { SpatialUniverseState } from "./components/SpatialUniverseCanvas";
import {
  computeCameraRigState,
  computeScrollPercentage,
  getAdjacentRoomId,
  type ScrollSectionId,
} from "./spatial/choreography";

const SpatialUniverseCanvas = lazy(() =>
  import("./components/SpatialUniverseCanvas").then((module) => ({
    default: module.SpatialUniverseCanvas,
  })),
);

const FloorPlan3D = lazy(() =>
  import("./components/FloorPlan3D").then((module) => ({
    default: module.FloorPlan3D,
  })),
);

const ROOM_NAMES: Record<string, string> = {
  r1: "01 INDEX",
  r2: "02 IDENTITY",
  r3: "03 STACK",
  integrations: "INTEGRATIONS",
  r4: "04 WORK",
  r5: "05 AI",
  r6: "06 SYSTEMS",
  r7: "07 JOURNEY",
  r8: "08 CONTACT",
};

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeRoom, setActiveRoom] = useState("r1");
  const [activeFloor, setActiveFloor] = useState<number | null>(null);
  const [activeIntegration, setActiveIntegration] = useState<number | null>(null);
  const [explodeOverride, setExplodeOverride] = useState<number | null>(null);
  const [viewportIndex] = useState(0);
  const [aiTopicIndex, setAiTopicIndex] = useState(3);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(true);
  const [dustEnabled, setDustEnabled] = useState(true);
  const [ambientLightEnabled, setAmbientLightEnabled] = useState(true);
  const [bloomEnabled, setBloomEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [shadersEnabled, setShadersEnabled] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [canvasReady, setCanvasReady] = useState(false);
  const lastRenderedScrollProgress = useRef(0);
  const [externalAiRequest, setExternalAiRequest] = useState<{
    prompt: string;
    nonce: number;
  } | null>(null);
  const soundscapeRef = useRef<SpatialSoundscapeEngine | null>(null);

  useEffect(() => {
    let timeoutId = 0;
    let idleId: number | null = null;
    const startCanvas = () => setCanvasReady(true);
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof idleWindow.requestIdleCallback === "function") {
      idleId = idleWindow.requestIdleCallback(startCanvas, { timeout: 900 });
    } else {
      timeoutId = window.setTimeout(startCanvas, 180);
    }

    return () => {
      if (idleId !== null) idleWindow.cancelIdleCallback?.(idleId);
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const engine = new SpatialSoundscapeEngine();
    soundscapeRef.current = engine;
    return () => {
      engine.dispose();
      soundscapeRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (soundEnabled) {
      soundscapeRef.current?.updateRoom(activeRoom, scrollProgress);
    }
  }, [soundEnabled, activeRoom, scrollProgress]);

  useEffect(() => {
    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (Math.abs(next - lastRenderedScrollProgress.current) >= 0.0015) {
        lastRenderedScrollProgress.current = next;
        setScrollProgress(next);
      }
    };

    const onScroll = () => {
      if (!raf) {
        raf = requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const sections = document.querySelectorAll("main > section");
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveRoom(entry.target.id);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFloorPlanOpen(false);
        return;
      }
      if (e.key.toLowerCase() === "h" && e.target === document.body) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleResetView = useCallback(() => {
    setActiveFloor(null);
    setActiveIntegration(null);
    setExplodeOverride(null);
    setAutoOrbit(true);
    setWireframe(false);
    setTiltEnabled(true);
    setDustEnabled(true);
    setAmbientLightEnabled(true);
    setBloomEnabled(false);
    setSoundEnabled(false);
    setShadersEnabled(false);
    setFloorPlanOpen(false);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleSelectRoom = useCallback(
    (roomId: ScrollSectionId) => {
      const el = document.getElementById(roomId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
      if (soundEnabled) {
        soundscapeRef.current?.triggerInteractionPing(1, roomId === "r5" ? "uv" : "sg");
      }
    },
    [soundEnabled],
  );

  const handleStepRoom = useCallback(
    (direction: "prev" | "next") => {
      const targetId = getAdjacentRoomId(activeRoom, direction);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    },
    [activeRoom],
  );

  const handleScrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleAskAiPrompt = useCallback((prompt: string) => {
    const el = document.getElementById("r5");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
    setExternalAiRequest((prev) => ({
      prompt,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleInspectIntegrationWithAi = useCallback(
    (integrationName: string) => {
      handleAskAiPrompt(
        `How does ${integrationName} fit into Al Marzan's architecture and 6-layer stack?`,
      );
    },
    [handleAskAiPrompt],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundscapeRef.current?.setEnabled(next, activeRoom, scrollProgress);
      return next;
    });
  }, [activeRoom, scrollProgress]);

  const handleSelectFloor = useCallback(
    (floorIndex: number | null) => {
      setActiveFloor(floorIndex);
      if (soundEnabled && floorIndex !== null) {
        soundscapeRef.current?.triggerInteractionPing(floorIndex, floorIndex === 4 ? "uv" : "sg");
      }
    },
    [soundEnabled],
  );

  const handleSelectIntegration = useCallback(
    (integrationId: number | null) => {
      setActiveIntegration(integrationId);
      if (soundEnabled && integrationId !== null) {
        soundscapeRef.current?.triggerInteractionPing(
          integrationId,
          integrationId % 2 === 0 ? "uv" : "sg",
        );
      }
    },
    [soundEnabled],
  );

  const spatialState = useMemo<SpatialUniverseState>(
    () => ({
      scrollProgress,
      activeRoom,
      activeFloor,
      activeIntegration,
      explodeOverride,
      viewportIndex,
      aiTopicIndex,
      autoOrbit,
      wireframe,
      dustEnabled,
      ambientLightEnabled,
      bloomEnabled,
      shadersEnabled,
      floorPlanOpen,
      cameraResetNonce,
    }),
    [
      scrollProgress,
      activeRoom,
      activeFloor,
      activeIntegration,
      explodeOverride,
      viewportIndex,
      aiTopicIndex,
      autoOrbit,
      wireframe,
      dustEnabled,
      ambientLightEnabled,
      bloomEnabled,
      shadersEnabled,
      floorPlanOpen,
      cameraResetNonce,
    ],
  );

  const rigSnapshot = useMemo(
    () => computeCameraRigState(scrollProgress, explodeOverride),
    [scrollProgress, explodeOverride],
  );

  const scrollPercentage = computeScrollPercentage(scrollProgress);
  const canStepPrev = activeRoom !== "r1";
  const canStepNext = activeRoom !== "r8";

  return (
    <div
      className="relative min-h-screen"
      data-room={activeRoom}
      data-active-floor={activeFloor === null ? "none" : String(activeFloor)}
      data-active-integration={activeIntegration === null ? "none" : String(activeIntegration)}
      data-viewport={String(viewportIndex)}
      data-wireframe={wireframe ? "true" : "false"}
      data-tilt={tiltEnabled ? "true" : "false"}
      data-dust={dustEnabled ? "true" : "false"}
      data-ambient={ambientLightEnabled ? "true" : "false"}
      data-bloom={bloomEnabled ? "true" : "false"}
      data-soundscape={soundEnabled ? "true" : "false"}
      data-shaders={shadersEnabled ? "true" : "false"}
      data-floor-plan={floorPlanOpen ? "true" : "false"}
      data-shader-room={activeRoom}
      data-scroll-progress={scrollProgress.toFixed(2)}
    >
      {canvasReady && (
        <Suspense fallback={null}>
          <SpatialUniverseCanvas
            spatialState={spatialState}
            onSelectFloor={handleSelectFloor}
            onSelectRoom={handleSelectRoom}
          />
        </Suspense>
      )}

      {/* Subtle readability gradient scrim between WebGL backdrop and foreground editorial text */}
      <div
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 72% 45%, rgba(9,10,13,0.02) 0%, rgba(9,10,13,0.38) 65%, rgba(9,10,13,0.62) 100%)",
        }}
        aria-hidden="true"
      />

      <Nav activeRoom={activeRoom} scrollProgress={scrollProgress} />

      <main className="relative z-10">
        <Hero
          activeFloor={activeFloor}
          onSelectFloor={handleSelectFloor}
          tiltEnabled={tiltEnabled}
        />
        <About
          tiltEnabled={tiltEnabled}
          activeRoom={activeRoom}
          scrollProgress={scrollProgress}
          shadersEnabled={shadersEnabled}
          onSelectRoom={handleSelectRoom}
        />
        <Expertise
          activeFloor={activeFloor}
          onSelectFloor={handleSelectFloor}
          tiltEnabled={tiltEnabled}
        />
        <Integrations
          activeIntegration={activeIntegration}
          onSelectIntegration={handleSelectIntegration}
          onInspectWithAi={handleInspectIntegrationWithAi}
          tiltEnabled={tiltEnabled}
        />
        <Work
          tiltEnabled={tiltEnabled}
          onAskAi={handleAskAiPrompt}
          onOpenFloorPlan={() => setFloorPlanOpen(true)}
        />
        <Intelligence
          aiTopicIndex={aiTopicIndex}
          onSelectAiTopic={setAiTopicIndex}
          tiltEnabled={tiltEnabled}
          activeRoom={activeRoom}
          activeFloor={activeFloor}
          activeIntegration={activeIntegration}
          externalAiRequest={externalAiRequest}
        />
        <Systems tiltEnabled={tiltEnabled} />
        <Journey tiltEnabled={tiltEnabled} />
        <Contact tiltEnabled={tiltEnabled} />
      </main>

      {floorPlanOpen && (
        <div className="fixed top-16 sm:top-auto sm:bottom-24 left-1/2 -translate-x-1/2 z-40 w-[min(780px,94vw)] max-h-[calc(100vh-190px)] sm:max-h-[calc(100vh-140px)] overflow-y-auto pointer-events-auto rounded-xl">
          <Suspense fallback={null}>
            <FloorPlan3D
              activeRoom={activeRoom}
              scrollProgress={scrollProgress}
              shadersEnabled={shadersEnabled}
              onSelectRoom={(roomId) => {
                handleSelectRoom(roomId);
              }}
              variant="drawer"
              onClose={() => setFloorPlanOpen(false)}
            />
          </Suspense>
        </div>
      )}

      <SpatialDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        explodeValue={rigSnapshot.explodeFactor}
        isManualExplode={explodeOverride !== null}
        onExplodeChange={(v) => setExplodeOverride(v)}
        autoOrbit={autoOrbit}
        onToggleAutoOrbit={() => setAutoOrbit((o) => !o)}
        wireframe={wireframe}
        onToggleWireframe={() => setWireframe((w) => !w)}
        tiltEnabled={tiltEnabled}
        onToggleTilt={() => setTiltEnabled((t) => !t)}
        dustEnabled={dustEnabled}
        onToggleDust={() => setDustEnabled((d) => !d)}
        ambientLightEnabled={ambientLightEnabled}
        onToggleAmbientLight={() => setAmbientLightEnabled((a) => !a)}
        bloomEnabled={bloomEnabled}
        onToggleBloom={() => setBloomEnabled((b) => !b)}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        shadersEnabled={shadersEnabled}
        onToggleShaders={() => setShadersEnabled((s) => !s)}
        floorPlanOpen={floorPlanOpen}
        onToggleFloorPlan={() => setFloorPlanOpen((o) => !o)}
        scrollPercentage={scrollPercentage}
        canStepPrev={canStepPrev}
        canStepNext={canStepNext}
        onStepRoom={handleStepRoom}
        onScrollToTop={handleScrollToTop}
        onResetView={handleResetView}
        activeRoomLabel={ROOM_NAMES[activeRoom] ?? "01 INDEX"}
      />
    </div>
  );
}
