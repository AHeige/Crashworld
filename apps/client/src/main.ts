import "./styles.css";
import * as THREE from "three";
import {
  crashworldBiome,
  type EncounterState,
  type InteractionTarget,
  type ToolId,
  type Vec2,
  type WorldSnapshot
} from "../../../packages/shared/src";
import { AudioDirector } from "./audio";
import { GameClient } from "./gameClient";

const playerName = new URLSearchParams(location.search).get("name") ?? "Mechanic";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("Missing root");
}

const worldCenter = new THREE.Vector3(crashworldBiome.width / 2, 0, crashworldBiome.height / 2);
const toWorld = (point: Vec2, y = 0): THREE.Vector3 =>
  new THREE.Vector3(point.x - worldCenter.x, y, point.y - worldCenter.z);

const shell = document.createElement("div");
shell.className = "crashworld-shell";
root.appendChild(shell);

const canvas = document.createElement("canvas");
canvas.className = "scene";
shell.appendChild(canvas);

const hud = document.createElement("div");
hud.className = "hud";
shell.appendChild(hud);

const audio = new AudioDirector();
const client = new GameClient(playerName);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 2.1;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2a1b16, 0.018);

const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 4200);
camera.rotation.order = "YXZ";
scene.add(camera);

const ambient = new THREE.HemisphereLight(0xd9c1ab, 0x1b1513, 3.5);
scene.add(ambient);

const stormKey = new THREE.DirectionalLight(0xdd9362, 3.8);
stormKey.position.set(-180, 320, -120);
scene.add(stormKey);

const cabinRed = new THREE.PointLight(0xca4f38, 5.2, 560);
scene.add(cabinRed);

const cabinWhite = new THREE.PointLight(0xf3ece4, 8.6, 720);
scene.add(cabinWhite);

const headLamp = new THREE.PointLight(0xf4e5d2, 5.8, 260);
scene.add(headLamp);

const headFill = new THREE.DirectionalLight(0xf5f0e8, 2.4);
scene.add(headFill);
scene.add(headFill.target);

const previewFlood = new THREE.PointLight(0xf1d4bc, 0, 360);
scene.add(previewFlood);

const relayBeacon = new THREE.PointLight(0xe4b07d, 2.3, 460);
scene.add(relayBeacon);

const createCanvasTexture = (
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void
): THREE.CanvasTexture => {
  const canvasEl = document.createElement("canvas");
  canvasEl.width = width;
  canvasEl.height = height;
  const context = canvasEl.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D context unavailable");
  }
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvasEl);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const metalTexture = createCanvasTexture(512, 512, (context, width, height) => {
  context.fillStyle = "#51555c";
  context.fillRect(0, 0, width, height);
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      context.strokeStyle = x % 2 === 0 ? "rgba(230,225,214,0.06)" : "rgba(0,0,0,0.12)";
      context.lineWidth = 2;
      context.strokeRect(x * 64 + 5, y * 64 + 5, 54, 54);
      context.fillStyle = "rgba(0,0,0,0.08)";
      context.fillRect(x * 64 + 8, y * 64 + 8, 8, 8);
    }
  }
  for (let i = 0; i < 1100; i += 1) {
    const alpha = Math.random() * 0.08;
    context.fillStyle = `rgba(255,255,255,${alpha})`;
    context.fillRect(Math.random() * width, Math.random() * height, 2, 2);
  }
});
metalTexture.repeat.set(3, 3);

const ashTexture = createCanvasTexture(512, 512, (context, width, height) => {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#4b3428");
  gradient.addColorStop(1, "#2d211c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  for (let i = 0; i < 2800; i += 1) {
    const shade = 22 + Math.floor(Math.random() * 40);
    const alpha = 0.06 + Math.random() * 0.09;
    context.fillStyle = `rgba(${shade},${shade - 4},${shade - 8},${alpha})`;
    const size = Math.random() * 4 + 1;
    context.fillRect(Math.random() * width, Math.random() * height, size, size);
  }
});
ashTexture.repeat.set(9, 7);

const panelGlowTexture = createCanvasTexture(256, 256, (context, width, height) => {
  context.fillStyle = "#11151a";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "rgba(135,177,204,0.85)";
  context.fillRect(32, 36, width - 64, height - 72);
  context.strokeStyle = "rgba(255,255,255,0.35)";
  context.lineWidth = 3;
  context.strokeRect(32, 36, width - 64, height - 72);
  context.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 6; i += 1) {
    context.fillRect(56, 60 + i * 24, width - 112, 8);
  }
});

const glassTexture = createCanvasTexture(256, 256, (context, width, height) => {
  context.clearRect(0, 0, width, height);
  context.strokeStyle = "rgba(255,255,255,0.22)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(18, 196);
  context.lineTo(110, 98);
  context.lineTo(170, 136);
  context.lineTo(234, 48);
  context.stroke();
  context.beginPath();
  context.moveTo(124, 222);
  context.lineTo(156, 154);
  context.lineTo(232, 130);
  context.stroke();
});

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  transparent: true,
  uniforms: {
    topColor: { value: new THREE.Color(0x0d0d11) },
    horizonColor: { value: new THREE.Color(0x522d1c) },
    dustColor: { value: new THREE.Color(0x9c633e) },
    time: { value: 0 }
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    uniform vec3 dustColor;
    uniform float time;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition).y * 0.5 + 0.5;
      float storm = sin((vWorldPosition.x + time * 80.0) * 0.0008) * 0.5 + 0.5;
      vec3 color = mix(horizonColor, topColor, smoothstep(0.05, 0.92, h));
      color = mix(color, dustColor, (1.0 - h) * 0.28 * storm);
      gl_FragColor = vec4(color, 0.98);
    }
  `
});

const stormCurtainMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    colorA: { value: new THREE.Color(0xd28a55) },
    colorB: { value: new THREE.Color(0x5b2d1c) },
    time: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 colorA;
    uniform vec3 colorB;
    uniform float time;
    varying vec2 vUv;
    void main() {
      float wave = sin(vUv.y * 18.0 + time * 2.2) * 0.5 + 0.5;
      float band = smoothstep(0.15, 0.85, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
      float alpha = (0.08 + wave * 0.08) * band;
      vec3 color = mix(colorB, colorA, vUv.y * 0.9 + wave * 0.1);
      gl_FragColor = vec4(color, alpha);
    }
  `
});

