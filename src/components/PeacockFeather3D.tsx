import { useEffect, useRef, useState } from 'preact/hooks';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createFallbackFeatherMesh,
  createRachisMaterial,
  createVaneMaterial,
  disposeObjectTree,
} from '../lib/createFeatherMesh';
import { stripBase, withBase } from '../lib/url';

gsap.registerPlugin(ScrollTrigger);

export interface FeatherKeyframe {
  /** Scroll progress 0.00 -> 1.00 */
  p: number;
  /** Normalized frustum X (-0.5..0.5) */
  nx: number;
  /** Normalized frustum Y (-0.5..0.5) */
  ny: number;
  /** World depth Z */
  z: number;
  /** Euler rotation in radians [rx, ry, rz] */
  rot: [number, number, number];
  scale: number;
  opacity: number;
}

/**
 * Pure-Meend choreographed 3D scroll path across `/`:
 *   0.00 Hero (Khadi Paper)
 *   0.26 Listening Ledger intro / transition
 *   0.56 Listening Ledger (Ebony dark band — quiet margin tuck)
 *   0.80 The Producers (Khadi Paper)
 *   1.00 Booking Close (sam)
 */
const FEATHER_KEYFRAMES: FeatherKeyframe[] = [
  { p: 0.0, nx: 0.27, ny: 0.02, z: 0.3, rot: [0.12, -0.35, -0.18], scale: 1.04, opacity: 0.98 },
  { p: 0.26, nx: -0.33, ny: 0.04, z: 0.0, rot: [0.22, 0.55, 0.24], scale: 0.68, opacity: 0.44 },
  { p: 0.56, nx: 0.36, ny: 0.04, z: -0.6, rot: [-0.15, -0.72, -0.28], scale: 0.58, opacity: 0.26 },
  { p: 0.8, nx: 0.35, ny: 0.16, z: 0.1, rot: [0.1, 0.3, 0.14], scale: 0.64, opacity: 0.48 },
  { p: 1.0, nx: 0.32, ny: -0.02, z: 0.2, rot: [0.04, -0.18, -0.06], scale: 0.74, opacity: 0.55 },
];

