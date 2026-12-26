import * as THREE from 'three';

/**
 * Exact dimensions derived from scripts/prep-feather-textures.mjs (554 x 635).
 */
export const FEATHER_ASPECT = 554 / 635;
export const FEATHER_HEIGHT = 2.6;
export const FEATHER_WIDTH = FEATHER_HEIGHT * FEATHER_ASPECT;

const SEG_U = 48;
const SEG_V = 96;

function vanePoint(u: number, v: number): THREE.Vector3 {
  const x0 = (u - 0.5) * FEATHER_WIDTH;
  const y0 = (v - 0.5) * FEATHER_HEIGHT;

  // Signed perpendicular distance from the feather's true diagonal quill axis
  const dx = u - 0.06;
  const dy = v - 0.06;
  const alen = Math.hypot(0.65, 0.72);
  const ax = 0.65 / alen;
  const ay = 0.72 / alen;
  const perp = dx * -ay + dy * ax;

  const sCurve = 0.14 * Math.sin(v * Math.PI * 1.65 - 0.35) - 0.06 * Math.cos(v * Math.PI);
  const camber = -0.34 * perp * perp * (0.45 + 0.55 * Math.sin(Math.min(1, Math.max(0, v)) * Math.PI));
  const curl = -0.22 * Math.pow(Math.max(0, v - 0.72) / 0.28, 2.1);

  const z = sCurve + camber + curl;

  const twistRad = THREE.MathUtils.degToRad(10) * (v - 0.5);
  const cosT = Math.cos(twistRad);
  const sinT = Math.sin(twistRad);
  const rx = x0 * cosT + z * sinT;
  const rz = -x0 * sinT + z * cosT;

  return new THREE.Vector3(rx, y0, rz);
}

function quillUv(t: number): [number, number] {
  const inv = 1 - t;
  const u = inv * inv * 0.062 + 2 * inv * t * 0.245 + t * t * 0.435;
  const v = inv * inv * 0.064 + 2 * inv * t * 0.270 + t * t * 0.460;
  return [u, v];
}

export function createVaneMaterial(
  albedoTex: THREE.Texture,
  bumpTex: THREE.Texture,
  initialOpacity = 0.96
): THREE.MeshPhysicalMaterial {
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 4;
  albedoTex.needsUpdate = true;

  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.needsUpdate = true;

  return new THREE.MeshPhysicalMaterial({
    map: albedoTex,
    bumpMap: bumpTex,
    bumpScale: 0.022,
    transparent: true,
    opacity: initialOpacity,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    roughness: 0.56,
    metalness: 0.06,
    iridescence: 0.42,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [180, 480],
    clearcoat: 0.06,
    depthWrite: true,
  });
}

export function createRachisMaterial(initialOpacity = 0.96): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4A3824'),
    roughness: 0.35,
    metalness: 0.25,
    transparent: true,
    opacity: initialOpacity,
  });
}

/**
 * Clean Three.js procedural fallback matching scripts/build-feather-glb.py verbatim
 * (48x96 curved 3D vane + tapered diagonal 3D rachis).
 */
export function createFallbackFeatherMesh(
  albedoTex: THREE.Texture,
  bumpTex: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'FeatherFallbackGroup';

  // Curved 3D Vane
  const vaneGeo = new THREE.PlaneGeometry(FEATHER_WIDTH, FEATHER_HEIGHT, SEG_U, SEG_V);
  const pos = vaneGeo.attributes.position as THREE.BufferAttribute;
  const uv = vaneGeo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const p = vanePoint(uv.getX(i), uv.getY(i));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  vaneGeo.computeVertexNormals();

  const vaneMat = createVaneMaterial(albedoTex, bumpTex);
  const vaneMesh = new THREE.Mesh(vaneGeo, vaneMat);
  vaneMesh.name = 'GEO-feather_vane';
  group.add(vaneMesh);

  // Tapered 3D Rachis along the actual diagonal spine
  const spinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const [u, v] = quillUv(t);
    const p = vanePoint(u, v);
    p.z += -0.020 * (1 - t) - 0.026 * t;
    spinePts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(spinePts);
  const tubeGeo = new THREE.TubeGeometry(curve, 40, 1, 10, false);
  const tPos = tubeGeo.attributes.position as THREE.BufferAttribute;
  const tUv = tubeGeo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < tPos.count; i++) {
    const t = Math.min(1, Math.max(0, tUv.getX(i)));
    const center = curve.getPointAt(t);
    const radius = 0.014 * Math.pow(1 - t, 1.35) + 0.002;
    const dx = tPos.getX(i) - center.x;
    const dy = tPos.getY(i) - center.y;
    const dz = tPos.getZ(i) - center.z;
    tPos.setXYZ(i, center.x + dx * radius, center.y + dy * radius, center.z + dz * radius);
  }
  tPos.needsUpdate = true;
  tubeGeo.computeVertexNormals();

  const rachisMat = createRachisMaterial();
  const rachisMesh = new THREE.Mesh(tubeGeo, rachisMat);
  rachisMesh.name = 'GEO-feather_rachis';
  group.add(rachisMesh);

  return group;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        for (const value of Object.values(mat)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