const cockpitMetal = new THREE.MeshStandardMaterial({
  color: 0x50545d,
  map: metalTexture,
  roughness: 0.82,
  metalness: 0.34
});
const darkMetal = new THREE.MeshStandardMaterial({
  color: 0x2a2d31,
  map: metalTexture,
  roughness: 0.9,
  metalness: 0.18
});
const panelMaterial = new THREE.MeshStandardMaterial({
  color: 0x66707b,
  map: metalTexture,
  roughness: 0.74,
  metalness: 0.28
});
const exteriorMetal = new THREE.MeshStandardMaterial({
  color: 0x3e4148,
  roughness: 0.88,
  metalness: 0.26
});
const ashMaterial = new THREE.MeshStandardMaterial({
  color: 0x3a2a21,
  map: ashTexture,
  roughness: 0.98,
  metalness: 0.02
});
const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xa8c0d1,
  transparent: true,
  opacity: 0.16,
  roughness: 0.08,
  metalness: 0,
  transmission: 0.45
});
const crackMaterial = new THREE.MeshBasicMaterial({
  map: glassTexture,
  transparent: true,
  opacity: 0.66
});
const emissivePanelMaterial = new THREE.MeshBasicMaterial({
  map: panelGlowTexture,
  transparent: true,
  opacity: 0.85
});
const sootMaterial = new THREE.MeshBasicMaterial({
  color: 0x0a0908,
  transparent: true,
  opacity: 0.42
});
const boltMaterial = new THREE.MeshStandardMaterial({
  color: 0x84817b,
  roughness: 0.64,
  metalness: 0.5
});
const onlineBenchMaterial = new THREE.MeshStandardMaterial({
  color: 0x6d8c78,
  roughness: 0.54,
  metalness: 0.24,
  emissive: 0x294132
});
const signalMaterial = new THREE.MeshBasicMaterial({
  color: 0xe3b07a,
  transparent: true,
  opacity: 0.78
});

const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3800, 28, 20), skyMaterial);
skyDome.position.y = 1020;
scene.add(skyDome);

const stormCurtains: THREE.Mesh[] = [];
for (let i = 0; i < 6; i += 1) {
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(900, 620), stormCurtainMaterial.clone());
  curtain.position.copy(toWorld({ x: 1180 + i * 210, y: 260 + (i % 2) * 120 }, 180 + i * 24));
  curtain.rotation.y = -0.76;
  scene.add(curtain);
  stormCurtains.push(curtain);
}

const deadMoon = new THREE.Mesh(
  new THREE.SphereGeometry(150, 18, 18),
  new THREE.MeshBasicMaterial({ color: 0xf2cfab, transparent: true, opacity: 0.92 })
);
deadMoon.position.set(-1020, 980, -1660);
scene.add(deadMoon);

const terrain = new THREE.Mesh(new THREE.PlaneGeometry(3600, 2800), ashMaterial);
terrain.rotation.x = -Math.PI / 2;
terrain.position.y = -4;
scene.add(terrain);

const crashTrench = new THREE.Mesh(
  new THREE.BoxGeometry(1380, 80, 250),
  new THREE.MeshStandardMaterial({ color: 0x1b1411, roughness: 1, metalness: 0.03 })
);
crashTrench.position.copy(toWorld({ x: 760, y: 650 }, -24));
crashTrench.rotation.y = -0.22;
scene.add(crashTrench);

const cliffMaterial = new THREE.MeshStandardMaterial({
  color: 0x211916,
  roughness: 1,
  metalness: 0.02
});

const westWall = new THREE.Mesh(new THREE.BoxGeometry(360, 580, 1280), cliffMaterial);
westWall.position.copy(toWorld({ x: 26, y: 650 }, 250));
scene.add(westWall);

const northWall = new THREE.Mesh(new THREE.BoxGeometry(2280, 680, 280), cliffMaterial);
northWall.position.copy(toWorld({ x: 1220, y: 94 }, 300));
scene.add(northWall);

const southWall = new THREE.Mesh(new THREE.BoxGeometry(1960, 500, 320), cliffMaterial);
southWall.position.copy(toWorld({ x: 1610, y: 1110 }, 220));
scene.add(southWall);

const distantNeedles = new THREE.Group();
scene.add(distantNeedles);
for (let i = 0; i < 5; i += 1) {
  const needle = new THREE.Mesh(
    new THREE.CylinderGeometry(18 + i * 4, 42 + i * 6, 520 + i * 120, 7),
    cliffMaterial
  );
  needle.position.copy(toWorld({ x: 960 + i * 220, y: 90 + (i % 2) * 110 }, 240 + i * 60));
  needle.rotation.z = 0.12 - i * 0.04;
  distantNeedles.add(needle);
}

const megastructureRing = new THREE.Mesh(
  new THREE.TorusGeometry(370, 30, 12, 48),
  new THREE.MeshStandardMaterial({ color: 0x2d211b, roughness: 0.92, metalness: 0.08 })
);
megastructureRing.position.copy(toWorld({ x: 1860, y: 210 }, 430));
megastructureRing.rotation.x = 0.82;
megastructureRing.rotation.z = 0.26;
scene.add(megastructureRing);

const relaySpire = new THREE.Mesh(
  new THREE.CylinderGeometry(46, 84, 920, 10),
  new THREE.MeshStandardMaterial({ color: 0x221915, roughness: 0.98, metalness: 0.06 })
);
relaySpire.position.copy(toWorld({ x: 2055, y: 406 }, 420));
scene.add(relaySpire);

const relayBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(14, 34, 620, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xe4b07d, transparent: true, opacity: 0.2 })
);
relayBeam.position.copy(toWorld({ x: 2050, y: 425 }, 310));
scene.add(relayBeam);

const relayGroup = new THREE.Group();
scene.add(relayGroup);

const relayBase = new THREE.Mesh(new THREE.CylinderGeometry(80, 96, 52, 10), exteriorMetal);
relayBase.position.copy(toWorld({ x: 2050, y: 425 }, 16));
relayGroup.add(relayBase);

const relayArch = new THREE.Mesh(new THREE.TorusGeometry(78, 10, 12, 28), panelMaterial);
relayArch.rotation.x = Math.PI / 2;
relayArch.position.copy(toWorld({ x: 2050, y: 425 }, 70));
relayGroup.add(relayArch);

const relayCoreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(20, 0), signalMaterial);
relayCoreMesh.position.copy(toWorld({ x: 2050, y: 425 }, 70));
relayGroup.add(relayCoreMesh);

const wreckField = new THREE.Group();
scene.add(wreckField);
for (let i = 0; i < 18; i += 1) {
  const chunk = new THREE.Mesh(
    new THREE.BoxGeometry(60 + Math.random() * 160, 16 + Math.random() * 26, 18 + Math.random() * 42),
    exteriorMetal
  );
  chunk.position.copy(toWorld({ x: 720 + Math.random() * 1120, y: 700 + Math.random() * 220 }, 10 + Math.random() * 40));
  chunk.rotation.set(Math.random() * 0.6, Math.random() * Math.PI, -0.4 + Math.random() * 0.8);
  wreckField.add(chunk);
}

const boulderField = new THREE.Group();
scene.add(boulderField);
for (let i = 0; i < 12; i += 1) {
  const boulder = new THREE.Mesh(
    new THREE.DodecahedronGeometry(18 + Math.random() * 34, 0),
    new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x4f382b : 0x2e221c,
      roughness: 1,
      metalness: 0.02
    })
  );
  boulder.position.copy(toWorld({ x: 900 + Math.random() * 980, y: 700 + Math.random() * 180 }, 10 + Math.random() * 24));
  boulder.scale.setScalar(1 + Math.random() * 1.6);
  boulderField.add(boulder);
}

const shipGroup = new THREE.Group();
scene.add(shipGroup);

const noseShell = new THREE.Mesh(new THREE.BoxGeometry(360, 110, 140), exteriorMetal);
noseShell.position.copy(toWorld({ x: 88, y: 632 }, 48));
noseShell.rotation.z = -0.22;
noseShell.rotation.y = 0.14;
shipGroup.add(noseShell);

const spineStrut = new THREE.Mesh(new THREE.BoxGeometry(22, 170, 30), exteriorMetal);
spineStrut.position.copy(toWorld({ x: 604, y: 650 }, 98));
spineStrut.rotation.z = -0.34;
shipGroup.add(spineStrut);

const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(300, 16, 88), exteriorMetal);
roofFrame.position.copy(toWorld({ x: 486, y: 690 }, 132));
roofFrame.rotation.z = 0.08;
shipGroup.add(roofFrame);

const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(410, 10, 198), darkMetal);
cockpitFloor.position.copy(toWorld({ x: 412, y: 590 }, 0));
shipGroup.add(cockpitFloor);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(22, 122, 210), cockpitMetal);
leftWall.position.copy(toWorld({ x: 214, y: 590 }, 54));
shipGroup.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.BoxGeometry(22, 122, 210), cockpitMetal);
rightWall.position.copy(toWorld({ x: 610, y: 590 }, 54));
shipGroup.add(rightWall);

const rearWall = new THREE.Mesh(new THREE.BoxGeometry(410, 118, 22), cockpitMetal);
rearWall.position.copy(toWorld({ x: 412, y: 494 }, 54));
shipGroup.add(rearWall);

const cockpitRibLeft = new THREE.Mesh(new THREE.BoxGeometry(16, 126, 18), cockpitMetal);
cockpitRibLeft.position.copy(toWorld({ x: 268, y: 644 }, 88));
cockpitRibLeft.rotation.z = 0.58;
shipGroup.add(cockpitRibLeft);

const cockpitRibRight = new THREE.Mesh(new THREE.BoxGeometry(16, 126, 18), cockpitMetal);
cockpitRibRight.position.copy(toWorld({ x: 546, y: 644 }, 88));
cockpitRibRight.rotation.z = -0.58;
shipGroup.add(cockpitRibRight);

const ceilingSpar = new THREE.Mesh(new THREE.BoxGeometry(248, 12, 18), cockpitMetal);
ceilingSpar.position.copy(toWorld({ x: 408, y: 668 }, 116));
shipGroup.add(ceilingSpar);

const canopyShell = new THREE.Mesh(new THREE.BoxGeometry(380, 12, 100), cockpitMetal);
canopyShell.position.copy(toWorld({ x: 410, y: 694 }, 88));
canopyShell.rotation.z = -0.08;
shipGroup.add(canopyShell);

const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(348, 6, 104), glassMaterial);
canopyGlass.position.copy(toWorld({ x: 410, y: 680 }, 76));
canopyGlass.rotation.z = -0.08;
shipGroup.add(canopyGlass);

const crackOverlay = new THREE.Mesh(new THREE.BoxGeometry(348, 1, 104), crackMaterial);
crackOverlay.position.copy(toWorld({ x: 410, y: 681 }, 77));
crackOverlay.rotation.z = -0.08;
shipGroup.add(crackOverlay);

const forwardFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(16, 128, 14), exteriorMetal);
forwardFrameLeft.position.copy(toWorld({ x: 282, y: 694 }, 68));
forwardFrameLeft.rotation.z = 0.82;
shipGroup.add(forwardFrameLeft);

const forwardFrameRight = new THREE.Mesh(new THREE.BoxGeometry(16, 128, 14), exteriorMetal);
forwardFrameRight.position.copy(toWorld({ x: 536, y: 694 }, 68));
forwardFrameRight.rotation.z = -0.82;
shipGroup.add(forwardFrameRight);