const CAMERA_FOV = 34;
const CAMERA_Z = 6.5;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleKeyframes(progress: number): Omit<FeatherKeyframe, 'p'> {
  const c = Math.max(0, Math.min(1, progress));
  let a = FEATHER_KEYFRAMES[0];
  let b = FEATHER_KEYFRAMES[FEATHER_KEYFRAMES.length - 1];
  for (let i = 0; i < FEATHER_KEYFRAMES.length - 1; i++) {
    if (c >= FEATHER_KEYFRAMES[i].p && c <= FEATHER_KEYFRAMES[i + 1].p) {
      a = FEATHER_KEYFRAMES[i];
      b = FEATHER_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(1e-5, b.p - a.p);
  const t = Math.max(0, Math.min(1, (c - a.p) / span));
  return {
    nx: lerp(a.nx, b.nx, t),
    ny: lerp(a.ny, b.ny, t),
    z: lerp(a.z, b.z, t),
    rot: [
      lerp(a.rot[0], b.rot[0], t),
      lerp(a.rot[1], b.rot[1], t),
      lerp(a.rot[2], b.rot[2], t),
    ],
    scale: lerp(a.scale, b.scale, t),
    opacity: lerp(a.opacity, b.opacity, t),
  };
}

interface DebugState {
  p: number;
  nx: number;
  ny: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  opacity: number;
}

export default function PeacockFeather3D() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [debugMode, setDebugMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dbg, setDbg] = useState<DebugState>({
    p: 0,
    nx: 0.27,
    ny: 0.02,
    z: 0.3,
    rx: 0.12,
    ry: -0.35,
    rz: -0.18,
    scale: 1.05,
    opacity: 0.96,
  });
  const overrideRef = useRef<Partial<DebugState> | null>(null);

  useEffect(() => {
    const isHome = stripBase(window.location.pathname) === '/';
    if (!isHome) return;

    const params = new URLSearchParams(window.location.search);
    const hasDebug = params.get('debugFeather') === '1';
    setDebugMode(hasDebug);

    const stage = stageRef.current;
    if (!stage) return;

    // Guarantee zero duplicate canvases inside stage
    stage.innerHTML = '';

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV * 0.5)) * CAMERA_Z;
    let visibleWidth = visibleHeight * (width / Math.max(1, height));

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, width / Math.max(1, height), 0.1, 100);
    camera.position.set(0, 0, CAMERA_Z);

    // Studio 3-point lighting calibrated for rich pigment depth on Khadi Paper & Ebony
    const hemi = new THREE.HemisphereLight('#F2EDE3', '#241F1A', 0.52);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF6E5', 1.55);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#3FA7AE', 1.25);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight('#DBA94E', 0.65, 18);
    fillLight.position.set(3.2, -2.8, 3.5);
    scene.add(fillLight);

    // Pivot container that moves/rotates along the CatmullRomCurve3
    const pivot = new THREE.Group();
    scene.add(pivot);

    const opacityTargets: Array<THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial> = [];
    let disposed = false;
    let modelLoaded = false;

    const texLoader = new THREE.TextureLoader();
    const albedoTex = texLoader.load(withBase('/media/3d/feather-albedo.png'));
    const bumpTex = texLoader.load(withBase('/media/3d/feather-bump.png'));
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    bumpTex.colorSpace = THREE.NoColorSpace;

    function registerMeshMaterials(root: THREE.Object3D, isFallback: boolean) {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const name = mesh.name.toLowerCase();
        if (name.includes('rachis')) {
          const mat = createRachisMaterial(0.96);
          if (!isFallback) mesh.material = mat;
          opacityTargets.push(mesh.material as THREE.MeshStandardMaterial);
        } else {
          // glTF exported meshes use top-left UV origin (flipY = false)
          if (!isFallback) {
            albedoTex.flipY = false;
            bumpTex.flipY = false;
          }
          const mat = createVaneMaterial(albedoTex, bumpTex, 0.96);
          mesh.material = mat;
          opacityTargets.push(mat);
        }
      });
    }

    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      withBase('/media/3d/peacock-feather.glb'),
      (gltf) => {
        if (disposed) {
          disposeObjectTree(gltf.scene);
          return;
        }
        // Subtle base tilt so the feather reads gracefully upright around its quill
        gltf.scene.rotation.z = THREE.MathUtils.degToRad(14);
        registerMeshMaterials(gltf.scene, false);
        pivot.add(gltf.scene);
        modelLoaded = true;
      },
      undefined,
      () => {
        if (disposed) return;
        albedoTex.flipY = true;
        bumpTex.flipY = true;
        const fallback = createFallbackFeatherMesh(albedoTex, bumpTex);
        fallback.rotation.z = THREE.MathUtils.degToRad(14);
        fallback.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh && m.material) {
            opacityTargets.push(m.material as THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial);
          }
        });
        pivot.add(fallback);
        modelLoaded = true;
      }
    );

    // Precompute smooth normalized CatmullRomCurve3 path
    const normCurve = new THREE.CatmullRomCurve3(
      FEATHER_KEYFRAMES.map((kf) => new THREE.Vector3(kf.nx, kf.ny, kf.z)),
      false,
      'centripetal',
      0.5
    );

    // Scroll-scrubbed progress proxy driven by a single GSAP ScrollTrigger
    const proxy = { progress: 0 };
    const st = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: motionQuery.matches ? 0 : 1.35,
      onUpdate: (self) => {
        if (motionQuery.matches) {
          proxy.progress = self.progress;
        }
      },
      animation: gsap.to(proxy, {
        progress: 1,
        ease: 'none',
      }),
    });

    const tmpPt = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

    let rafId = 0;
    const startTime = performance.now();
    let lastDbgUpdate = 0;

    function updateFrustum() {
      width = window.innerWidth;
      height = Math.max(1, window.innerHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV * 0.5)) * CAMERA_Z;
      visibleWidth = visibleHeight * (width / height);
    }

    const ro = new ResizeObserver(() => {
      updateFrustum();
      ScrollTrigger.refresh();
    });
    ro.observe(document.documentElement);
    window.addEventListener('resize', updateFrustum, { passive: true });

    function tick(now: number) {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const tSec = (now - startTime) * 0.001;
      const isMobile = mobileQuery.matches;
      const reduced = motionQuery.matches;
      const p = Math.max(0, Math.min(1, proxy.progress));

      const sampled = sampleKeyframes(p);
      normCurve.getPointAt(p, tmpPt);

      const ov = overrideRef.current;
      let nx = ov?.nx ?? tmpPt.x;
      let ny = ov?.ny ?? tmpPt.y;
      let z = ov?.z ?? tmpPt.z;
      let rx = ov?.rx ?? sampled.rot[0];
      let ry = ov?.ry ?? sampled.rot[1];
      let rz = ov?.rz ?? sampled.rot[2];
      let scale = ov?.scale ?? sampled.scale;
      let opacity = ov?.opacity ?? sampled.opacity;

      // Mobile / reduced motion framing: calm open-margin presence, soft opacity behind copy
      if (isMobile) {
        nx = 0.24;
        ny = 0.18 + Math.sin(p * Math.PI) * -0.14;
        scale *= 0.46;
        opacity = Math.min(opacity, 0.28);
      } else if (reduced) {
        nx *= 0.85;
        opacity = Math.min(opacity, 0.42);
      }

      // Whisper-subtle ambient micro-sway so the feather breathes naturally when paused
      if (!reduced && !ov) {
        rz += Math.sin(tSec * 0.9) * 0.035;
        ry += Math.cos(tSec * 0.65) * 0.045;
      }

      // Keep feather inside safe visible frustum bounds
      const maxX = 0.44;
      const maxY = 0.36;
      const clampedNx = Math.max(-maxX, Math.min(maxX, nx));
      const clampedNy = Math.max(-maxY, Math.min(maxY, ny));

      pivot.position.set(clampedNx * visibleWidth, clampedNy * visibleHeight, z);
      tmpEuler.set(rx, ry, rz, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler);
      pivot.quaternion.copy(tmpQuat);
      pivot.scale.setScalar(scale);

      for (const mat of opacityTargets) {
        mat.opacity = opacity;
      }

      if (modelLoaded) {
        renderer.render(scene, camera);
      }

      if (hasDebug && now - lastDbgUpdate > 100 && !ov) {
        lastDbgUpdate = now;
        setDbg({
          p: Number(p.toFixed(2)),
          nx: Number(clampedNx.toFixed(2)),
          ny: Number(clampedNy.toFixed(2)),
          z: Number(z.toFixed(2)),
          rx: Number(rx.toFixed(2)),
          ry: Number(ry.toFixed(2)),
          rz: Number(rz.toFixed(2)),
          scale: Number(scale.toFixed(2)),
          opacity: Number(opacity.toFixed(2)),
        });
      }
    }

    rafId = requestAnimationFrame(tick);

    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      document.removeEventListener('astro:before-swap', cleanup);
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', updateFrustum);
      st.kill();
      disposeObjectTree(scene);
      albedoTex.dispose();
      bumpTex.dispose();
      renderer.dispose();
      if (stage.contains(renderer.domElement)) {
        stage.removeChild(renderer.domElement);
      }
    };

    document.addEventListener('astro:before-swap', cleanup, { once: true });
    return cleanup;
  }, []);

  function updateField(key: keyof DebugState, val: number) {
    const next = { ...dbg, [key]: val };
    setDbg(next);
    overrideRef.current = next;
  }

  function copyJson() {
    const json = JSON.stringify({
      p: dbg.p,
      nx: dbg.nx,
      ny: dbg.ny,
      z: dbg.z,
      rot: [dbg.rx, dbg.ry, dbg.rz],
      scale: dbg.scale,
      opacity: dbg.opacity,
    });
    navigator.clipboard?.writeText(json).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <>
      <div
        id="meend-feather-stage"
        ref={stageRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          overflow: 'hidden',
        }}
      />

      {debugMode && (
        <aside
          className="mono"
          style={{
            position: 'fixed',
            top: '5rem',
            left: '1rem',
            zIndex: 99,
            background: '#161412',
            color: '#F0EAE0',
            border: '1px solid rgba(240,234,224,0.2)',
            borderRadius: '2px',
            padding: '0.75rem',
            width: '230px',
            fontSize: '11px',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#DBA94E' }}>
            <span>FEATHER DEBUG</span>
            <span>p={dbg.p.toFixed(2)}</span>
          </div>
          {([
            ['nx', -0.44, 0.44, 0.01],
            ['ny', -0.36, 0.36, 0.01],
            ['z', -1.5, 1.5, 0.05],
            ['rx', -1.5, 1.5, 0.02],
            ['ry', -1.5, 1.5, 0.02],
            ['rz', -1.5, 1.5, 0.02],
            ['scale', 0.3, 1.5, 0.02],
            ['opacity', 0.05, 1, 0.02],
          ] as const).map(([key, min, max, step]) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <span>{key}: {dbg[key].toFixed(2)}</span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={dbg[key]}
                onInput={(e) => updateField(key, Number((e.currentTarget as HTMLInputElement).value))}
                style={{ width: '110px' }}
              />
            </label>
          ))}
          <button
            type="button"
            onClick={copyJson}
            style={{
              marginTop: '0.35rem',
              padding: '0.35rem',
              background: 'transparent',
              color: '#F0EAE0',
              border: '1px solid #DBA94E',
              borderRadius: '2px',
              fontSize: '10px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            {copied ? 'Copied!' : 'Copy JSON Keyframe'}
          </button>
        </aside>
      )}
    </>
  );
}
