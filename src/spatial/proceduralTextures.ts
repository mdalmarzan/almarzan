import * as THREE from "three";

export interface ProceduralTextureSet {
  floorGridColor: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  matrixPlateColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dustSprite: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(
  renderer: THREE.WebGLRenderer,
): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Floor architectural circuit & blueprint grid texture (SRGB)
  const gridCanvas = document.createElement("canvas");
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gCtx = gridCanvas.getContext("2d")!;
  gCtx.fillStyle = "#1f2634";
  gCtx.fillRect(0, 0, 512, 512);

  // Crisp blueprint micro-grid lines
  gCtx.strokeStyle = "rgba(226,232,240,0.14)";
  gCtx.lineWidth = 1.25;
  for (let i = 0; i <= 512; i += 32) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }

  // Major structural crosshairs
  gCtx.strokeStyle = "rgba(46,229,157,0.52)";
  gCtx.lineWidth = 2.5;
  gCtx.strokeRect(24, 24, 464, 464);
  gCtx.beginPath();
  gCtx.moveTo(256, 24);
  gCtx.lineTo(256, 488);
  gCtx.moveTo(24, 256);
  gCtx.lineTo(488, 256);
  gCtx.stroke();

  // Precision corner ticks
  gCtx.fillStyle = "rgba(255,255,255,0.38)";
  for (const [cx, cy] of [
    [40, 40],
    [472, 40],
    [40, 472],
    [472, 472],
  ]) {
    gCtx.fillRect(cx - 3, cy - 3, 6, 6);
  }

  const floorGridColor = new THREE.CanvasTexture(gridCanvas);
  floorGridColor.colorSpace = THREE.SRGBColorSpace;
  floorGridColor.wrapS = THREE.RepeatWrapping;
  floorGridColor.wrapT = THREE.RepeatWrapping;
  floorGridColor.anisotropy = maxAniso;

  // 2. Brushed titanium roughness map (linear NoColorSpace)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext("2d")!;
  rCtx.fillStyle = "#525252";
  rCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 68 + ((y * 17) % 44);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetalRoughness = new THREE.CanvasTexture(roughCanvas);
  brushedMetalRoughness.wrapS = THREE.RepeatWrapping;
  brushedMetalRoughness.wrapT = THREE.RepeatWrapping;
  brushedMetalRoughness.anisotropy = maxAniso;

  // 3. Matrix screen / viewport rig texture (SRGB)
  const rigCanvas = document.createElement("canvas");
  rigCanvas.width = 512;
  rigCanvas.height = 512;
  const mCtx = rigCanvas.getContext("2d")!;
  mCtx.fillStyle = "#0e1117";
  mCtx.fillRect(0, 0, 512, 512);
  mCtx.fillStyle = "#171c26";
  mCtx.fillRect(16, 16, 480, 44);
  mCtx.fillStyle = "#2ee59d";
  mCtx.fillRect(32, 34, 14, 8);
  mCtx.fillStyle = "#8c8e94";
  mCtx.fillRect(58, 34, 140, 8);

  // Content blocks
  mCtx.fillStyle = "#1a202c";
  mCtx.fillRect(24, 84, 224, 160);
  mCtx.fillRect(264, 84, 224, 160);
  mCtx.fillRect(24, 260, 464, 220);

  mCtx.strokeStyle = "rgba(46,229,157,0.35)";
  mCtx.lineWidth = 2;
  mCtx.strokeRect(24, 260, 464, 220);

  const matrixPlateColor = new THREE.CanvasTexture(rigCanvas);
  matrixPlateColor.colorSpace = THREE.SRGBColorSpace;
  matrixPlateColor.anisotropy = maxAniso;

  // 4. Soft radial contact shadow disc
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext("2d")!;
  const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, "rgba(0,0,0,0.65)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);

  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 5. Soft glowing radial dust mote sprite
  const dustCanvas = document.createElement("canvas");
  dustCanvas.width = 64;
  dustCanvas.height = 64;
  const dCtx = dustCanvas.getContext("2d")!;
  const dGrad = dCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  dGrad.addColorStop(0, "rgba(255,255,255,1)");
  dGrad.addColorStop(0.28, "rgba(255,255,255,0.65)");
  dGrad.addColorStop(0.65, "rgba(255,255,255,0.16)");
  dGrad.addColorStop(1, "rgba(255,255,255,0)");
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 64, 64);

  const dustSprite = new THREE.CanvasTexture(dustCanvas);
  dustSprite.colorSpace = THREE.SRGBColorSpace;

  return {
    floorGridColor,
    brushedMetalRoughness,
    matrixPlateColor,
    contactShadow,
    dustSprite,
    dispose: () => {
      floorGridColor.dispose();
      brushedMetalRoughness.dispose();
      matrixPlateColor.dispose();
      contactShadow.dispose();
      dustSprite.dispose();
    },
  };
}