const leftConsole = new THREE.Mesh(new THREE.BoxGeometry(122, 40, 52), panelMaterial);
leftConsole.position.copy(toWorld({ x: 272, y: 548 }, 24));
leftConsole.rotation.y = 0.14;
shipGroup.add(leftConsole);

const rightConsole = new THREE.Mesh(new THREE.BoxGeometry(122, 36, 48), panelMaterial);
rightConsole.position.copy(toWorld({ x: 538, y: 548 }, 24));
rightConsole.rotation.y = -0.14;
shipGroup.add(rightConsole);

const centerDashboard = new THREE.Mesh(new THREE.BoxGeometry(128, 28, 36), panelMaterial);
centerDashboard.position.copy(toWorld({ x: 410, y: 540 }, 26));
shipGroup.add(centerDashboard);

const dashboardGlow = new THREE.Mesh(new THREE.BoxGeometry(84, 10, 20), emissivePanelMaterial);
dashboardGlow.position.copy(toWorld({ x: 410, y: 536 }, 40));
shipGroup.add(dashboardGlow);

const pilotSeat = new THREE.Mesh(new THREE.BoxGeometry(38, 44, 34), cockpitMetal);
pilotSeat.position.copy(toWorld({ x: 286, y: 593 }, 18));
shipGroup.add(pilotSeat);

const seatBack = new THREE.Mesh(new THREE.BoxGeometry(32, 68, 14), cockpitMetal);
seatBack.position.copy(toWorld({ x: 266, y: 593 }, 42));
shipGroup.add(seatBack);

const harness = new THREE.Mesh(new THREE.BoxGeometry(6, 54, 3), new THREE.MeshStandardMaterial({
  color: 0x8a5a4a,
  roughness: 0.9,
  metalness: 0.08
}));
harness.position.copy(toWorld({ x: 274, y: 587 }, 32));
harness.rotation.z = 0.26;
shipGroup.add(harness);

const hatchTunnel = new THREE.Mesh(new THREE.BoxGeometry(196, 82, 112), exteriorMetal);
hatchTunnel.position.copy(toWorld({ x: 648, y: 605 }, 28));
shipGroup.add(hatchTunnel);

const hatchDoor = new THREE.Mesh(new THREE.BoxGeometry(22, 82, 116), new THREE.MeshStandardMaterial({
  color: 0xc6a489,
  roughness: 0.5,
  metalness: 0.18,
  emissive: 0x2c1b13
}));
hatchDoor.position.copy(toWorld({ x: 692, y: 605 }, 26));
shipGroup.add(hatchDoor);

const fabricatorBench = new THREE.Mesh(new THREE.BoxGeometry(112, 46, 42), panelMaterial);
fabricatorBench.position.copy(toWorld({ x: 342, y: 528 }, 18));
shipGroup.add(fabricatorBench);

const fabricatorArm = new THREE.Mesh(new THREE.BoxGeometry(18, 86, 16), panelMaterial);
fabricatorArm.position.copy(toWorld({ x: 350, y: 530 }, 68));
shipGroup.add(fabricatorArm);

const cableBundle = new THREE.Group();
shipGroup.add(cableBundle);
for (let i = 0; i < 6; i += 1) {
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 108 + i * 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0x2a2421 + i * 0x050505,
      roughness: 0.95,
      metalness: 0.04
    })
  );
  cable.position.copy(toWorld({ x: 334 + i * 8, y: 566 + i * 3 }, 34 + i * 5));
  cable.rotation.z = 0.64 + i * 0.06;
  cable.rotation.x = 0.18;
  cableBundle.add(cable);
}

const hangingCable = new THREE.Mesh(
  new THREE.CylinderGeometry(2.8, 3.8, 228, 8),
  new THREE.MeshStandardMaterial({ color: 0x2e2824, roughness: 0.96, metalness: 0.05 })
);
hangingCable.position.copy(toWorld({ x: 598, y: 646 }, 136));
hangingCable.rotation.z = -0.12;
shipGroup.add(hangingCable);

const sparkGlow = new THREE.PointLight(0xf9c48a, 3.4, 160);
sparkGlow.position.copy(toWorld({ x: 346, y: 570 }, 30));
shipGroup.add(sparkGlow);

const breakerBox = new THREE.Mesh(new THREE.BoxGeometry(28, 46, 18), cockpitMetal);
breakerBox.position.copy(toWorld({ x: 512, y: 560 }, 28));
shipGroup.add(breakerBox);

const breakerLever = new THREE.Mesh(new THREE.BoxGeometry(6, 20, 4), new THREE.MeshStandardMaterial({
  color: 0xd3b17f,
  roughness: 0.42,
  metalness: 0.2
}));
breakerLever.position.copy(toWorld({ x: 512, y: 566 }, 30));
shipGroup.add(breakerLever);

const batteryHousing = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 24), cockpitMetal);
batteryHousing.position.copy(toWorld({ x: 564, y: 610 }, 20));
shipGroup.add(batteryHousing);

const batteryCoreGlow = new THREE.Mesh(
  new THREE.BoxGeometry(26, 12, 12),
  new THREE.MeshBasicMaterial({ color: 0xa7d6e2, transparent: true, opacity: 0.16 })
);
batteryCoreGlow.position.copy(toWorld({ x: 564, y: 610 }, 28));
shipGroup.add(batteryCoreGlow);

const coolantMist = new THREE.Mesh(
  new THREE.SphereGeometry(24, 14, 14),
  new THREE.MeshBasicMaterial({ color: 0xbbe9f4, transparent: true, opacity: 0.18 })
);
coolantMist.position.copy(toWorld({ x: 432, y: 620 }, 18));
shipGroup.add(coolantMist);

const sootScorch = new THREE.Mesh(new THREE.PlaneGeometry(110, 82), sootMaterial);
sootScorch.position.copy(toWorld({ x: 350, y: 572 }, 10));
sootScorch.rotation.x = -Math.PI / 2;
shipGroup.add(sootScorch);

