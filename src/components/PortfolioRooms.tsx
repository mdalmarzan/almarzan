import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { ArrowDown, Cpu, Send, Sparkles, Trash2 } from "lucide-react";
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
  NOTES,
  PILLARS,
  PROFILE_SKILLS,
  TERMINAL,
  VIEWPORTS,
  type IntegrationCategory,
} from "../data";
import { Parallax3D } from "./Parallax3D";
import { Tilt3DCard } from "./Tilt3DCard";
import { FloorPlan3D } from "./FloorPlan3D";
import type { ScrollSectionId } from "../spatial/choreography";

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
  const portraitActionRef = useRef<HTMLButtonElement | null>(null);
  const dossierActionRef = useRef<HTMLButtonElement | null>(null);
  const isInitialRender = useRef(true);

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    (dossierOpen ? dossierActionRef : portraitActionRef).current?.focus();
  }, [dossierOpen]);

  return (
    <Tilt3DCard disabled={!tiltEnabled} maxTilt={12} depth={32}>
      <figure className="profile-art" data-testid="profile-identity-card">
        <div className="profile-art__field" aria-hidden="true">
          <span className="profile-art__orbit profile-art__orbit--primary" />
          <span className="profile-art__orbit profile-art__orbit--secondary" />
          <span className="profile-art__pedestal" />
        </div>
        <div className={`profile-art__projection ${dossierOpen ? "is-revealed" : ""}`}>
          <div className="profile-art__face profile-art__face--portrait" aria-hidden={dossierOpen}>
            <img
              src="/src/assets/marzan-portrait.jpg"
              alt="Portrait of Md Al Marzan standing outdoors in Dhaka"
              loading="lazy"
              decoding="async"
            />
            <div className="profile-art__sheen" aria-hidden="true" />
            <div className="profile-art__scanbeam" aria-hidden="true" />
            <div className="profile-art__frame" aria-hidden="true" />
            <span className="profile-art__badge">PROFILE / 01</span>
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
      <FloorPlan3D
        activeRoom={activeRoom}
        scrollProgress={scrollProgress}
        shadersEnabled={shadersEnabled}
        onSelectRoom={onSelectRoom}
        variant="embedded"
      />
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

type CircuitKind = "elbow" | "straight";

interface CircuitTile {
  kind: CircuitKind;
  rotation: number;
}

const INITIAL_CIRCUIT: CircuitTile[] = [
  { kind: "elbow", rotation: 0 },
  { kind: "elbow", rotation: 0 },
  { kind: "straight", rotation: 0 },
  { kind: "elbow", rotation: 0 },
  { kind: "elbow", rotation: 2 },
  { kind: "straight", rotation: 0 },
  { kind: "straight", rotation: 0 },
  { kind: "elbow", rotation: 2 },
  { kind: "straight", rotation: 1 },
];

interface CircuitLevel {
  name: string;
  objective: string;
  tiles: CircuitTile[];
}

const CIRCUIT_LEVELS: CircuitLevel[] = [
  {
    name: "BOOT SEQUENCE",
    objective: "Route the signal across the grid.",
    tiles: INITIAL_CIRCUIT,
  },
  {
    name: "DIRECT LINK",
    objective: "Build a clean link through the center row.",
    tiles: [
      { kind: "elbow", rotation: 2 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 3 },
      { kind: "straight", rotation: 0 },
      { kind: "straight", rotation: 0 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 1 },
      { kind: "elbow", rotation: 0 },
      { kind: "elbow", rotation: 2 },
    ],
  },
  {
    name: "UPPER CIRCUIT",
    objective: "Take the signal up and over the grid.",
    tiles: [
      { kind: "elbow", rotation: 3 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 0 },
      { kind: "elbow", rotation: 0 },
      { kind: "elbow", rotation: 2 },
      { kind: "elbow", rotation: 3 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 1 },
      { kind: "straight", rotation: 1 },
    ],
  },
  {
    name: "LOWER CIRCUIT",
    objective: "Drop below the grid and climb to the target.",
    tiles: [
      { kind: "elbow", rotation: 1 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 2 },
      { kind: "elbow", rotation: 0 },
      { kind: "elbow", rotation: 2 },
      { kind: "elbow", rotation: 0 },
      { kind: "elbow", rotation: 2 },
      { kind: "straight", rotation: 0 },
      { kind: "elbow", rotation: 0 },
    ],
  },
];

function getCircuitLevel(index: number): CircuitLevel {
  const level = CIRCUIT_LEVELS[index];
  if (!level) throw new RangeError(`Unknown circuit level: ${index + 1}`);
  return level;
}

const CIRCUIT_DIRECTIONS = [
  { row: -1, col: 0 },
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
];

function getCircuitPorts(tile: CircuitTile): number[] {
  const ports = tile.kind === "straight" ? [0, 2] : [0, 1];
  return ports.map((port) => (port + tile.rotation) % 4);
}

function findCircuitRoute(tiles: CircuitTile[]): number[] {
  const source = 3;
  const target = 5;
  if (!getCircuitPorts(tiles[source]).includes(3)) return [];

  const previous = new Map<number, number | null>([[source, null]]);
  const queue = [source];
  let queueIndex = 0;

  while (queueIndex < queue.length) {
    const current = queue[queueIndex];
    if (current === undefined) break;
    queueIndex += 1;
    const row = Math.floor(current / 3);
    const col = current % 3;
    const ports = getCircuitPorts(tiles[current]);

    if (current === target && ports.includes(1)) {
      const route: number[] = [];
      let step: number | null = current;
      while (step !== null) {
        route.unshift(step);
        step = previous.get(step) ?? null;
      }
      return route;
    }

    for (let direction = 0; direction < CIRCUIT_DIRECTIONS.length; direction++) {
      if (!ports.includes(direction)) continue;
      const nextRow = row + CIRCUIT_DIRECTIONS[direction].row;
      const nextCol = col + CIRCUIT_DIRECTIONS[direction].col;
      if (nextRow < 0 || nextRow > 2 || nextCol < 0 || nextCol > 2) continue;

      const next = nextRow * 3 + nextCol;
      const opposite = (direction + 2) % 4;
      if (
        previous.has(next) ||
        !getCircuitPorts(tiles[next]).includes(opposite)
      ) {
        continue;
      }
      previous.set(next, current);
      queue.push(next);
    }
  }

  return [];
}

const SignalRouter = memo(function SignalRouter() {
  const [levelIndex, setLevelIndex] = useState(0);
  const level = getCircuitLevel(levelIndex);
  const [tiles, setTiles] = useState(() => level.tiles.map((tile) => ({ ...tile })));
  const [moves, setMoves] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const route = findCircuitRoute(tiles);
  const connectedTiles = new Set(route);
  const isConnected = route.length > 0;
  const timeLabel = `${Math.floor(elapsedSeconds / 60)
    .toString()
    .padStart(2, "0")}:${(elapsedSeconds % 60).toString().padStart(2, "0")}`;

  useEffect(() => {
    if (!hasStarted || isConnected) return;
    const timerId = window.setInterval(() => {
      setElapsedSeconds((current) => current + 1);
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [hasStarted, isConnected]);

  const rotateTile = (index: number) => {
    setTiles((current) =>
      current.map((tile, tileIndex) =>
        tileIndex === index
          ? { ...tile, rotation: (tile.rotation + 1) % 4 }
          : tile,
      ),
    );
    setMoves((current) => current + 1);
    setHasStarted(true);
  };

  const resetCircuit = () => {
    setTiles(level.tiles.map((tile) => ({ ...tile })));
    setMoves(0);
    setElapsedSeconds(0);
    setHasStarted(false);
  };

  const advanceLevel = () => {
    const nextIndex = (levelIndex + 1) % CIRCUIT_LEVELS.length;
    const nextLevel = getCircuitLevel(nextIndex);
    setLevelIndex(nextIndex);
    setTiles(nextLevel.tiles.map((tile) => ({ ...tile })));
    setMoves(0);
    setElapsedSeconds(0);
    setHasStarted(false);
  };

  return (
    <article
      className="p2 circuit-project"
      data-testid="signal-router"
      data-level={levelIndex + 1}
      data-completed={isConnected}
    >
      <div className="circuit-heading m f">
        <span>INTERACTIVE SYSTEMS / 02</span>
        <span>ROUTING ARCADE</span>
      </div>
      <div className="circuit-layout">
        <div
          className="circuit-board"
          role="group"
          aria-label="Signal routing conduit grid"
          data-connected={isConnected}
        >
          <div className="circuit-endpoint circuit-endpoint--source">
            <span className="circuit-endpoint__light" />
            <span>SOURCE</span>
          </div>
          {tiles.map((tile, index) => {
            const ports = getCircuitPorts(tile);
            const routeIndex = route.indexOf(index);
            const connected = connectedTiles.has(index);
            return (
              <button
                key={index}
                type="button"
                disabled={isConnected}
                className="circuit-conduit"
                data-connected={connected}
                data-kind={tile.kind}
                aria-label={`Rotate ${tile.kind} conduit ${index + 1}, currently ${tile.rotation * 90} degrees`}
                aria-pressed={connected}
                onClick={() => rotateTile(index)}
                style={{
                  gridColumn: (index % 3) + 2,
                  gridRow: Math.floor(index / 3) + 1,
                }}
              >
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  {ports.map((direction) => {
                    const vector = CIRCUIT_DIRECTIONS[direction];
                    return (
                      <line
                        key={direction}
                        className="circuit-wire"
                        x1="24"
                        y1="24"
                        x2={24 + vector.col * 20}
                        y2={24 + vector.row * 20}
                      />
                    );
                  })}
                  <circle className="circuit-joint" cx="24" cy="24" r="4" />
                  <circle
                    className="circuit-charge"
                    cx="24"
                    cy="24"
                    r="2.5"
                    style={{
                      animationDelay: routeIndex >= 0 ? `${routeIndex * 180}ms` : "0ms",
                    }}
                  />
                </svg>
                <span className="circuit-angle">{tile.rotation * 90}°</span>
              </button>
            );
          })}
          <div className="circuit-endpoint circuit-endpoint--target">
            <span className="circuit-endpoint__light" />
            <span>TARGET</span>
          </div>
        </div>

        <div className="circuit-console">
          <p className="circuit-console__eyebrow m f">
            SECTOR {String(levelIndex + 1).padStart(2, "0")} / {level.name}
          </p>
          <h3 className="circuit-console__title">SIGNAL RUN</h3>
          <p className="circuit-console__copy">
            {isConnected
              ? "Clean connection. Advance to the next sector or replay this route."
              : `${level.objective} Rotate conduits clockwise to connect SOURCE to TARGET.`}
          </p>
          <div
            className={`circuit-status ${isConnected ? "is-connected" : ""}`}
            role="status"
            aria-live="polite"
            data-testid="signal-router-status"
          >
            <span className="circuit-status__dot" />
            {isConnected ? "ROUTE ESTABLISHED" : "SIGNAL DISCONNECTED"}
          </div>
          <div className="circuit-game-stats" aria-label="Game stats">
            <div>
              <span className="m f">MOVES</span>
              <b data-testid="signal-router-moves">{moves}</b>
            </div>
            <div>
              <span className="m f">TIME</span>
              <b data-testid="signal-router-time">{timeLabel}</b>
            </div>
            <div>
              <span className="m f">SECTOR</span>
              <b>{String(levelIndex + 1).padStart(2, "0")}/{String(CIRCUIT_LEVELS.length).padStart(2, "0")}</b>
            </div>
          </div>
          <div
            className="circuit-level-track"
            role="progressbar"
            aria-label="Game progress"
            aria-valuemin={0}
            aria-valuemax={CIRCUIT_LEVELS.length}
            aria-valuenow={levelIndex + (isConnected ? 1 : 0)}
          >
            <span
              style={{
                width: `${((levelIndex + (isConnected ? 1 : 0)) / CIRCUIT_LEVELS.length) * 100}%`,
              }}
            />
          </div>
          <div className="circuit-console__footer">
            <button type="button" onClick={resetCircuit}>
              RESTART
            </button>
            {isConnected && (
              <button
                type="button"
                className="circuit-next-button"
                onClick={advanceLevel}
                data-testid="signal-router-next"
              >
                {levelIndex === CIRCUIT_LEVELS.length - 1 ? "PLAY AGAIN" : "NEXT SECTOR"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});

interface WorkProps {
  viewportIndex: number;
  onViewportChange: (index: number) => void;
  tiltEnabled: boolean;
}

const WorkCursorTrail = memo(function WorkCursorTrail() {
  const [particles, setParticles] = useState<
    Array<{ id: number; x: number; y: number }>
  >([]);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const nextId = useRef(0);
  const lastPoint = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const section = layer?.closest<HTMLElement>("#r4");
    if (!layer || !section) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const bounds = section.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const now = performance.now();
      const previous = lastPoint.current;
      if (
        previous &&
        (now - previous.time < 40 || Math.hypot(x - previous.x, y - previous.y) < 7)
      ) {
        return;
      }

      lastPoint.current = { x, y, time: now };
      const id = ++nextId.current;
      setParticles((current) => [...current.slice(-11), { id, x, y }]);
    };

    const handlePointerLeave = () => {
      lastPoint.current = null;
    };

    section.addEventListener("pointermove", handlePointerMove, { passive: true });
    section.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      data-testid="work-cursor-trail"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {particles.map(({ id, x, y }) => (
        <span
          key={id}
          className="work-cursor-orb absolute"
          style={{ left: x, top: y }}
          onAnimationEnd={() =>
            setParticles((current) =>
              current.filter((particle) => particle.id !== id),
            )
          }
        />
      ))}
    </div>
  );
});

export function Work({ viewportIndex, onViewportChange, tiltEnabled }: WorkProps) {
  const [label, width, dims] = VIEWPORTS[viewportIndex];
  const [streamProgress, setStreamProgress] = useState(72);
  const [selectedNote, setSelectedNote] = useState(0);

  return (
    <section id="r4">
      <div className="w">
        <div className="top bb">
          <h2 className="h1">SELECTED WORK</h2>
          <Meta a="ROOM 04 / WORK" b="4 ENTRIES" />
        </div>

        <article className="g2 pj">
          <div className="s5">
            <span className="num">01</span>
            <h3 className="pt">
              RESPONSIVE
              <br />
              TESTER
            </h3>
            <p className="d">
              A responsive website testing experience for mobile, tablet, laptop, and desktop
              viewports synchronized with the 3D projection rig.
            </p>
            <div className="chips" role="group" aria-label="Viewport presets">
              {VIEWPORTS.map(([name], i) => (
                <button
                  key={name}
                  type="button"
                  className={i === viewportIndex ? "on" : ""}
                  onClick={() => onViewportChange(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <p className="m foot">
              <span className="f">WEB APP · {dims}</span>
              <span className="sg" data-testid="active-viewport-label">
                ACTIVE: {label}
              </span>
            </p>
          </div>
          <div className="s7">
            <Parallax3D disabled={!tiltEnabled} intensity={0.9}>
              <Tilt3DCard disabled={!tiltEnabled} maxTilt={6} depth={14}>
                <div className="stage">
                  <p className="m f cap">
                    <span>3D MULTI-DEVICE PROJECTION RIG</span>
                    <span className="sg">{dims}</span>
                  </p>
                  <div className="view">
                    <div className="dev" style={{ width: `${width}%` }}>
                      <div className="cr">
                        <s></s>
                        <s></s>
                        <s></s>
                      </div>
                      <div className="mk">
                        <b>AL MARZAN // LAYOUT MATRIX</b>
                        <p className="m mu" style={{ fontSize: 11, margin: "4px 0 0" }}>
                          BREAKPOINT SYNC: {label}
                        </p>
                      </div>
                      <div className="cards">
                        <u>NODE_01</u>
                        <u>NODE_02</u>
                        <u>NODE_03</u>
                        <u>NODE_04</u>
                      </div>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            </Parallax3D>
          </div>
        </article>

        <SignalRouter />

        <article className="g2 pj">
          <div className="s6">
            <Tilt3DCard disabled={!tiltEnabled} maxTilt={6} depth={14}>
              <div className="box">
                <p className="m f top">
                  <span>PYTHON DOWNLOADER.py</span>
                  <span>STDOUT</span>
                </p>
                <div style={{ marginTop: 20 }}>
                  <p className="l">resolving source ........ ok</p>
                  <p className="l">reading available formats ...... 1080p / 720p / audio</p>
                  <p className="l" style={{ color: "var(--ink)" }}>
                    {streamProgress >= 100
                      ? "stream complete — checksum verified"
                      : "writing stream to disk"}
                  </p>
                </div>
                <div className="prog">
                  <div className="bar">
                    <i style={{ width: `${streamProgress}%` }}></i>
                  </div>
                  <b className="tabular-nums">{streamProgress}%</b>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStreamProgress((p) => (p >= 100 ? 36 : Math.min(100, p + 28)))}
                    className="px-3 py-1 rounded border border-white/15 bg-white/5 text-[11px] font-mono text-[#2ee59d] hover:border-[#2ee59d]/60 cursor-pointer"
                  >
                    {streamProgress >= 100 ? "Reset Stream" : "Step Stream"}
                  </button>
                </div>
              </div>
            </Tilt3DCard>
          </div>
          <div className="s6 flex flex-col justify-between">
            <div>
              <span className="num">03</span>
              <h3 className="pt">
                YOUTUBE
                <br />
                VIDEO
                <br />
                DOWNLOADER
              </h3>
              <p className="d">A Python-based video downloading application with adaptive stream merging.</p>
            </div>
            <p className="m foot">
              <span className="f">DESKTOP TOOL · PYTHON</span>
              <span className="sg">CLI &amp; STREAMING</span>
            </p>
          </div>
        </article>

        <article className="g2 pj" style={{ borderBottom: 0 }}>
          <div className="s5">
            <span className="num">04</span>
            <h3 className="pt">
              PROGRAMMING
              <br />
              &amp; GIT NOTES
            </h3>
            <p className="d">
              A personal technical learning resource covering programming fundamentals and Git
              branching topologies.
            </p>
            <p className="m foot">
              <span className="f">DOCS · LEARNING</span>
              <span className="sg">BRANCH #{selectedNote + 1}</span>
            </p>
          </div>
          <div className="s7">
            <Tilt3DCard disabled={!tiltEnabled} maxTilt={5} depth={14}>
              <div className="gn">
                <svg viewBox="0 0 80 260" aria-hidden="true">
                  <path d="M20 20V240M20 90C20 120 56 110 56 140V170C56 195 20 185 20 210" />
                  <circle cx="20" cy="20" r="4" />
                  <circle cx="20" cy="90" r="4" />
                  <circle cx="56" cy="140" r="4" />
                  <circle cx="56" cy="170" r="4" />
                  <circle cx="20" cy="210" r="4" />
                </svg>
                <div className="rows">
                  {NOTES.map(([title, tag, hi], idx) => (
                    <div
                      key={title}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedNote(idx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedNote(idx);
                        }
                      }}
                      className={`cursor-pointer ${hi || selectedNote === idx ? "sg" : ""}`}
                    >
                      <span className="gt">{title}</span>
                      <span className="m f">{tag}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Tilt3DCard>
          </div>
        </article>
      </div>
      <WorkCursorTrail />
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
      <div className="top">
        <h2 className="h1">
          EVOLUTION OF A
          <br />
          DEVELOPER
        </h2>
        <Meta a="ROOM 07 / JOURNEY" b="ASCENDING 3D ELEVATION" />
      </div>
      <Parallax3D disabled={!tiltEnabled} intensity={0.95} className="stairs-stage">
        <div className="stairs">
          {MILESTONES.map(([n, title, desc, on], i) => (
            <div
              key={n}
              className={`st${on ? " on" : ""}`}
              style={{ "--k": `${i * 32}px` } as CSSProperties}
            >
              <b>{n}</b>
              <div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            </div>
          ))}
          <div className="st nx" style={{ "--k": "128px" } as CSSProperties}>
            <b>05</b>
            <p className="m" style={{ color: "var(--uv)" }}>
              NEXT HORIZON
            </p>
          </div>
        </div>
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
          {CONTACTS.map(([label, handle, url, hi]) => (
            <a key={label} href={url} target="_blank" rel="noreferrer" className={hi ? "sg" : ""}>
              <span className="m f">{label}</span>
              <b>{handle} ↗</b>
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
