import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Work3DStageProps {
  variant: "ai" | "spatial";
  mode: number;
  disabled?: boolean;
  pulseNonce?: number;
  resetNonce?: number;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.32, "rgba(226, 248, 239, 0.85)");
    grad.addColorStop(0.68, "rgba(167, 139, 250, 0.3)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFresnelAuraMaterial(
  colorA: number,
  colorB: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uPulse: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uPulse;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(dot(normalize(vNormalDir), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.6);
        float wave = 0.5 + 0.5 * sin(uTime * 2.2 + ndotv * 4.0);
        vec3 col = mix(uColorA, uColorB, wave);
        float alpha = fresnel * (0.58 + uPulse * 0.4);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

/**
 * Interactive Three.js 3D art diorama used inside the Selected Work cards.
 * Features custom Fresnel GLSL aura shaders, 3D spline tubes, shockwave pulses,
 * drag-to-orbit, hover parallax, mode morphing, and IntersectionObserver pausing.
 */
export function Work3DStage({
  variant,
  mode,
  disabled = false,
  pulseNonce = 0,
  resetNonce = 0,
}: Work3DStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef(mode);
  const shockRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    rotX: 0,
    rotY: 0,
  });

  useEffect(() => {
    if (modeRef.current !== mode) {
      modeRef.current = mode;
      shockRef.current = 1;
    }
  }, [mode]);

  useEffect(() => {
    if (pulseNonce > 0) {
      shockRef.current = 1;
    }
  }, [pulseNonce]);

  useEffect(() => {
    if (resetNonce > 0) {
      dragRef.current.rotX = 0;
      dragRef.current.rotY = 0;
      shockRef.current = 0.6;
    }
  }, [resetNonce]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reducedMotion =
      disabled ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1.4, 0.1, 60);
    camera.position.set(0, 0.42, 6.45);
    camera.lookAt(0, 0, 0);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    scene.add(new THREE.AmbientLight(0xd9f7ec, 0.95));

    const keyLight = new THREE.PointLight(0x2ee59d, 7.2, 20);
    keyLight.position.set(-3.2, 2.8, 4.4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xa78bfa, 6.4, 20);
    rimLight.position.set(3.4, -2.1, 4.0);
    scene.add(rimLight);

    const topLight = new THREE.DirectionalLight(0xf3f3ef, 0.95);
    topLight.position.set(0, 5, 3);
    scene.add(topLight);

    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // Custom Fresnel Hologram Aura Sphere
    const auraMat = track(
      createFresnelAuraMaterial(
        variant === "ai" ? 0xa78bfa : 0x2ee59d,
        variant === "ai" ? 0x2ee59d : 0xa78bfa,
      ),
    );
    const auraSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(1.18, 36, 36)),
      auraMat,
    );
    sculpture.add(auraSphere);

    // Expanding 3D Shockwave Ring (triggered by click, mode change, or PULSE)
    const shockMat = track(
      new THREE.MeshBasicMaterial({
        color: variant === "ai" ? 0xa78bfa : 0x2ee59d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      }),
    );
    const shockRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.9, 1.04, 64)),
      shockMat,
    );
    shockRing.rotation.x = Math.PI / 2.2;
    sculpture.add(shockRing);

    // Circular holographic floor rings
    const floorGroup = new THREE.Group();
    floorGroup.position.set(0, -1.82, 0);
    floorGroup.rotation.x = Math.PI / 2;
    sculpture.add(floorGroup);

    const floorRingA = new THREE.Mesh(
      track(new THREE.RingGeometry(1.88, 1.92, 72)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x2ee59d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.38,
        }),
      ),
    );
    const floorRingB = new THREE.Mesh(
      track(new THREE.RingGeometry(1.26, 1.29, 56)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.34,
        }),
      ),
    );
    floorGroup.add(floorRingA, floorRingB);

    // Floating ambient particle cloud
    const particleCount = 72;
    const pPos = new Float32Array(particleCount * 3);
    const pCol = new Float32Array(particleCount * 3);
    const pMeta: Array<{
      r: number;
      a: number;
      y: number;
      speed: number;
      phase: number;
    }> = [];
    const cMint = new THREE.Color(0x2ee59d);
    const cViolet = new THREE.Color(0xa78bfa);
    const cIce = new THREE.Color(0xe2f8ef);

    for (let i = 0; i < particleCount; i++) {
      const r = 1.45 + Math.random() * 1.55;
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 3.3;
      pMeta.push({
        r,
        a,
        y,
        speed: (0.14 + Math.random() * 0.25) * (i % 2 === 0 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
      });
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = y;
      pPos[i * 3 + 2] = Math.sin(a) * r;

      const c = i % 5 === 0 ? cIce : i % 2 === 0 ? cMint : cViolet;
      pCol[i * 3] = c.r;
      pCol[i * 3 + 1] = c.g;
      pCol[i * 3 + 2] = c.b;
    }

    const pGeo = track(new THREE.BufferGeometry());
    const pAttr = new THREE.BufferAttribute(pPos, 3);
    pGeo.setAttribute("position", pAttr);
    pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
    const pTex = track(createSoftParticleTexture());
    const pMat = track(
      new THREE.PointsMaterial({
        size: 0.14,
        map: pTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sculpture.add(new THREE.Points(pGeo, pMat));

    let updateSculpture: (
      elapsed: number,
      dt: number,
      shockVal: number,
    ) => void = () => {};

    if (variant === "ai") {
      // --- AI ENGINEERING: Neural Core + Curved Spline Highways + Tensor Helix ---
      const coreGroup = new THREE.Group();
      sculpture.add(coreGroup);

      const innerCoreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xa78bfa,
          emissive: 0x3b1f7a,
          emissiveIntensity: 1.25,
          roughness: 0.16,
          metalness: 0.45,
          transparent: true,
          opacity: 0.88,
        }),
      );
      const innerCore = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(0.56, 1)),
        innerCoreMat,
      );

      const coreCageMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x2ee59d,
          wireframe: true,
          transparent: true,
          opacity: 0.78,
        }),
      );
      const coreCage = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(0.78, 1)),
        coreCageMat,
      );

      const outerGeodesic = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(1.98, 1)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0xa78bfa,
            wireframe: true,
            transparent: true,
            opacity: 0.14,
          }),
        ),
      );
      coreGroup.add(innerCore, coreCage);
      sculpture.add(outerGeodesic);

      // Attention gyro rings
      const attnRingA = new THREE.Mesh(
        track(new THREE.TorusGeometry(1.48, 0.018, 12, 96)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0x2ee59d,
            transparent: true,
            opacity: 0.68,
          }),
        ),
      );
      attnRingA.rotation.set(0.75, 0.35, 0);

      const attnRingB = new THREE.Mesh(
        track(new THREE.TorusGeometry(1.74, 0.015, 12, 96)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0xa78bfa,
            transparent: true,
            opacity: 0.6,
          }),
        ),
      );
      attnRingB.rotation.set(-0.68, 0.55, 0.3);
      sculpture.add(attnRingA, attnRingB);

      // 4 Curved 3D Neural Spline Tubes with streaming data orbs
      const splinePaths: THREE.CatmullRomCurve3[] = [];
      const splinePackets: Array<{
        mesh: THREE.Mesh;
        curveIdx: number;
        t: number;
        speed: number;
      }> = [];
      const orbGeo = track(new THREE.SphereGeometry(0.055, 12, 12));
      const orbMintMat = track(new THREE.MeshBasicMaterial({ color: 0x2ee59d }));
      const orbVioletMat = track(
        new THREE.MeshBasicMaterial({ color: 0xe2f8ef }),
      );

      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + 0.3;
        const opp = angle + Math.PI * 0.85;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(angle) * 1.85, -1.1, Math.sin(angle) * 1.85),
          new THREE.Vector3(
            Math.cos(angle + 0.7) * 1.25,
            0.35,
            Math.sin(angle + 0.7) * 1.25,
          ),
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(
            Math.cos(opp - 0.5) * 1.3,
            0.95,
            Math.sin(opp - 0.5) * 1.3,
          ),
          new THREE.Vector3(Math.cos(opp) * 1.8, 1.35, Math.sin(opp) * 1.8),
        ]);
        splinePaths.push(curve);

        const tube = new THREE.Mesh(
          track(new THREE.TubeGeometry(curve, 44, 0.014, 8, false)),
          track(
            new THREE.MeshBasicMaterial({
              color: i % 2 === 0 ? 0x2ee59d : 0xa78bfa,
              transparent: true,
              opacity: 0.38,
            }),
          ),
        );
        sculpture.add(tube);

        for (let k = 0; k < 3; k++) {
          const orb = new THREE.Mesh(
            orbGeo,
            k === 0 ? orbVioletMat : orbMintMat,
          );
          sculpture.add(orb);
          splinePackets.push({
            mesh: orb,
            curveIdx: i,
            t: k / 3,
            speed: 0.28 + i * 0.04,
          });
        }
      }

      // Vector embedding nodes (Fibonacci sphere)
      const nodeCount = 14;
      const nodePositions: THREE.Vector3[] = [];
      const nodeMeshes: THREE.Mesh[] = [];
      const nodeGeo = track(new THREE.OctahedronGeometry(0.11, 0));
      const mintNodeMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x2ee59d,
          emissive: 0x0d5c40,
          metalness: 0.35,
          roughness: 0.22,
        }),
      );
      const violetNodeMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xa78bfa,
          emissive: 0x3b247a,
          metalness: 0.35,
          roughness: 0.22,
        }),
      );

      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < nodeCount; i++) {
        const y = 1 - (i / (nodeCount - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = golden * i;
        const base = new THREE.Vector3(
          Math.cos(theta) * r * 1.72,
          y * 1.5,
          Math.sin(theta) * r * 1.72,
        );
        nodePositions.push(base);
        const mesh = new THREE.Mesh(
          nodeGeo,
          i % 2 === 0 ? mintNodeMat : violetNodeMat,
        );
        mesh.position.copy(base);
        sculpture.add(mesh);
        nodeMeshes.push(mesh);
      }

      let spreadFactor = 1;
      updateSculpture = (elapsed, dt, shockVal) => {
        const activeMode = modeRef.current;
        const targetSpread =
          activeMode === 1 ? 1.15 : activeMode === 2 ? 0.86 : 1.0;
        const speedBoost =
          (activeMode === 1 ? 1.55 : activeMode === 2 ? 1.25 : 1.0) +
          shockVal * 2.2;

        spreadFactor += (targetSpread - spreadFactor) * Math.min(1, dt * 5);

        coreGroup.rotation.y += dt * 0.55 * speedBoost;
        coreGroup.rotation.x += dt * 0.28 * speedBoost;
        outerGeodesic.rotation.y -= dt * 0.14 * speedBoost;

        const pulse =
          1 +
          Math.sin(elapsed * (activeMode === 2 ? 4.2 : 2.6)) * 0.08 +
          shockVal * 0.16;
        innerCore.scale.setScalar(pulse);
        innerCoreMat.emissive.setHex(
          activeMode === 1 ? 0x105e42 : activeMode === 2 ? 0x4c2496 : 0x3b1f7a,
        );
        coreCageMat.color.setHex(activeMode === 2 ? 0xa78bfa : 0x2ee59d);

        attnRingA.rotation.z += dt * 0.65 * speedBoost;
        attnRingB.rotation.z -= dt * 0.52 * speedBoost;
        attnRingA.scale.setScalar(spreadFactor);
        attnRingB.scale.setScalar(spreadFactor);

        for (let i = 0; i < nodeMeshes.length; i++) {
          const base = nodePositions[i];
          const mesh = nodeMeshes[i];
          const bob = Math.sin(elapsed * 1.8 + i) * 0.06;
          mesh.position.set(
            base.x * spreadFactor,
            base.y * spreadFactor + bob,
            base.z * spreadFactor,
          );
          mesh.rotation.y += dt * 1.2;
          mesh.rotation.x += dt * 0.8;
        }

        for (const pkt of splinePackets) {
          pkt.t = (pkt.t + dt * pkt.speed * speedBoost) % 1;
          splinePaths[pkt.curveIdx].getPointAt(pkt.t, pkt.mesh.position);
        }
      };
    } else {
      // --- 3D SPATIAL ENGINE: TorusKnot Core + Holo-Monolith Grid + Camera Spline Probe ---
      const knotGeo = track(new THREE.TorusKnotGeometry(0.8, 0.2, 128, 24));
      const knotSolidMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x2ee59d,
          emissive: 0x0b3a29,
          metalness: 0.68,
          roughness: 0.18,
          transparent: true,
          opacity: 0.94,
        }),
      );
      const knotWireMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          wireframe: true,
          transparent: true,
          opacity: 0.38,
        }),
      );

      const knotSolid = new THREE.Mesh(knotGeo, knotSolidMat);
      const knotWire = new THREE.Mesh(knotGeo, knotWireMat);
      knotWire.scale.setScalar(1.07);
      sculpture.add(knotSolid, knotWire);

      // 4 Floating architectural glass/edge slabs
      interface SlabEntry {
        group: THREE.Group;
        solidMat: THREE.MeshStandardMaterial;
        baseOffset: THREE.Vector3;
        explodeOffset: THREE.Vector3;
        phase: number;
      }

      const slabs: SlabEntry[] = [];
      const slabConfigs = [
        {
          size: [1.52, 0.07, 1.52] as [number, number, number],
          base: new THREE.Vector3(0, 1.24, 0),
          explode: new THREE.Vector3(0, 1.88, 0.35),
          color: 0x2ee59d,
        },
        {
          size: [1.52, 0.07, 1.52] as [number, number, number],
          base: new THREE.Vector3(0, -1.24, 0),
          explode: new THREE.Vector3(0, -1.62, -0.35),
          color: 0xa78bfa,
        },
        {
          size: [0.07, 1.28, 1.1] as [number, number, number],
          base: new THREE.Vector3(-1.58, 0.12, 0),
          explode: new THREE.Vector3(-2.18, 0.26, 0.42),
          color: 0xa78bfa,
        },
        {
          size: [0.07, 1.28, 1.1] as [number, number, number],
          base: new THREE.Vector3(1.58, -0.12, 0),
          explode: new THREE.Vector3(2.18, -0.26, -0.42),
          color: 0x2ee59d,
        },
      ];

      for (let i = 0; i < slabConfigs.length; i++) {
        const cfg = slabConfigs[i];
        const group = new THREE.Group();
        group.position.copy(cfg.base);

        const boxGeo = track(new THREE.BoxGeometry(...cfg.size));
        const solidMat = track(
          new THREE.MeshStandardMaterial({
            color: cfg.color,
            emissive: cfg.color === 0x2ee59d ? 0x0a2e22 : 0x24174a,
            metalness: 0.42,
            roughness: 0.22,
            transparent: true,
            opacity: 0.26,
          }),
        );
        const solid = new THREE.Mesh(boxGeo, solidMat);
        const edges = new THREE.LineSegments(
          track(new THREE.EdgesGeometry(boxGeo)),
          track(
            new THREE.LineBasicMaterial({
              color: cfg.color,
              transparent: true,
              opacity: 0.88,
            }),
          ),
        );
        group.add(solid, edges);
        sculpture.add(group);
        slabs.push({
          group,
          solidMat,
          baseOffset: cfg.base,
          explodeOffset: cfg.explode,
          phase: i * 1.4,
        });
      }

      // 12 Rising 3D Architectural Holo-Monolith Pillars around the base perimeter
      const pillarGeo = track(new THREE.BoxGeometry(0.11, 0.48, 0.11));
      const pillarEdgesGeo = track(new THREE.EdgesGeometry(pillarGeo));
      const pillarEdgeMat = track(
        new THREE.LineBasicMaterial({
          color: 0x2ee59d,
          transparent: true,
          opacity: 0.55,
        }),
      );
      const pillarFillMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x2ee59d,
          emissive: 0x0c3829,
          transparent: true,
          opacity: 0.28,
        }),
      );
      const pillars: Array<{ group: THREE.Group; phase: number; r: number; a: number }> =
        [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = 1.62;
        const pGroup = new THREE.Group();
        pGroup.position.set(Math.cos(a) * r, -1.55, Math.sin(a) * r);
        pGroup.add(
          new THREE.Mesh(pillarGeo, pillarFillMat),
          new THREE.LineSegments(pillarEdgesGeo, pillarEdgeMat),
        );
        sculpture.add(pGroup);
        pillars.push({ group: pGroup, phase: i * 0.55, r, a });
      }

      // 3D Orbital Camera Spline Track + Flying Camera Frustum Probe
      const camCurvePoints: THREE.Vector3[] = [];
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        camCurvePoints.push(
          new THREE.Vector3(
            Math.cos(t) * 2.15,
            Math.sin(t * 2) * 0.52,
            Math.sin(t) * 2.15,
          ),
        );
      }
      const camSpline = new THREE.CatmullRomCurve3(camCurvePoints, true);
      const camTrack = new THREE.Mesh(
        track(new THREE.TubeGeometry(camSpline, 72, 0.013, 8, true)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0xa78bfa,
            transparent: true,
            opacity: 0.45,
          }),
        ),
      );
      sculpture.add(camTrack);

      const probeGroup = new THREE.Group();
      const probeCone = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.14, 0.26, 4)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0x2ee59d,
            wireframe: true,
            transparent: true,
            opacity: 0.9,
          }),
        ),
      );
      probeCone.rotation.x = Math.PI / 2;
      const probeCore = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.055, 10, 10)),
        track(new THREE.MeshBasicMaterial({ color: 0xe2f8ef })),
      );
      probeGroup.add(probeCone, probeCore);
      sculpture.add(probeGroup);

      let explodeMix = 0;
      let probeT = 0;
      updateSculpture = (elapsed, dt, shockVal) => {
        const activeMode = modeRef.current; // 0: SOLID PBR, 1: WIREFRAME, 2: EXPLODED
        const isWire = activeMode === 1;
        const targetExplode = activeMode === 2 ? 1 : 0;
        explodeMix += (targetExplode - explodeMix) * Math.min(1, dt * 5.5);

        const spinBoost = 1 + shockVal * 2.4;
        knotSolid.visible = !isWire;
        knotWireMat.opacity = isWire ? 0.92 : 0.36;
        knotWireMat.color.setHex(isWire ? 0x2ee59d : 0xa78bfa);

        knotSolid.rotation.x += dt * 0.42 * spinBoost;
        knotSolid.rotation.y += dt * 0.62 * spinBoost;
        knotWire.rotation.copy(knotSolid.rotation);

        for (const slab of slabs) {
          slab.solidMat.wireframe = isWire;
          slab.solidMat.opacity = isWire ? 0.4 : 0.25;
          const bob = Math.sin(elapsed * 1.6 + slab.phase) * 0.08;
          slab.group.position.lerpVectors(
            slab.baseOffset,
            slab.explodeOffset,
            explodeMix,
          );
          slab.group.position.y += bob;
        }

        for (const p of pillars) {
          const hScale =
            0.55 +
            0.45 * Math.sin(elapsed * 2.1 + p.phase) +
            shockVal * 0.55;
          p.group.scale.y = Math.max(0.25, hScale);
          const rad = p.r * (1 + explodeMix * 0.22);
          p.group.position.x = Math.cos(p.a) * rad;
          p.group.position.z = Math.sin(p.a) * rad;
          p.group.position.y = -1.78 + 0.24 * p.group.scale.y;
        }

        probeT = (probeT + dt * 0.14 * spinBoost) % 1;
        const nextT = (probeT + 0.01) % 1;
        const pos = camSpline.getPointAt(probeT);
        const look = camSpline.getPointAt(nextT);
        probeGroup.position.copy(pos);
        probeGroup.lookAt(look);
        camTrack.scale.setScalar(1 + explodeMix * 0.12);
      };
    }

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
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }
      if (dragRef.current.active) {
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        if (Math.hypot(dx, dy) > 2) {
          dragRef.current.moved = true;
        }
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        dragRef.current.rotY += dx * 0.011;
        dragRef.current.rotX = Math.max(
          -0.9,
          Math.min(0.9, dragRef.current.rotX + dy * 0.011),
        );
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      dragRef.current.active = true;
      dragRef.current.moved = false;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      container.setPointerCapture?.(e.pointerId);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dragRef.current.active && !dragRef.current.moved) {
        shockRef.current = 1;
      }
      dragRef.current.active = false;
      container.releasePointerCapture?.(e.pointerId);
    };
    const onPointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
      dragRef.current.active = false;
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothPx = 0;
    let smoothPy = 0;

    const renderFrame = (now: number) => {
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isVisible && !reducedMotion) return;

      elapsed += reducedMotion ? 0 : dt;
      shockRef.current *= Math.pow(0.08, dt);
      const shockVal = shockRef.current;

      smoothPx +=
        (pointerRef.current.x - smoothPx) * Math.min(1, dt * 6);
      smoothPy +=
        (pointerRef.current.y - smoothPy) * Math.min(1, dt * 6);

      if (!dragRef.current.active) {
        dragRef.current.rotX *= Math.pow(0.25, dt);
        dragRef.current.rotY += dt * 0.22;
      }

      sculpture.rotation.y = dragRef.current.rotY + smoothPx * 0.35;
      sculpture.rotation.x =
        0.16 + dragRef.current.rotX - smoothPy * 0.22;

      auraMat.uniforms.uTime.value = elapsed;
      auraMat.uniforms.uPulse.value = shockVal;
      auraSphere.scale.setScalar(1 + shockVal * 0.14);

      if (shockVal > 0.02) {
        const progress = 1 - shockVal;
        shockRing.scale.setScalar(0.8 + progress * 2.2);
        shockMat.opacity = shockVal * 0.75;
      } else {
        shockMat.opacity = 0;
      }

      updateSculpture(elapsed, reducedMotion ? 0.016 : dt, shockVal);

      const arr = pAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const m = pMeta[i];
        m.a += (reducedMotion ? 0 : dt) * m.speed * (1 + shockVal * 1.8);
        arr[i * 3] = Math.cos(m.a) * m.r;
        arr[i * 3 + 1] = m.y + Math.sin(elapsed * 1.2 + m.phase) * 0.09;
        arr[i * 3 + 2] = Math.sin(m.a) * m.r;
      }
      pAttr.needsUpdate = true;

      floorGroup.rotation.z += (reducedMotion ? 0 : dt) * 0.22;
      keyLight.position.x = -3.2 + smoothPx * 1.8;
      rimLight.position.y = -2.0 - smoothPy * 1.6;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      io.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointerleave", onPointerLeave);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [variant, disabled]);

  return (
    <div
      ref={hostRef}
      className="work3d-canvas"
      aria-label={
        variant === "ai"
          ? "Interactive 3D AI neural architecture sculpture"
          : "Interactive 3D spatial WebGL sculpture"
      }
    />
  );
}