const boltGroup = new THREE.Group();
shipGroup.add(boltGroup);
for (let i = 0; i < 14; i += 1) {
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5, 6), boltMaterial);
  bolt.position.copy(toWorld({ x: 238 + i * 28, y: 503 }, 48));
  bolt.rotation.x = Math.PI / 2;
  boltGroup.add(bolt);
}

const interactiveMarkers = new Map<string, { ring: THREE.Mesh; pillar: THREE.Mesh }>();
const markerGeometry = new THREE.RingGeometry(10, 17, 18);
markerGeometry.rotateX(-Math.PI / 2);

const registerInteractionMarker = (interaction: InteractionTarget): void => {
  const ring = new THREE.Mesh(
    markerGeometry,
    new THREE.MeshBasicMaterial({ color: 0xe4aa72, transparent: true, opacity: 0.3 })
  );
  ring.position.copy(toWorld(interaction.position, 1.8));
  ring.visible = false;
  scene.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 7, 96, 7),
    new THREE.MeshBasicMaterial({ color: 0xf5e6d1, transparent: true, opacity: 0.28 })
  );
  pillar.position.copy(toWorld(interaction.position, 48));
  pillar.visible = false;
  scene.add(pillar);

  interactiveMarkers.set(interaction.id, { ring, pillar });
};

const interactionMap = new Map<string, InteractionTarget>();
const bootstrapInteractionMarkers = (snapshot: WorldSnapshot): void => {
  if (interactiveMarkers.size > 0) {
    return;
  }
  for (const interaction of snapshot.world.interactions) {
    interactionMap.set(interaction.id, interaction);
    registerInteractionMarker(interaction);
  }
};

const machineGroup = new THREE.Group();
scene.add(machineGroup);

const machineCore = new THREE.Mesh(new THREE.BoxGeometry(58, 34, 62), new THREE.MeshStandardMaterial({
  color: 0x766e63,
  roughness: 0.78,
  metalness: 0.44
}));
machineCore.position.y = 32;
machineGroup.add(machineCore);

const machineEye = new THREE.Mesh(new THREE.SphereGeometry(8, 14, 14), new THREE.MeshBasicMaterial({ color: 0xd45d45 }));
machineEye.position.set(0, 34, 30);
machineGroup.add(machineEye);

for (const offsetX of [-16, 16]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(10, 42, 10), exteriorMetal);
  leg.position.set(offsetX, 8, -12);
  machineGroup.add(leg);
}
const clawArm = new THREE.Mesh(new THREE.BoxGeometry(12, 56, 12), exteriorMetal);
clawArm.position.set(-24, 24, 12);
clawArm.rotation.z = 0.48;
machineGroup.add(clawArm);

const particleCount = 1100;
const particlePositions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i += 1) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 3200;
  particlePositions[i * 3 + 1] = Math.random() * 320 + 10;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 2600;
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
const particleMaterial = new THREE.PointsMaterial({
  color: 0xc78556,
  size: 5,
  transparent: true,
  opacity: 0.28,
  depthWrite: false
});
const particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

const viewRig = new THREE.Group();
camera.add(viewRig);

const createHand = (): THREE.Group => {
  const hand = new THREE.Group();
  const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), new THREE.MeshStandardMaterial({
    color: 0x7b6456,
    roughness: 0.82,
    metalness: 0.05
  }));
  hand.add(wrist);
  const palmPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.18), new THREE.MeshStandardMaterial({
    color: 0x3a3a3e,
    roughness: 0.64,
    metalness: 0.42
  }));
  palmPlate.position.set(0, -0.02, 0.06);
  hand.add(palmPlate);
  return hand;
};

const leftHand = createHand();
leftHand.position.set(-0.22, -0.22, -0.42);
leftHand.rotation.set(0.18, 0.2, 0.12);
viewRig.add(leftHand);

const rightHand = createHand();
rightHand.position.set(0.28, -0.26, -0.46);
rightHand.rotation.set(0.24, -0.32, -0.06);
viewRig.add(rightHand);

const toolRig = new THREE.Group();
viewRig.add(toolRig);

const toolMeshes = new Map<ToolId, THREE.Group>();
const makeToolMesh = (toolId: ToolId): THREE.Group => {
  const group = new THREE.Group();
  if (toolId === "hands") {
    return group;
  }
  if (toolId === "arc_cutter") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.44), panelMaterial);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), boltMaterial);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(0.1, 0, -0.2);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), signalMaterial);
    coil.rotation.y = Math.PI / 2;
    coil.position.set(-0.02, 0.02, -0.08);
    group.add(body, nozzle, coil);
  } else if (toolId === "impact_driver") {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.1), panelMaterial);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.24), exteriorMetal);
    head.position.set(0.04, 0.1, -0.12);
    group.add(handle, head);
  } else if (toolId === "pulse_emitter") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.34), panelMaterial);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 20), signalMaterial);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0.08, 0, -0.14);
    group.add(body, ring);
  }
  return group;
};

for (const toolId of ["hands", "arc_cutter", "impact_driver", "pulse_emitter"] as ToolId[]) {
  const mesh = makeToolMesh(toolId);
  mesh.position.set(0.34, -0.28, -0.52);
  mesh.rotation.set(0.08, -0.22, -0.08);
  mesh.visible = false;
  toolRig.add(mesh);
  toolMeshes.set(toolId, mesh);
}

const movementState = { forward: 0, strafe: 0 };
let pointerLocked = false;
let hasWoken = false;
let pendingYaw = 0;
let pendingPitch = -0.06;
let lastPrompt = "";
let lastEventId = "";
let shakeUntil = 0;
let shakeStrength = 0;
let renderTime = 0;
let revealWeight = 0;

const toolOrder: ToolId[] = ["hands", "arc_cutter", "impact_driver", "pulse_emitter"];

const setMoveState = (): void => {
  client.sendIntent({
    type: "move",
    vector: { x: movementState.strafe, y: movementState.forward }
  });
};

