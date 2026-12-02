import {
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { ArrowDown, Cpu, Maximize2, RotateCcw, Send, Sparkles, Trash2, X, Zap } from "lucide-react";
import {
  AI_QUICK_PROMPTS,
  AI_TOPICS,
  CONTACTS,
  FLOORS,
  INTEGRATION_CATEGORIES,
  INTEGRATIONS,
  INTERESTS,
  LEGEND,
  MILESTONES,
  NAV,
  NODES,
  PILLARS,
  PROFILE_SKILLS,
  SELECTED_WORKS,
  TERMINAL,
  type IntegrationCategory,
} from "../data";
import { Parallax3D } from "./Parallax3D";
import { Tilt3DCard } from "./Tilt3DCard";
import type { ScrollSectionId } from "../spatial/choreography";
import portraitUrl from "../assets/marzan-portrait.jpg";

const FloorPlan3D = lazy(() =>
  import("./FloorPlan3D").then((module) => ({ default: module.FloorPlan3D })),
);
const Portrait3DRig = lazy(() =>
  import("./Portrait3DRig").then((module) => ({ default: module.Portrait3DRig })),
);
const Work3DStage = lazy(() =>
  import("./Work3DStage").then((module) => ({ default: module.Work3DStage })),
);

const Meta = ({ a, b }: { a: string; b: string }) => (
  <p className="m f r">
    {a}
    <br />
    {b}
  </p>
);

interface NavProps {
  activeRoom: string;
  scrollProgress?: number;
}

export function Nav({ activeRoom, scrollProgress = 0 }: NavProps) {
  const pct = Math.min(100, Math.max(0, Math.round(scrollProgress * 100)));
  return (
    <header className="site-hd">
      <div className="w hd">
        <a href="#r1" className="m text-[#f3f3ef] no-underline whitespace-nowrap shrink-0">
          AL MARZAN
        </a>
        <nav aria-label="Portfolio sections">
          {NAV.map(([label, id]) => (
            <a key={id} href={`#${id}`} className={activeRoom === id ? "on" : ""}>
              {label}
            </a>
          ))}
        </nav>
        <a
          href="#r8"
          className="site-location m text-[#2ee59d] no-underline whitespace-nowrap shrink-0 hover:underline"
        >
          DHAKA · 23.81°N
        </a>
      </div>
      <div className="w-full h-[2px] bg-white/5 overflow-hidden" aria-hidden="true">
        <div
          data-testid="scroll-progress-bar"
          className="h-full bg-gradient-to-r from-[#2ee59d] to-[#a78bfa] transition-[width] duration-150 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </header>
  );
}

interface HeroProps {
  activeFloor: number | null;
  onSelectFloor: (floorIndex: number | null) => void;
  tiltEnabled: boolean;
}

export const Hero = ({ activeFloor, onSelectFloor, tiltEnabled }: HeroProps) => {
  const scrollToStack = (floorIdx: number) => {
    onSelectFloor(floorIdx);
    const el = document.getElementById("r3");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="r1" className="hero">
      <div className="w">
        <div className="g2">
          <Tilt3DCard className="s6" disabled={!tiltEnabled} maxTilt={6} depth={14}>
            <div className="panel-3d">
              <p className="m mu">
                FULL STACK DEVELOPER · 23.8110° 90.4112°
                <br />
                <span className="sg">EXPLORING AI ENGINEERING &amp; 3D SYSTEMS</span>
              </p>
              <h1 className="h1" style={{ marginTop: 24 }}>
                I BUILD
                <br />
                DIGITAL
                <br />
                EXPERIENCES.
              </h1>
              <p className="lead" style={{ fontSize: 15, maxWidth: 420 }}>
                Engineering modern applications, exploring intelligent systems, and transforming
                ideas into meaningful products across a six-layer interactive stack.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#r3"
                  className="inline-flex items-center px-4 py-2.5 rounded-md bg-[#2ee59d] text-[#07100c] font-mono text-xs font-semibold tracking-wider uppercase no-underline hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Inspect 3D Stack
                </a>
                <a
                  href="#r4"
                  className="inline-flex items-center px-4 py-2.5 rounded-md border border-white/15 bg-white/5 text-[#f3f3ef] font-mono text-xs tracking-wider uppercase no-underline hover:border-[#2ee59d]/60 transition-colors whitespace-nowrap"
                >
                  Selected Work
                </a>
              </div>
            </div>
          </Tilt3DCard>

          <Parallax3D disabled={!tiltEnabled} intensity={0.75} className="s6 leg">
            {LEGEND.map((t, k) => {
              const floorIndex = 5 - k;
              const isSelected = activeFloor === floorIndex;
              return (
                <button
                  key={t}
                  type="button"
                  data-i={floorIndex}
                  onMouseEnter={() => onSelectFloor(floorIndex)}
                  onMouseLeave={() => onSelectFloor(null)}
                  onClick={() => scrollToStack(floorIndex)}
                  className={`${k === 2 ? "sg " : ""}${isSelected ? "active-floor" : ""}`}
                >
                  <span>{t}</span>
                  <span className="f" aria-hidden="true">
                    0{floorIndex}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => document.getElementById("r2")?.scrollIntoView({ behavior: "smooth" })}
              className="m scroll cursor-pointer hover:border-[#2ee59d]/60 hover:text-[#2ee59d] transition-colors flex items-center gap-2.5"
              aria-label="Scroll to enter Room 02 Identity"
            >
              <span>
                SCROLL TO NAVIGATE 3D SPACE
                <br />
                <span className="f">6 FLOORS · 8 ROOMS</span>
              </span>
              <ArrowDown className="w-3.5 h-3.5 text-[#2ee59d] shrink-0" />
            </button>
          </Parallax3D>
        </div>
        <p className="disp mt-10" style={{ opacity: 0.9 }}>
          AL MARZAN
        </p>
      </div>
    </section>
  );
};

interface AboutProps {
  tiltEnabled: boolean;
  activeRoom: string;
  scrollProgress: number;
  shadersEnabled: boolean;
  onSelectRoom: (roomId: ScrollSectionId) => void;
}

function ProfileIdentityCard({ tiltEnabled }: { tiltEnabled: boolean }) {
  const [dossierOpen, setDossierOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const portraitActionRef = useRef<HTMLButtonElement | null>(null);
  const dossierActionRef = useRef<HTMLButtonElement | null>(null);
  const isInitialRender = useRef(true);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    (dossierOpen ? dossierActionRef : portraitActionRef).current?.focus();
  }, [dossierOpen]);

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handleMouseLeave = () => {
    setHovered(false);
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  return (
    <Tilt3DCard disabled={!tiltEnabled} maxTilt={13} depth={36}>
      <figure
        className={`profile-art ${hovered ? "is-hovered" : ""}`}
        data-testid="profile-identity-card"
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div className="profile-art__field" aria-hidden="true">
          <span className="profile-art__orbit profile-art__orbit--primary" />
          <span className="profile-art__orbit profile-art__orbit--secondary" />
          <span className="profile-art__pedestal" />
        </div>
        <Suspense fallback={null}>
          <Portrait3DRig
            disabled={!tiltEnabled}
            hovered={hovered}
            dossierOpen={dossierOpen}
            pointerRef={pointerRef}
          />
        </Suspense>
        <div className={`profile-art__projection ${dossierOpen ? "is-revealed" : ""}`}>
          <div className="profile-art__face profile-art__face--portrait" aria-hidden={dossierOpen}>
            <img
              src={portraitUrl}
              alt="Portrait of Md Al Marzan standing outdoors in Dhaka"
              loading="lazy"
              decoding="async"
            />
            <div className="profile-art__holo-grid" aria-hidden="true" />
            <div className="profile-art__sheen" aria-hidden="true" />
            <div className="profile-art__scanbeam" aria-hidden="true" />
            <div className="profile-art__frame" aria-hidden="true" />
            <div className="profile-art__corners" aria-hidden="true">
              <span className="profile-art__corner profile-art__corner--tl" />
              <span className="profile-art__corner profile-art__corner--tr" />
              <span className="profile-art__corner profile-art__corner--bl" />
              <span className="profile-art__corner profile-art__corner--br" />
            </div>
            <span className="profile-art__badge">
              <span className="profile-art__pulse-dot" aria-hidden="true" />
              PROFILE / 01
            </span>
            <span className="profile-art__depth-chip" aria-hidden="true">
              3D RIG · ACTIVE
            </span>
            <figcaption className="profile-art__caption">
              <span>MD AL MARZAN</span>
              <span>DHAKA · BD</span>
            </figcaption>
            <button
              ref={portraitActionRef}
              type="button"
              className="profile-art__action"
              aria-expanded={dossierOpen}
              disabled={dossierOpen}
              onClick={() => setDossierOpen(true)}
            >
              OPEN DOSSIER <span aria-hidden="true">↗</span>
            </button>
          </div>
          <div
            className="profile-art__face profile-art__face--dossier"
            aria-hidden={!dossierOpen}
          >
            <p className="profile-art__record m f">
              <span>IDENTITY RECORD</span>
              <span>01 / 01</span>
            </p>
            <h3 className="profile-art__dossier-title">MD AL MARZAN</h3>
            <p className="profile-art__dossier-role">FULL-STACK DEVELOPER</p>
            <dl className="profile-art__data">
              <div>
                <dt>BASE</dt>
                <dd>DHAKA, BD</dd>
              </div>
              <div>
                <dt>BUILDING</dt>
                <dd>WEB + AI SYSTEMS</dd>
              </div>
              <div>
                <dt>EXPLORING</dt>
                <dd>3D · AUTOMATION</dd>
              </div>
            </dl>
            <button
              ref={dossierActionRef}
              type="button"
              className="profile-art__action profile-art__action--back"
              aria-expanded={dossierOpen}
              disabled={!dossierOpen}
              onClick={() => setDossierOpen(false)}
            >
              ← RETURN TO PORTRAIT
            </button>
          </div>
        </div>
      </figure>
    </Tilt3DCard>
  );
}

export const About = ({
  tiltEnabled,
  activeRoom,
  scrollProgress,
  shadersEnabled,
  onSelectRoom,
}: AboutProps) => (
  <section id="r2">
    <div className="w">
      <div className="top">
        <h2 className="h1">BEYOND</h2>
        <Meta a="ROOM 02 / IDENTITY" b="FLOOR PLAN B" />
      </div>
      <h2 className="h1 r" style={{ marginTop: 12 }}>
        THE INTERFACE.
      </h2>
      <div className="g2 mt">
        <div className="s4">
          <ProfileIdentityCard tiltEnabled={tiltEnabled} />
        </div>
        <div className="s4">
          <Tilt3DCard disabled={!tiltEnabled} maxTilt={7} depth={16}>
            <div className="panel-3d">
              <h3 style={{ font: "600 26px/34px var(--disp)", letterSpacing: "-0.02em", margin: 0 }}>
                I’m Md Al Marzan, a Full-Stack Developer.
              </h3>
              <p className="m sg mt-2">AI &amp; Technology Enthusiast</p>
              <p className="lead" style={{ fontSize: 15 }}>
                Based in Dhaka, Bangladesh, I build responsive web applications, develop backend
                systems, connect databases, and deploy digital products. I’m especially interested
                in AI-powered applications, local LLMs, automation, Linux, and cybersecurity.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 font-mono text-[11px]">
                <span className="text-[#c9ccd4]">DHAKA, BANGLADESH</span>
                <a
                  href="https://almarzan-com.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2ee59d] no-underline hover:underline"
                >
                  PORTFOLIO
                </a>
                <a
                  href="https://github.com/mdalmarzan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2ee59d] no-underline hover:underline"
                >
                  GITHUB
                </a>
              </div>
            </div>
          </Tilt3DCard>
        </div>
        <Parallax3D disabled={!tiltEnabled} intensity={0.65} className="s4 rows">
          {INTERESTS.map(([title, verb, active]) => (
            <div key={title} className={active ? "sg" : ""}>
              <b>{title}</b>
              <span className="m f">{verb}</span>
            </div>
          ))}
        </Parallax3D>
      </div>
      <div className="mt-10">
        <div className="top">
          <h3 className="m sg">TECHNICAL SKILLS</h3>
          <p className="m f">TOOLS &amp; CURRENT FOCUS</p>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PROFILE_SKILLS.map(({ category, skills }) => (
            <div
              key={category}
              className="rounded-lg border border-white/10 bg-[#0e1118]/80 p-4"
            >
              <h4 className="m sg text-[10px]">{category}</h4>
              <p className="mt-2 text-sm leading-6 text-[#c9ccd4]">{skills}</p>
            </div>
          ))}
        </div>
      </div>
      <Suspense fallback={null}>
        <FloorPlan3D
          activeRoom={activeRoom}
          scrollProgress={scrollProgress}
          shadersEnabled={shadersEnabled}
          onSelectRoom={onSelectRoom}
          variant="embedded"
        />
      </Suspense>
    </div>
  </section>
);

interface ExpertiseProps {
  activeFloor: number | null;
  onSelectFloor: (floorIndex: number | null) => void;
  tiltEnabled: boolean;
}

export const Expertise = ({ activeFloor, onSelectFloor, tiltEnabled }: ExpertiseProps) => (
  <section id="r3" className="arch">
    <div className="w">
      <div className="top">
        <h2 className="h1">
          THE
          <br />
          ARCHITECTURE
        </h2>
        <Meta a="ROOM 03 / EXPERTISE" b="EXPLODED 3D SECTION" />
      </div>
      <div className="g2 mt">
        <div className="s5">
          <Parallax3D disabled={!tiltEnabled} intensity={0.9}>
            <Tilt3DCard disabled={!tiltEnabled} maxTilt={7} depth={18}>
              <div className="panel-3d">
                <p className="m sg">LIVE 3D STACK</p>
                <p className="d">
                  Hover or click any floor on the right—or click a plate directly inside the 3D WebGL
                  viewport—and the matching layer lifts and illuminates in 3D space.
                </p>
                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between font-mono text-xs">
                  <span className="f">ACTIVE PLATE</span>
                  <span className="sg" data-testid="active-floor-label">
                    {activeFloor !== null
                      ? FLOORS.find((f) => f.i === activeFloor)?.code ?? "NONE"
                      : "ALL 6 LAYERS"}
                  </span>
                </div>
                {activeFloor !== null && (
                  <button
                    type="button"
                    onClick={() => onSelectFloor(null)}
                    className="mt-3 px-3 py-1.5 rounded border border-white/15 bg-white/5 font-mono text-[11px] text-[#c9ccd4] hover:text-white cursor-pointer"
                  >
                    Clear Floor Focus
                  </button>
                )}
              </div>
            </Tilt3DCard>
          </Parallax3D>
        </div>
        <div className="s7 rows">
          {FLOORS.map((f) => {
            const isActive = activeFloor === f.i;
            return (
              <div
                key={f.code}
                role="button"
                tabIndex={0}
                className={`fl${f.i === 4 ? " ai" : ""}${isActive ? " active-fl" : ""}`}
                data-i={f.i}
                onMouseEnter={() => onSelectFloor(f.i)}
                onClick={() => onSelectFloor(isActive ? null : f.i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectFloor(isActive ? null : f.i);
                  }
                }}
              >
                <p className="m">
                  <span>{f.code}</span>
                  <span>{f.sub}</span>
                </p>
                <div className={`it k${f.i}`}>
                  {f.items.map((x) => {
                    const [name, meta] = x.split("|");
                    return (
                      <span key={name}>
                        {name}
                        {meta && <small>{meta}</small>}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </section>
);

interface IntegrationsProps {
  activeIntegration: number | null;
  onSelectIntegration: (id: number | null) => void;
  onInspectWithAi?: (integrationName: string) => void;
  tiltEnabled: boolean;
}

interface IntegrationBrief {
  connectedLayers: string;
  pipelineSummary: string;
  reliabilityNote: string;
  recommendedPairings: string[];
}

export function Integrations({
  activeIntegration,
  onSelectIntegration,
  onInspectWithAi,
  tiltEnabled,
}: IntegrationsProps) {
  const [category, setCategory] = useState<IntegrationCategory>("ALL");
  const [lockedId, setLockedId] = useState<number | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [briefResult, setBriefResult] = useState<{
    integrationName: string;
    model: string;
    brief: IntegrationBrief;
  } | null>(null);

  const filtered =
    category === "ALL"
      ? INTEGRATIONS
      : INTEGRATIONS.filter((item) => item.category === category);

  const activeSpec =
    activeIntegration !== null
      ? INTEGRATIONS.find((i) => i.id === activeIntegration) ?? null
      : null;

  const handleCardClick = (id: number) => {
    setBriefError(null);
    if (lockedId === id) {
      setLockedId(null);
      onSelectIntegration(null);
    } else {
      setLockedId(id);
      onSelectIntegration(id);
    }
  };

  const handleGenerateBrief = async () => {
    if (!activeSpec) return;
    setBriefLoading(true);
    setBriefError(null);
    try {
      const res = await fetch("/api/ai/integration-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          integrationName: activeSpec.name,
          category: activeSpec.category,
          protocol: activeSpec.protocol,
          summary: activeSpec.summary,
        }),
      });
      const data = (await res.json()) as {
        integrationName?: string;
        model?: string;
        brief?: IntegrationBrief;
        error?: string;
      };
      if (!res.ok || !data.brief) {
        setBriefError(data.error ?? `Unable to analyze integration (${res.status}).`);
        return;
      }
      setBriefResult({
        integrationName: data.integrationName ?? activeSpec.name,
        model: data.model ?? "gemini-4-hydrogen",
        brief: data.brief,
      });
    } catch {
      setBriefError("Unable to reach the AI endpoint. Check your connection and try again.");
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <section id="integrations">
      <div className="w">
        <div className="top">
          <div>
            <p className="m sg" style={{ marginBottom: 10 }}>
              CONNECTED ECOSYSTEM · 3D CONDUIT LAYER
            </p>
            <h2 className="h1">SYSTEM INTEGRATIONS</h2>
          </div>
          <Meta a="6 LIVE CONDUITS" b="PROTOCOLS & APIS" />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="chips" style={{ marginTop: 0 }} role="group" aria-label="Integration category filter">
            {INTEGRATION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={category === cat ? "on" : ""}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p
              className={`m px-3 py-1.5 rounded-md bg-[#0b0e14]/90 border ${
                activeSpec ? "sg border-[#2ee59d]/40" : "f border-white/12"
              }`}
              data-testid="active-integration-label"
            >
              {activeSpec
                ? `CONDUIT LOCKED: ${activeSpec.name}`
                : "SELECT A NODE TO ILLUMINATE ITS 3D CONDUIT"}
            </p>
            {activeSpec && (
              <button
                type="button"
                disabled={briefLoading}
                onClick={() => void handleGenerateBrief()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#2ee59d]/60 bg-[#0d1f19]/95 font-mono text-[11px] uppercase tracking-wider text-[#2ee59d] hover:border-[#2ee59d] hover:text-white transition-colors cursor-pointer disabled:opacity-55"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{briefLoading ? "Analyzing..." : "Generate AI Brief"}</span>
              </button>
            )}
            {activeSpec && onInspectWithAi && (
              <button
                type="button"
                onClick={() => onInspectWithAi(activeSpec.name)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#a78bfa]/60 bg-[#1a162b]/95 font-mono text-[11px] uppercase tracking-wider text-[#d8ccff] hover:border-[#a78bfa] hover:text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#a78bfa]" />
                <span>Ask AI About {activeSpec.name}</span>
              </button>
            )}
          </div>
        </div>

        {(briefLoading || briefError || briefResult) && (
          <div
            data-testid="integration-brief-card"
            data-brief-status={briefLoading ? "loading" : briefError ? "error" : "ready"}
            className="mt-5 rounded-xl border border-[#2ee59d]/30 bg-[#0d121b]/95 p-5"
          >
            {briefLoading && (
              <p className="font-mono text-xs text-[#2ee59d]">
                Synthesizing structured architecture brief with Gemini...
              </p>
            )}
            {briefError && !briefLoading && (
              <p role="alert" className="text-xs text-red-200">
                {briefError}
              </p>
            )}
            {briefResult && !briefLoading && !briefError && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <span className="font-mono text-xs uppercase tracking-wider text-[#2ee59d]">
                    AI Integration Brief · {briefResult.integrationName}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#a78bfa]">
                    {briefResult.model} · {briefResult.brief.connectedLayers}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8e94] mb-1">
                      Runtime Data Flow
                    </p>
                    <p className="text-[#dbe1ec] m-0">{briefResult.brief.pipelineSummary}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8e94] mb-1">
                      Engineering &amp; Resilience
                    </p>
                    <p className="text-[#dbe1ec] m-0">{briefResult.brief.reliabilityNote}</p>
                  </div>
                </div>
                {briefResult.brief.recommendedPairings.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8e94]">
                      Paired Nodes:
                    </span>
                    {briefResult.brief.recommendedPairings.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded border border-white/12 bg-white/5 font-mono text-[10px] text-[#c9ccd4]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <Parallax3D disabled={!tiltEnabled} intensity={0.85} className="mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const isSelected = activeIntegration === item.id;
              const isLocked = lockedId === item.id;
              return (
                <Tilt3DCard key={item.id} disabled={!tiltEnabled} maxTilt={7} depth={16}>
                  <button
                    type="button"
                    aria-pressed={isLocked}
                    onMouseEnter={() => {
                      if (lockedId === null) onSelectIntegration(item.id);
                    }}
                    onMouseLeave={() => {
                      if (lockedId === null) onSelectIntegration(null);
                    }}
                    onClick={() => handleCardClick(item.id)}
                    className={`w-full h-full text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? item.accent === "uv"
                          ? "bg-[#1a162b]/95 border-[#a78bfa]"
                          : "bg-[#0f211b]/95 border-[#2ee59d]"
                        : "bg-[#0e1118]/90 border-white/12 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider uppercase">
                      <span className={item.accent === "uv" ? "text-[#a78bfa]" : "text-[#2ee59d]"}>
                        {item.category}
                      </span>
                      <span className="text-[#8c8e94] tabular-nums">NODE 0{item.id + 1}</span>
                    </div>
                    <h3
                      className="mt-3 text-lg font-bold text-[#f3f3ef]"
                      style={{ fontFamily: "var(--disp)" }}
                    >
                      {item.name}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#b7bcc8]">{item.summary}</p>
                    <p className="mt-4 pt-3 border-t border-white/10 font-mono text-[10px] text-[#8c8e94] tracking-wider">
                      {item.protocol}
                    </p>
                  </button>
                </Tilt3DCard>
              );
            })}
          </div>
        </Parallax3D>
      </div>
    </section>
  );
}

interface WorkProps {
  tiltEnabled: boolean;
  onAskAi?: (prompt: string) => void;
  onOpenFloorPlan?: () => void;
}

export function Work({ tiltEnabled, onAskAi, onOpenFloorPlan }: WorkProps) {
  const [activeModes, setActiveModes] = useState<Record<string, number>>({
    "ai-engineering": 0,
    "spatial-webgl": 0,
  });
  const [pulseNonces, setPulseNonces] = useState<Record<string, number>>({});
  const [resetNonces, setResetNonces] = useState<Record<string, number>>({});
  const [expandedWorkId, setExpandedWorkId] = useState<string | null>(null);

  const handleSelectMode = (workId: string, modeIndex: number) => {
    setActiveModes((prev) => ({ ...prev, [workId]: modeIndex }));
  };

  const triggerPulse = (workId: string) => {
    setPulseNonces((prev) => ({ ...prev, [workId]: (prev[workId] ?? 0) + 1 }));
  };

  const triggerReset = (workId: string) => {
    setResetNonces((prev) => ({ ...prev, [workId]: (prev[workId] ?? 0) + 1 }));
  };

  useEffect(() => {
    if (!expandedWorkId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpandedWorkId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expandedWorkId]);

  const expandedWork = expandedWorkId
    ? SELECTED_WORKS.find((w) => w.id === expandedWorkId) ?? null
    : null;

  return (
    <section id="r4" className="work3d-section">
      <div className="w">
        <div className="top bb">
          <h2 className="h1">SELECTED WORK</h2>
          <Meta a="ROOM 04 / WORK" b="2 ENTRIES · 3D EXHIBITION" />
        </div>

        <div className="work3d-list">
          {SELECTED_WORKS.map((work, idx) => {
            const activeMode = activeModes[work.id] ?? 0;
            const activeModeLabel = work.modes[activeMode];
            const isFlippedOrder = idx % 2 === 1;
            const pulseNonce = pulseNonces[work.id] ?? 0;
            const resetNonce = resetNonces[work.id] ?? 0;

            const infoCol = (
              <div className="s5 work3d-info-col">
                <Tilt3DCard disabled={!tiltEnabled} maxTilt={7} depth={20}>
                  <div className={`work3d-info work3d-info--${work.accent}`}>
                    <div className="work3d-info__top">
                      <span className="num">{work.num}</span>
                      <span className="work3d-eyebrow">{work.eyebrow}</span>
                    </div>

                    <h3 className="pt work3d-title">
                      {work.titleLines.map((line, i) => (
                        <span key={line}>
                          {line}
                          {i < work.titleLines.length - 1 && <br />}
                        </span>
                      ))}
                    </h3>

                    <p className="d work3d-desc">{work.description}</p>

                    <div
                      className="work3d-pipeline"
                      aria-label="System pipeline stages"
                    >
                      {work.pipeline.map((step, sIdx) => (
                        <span key={step} className="work3d-pipeline__step">
                          <i>{String(sIdx + 1).padStart(2, "0")}</i>
                          {step}
                        </span>
                      ))}
                    </div>

                    <div
                      className="chips work3d-modes"
                      role="group"
                      aria-label={`${work.titleLines.join(" ")} 3D render modes`}
                    >
                      {work.modes.map((modeName, mIdx) => (
                        <button
                          key={modeName}
                          type="button"
                          className={mIdx === activeMode ? "on" : ""}
                          onClick={() => handleSelectMode(work.id, mIdx)}
                        >
                          {modeName}
                        </button>
                      ))}
                    </div>

                    <div className="work3d-telemetry">
                      {work.telemetry.map(([val, label]) => (
                        <div key={label} className="work3d-telemetry__cell">
                          <b>{val}</b>
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>

                    <div className="work3d-tags">
                      {work.stackTags.map((tag) => (
                        <span key={tag} className="work3d-tag">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="work3d-actions">
                      <button
                        type="button"
                        className="work3d-cta"
                        onClick={() => {
                          if (work.variant === "ai") {
                            onAskAi?.(
                              "Explain how Al Marzan engineers RAG pipelines, tool-calling agents, and hybrid Gemini + Ollama inference.",
                            );
                          } else {
                            onOpenFloorPlan?.();
                          }
                        }}
                      >
                        {work.ctaLabel} <span aria-hidden="true">↗</span>
                      </button>
                      <button
                        type="button"
                        className="work3d-cta-secondary"
                        onClick={() => setExpandedWorkId(work.id)}
                      >
                        INSPECT 3D ⤢
                      </button>
                    </div>

                    <p className="m foot work3d-foot">
                      <span className="f">{work.footerLeft}</span>
                      <span className={work.accent === "uv" ? "uv" : "sg"}>
                        {work.footerRight}
                      </span>
                    </p>
                  </div>
                </Tilt3DCard>
              </div>
            );

            const stageCol = (
              <div className="s7 work3d-stage-col">
                <Parallax3D disabled={!tiltEnabled} intensity={0.95}>
                  <Tilt3DCard disabled={!tiltEnabled} maxTilt={8} depth={24}>
                    <div
                      className={`work3d-stage work3d-stage--${work.accent}`}
                      data-testid={`work-3d-stage-${work.id}`}
                    >
                      <div className="work3d-stage__grid" aria-hidden="true" />
                      <div className="work3d-stage__scanbeam" aria-hidden="true" />
                      <div className="work3d-stage__glow" aria-hidden="true" />
                      <div className="work3d-stage__corners" aria-hidden="true">
                        <span className="work3d-corner work3d-corner--tl" />
                        <span className="work3d-corner work3d-corner--tr" />
                        <span className="work3d-corner work3d-corner--bl" />
                        <span className="work3d-corner work3d-corner--br" />
                      </div>

                      <div className="work3d-stage__hud work3d-stage__hud--top">
                        <span className="work3d-hud-pill">
                          <span className="work3d-hud-dot" aria-hidden="true" />
                          LIVE 3D ART · DRAG OR CLICK
                        </span>
                        <span className="work3d-hud-mode">
                          MODE: {activeModeLabel}
                        </span>
                      </div>

                      <span className="work3d-pin work3d-pin--left" aria-hidden="true">
                        {work.callouts[0]}
                      </span>
                      <span className="work3d-pin work3d-pin--right" aria-hidden="true">
                        {work.callouts[1]}
                      </span>

                      <div className="work3d-stage__canvas-wrap">
                        <Suspense fallback={null}>
                          <Work3DStage
                            variant={work.variant}
                            mode={activeMode}
                            disabled={!tiltEnabled}
                            pulseNonce={pulseNonce}
                            resetNonce={resetNonce}
                          />
                        </Suspense>
                      </div>

                      <div className="work3d-stage__hud work3d-stage__hud--bottom">
                        <span>{work.footerLeft}</span>
                        <div className="work3d-stage__controls">
                          <button
                            type="button"
                            className="work3d-ctrl-btn"
                            onClick={() => triggerPulse(work.id)}
                            title="Trigger 3D energy pulse"
                          >
                            <Zap size={11} /> PULSE
                          </button>
                          <button
                            type="button"
                            className="work3d-ctrl-btn"
                            onClick={() => triggerReset(work.id)}
                            title="Reset 3D camera angle"
                          >
                            <RotateCcw size={11} /> RESET
                          </button>
                          <button
                            type="button"
                            className="work3d-ctrl-btn"
                            onClick={() => setExpandedWorkId(work.id)}
                            title="Expand 3D exhibition"
                          >
                            <Maximize2 size={11} /> EXPAND
                          </button>
                        </div>
                      </div>
                    </div>
                  </Tilt3DCard>
                </Parallax3D>
              </div>
            );

            return (
              <div key={work.id}>
                <article
                  className={`g2 pj work3d-entry ${isFlippedOrder ? "work3d-entry--reversed" : ""}`}
                  style={idx === SELECTED_WORKS.length - 1 ? { borderBottom: 0 } : undefined}
                >
                  {isFlippedOrder ? (
                    <>
                      {stageCol}
                      {infoCol}
                    </>
                  ) : (
                    <>
                      {infoCol}
                      {stageCol}
                    </>
                  )}
                </article>
                {idx < SELECTED_WORKS.length - 1 && (
                  <div className="work3d-spine" aria-hidden="true">
                    <span className="work3d-spine__line" />
                    <span className="work3d-spine__node">L4 ⇄ L5 · SPATIAL BRIDGE</span>
                    <span className="work3d-spine__line" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {expandedWork && (
        <div
          className="work3d-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${expandedWork.titleLines.join(" ")} 3D Inspector`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpandedWorkId(null);
          }}
        >
          <div className={`work3d-modal work3d-modal--${expandedWork.accent}`}>
            <div className="work3d-modal__head">
              <div>
                <p className="m f" style={{ fontSize: 10 }}>
                  {expandedWork.eyebrow}
                </p>
                <h3 className="pt" style={{ fontSize: "clamp(1.3rem, 2.2vw, 1.8rem)", marginTop: 4 }}>
                  {expandedWork.titleLines.join(" ")}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="work3d-ctrl-btn"
                  onClick={() => triggerPulse(expandedWork.id)}
                >
                  <Zap size={12} /> PULSE
                </button>
                <button
                  type="button"
                  className="work3d-ctrl-btn"
                  onClick={() => triggerReset(expandedWork.id)}
                >
                  <RotateCcw size={12} /> RESET
                </button>
                <button
                  type="button"
                  className="work3d-ctrl-btn"
                  onClick={() => setExpandedWorkId(null)}
                  aria-label="Close 3D Inspector"
                >
                  <X size={13} /> CLOSE
                </button>
              </div>
            </div>

            <div className="work3d-modal__stage">
              <div className="work3d-stage__grid" aria-hidden="true" />
              <Suspense fallback={null}>
                <Work3DStage
                  variant={expandedWork.variant}
                  mode={activeModes[expandedWork.id] ?? 0}
                  disabled={!tiltEnabled}
                  pulseNonce={pulseNonces[expandedWork.id] ?? 0}
                  resetNonce={resetNonces[expandedWork.id] ?? 0}
                />
              </Suspense>
            </div>

            <div className="work3d-modal__foot">
              <div className="chips" style={{ marginTop: 0 }}>
                {expandedWork.modes.map((modeName, mIdx) => (
                  <button
                    key={modeName}
                    type="button"
                    className={(activeModes[expandedWork.id] ?? 0) === mIdx ? "on" : ""}
                    onClick={() => handleSelectMode(expandedWork.id, mIdx)}
                  >
                    {modeName}
                  </button>
                ))}
              </div>
              <span className="m f" style={{ fontSize: 10 }}>
                DRAG TO ROTATE · CLICK TO PULSE · ESC TO CLOSE
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

const NET = [4, 6, 7, 6, 4].map((n, c) =>
  Array.from({ length: n }, (_, r) => [30 + c * 115, 150 + (r - (n - 1) / 2) * 34]),
);
const path = (i: number) =>
  NET.map((col, k) => col[(i * 2 + k + 1) % col.length].join(",")).join(" ");

interface IntelligenceProps {
  aiTopicIndex: number;
  onSelectAiTopic: (index: number) => void;
  tiltEnabled: boolean;
  activeRoom: string;
  activeFloor: number | null;
  activeIntegration: number | null;
  externalAiRequest?: { prompt: string; nonce: number } | null;
}

interface ChatMessage {
  id: number;
  role: "user" | "model";
  text: string;
  model?: string;
}

export function Intelligence({
  aiTopicIndex,
  onSelectAiTopic,
  tiltEnabled,
  activeRoom,
  activeFloor,
  activeIntegration,
  externalAiRequest,
}: IntelligenceProps) {
  const [promptInput, setPromptInput] = useState(AI_QUICK_PROMPTS[0]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const floorCode =
    activeFloor !== null ? FLOORS.find((f) => f.i === activeFloor)?.code ?? null : null;
  const integrationName =
    activeIntegration !== null
      ? INTEGRATIONS.find((i) => i.id === activeIntegration)?.name ?? null
      : null;

  const runGeminiQuery = async (text: string) => {
    const cleaned = text.trim();
    if (cleaned.length < 2) {
      setAiError("Please enter at least 2 characters to ask Gemini.");
      return;
    }

    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const userMsg: ChatMessage = {
      id: Date.now(),
      role: "user",
      text: cleaned,
    };
    setMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);
    setAiError(null);

    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: cleaned,
          activeRoom,
          activeFloor: floorCode,
          activeIntegration: integrationName,
          history: historySnapshot,
        }),
      });
      const data = (await res.json()) as { answer?: string; model?: string; error?: string };
      if (!res.ok) {
        setAiError(data.error ?? `Request failed (${res.status}).`);
        return;
      }
      const replyText = data.answer ?? "";
      const usedModel = data.model ?? "gemini-4-hydrogen";
      setAiModel(usedModel);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "model",
          text: replyText,
          model: usedModel,
        },
      ]);
    } catch {
      setAiError("Unable to reach the AI endpoint. Check your connection and try again.");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (!externalAiRequest) return;
    setPromptInput(externalAiRequest.prompt);
    void runGeminiQuery(externalAiRequest.prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAiRequest?.nonce]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runGeminiQuery(promptInput);
  };

  const hasModelReply = messages.some((m) => m.role === "model");

  return (
    <section id="r5">
      <div className="w">
        <div className="top">
          <h2 className="h1" style={{ maxWidth: 880 }}>
            EXPLORING THE NEXT DIMENSION OF TECHNOLOGY.
          </h2>
          <Meta a="ROOM 05 / INTELLIGENCE" b="FLOOR L4" />
        </div>
        <div className="g2 mt">
          <div className="s5">
            <Tilt3DCard disabled={!tiltEnabled} maxTilt={6} depth={14}>
              <div className="panel-3d">
                <p className="d" style={{ margin: 0 }}>
                  Following the signal: how models reason, how to wire them into real software, and
                  what runs best on my own machine.
                </p>
                <svg id="nn" viewBox="0 0 520 300" aria-hidden="true">
                  {NET.flatMap((col, k) =>
                    col.flatMap((a, r) =>
                      (NET[k + 1] ?? []).map((b, s) => (
                        <line key={`${k}-${r}-${s}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                      )),
                    ),
                  )}
                  {NET.flatMap((col, k) =>
                    col.map((a, r) => <circle key={`${k}-${r}`} cx={a[0]} cy={a[1]} r={3} />),
                  )}
                  <polyline points={path(aiTopicIndex)} />
                </svg>
                <p className="m f" style={{ fontSize: 10, marginTop: 14, marginBottom: 0 }}>
                  — SYNAPTIC CONNECTION
                  <br />
                  <span className="sg">— ACTIVE INTEREST</span>
                  <br />
                  <span className="uv" data-testid="active-ai-topic">
                    — PATHWAY: {AI_TOPICS[aiTopicIndex]?.[0]}
                  </span>
                </p>
              </div>
            </Tilt3DCard>
          </div>
          <div className="s7 flex flex-col gap-5">
            <div className="rows">
              {AI_TOPICS.map(([title, code, hi], i) => (
                <div
                  key={title}
                  role="button"
                  tabIndex={0}
                  className={`cursor-pointer ${hi || aiTopicIndex === i ? "sg" : ""}`}
                  onMouseEnter={() => onSelectAiTopic(i)}
                  onClick={() => onSelectAiTopic(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectAiTopic(i);
                    }
                  }}
                >
                  <div>
                    <b className="t">{title}</b>
                    <br />
                    <span className="m f" style={{ fontSize: 10 }}>
                      {code}
                    </span>
                  </div>
                  <span className="m f">{aiTopicIndex === i ? "ACTIVE" : `0${i + 1}`}</span>
                </div>
              ))}
            </div>

            <div
              className="panel-3d"
              style={{ padding: 20 }}
              data-testid="ai-copilot-panel"
              data-ai-status={aiLoading ? "loading" : aiError ? "error" : hasModelReply ? "ready" : "idle"}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#2ee59d]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Live Stack AI Copilot</span>
                </span>
                <div className="flex items-center gap-2">
                  {floorCode && (
                    <span className="px-1.5 py-0.5 rounded bg-[#2ee59d]/10 border border-[#2ee59d]/30 font-mono text-[10px] text-[#2ee59d]">
                      {floorCode}
                    </span>
                  )}
                  {integrationName && (
                    <span className="px-1.5 py-0.5 rounded bg-[#a78bfa]/10 border border-[#a78bfa]/30 font-mono text-[10px] text-[#d8ccff]">
                      {integrationName}
                    </span>
                  )}
                  {aiModel && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#a78bfa]">
                      {aiModel}
                    </span>
                  )}
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMessages([]);
                        setAiError(null);
                      }}
                      aria-label="Clear AI conversation"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-white/12 bg-white/5 font-mono text-[10px] text-[#9498a3] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Quick AI prompts">
                {AI_QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    disabled={aiLoading}
                    onClick={() => {
                      setPromptInput(qp);
                      void runGeminiQuery(qp);
                    }}
                    className="px-2.5 py-1 rounded border border-white/12 bg-white/5 font-mono text-[10px] text-[#c9ccd4] hover:border-[#2ee59d]/60 hover:text-white transition-colors cursor-pointer disabled:opacity-50 text-left"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="ai-stack-prompt" className="sr-only">
                  Ask Gemini about Al Marzan's stack and integrations
                </label>
                <input
                  id="ai-stack-prompt"
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Ask about the 6-layer stack, AI routing, or 3D engine..."
                  maxLength={600}
                  className="flex-1 min-w-0 px-3 py-2 rounded-md border border-white/15 bg-[#090b10] text-xs text-[#f3f3ef] placeholder:text-[#6f7480] focus:outline-none focus:border-[#2ee59d]"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#2ee59d] text-[#07100c] font-mono text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{aiLoading ? "Thinking..." : "Ask Gemini"}</span>
                </button>
              </form>

              {aiError && (
                <p
                  role="alert"
                  className="mt-3 px-3 py-2 rounded border border-red-400/35 bg-red-950/35 text-xs text-red-200"
                >
                  {aiError}
                </p>
              )}

              {messages.length > 0 && (
                <div className="mt-3 max-h-60 overflow-y-auto space-y-2.5 pr-1">
                  {messages.map((msg, idx) => {
                    const isLatestModel =
                      msg.role === "model" && idx === messages.length - 1;
                    return (
                      <div
                        key={msg.id}
                        data-testid={isLatestModel ? "ai-response" : undefined}
                        className={`px-3.5 py-2.5 rounded-md border text-xs leading-relaxed whitespace-pre-wrap ${
                          msg.role === "user"
                            ? "border-white/12 bg-white/5 text-[#f3f3ef]"
                            : "border-[#2ee59d]/25 bg-[#0a0f16]/90 text-[#dbe1ec]"
                        }`}
                      >
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-[#8c8e94] mb-1">
                          {msg.role === "user" ? "YOU" : `GEMINI (${msg.model ?? "gemini-4-hydrogen"})`}
                        </span>
                        {msg.text}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const Systems = ({ tiltEnabled }: { tiltEnabled: boolean }) => (
  <section id="r6">
    <div className="w">
      <div className="top">
        <p className="m f">
          ROOM 06 / SYSTEMS
          <br />
          FLOOR L1, BELOW GRADE
        </p>
        <div className="r" style={{ maxWidth: 820 }}>
          <h2 className="h1">UNDERSTANDING WHAT EXISTS BEHIND THE SCREEN.</h2>
          <p className="d" style={{ margin: "20px 0 0 auto", maxWidth: 440 }}>
            Every interface sits on a machine, a network and a set of rules. I study that lower
            floor: how Linux boots and serves, how packets move, and how systems are kept safe.
          </p>
        </div>
      </div>
      <div className="nodes">
        {NODES.map(([addr, name, stack, on]) => (
          <Tilt3DCard key={name} disabled={!tiltEnabled} maxTilt={8} depth={14}>
            <div className={`nd h-full${on ? " on" : ""}`}>
              <p className={`m ${on ? "sg" : "f"}`} style={{ fontSize: 10, margin: 0 }}>
                {addr}
              </p>
              <h3>{name}</h3>
              <p className="m mu" style={{ fontSize: 11, textTransform: "none", margin: 0 }}>
                {stack}
              </p>
            </div>
          </Tilt3DCard>
        ))}
      </div>
      <Parallax3D disabled={!tiltEnabled} intensity={0.65}>
        <Tilt3DCard disabled={!tiltEnabled} maxTilt={3} depth={12}>
          <div className="term g2">
            <p className="m f s3" style={{ margin: 0 }}>
              FIELD NOTES // tty1
            </p>
            <div className="s9 tl">
              {TERMINAL.map(([line, c], i) => (
                <p key={i} className={c}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        </Tilt3DCard>
        <div className="pill">
          {PILLARS.map(([code, title, desc, on]) => (
            <Tilt3DCard key={code} disabled={!tiltEnabled} maxTilt={7} depth={14}>
              <div className="h-full">
                <p className={`m ${on ? "sg" : "f"}`} style={{ fontSize: 10, margin: 0 }}>
                  {code}
                </p>
                <h4>{title}</h4>
                <p>{desc}</p>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </Parallax3D>
    </div>
  </section>
);

export const Journey = ({ tiltEnabled = true }: { tiltEnabled?: boolean }) => (
  <section id="r7">
    <div className="w">
      <div className="top bb">
        <h2 className="h1">
          MY ENGINEERING
          <br />
          JOURNEY
        </h2>
        <Meta a="ROOM 07 / JOURNEY" b="WEB → AI → SYSTEMS" />
      </div>
      <Parallax3D disabled={!tiltEnabled} intensity={0.55} className="journey-stage">
        <div className="journey-showcase">
          <aside className="journey-showcase__art">
            <div className="journey-showcase__topline">
              <span>AI / SPATIAL STUDY</span>
              <span className="journey-showcase__live">
                <i aria-hidden="true" />
                LIVE WEBGL
              </span>
            </div>
            <div className="journey-showcase__canvas">
              <Suspense fallback={null}>
                <Work3DStage variant="ai" mode={0} disabled={!tiltEnabled} />
              </Suspense>
            </div>
            <div className="journey-showcase__caption">
              <span>MODELS</span>
              <span>PYTHON</span>
              <span>THREE.JS</span>
              <span>GLSL</span>
            </div>
          </aside>
          <div className="journey-showcase__story">
            <p className="journey-showcase__eyebrow">THE WORK BEHIND THE WORK</p>
            <h3>Make it. Break it. Understand it.</h3>
            <p>
              I build to learn: start small, read the docs, test the edges, trace the bugs, and
              improve what I made. That repetition is how I turn new tools into skills I can
              explain and use with purpose.
            </p>
            <ol className="journey-work-loop" aria-label="My learning process">
              {["BUILD", "TEST", "DEBUG", "IMPROVE"].map((step, index) => (
                <li key={step}>
                  <span>{step}</span>
                  {index < 3 && <i aria-hidden="true">→</i>}
                </li>
              ))}
            </ol>
            <p className="journey-showcase__note">
              From interface details to APIs and data flow, I’m working toward AI systems that
              are useful, understandable, and built on solid engineering.
            </p>
          </div>
        </div>
        <div className="journey-path">
          {MILESTONES.map((milestone) => (
            <article
              key={milestone.number}
              className={`journey-step journey-step--${milestone.state}`}
            >
              <div className="journey-step__header">
                <span className="journey-step__number">{milestone.number}</span>
                <span className="journey-step__phase">{milestone.phase}</span>
              </div>
              <div className="journey-step__copy">
                <h3>{milestone.title}</h3>
                <p>{milestone.description}</p>
              </div>
              <ul className="journey-step__skills" aria-label="Focus areas">
                {milestone.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <aside className="journey-throughline">
          <span className="journey-throughline__label">THE THREAD</span>
          <p>
            Build useful products first, understand the systems underneath, then bring AI into
            real workflows. Python is my bridge into AI; Rust is my next step toward safer,
            lower-level systems.
          </p>
          <span className="journey-throughline__side">
            PARALLEL TRACK <b>THREE.JS · WEBGL · GLSL</b>
          </span>
        </aside>
      </Parallax3D>
    </div>
  </section>
);

export const Contact = ({ tiltEnabled }: { tiltEnabled: boolean }) => (
  <section id="r8" style={{ border: 0, paddingBottom: 110 }}>
    <div className="w">
      <p className="m f">ROOM 08 / CONTACT</p>
      <h2 className="h1" style={{ marginTop: 20, maxWidth: 860 }}>
        LET’S CREATE SOMETHING UNEXPECTED.
      </h2>
      <div className="g2 mt">
        <div className="s5">
          <Tilt3DCard disabled={!tiltEnabled} maxTilt={6} depth={14}>
            <div className="panel-3d">
              <p className="lead" style={{ margin: 0 }}>
                Interested in technology, creative ideas, and building meaningful digital products.
              </p>
            </div>
          </Tilt3DCard>
        </div>
        <Parallax3D disabled={!tiltEnabled} intensity={0.65} className="s7 rows ct">
          {CONTACTS.map((contact) => (
            <a
              key={contact.id}
              href={contact.url}
              target={contact.id === "email" ? undefined : "_blank"}
              rel={contact.id === "email" ? undefined : "noreferrer"}
            >
              <span className={`ct__mark ct__mark--${contact.id}`} aria-hidden="true">
                {contact.mark}
              </span>
              <span className="ct__details">
                <span className="ct__label m f">{contact.label}</span>
                <b>{contact.handle}</b>
              </span>
              <span className="ct__arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </Parallax3D>
      </div>
      <footer className="site-ft m f">
        <span>© 2026 MD. AL MARZAN</span>
        <span>DHAKA, BANGLADESH</span>
        <a href="#r1">END OF THE STACK / BACK TO TOP</a>
      </footer>
      <p className="disp mt-8" style={{ opacity: 0.22 }} aria-hidden="true">
        AL MARZAN
      </p>
    </div>
  </section>
);
