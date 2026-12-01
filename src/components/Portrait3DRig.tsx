import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Portrait3DRigProps {
  disabled?: boolean;
  hovered: boolean;
  dossierOpen: boolean;
  pointerRef: { current: { x: number; y: number } };
}

interface FloatingArtifact {
  group: THREE.Group;
  basePos: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  bobSpeed: number;
  bobAmp: number;
  phase: number;
  depthFactor: number;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.28, "rgba(226, 248, 239, 0.85)");
    grad.addColorStop(0.6, "rgba(46, 229, 157, 0.25)");
    grad.addColorStop(1, "rgba(46, 229, 157, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createSegmentedTickRing(
  radius: number,
  segments: number,
  color: number,
  opacity: number,
): THREE.LineSegments {
  const positions: number[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const inner = radius - (isMajor ? 0.14 : 0.06);
    const outer = radius + (isMajor ? 0.04 : 0.01);
    positions.push(
      Math.cos(angle) * inner,
      Math.sin(angle) * inner,
      0,
      Math.cos(angle) * outer,
      Math.sin(angle) * outer,
      0,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.LineSegments(geometry, material);
}

/**
 * Lightweight Three.js holographic 3D rig that frames the portrait card with
 * gyroscopic rings, floating geometric artifacts, orbital particles, and a
 * base emitter grid. Pauses automatically when off-screen or reduced-motion.
 */
export function Portrait3DRig({
  disabled = false,
  hovered,
  dossierOpen,
  pointerRef,
}: Portrait3DRigProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef(hovered);
  const dossierRef = useRef(dossierOpen);
  const flipPulseRef = useRef(0);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    if (dossierRef.current !== dossierOpen) {
      dossierRef.current = dossierOpen;
      flipPulseRef.current = 1;
    }
  }, [dossierOpen]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || disabled) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0, 8.6);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Lighting for translucent polyhedra and metallic highlights
    const ambient = new THREE.AmbientLight(0xd9f7ec, 0.9);
    scene.add(ambient);

    const mintLight = new THREE.PointLight(0x2ee59d, 4.2, 14);
    mintLight.position.set(-2.6, 2.2, 3.8);
    scene.add(mintLight);

    const violetLight = new THREE.PointLight(0xa78bfa, 3.6, 14);
    violetLight.position.set(2.8, -1.8, 3.6);
    scene.add(violetLight);

    const rootRig = new THREE.Group();
    scene.add(rootRig);

    // 1. Dual 3D gyroscopic orbital rings + segmented dial
    const gyroGroup = new THREE.Group();
    rootRig.add(gyroGroup);

    const outerTorus = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.18, 0.015, 12, 108)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x2ee59d,
          transparent: true,
          opacity: 0.62,
        }),
      ),
    );
    outerTorus.rotation.set(0.32, -0.22, 0);
    gyroGroup.add(outerTorus);

    // Satellite nodes attached to outer torus
    const satGeo = track(new THREE.SphereGeometry(0.055, 14, 14));
    const satMatMint = track(
      new THREE.MeshBasicMaterial({ color: 0xe2f8ef }),
    );
    for (let i = 0; i < 3; i++) {
      const sat = new THREE.Mesh(satGeo, satMatMint);
      const angle = (i / 3) * Math.PI * 2;
      sat.position.set(Math.cos(angle) * 2.18, Math.sin(angle) * 2.18, 0);
      outerTorus.add(sat);
    }

    const innerTorus = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.92, 0.012, 12, 96)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          transparent: true,
          opacity: 0.56,
        }),
      ),
    );
    innerTorus.rotation.set(-0.42, 0.36, 0.4);
    gyroGroup.add(innerTorus);

    const satMatViolet = track(
      new THREE.MeshBasicMaterial({ color: 0xc4b5fd }),
    );
    for (let i = 0; i < 2; i++) {
      const sat = new THREE.Mesh(satGeo, satMatViolet);
      const angle = i * Math.PI + 0.6;
      sat.position.set(Math.cos(angle) * 1.92, Math.sin(angle) * 1.92, 0);
      innerTorus.add(sat);
    }

    const tickRing = createSegmentedTickRing(2.36, 48, 0x2ee59d, 0.32);
    track(tickRing.geometry);
    track(tickRing.material as THREE.Material);
    tickRing.rotation.set(0.24, 0.14, 0);
    gyroGroup.add(tickRing);

    // 2. Floating 3D geometric artifacts around the frame perimeter
    const artifacts: FloatingArtifact[] = [];
    const wireMint = track(
      new THREE.MeshBasicMaterial({
        color: 0x2ee59d,
        wireframe: true,
        transparent: true,
        opacity: 0.78,
      }),
    );
    const wireViolet = track(
      new THREE.MeshBasicMaterial({
        color: 0xa78bfa,
        wireframe: true,
        transparent: true,
        opacity: 0.82,
      }),
    );
    const glassMint = track(
      new THREE.MeshStandardMaterial({
        color: 0x2ee59d,
        emissive: 0x104c36,
        metalness: 0.35,
        roughness: 0.18,
        transparent: true,
        opacity: 0.34,
      }),
    );
    const glassViolet = track(
      new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0x2b1d52,
        metalness: 0.35,
        roughness: 0.18,
        transparent: true,
        opacity: 0.32,
      }),
    );

    const addArtifact = (
      geometry: THREE.BufferGeometry,
      wireMat: THREE.Material,
      coreMat: THREE.Material,
      pos: THREE.Vector3,
      rotSpeed: THREE.Vector3,
      bobSpeed: number,
      bobAmp: number,
      phase: number,
      depthFactor: number,
    ) => {
      track(geometry);
      const group = new THREE.Group();
      group.position.copy(pos);
      const shell = new THREE.Mesh(geometry, wireMat);
      const core = new THREE.Mesh(geometry, coreMat);
      core.scale.setScalar(0.68);
      group.add(shell, core);
      rootRig.add(group);
      artifacts.push({
        group,
        basePos: pos.clone(),
        rotSpeed,
        bobSpeed,
        bobAmp,
        phase,
        depthFactor,
      });
    };

    // Top-left crystal octahedron
    addArtifact(
      new THREE.OctahedronGeometry(0.26, 0),
      wireMint,
      glassMint,
      new THREE.Vector3(-1.68, 1.72, 0.75),
      new THREE.Vector3(0.55, 0.9, 0.25),
      1.35,
      0.11,
      0.2,
      1.3,
    );

    // Mid-right icosahedron prism
    addArtifact(
      new THREE.IcosahedronGeometry(0.23, 0),
      wireViolet,
      glassViolet,
      new THREE.Vector3(1.86, 0.65, 0.85),
      new THREE.Vector3(-0.45, 0.75, 0.4),
      1.1,
      0.13,
      1.7,
      1.5,
    );

    // Bottom-left nested wireframe cube
    addArtifact(
      new THREE.BoxGeometry(0.32, 0.32, 0.32),
      wireMint,
      glassMint,
      new THREE.Vector3(-1.74, -1.42, 0.65),
      new THREE.Vector3(0.4, -0.7, 0.5),
      1.25,
      0.1,
      3.1,
      1.2,
    );

    // Bottom-right sleek torus knot core
    const knotGeo = track(new THREE.TorusKnotGeometry(0.16, 0.045, 56, 10));
    const knotGroup = new THREE.Group();
    const knotPos = new THREE.Vector3(1.66, -1.56, 0.9);
    knotGroup.position.copy(knotPos);
    knotGroup.add(new THREE.Mesh(knotGeo, wireViolet));
    rootRig.add(knotGroup);
    artifacts.push({
      group: knotGroup,
      basePos: knotPos.clone(),
      rotSpeed: new THREE.Vector3(0.65, 0.95, -0.35),
      bobSpeed: 1.45,
      bobAmp: 0.12,
      phase: 4.3,
      depthFactor: 1.6,
    });

    // 3. Base holographic emitter rings under the portrait
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, -2.26, -0.1);
    pedestalGroup.rotation.x = Math.PI / 2 - 0.14;
    rootRig.add(pedestalGroup);

    const pedRingOuter = new THREE.Mesh(
      track(new THREE.RingGeometry(1.15, 1.2, 64)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x2ee59d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42,
        }),
      ),
    );
    const pedRingInner = new THREE.Mesh(
      track(new THREE.RingGeometry(0.72, 0.75, 48)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.38,
        }),
      ),
    );
    pedestalGroup.add(pedRingOuter, pedRingInner);

    // 4. Orbital 3D particle cloud
    const particleCount = 72;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particleMeta: Array<{
      radius: number;
      angle: number;
      speed: number;
      yBase: number;
      yAmp: number;
      phase: number;
    }> = [];

    const cMint = new THREE.Color(0x2ee59d);
    const cViolet = new THREE.Color(0xa78bfa);
    const cIce = new THREE.Color(0xe2f8ef);

    for (let i = 0; i < particleCount; i++) {
      const radius = 1.7 + Math.random() * 0.95;
      const angle = Math.random() * Math.PI * 2;
      const yBase = (Math.random() - 0.5) * 3.9;
      particleMeta.push({
        radius,
        angle,
        speed: (0.16 + Math.random() * 0.28) * (i % 2 === 0 ? 1 : -1),
        yBase,
        yAmp: 0.08 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
      });

      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = yBase;
      particlePositions[i * 3 + 2] = Math.sin(angle) * 0.95;

      const palette = i % 5 === 0 ? cIce : i % 3 === 0 ? cViolet : cMint;
      particleColors[i * 3] = palette.r;
      particleColors[i * 3 + 1] = palette.g;
      particleColors[i * 3 + 2] = palette.b;
    }

    const particlesGeo = track(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(particlePositions, 3);
    particlesGeo.setAttribute("position", posAttr);
    particlesGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(particleColors, 3),
    );

    const glowSprite = track(createGlowSpriteTexture());
    const particlesMat = track(
      new THREE.PointsMaterial({
        size: 0.14,
        map: glowSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    const particles = new THREE.Points(particlesGeo, particlesMat);
    rootRig.add(particles);

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let hoverMix = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isVisible) return;

      elapsed += dt;
      const targetHover = hoveredRef.current ? 1 : 0;
      hoverMix += (targetHover - hoverMix) * Math.min(1, dt * 7);

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      smoothPx += (px - smoothPx) * Math.min(1, dt * 8);
      smoothPy += (py - smoothPy) * Math.min(1, dt * 8);

      // Decay burst spin when flipping to/from dossier
      flipPulseRef.current *= Math.pow(0.04, dt);
      const spinBoost = 1 + hoverMix * 0.45 + flipPulseRef.current * 4.5;

      // Subtle interactive tilt of entire 3D rig
      rootRig.rotation.y =
        smoothPx * 0.24 + Math.sin(elapsed * 0.55) * 0.06;
      rootRig.rotation.x =
        -smoothPy * 0.18 + Math.cos(elapsed * 0.48) * 0.04;

      // Gyroscopic ring motion
      outerTorus.rotation.z += dt * 0.34 * spinBoost;
      outerTorus.rotation.x = 0.32 + Math.sin(elapsed * 0.7) * 0.1 + smoothPy * 0.14;
      innerTorus.rotation.z -= dt * 0.46 * spinBoost;
      innerTorus.rotation.y = 0.36 + Math.cos(elapsed * 0.6) * 0.14 + smoothPx * 0.18;
      tickRing.rotation.z += dt * 0.14 * spinBoost;

      // Floating geometric artifacts
      for (const art of artifacts) {
        art.group.rotation.x += dt * art.rotSpeed.x * spinBoost;
        art.group.rotation.y += dt * art.rotSpeed.y * spinBoost;
        art.group.rotation.z += dt * art.rotSpeed.z * spinBoost;

        const bob = Math.sin(elapsed * art.bobSpeed + art.phase) * art.bobAmp;
        const spread = 1 + hoverMix * 0.07;
        art.group.position.set(
          art.basePos.x * spread + smoothPx * 0.18 * art.depthFactor,
          art.basePos.y * spread + bob - smoothPy * 0.15 * art.depthFactor,
          art.basePos.z + hoverMix * 0.24,
        );
      }

      // Base emitter pulse
      const pedScale = 1 + Math.sin(elapsed * 2.2) * 0.045 + hoverMix * 0.06;
      pedestalGroup.scale.setScalar(pedScale);
      pedestalGroup.rotation.z += dt * 0.35;

      // Orbital particles
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const m = particleMeta[i];
        m.angle += dt * m.speed * (1 + hoverMix * 0.4 + flipPulseRef.current * 2.2);
        arr[i * 3] = Math.cos(m.angle) * m.radius;
        arr[i * 3 + 1] =
          m.yBase + Math.sin(elapsed * 1.4 + m.phase) * m.yAmp;
        arr[i * 3 + 2] = Math.sin(m.angle) * 0.95;
      }
      posAttr.needsUpdate = true;

      // Dynamic light sweep
      mintLight.position.x = -2.4 + smoothPx * 1.4;
      mintLight.position.y = 2.0 - smoothPy * 1.2;
      violetLight.position.x = 2.4 - smoothPx * 1.2;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [disabled, pointerRef]);

  if (disabled) return null;

  return (
    <div
      ref={hostRef}
      className="profile-art__webgl"
      aria-hidden="true"
    />
  );
}