const lockPointer = async (): Promise<void> => {
  await audio.init();
  hasWoken = true;
  if (document.pointerLockElement !== canvas) {
    try {
      await canvas.requestPointerLock();
    } catch {
      // Fall back to unlocked play if pointer lock is unavailable.
    }
  }
};

canvas.addEventListener("click", async () => {
  await lockPointer();
  client.sendIntent({ type: "use_tool" });
});

window.addEventListener("mousedown", async () => {
  await audio.init();
});

document.addEventListener("pointerlockchange", () => {
  pointerLocked = document.pointerLockElement === canvas;
});

document.addEventListener("mousemove", (event) => {
  if (!pointerLocked) {
    return;
  }
  pendingYaw += event.movementX * 0.0022;
  pendingPitch = THREE.MathUtils.clamp(pendingPitch - event.movementY * 0.0018, -0.65, 0.45);
  client.sendIntent({ type: "look", yaw: pendingYaw, pitch: pendingPitch });
});

window.addEventListener("keydown", (event) => {
  hasWoken = true;
  if (event.repeat) {
    return;
  }
  if (event.code === "KeyW") movementState.forward = 1;
  if (event.code === "KeyS") movementState.forward = -1;
  if (event.code === "KeyA") movementState.strafe = -1;
  if (event.code === "KeyD") movementState.strafe = 1;
  if (event.code === "KeyE") client.sendIntent({ type: "interact" });
  if (event.code === "KeyQ") client.sendIntent({ type: "save_game" });
  if (event.code === "KeyL") client.sendIntent({ type: "load_game" });
  if (event.code === "Digit1") client.sendIntent({ type: "equip_tool", toolId: toolOrder[0] });
  if (event.code === "Digit2") client.sendIntent({ type: "equip_tool", toolId: toolOrder[1] });
  if (event.code === "Digit3") client.sendIntent({ type: "equip_tool", toolId: toolOrder[2] });
  if (event.code === "Digit4") client.sendIntent({ type: "equip_tool", toolId: toolOrder[3] });
  setMoveState();
});

window.addEventListener("keyup", (event) => {
  if (event.code === "KeyW" && movementState.forward > 0) movementState.forward = 0;
  if (event.code === "KeyS" && movementState.forward < 0) movementState.forward = 0;
  if (event.code === "KeyA" && movementState.strafe < 0) movementState.strafe = 0;
  if (event.code === "KeyD" && movementState.strafe > 0) movementState.strafe = 0;
  setMoveState();
});

const onResize = (): void => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
};
window.addEventListener("resize", onResize);

const buildHud = (snapshot: WorldSnapshot): string => {
  const { world } = snapshot;
  const eventLabel = snapshot.events.at(-1)?.label ?? lastPrompt;
  const tool = world.player.tools.find((entry) => entry.id === world.player.equippedTool);
  const progress = snapshot.activeInteraction ? Math.round(snapshot.activeInteraction.progress * 100) : 0;
  lastPrompt = eventLabel;
  return `
    <div class="panel top-left">
      <div class="eyebrow">Pilgrim Wreck</div>
      <h1>${world.objectiveLabel}</h1>
      <p>${world.guidance.body}</p>
    </div>
    <div class="panel top-right">
      <div class="status-row"><span>Health</span><strong>${Math.round(world.player.health)}</strong></div>
      <div class="status-row"><span>Suit Power</span><strong>${Math.round(world.player.suitPower)}</strong></div>
      <div class="status-row"><span>Exposure</span><strong>${Math.round(world.player.exposure)}</strong></div>
      <div class="status-row"><span>Tool</span><strong>${tool?.label ?? "Hands"}</strong></div>
      <div class="status-row"><span>Shelter</span><strong>${world.player.sheltered}</strong></div>
    </div>
    <div class="center-reticle">
      <div class="crosshair"></div>
      <div class="interaction-text">${snapshot.activeInteraction?.prompt ?? snapshot.interactionHint?.prompt ?? ""}</div>
      <div class="interaction-detail">${snapshot.activeInteraction?.detail ?? snapshot.interactionHint?.detail ?? ""}</div>
      ${snapshot.activeInteraction ? `
        <div class="interaction-progress">
          <span style="width:${progress}%"></span>
        </div>
      ` : ""}
    </div>
    <div class="panel bottom-left">
      <div class="eyebrow">${world.guidance.source.toUpperCase()}</div>
      <h2>${world.guidance.title}</h2>
      <p>${world.ambientSubtitle}</p>
    </div>
    <div class="panel bottom-right">
      <div class="eyebrow">Ship Status</div>
      ${world.subsystems
        .map(
          (subsystem) =>
            `<div class="status-row"><span>${subsystem.name}</span><strong class="${subsystem.status}">${subsystem.status}</strong></div>`
        )
        .join("")}
      <div class="key-help">WASD move · Mouse look · Click tool · E interact · Q save · L load · 1-4 tools</div>
      <div class="event-line">${eventLabel}</div>
    </div>
    <div class="wake-overlay ${hasWoken ? "hidden" : ""}">
      <div class="wake-card">
        <div class="eyebrow">Crash Wake</div>
        <h2>Click to wake inside the wreck.</h2>
        <p>No music. Just wind, stress, static, and whatever is still alive out there.</p>
      </div>
    </div>
  `;
};

const updateViewRig = (snapshot: WorldSnapshot): void => {
  const { world } = snapshot;
  if (!pointerLocked) {
    leftHand.visible = false;
    rightHand.visible = false;
    for (const mesh of toolMeshes.values()) {
      mesh.visible = false;
    }
    return;
  }

  leftHand.visible = true;
  rightHand.visible = true;
  const walkBob = Math.hypot(movementState.forward, movementState.strafe) > 0 ? Math.sin(renderTime * 10) * 0.018 : 0;
  leftHand.position.set(-0.22, -0.22 + walkBob * 0.5, -0.42);
  rightHand.position.set(0.28, -0.26 - walkBob * 0.6, -0.46);
  leftHand.rotation.x = 0.18 + walkBob * 0.6;
  rightHand.rotation.x = 0.24 - walkBob * 0.5;

  for (const [toolId, mesh] of toolMeshes) {
    mesh.visible = toolId === world.player.equippedTool && toolId !== "hands";
    if (mesh.visible) {
      const useKick =
        snapshot.activeInteraction || (performance.now() < shakeUntil && shakeStrength > 1.5) ? 0.035 : 0;
      mesh.position.set(0.34, -0.28 + walkBob * 0.8, -0.52 + useKick);
      mesh.rotation.set(0.08 + walkBob * 0.3, -0.22, -0.08 + walkBob * 0.25);
    }
  }
}

const updateWorldVisuals = (snapshot: WorldSnapshot): void => {
  bootstrapInteractionMarkers(snapshot);
  const { world } = snapshot;
  renderTime += 0.016;
  skyMaterial.uniforms.time.value = renderTime;
  for (const curtain of stormCurtains) {
    (curtain.material as THREE.ShaderMaterial).uniforms.time.value = renderTime;
  }

  const newestEvent = snapshot.events.at(-1);
  if (newestEvent && newestEvent.id !== lastEventId) {
    lastEventId = newestEvent.id;
    if (newestEvent.cue === "cut" || newestEvent.cue === "breaker" || newestEvent.cue === "battery") {
      shakeUntil = performance.now() + 240;
      shakeStrength = newestEvent.cue === "breaker" ? 1.8 : 1.2;
    }
    if (newestEvent.cue === "hatch") {
      shakeUntil = performance.now() + 540;
      shakeStrength = 2.9;
    }
  }

  const stormPulse = 0.5 + Math.sin(renderTime * 0.8) * 0.5;
  const emergencyPulse = 0.5 + Math.sin(renderTime * 6.4) * 0.5;
  const previewMode = !hasWoken && world.phase === "crash_wake";

  scene.background = new THREE.Color(previewMode ? 0x251919 : world.player.sheltered === "cockpit" ? 0x1c1314 : 0x241712);
  scene.fog = new THREE.FogExp2(
    previewMode ? 0x241919 : world.player.sheltered === "cockpit" ? 0x1e1617 : 0x37231a,
    previewMode ? 0.0068 : world.player.sheltered === "cockpit" ? 0.0085 : 0.014 + world.hazard.ashIntensity * 0.01
  );
  renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, previewMode ? 2.45 : 2.1, 0.08);

  const eyeHeight = world.player.sheltered === "cockpit" ? 27 : 30;
  const eye = toWorld(world.player.position, eyeHeight);
  const shakeActive = performance.now() < shakeUntil;
  const scriptedReveal = world.phase === "first_exit" && !world.flags.firstExteriorStep ? 1 : 0;
  revealWeight = THREE.MathUtils.lerp(revealWeight, scriptedReveal, 0.08);
  const revealYaw = -0.02;
  const revealPitch = -0.02;
  const targetYaw = THREE.MathUtils.lerp(world.player.yaw, revealYaw, revealWeight);
  const targetPitch = THREE.MathUtils.lerp(world.player.pitch, revealPitch, revealWeight);
  const shakenEye = eye.clone().add(
    shakeActive
      ? new THREE.Vector3(
          Math.sin(renderTime * 54) * shakeStrength,
          Math.cos(renderTime * 71) * shakeStrength * 0.5,
          Math.sin(renderTime * 63) * shakeStrength * 0.35
        )
      : new THREE.Vector3()
  );
  if (previewMode) {
    const previewEye = toWorld({ x: 462, y: 638 }, 50).add(
      new THREE.Vector3(Math.sin(renderTime * 0.55) * 3, Math.sin(renderTime * 0.8) * 1.4, 0)
    );
    const previewTarget = toWorld({ x: 346, y: 570 }, 32);
    camera.position.copy(previewEye);
    camera.lookAt(previewTarget);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 60, 0.08);
    camera.updateProjectionMatrix();
  } else {
    camera.position.copy(shakenEye);
    camera.rotation.y = -targetYaw - Math.PI / 2;
    camera.rotation.x = targetPitch;
    camera.fov = THREE.MathUtils.lerp(camera.fov, revealWeight > 0.15 ? 90 : 74, 0.08);
    camera.updateProjectionMatrix();
    pendingYaw = world.player.yaw;
    pendingPitch = world.player.pitch;
  }

  const lightAnchor = previewMode ? camera.position : shakenEye;
  headLamp.position.copy(lightAnchor);
  headFill.position.copy(lightAnchor);
  previewFlood.position.copy(toWorld({ x: 420, y: 606 }, 72));
  headFill.target.position.copy(
    previewMode
      ? toWorld({ x: 346, y: 570 }, 30)
      : shakenEye.clone().add(new THREE.Vector3(Math.cos(targetYaw) * 36, -6, Math.sin(targetYaw) * 36))
  );
  headFill.target.updateMatrixWorld();

  cabinRed.position.copy(toWorld({ x: 434, y: 612 }, 46));
  cabinWhite.position.copy(toWorld({ x: 522, y: 556 }, 42));
  cabinRed.intensity = world.ship.emergencyPowerOnline ? 0.55 : 3.2 + emergencyPulse * 3.2;
  cabinWhite.intensity = world.ship.lifeSupportStable ? 8.4 : (previewMode ? 3.8 : 2.1) + emergencyPulse * 1.1;
  headLamp.intensity = previewMode ? 0 : world.player.sheltered === "cockpit" ? 6 : 3.8;
  headFill.intensity = previewMode ? 0.8 : world.player.sheltered === "cockpit" ? 2.8 : 1.45;
  previewFlood.intensity = previewMode ? 7.2 : 0;
  relayBeacon.position.copy(toWorld({ x: 2050, y: 425 }, 88));
  relayBeacon.intensity = world.flags.relayCoreRecovered ? 0.15 : 2 + stormPulse * 0.4;
  (relayBeam.material as THREE.MeshBasicMaterial).opacity = world.flags.relayCoreRecovered ? 0.08 : 0.12 + stormPulse * 0.12;
  relayBeam.visible = !world.flags.relayCoreRecovered || world.phase === "return_repair";
  relayCoreMesh.visible = !world.flags.relayCoreRecovered;

  if (snapshot.activeInteraction?.id === "cockpit-hatch") {
    hatchDoor.position.copy(toWorld({ x: 692 + snapshot.activeInteraction.progress * 112, y: 605 }, 26));
  } else if (world.ship.hatchOpen) {
    hatchDoor.position.copy(toWorld({ x: 816, y: 605 }, 26));
  } else {
    hatchDoor.position.copy(toWorld({ x: 692, y: 605 }, 26));
  }
  hatchDoor.visible = !world.ship.hatchOpen || world.phase === "first_exit";

  sparkGlow.visible = !world.flags.cutPowerCable;
  sparkGlow.intensity = !world.flags.cutPowerCable
    ? snapshot.activeInteraction?.id === "cable-burn"
      ? 5.4 * (1 - snapshot.activeInteraction.progress)
      : 5 + Math.sin(renderTime * 28) * 1.2
    : 0;
  coolantMist.visible = !world.flags.sealedCoolant;
  (coolantMist.material as THREE.MeshBasicMaterial).opacity = !world.flags.sealedCoolant
    ? snapshot.activeInteraction?.id === "coolant-manifold"
      ? 0.18 * (1 - snapshot.activeInteraction.progress)
      : 0.18 + Math.sin(renderTime * 4) * 0.03
    : 0;
  breakerLever.rotation.z = world.flags.breakerReset
    ? -0.95
    : snapshot.activeInteraction?.id === "aux-breaker"
      ? -0.95 * snapshot.activeInteraction.progress
      : 0;
  (batteryCoreGlow.material as THREE.MeshBasicMaterial).opacity = world.flags.batteryRestarted
    ? 0.82
    : snapshot.activeInteraction?.id === "battery-cradle"
      ? 0.18 + snapshot.activeInteraction.progress * 0.64
      : 0.15;

  fabricatorBench.material = world.ship.fabricatorOnline ? onlineBenchMaterial : panelMaterial;

  deadMoon.position.x = -1020 + Math.sin(renderTime * 0.04) * 26;
  stormKey.position.set(-180 + Math.sin(renderTime * 0.16) * 120, 320, -120 + Math.cos(renderTime * 0.12) * 80);
  stormKey.intensity = 2.8 + stormPulse * 1.35;
  skyDome.rotation.y += 0.00022;
  megastructureRing.rotation.z += 0.0007;
  for (let i = 0; i < stormCurtains.length; i += 1) {
    const curtain = stormCurtains[i];
    curtain.position.x += 1 + i * 0.06;
    if (curtain.position.x > 1350) {
      curtain.position.x = -1450;
    }
  }

  for (const interaction of world.interactions) {
    const marker = interactiveMarkers.get(interaction.id);
    if (!marker) {
      continue;
    }
    const { ring, pillar } = marker;
    const completedFlag = world.flags[interaction.resultFlag as keyof typeof world.flags];
    const active =
      interaction.activePhases.includes(world.phase) &&
      (!(interaction.autoDisable) || !completedFlag) &&
      !(interaction.id === "cockpit-hatch" && !world.flags.batteryRestarted) &&
      !(interaction.id === "fabricator-bench" && !world.player.carriedPartId);
    ring.visible = active;
    pillar.visible = active;
    const highlighted = snapshot.interactionHint?.id === interaction.id || snapshot.activeInteraction?.id === interaction.id;
    (ring.material as THREE.MeshBasicMaterial).opacity = highlighted ? 0.92 : 0.18;
    ring.scale.setScalar(highlighted ? 1.85 : 1.05);
    (pillar.material as THREE.MeshBasicMaterial).opacity = highlighted ? 0.48 : 0.12;
    pillar.scale.y = highlighted ? 1.5 : 1;
  }

  const encounter = world.encounters[0] as EncounterState | undefined;
  if (encounter) {
    machineGroup.visible = encounter.state !== "disabled" && (encounter.active || world.discovery.relaySiteFound || world.flags.machineAwakened);
    machineGroup.position.copy(toWorld(encounter.position, 0));
    machineGroup.rotation.y = -encounter.facing + Math.PI / 2;
    (machineEye.material as THREE.MeshBasicMaterial).color.set(
      encounter.state === "stunned" ? 0xa7c9dd : encounter.state === "disabled" ? 0x302725 : 0xd65a47
    );
    machineCore.rotation.z = Math.sin(renderTime * 4.5) * 0.02;
  }

  const dust = particleGeometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < particleCount; i += 1) {
    const x = dust.getX(i) + 0.7 + world.hazard.wind * 0.95;
    const z = dust.getZ(i) + 0.18;
    dust.setXYZ(
      i,
      x > 1800 ? -1800 : x,
      dust.getY(i) + Math.sin(renderTime * 0.8 + i) * 0.03,
      z > 1600 ? -1600 : z
    );
  }
  dust.needsUpdate = true;

  updateViewRig(snapshot);

  const safePrompt = snapshot.interactionHint?.prompt ?? "";
  hud.innerHTML = buildHud(snapshot);
  if (!pointerLocked && safePrompt) {
    lastPrompt = safePrompt;
  }
};

const loop = async (): Promise<void> => {
  requestAnimationFrame(() => {
    void loop();
  });

  const snapshot = client.snapshot;
  if (!snapshot) {
    hud.innerHTML = `
      <div class="wake-overlay">
        <div class="wake-card">
          <div class="eyebrow">Connecting</div>
          <h2>Trying to wake the wreck.</h2>
          <p>The basin is still dark. Stand by.</p>
        </div>
      </div>
    `;
    renderer.render(scene, camera);
    return;
  }

  updateWorldVisuals(snapshot);
  await audio.update(snapshot.audio);
  renderer.render(scene, camera);
};

void loop();
