import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Deterministic peacock feather texture prep for Three.js / Blender .glb.
 * - Verifies alpha transparency on all 4 corners (keys out white/off-white background if opaque).
 * - Defringes semi-transparent edge pixels (pre-tints bright halo pixels toward dark warm bronze/teal)
 *   so ZERO white fringe shows when rendered over #161412 Ebony bands.
 * - Tightly trims empty padding with uniform 6% margin on every side.
 * - Outputs:
 *     public/media/3d/feather-albedo.png (max 1024px tall, RGBA)
 *     public/media/3d/feather-bump.png   (subtle luminance-derived grayscale height/bump map)
 * - Prints exact width, height, aspect (width / height), and corner alpha check.
 */

const INPUT = path.resolve('public/media/art/peacock-feather.png');
const OUT_DIR = path.resolve('public/media/3d');
const ALBEDO_OUT = path.join(OUT_DIR, 'feather-albedo.png');
const BUMP_OUT = path.join(OUT_DIR, 'feather-bump.png');
const MAX_HEIGHT = 1024;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

async function main() {
  if (!fs.existsSync(INPUT)) {
    throw new Error(`Missing source feather image: ${INPUT}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const { data, info } = await sharp(INPUT)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const rgba = new Uint8Array(data);

  const pxIdx = (x, y) => (y * width + x) * 4;
  const corners = [
    pxIdx(0, 0),
    pxIdx(width - 1, 0),
    pxIdx(0, height - 1),
    pxIdx(width - 1, height - 1),
  ];

  const srcCornerAlphas = corners.map((i) => rgba[i + 3]);
  console.log(`Source: ${width}x${height}, corner alphas: [${srcCornerAlphas.join(', ')}]`);

  const hasOpaqueCorner = srcCornerAlphas.some((a) => a > 0);
  if (hasOpaqueCorner) {
    console.log('Opaque background detected — keying near-white background with soft feather.');
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const a = rgba[i + 3];
      if (a === 0) continue;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      // Key neutral bright background smoothly (preserve bright specular eye inside feather)
      if (lum > 235 && sat < 0.12) {
        const t = clamp((lum - 235) / 18, 0, 1);
        rgba[i + 3] = Math.round(a * (1 - t));
      }
    }
  }

  // Aggressive matte defringe: eliminate white/gray fringe halos on dark #161412 Ebony
  // Pre-tint bright neutral pixels along semi-transparent edges toward dark warm bronze/teal
  let defringedCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = pxIdx(x, y);
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const a = rgba[i + 3];
      if (a === 0) {
        // Set RGB of transparent pixels to dark warm bronze-ebony so bilinear mip sampling never bleeds white!
        rgba[i] = 36;
        rgba[i + 1] = 31;
        rgba[i + 2] = 24;
        continue;
      }

      // Check if pixel is near transparency (within 1px)
      let nearTransparent = a < 230;
      if (!nearTransparent) {
        const neighbors = [
          [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
            nearTransparent = true;
            break;
          }
          if (rgba[pxIdx(nx, ny) + 3] < 160) {
            nearTransparent = true;
            break;
          }
        }
      }

      if (nearTransparent) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        if (lum > 135 && sat < 0.35) {
          // Pull white fringe RGB toward rich warm bronze/teal (#2A332A / #4B3A22)
          const mix = clamp((lum - 135) / 100, 0, 1) * (a < 210 ? 0.88 : 0.6);
          const targetR = 64;
          const targetG = 52;
          const targetB = 34;
          rgba[i] = Math.round(r * (1 - mix) + targetR * mix);
          rgba[i + 1] = Math.round(g * (1 - mix) + targetG * mix);
          rgba[i + 2] = Math.round(b * (1 - mix) + targetB * mix);
          // Also tighten wispy very-faint halo alpha slightly
          if (a < 80 && lum > 175) {
            rgba[i + 3] = Math.round(a * 0.45);
          }
          defringedCount++;
        }
      }
    }
  }
  console.log(`Defringed ${defringedCount} edge pixels.`);

  // Find tight non-transparent bounding box (alpha > 8)
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[pxIdx(x, y) + 3] > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const padX = Math.round(cropW * 0.06);
  const padY = Math.round(cropH * 0.06);

  // Extract trimmed feather buffer & place centered on transparent canvas with uniform 6% margin
  const trimmed = await sharp(Buffer.from(rgba), {
    raw: { width, height, channels: 4 },
  })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .extend({
      top: padY,
      bottom: padY,
      left: padX,
      right: padX,
      background: { r: 36, g: 31, b: 24, alpha: 0 },
    })
    .resize({
      height: MAX_HEIGHT,
      withoutEnlargement: true,
      fit: 'inside',
    })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer({ resolveWithObject: true });

  await sharp(trimmed.data)
    .png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 })
    .toFile(ALBEDO_OUT);

  // Verify corner alpha on final albedo
  const finalRaw = await sharp(ALBEDO_OUT).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const fw = finalRaw.info.width;
  const fh = finalRaw.info.height;
  const fData = finalRaw.data;
  const fCorners = [
    fData[3],
    fData[(fw - 1) * 4 + 3],
    fData[(fh - 1) * fw * 4 + 3],
    fData[((fh - 1) * fw + (fw - 1)) * 4 + 3],
  ];

  // Build subtle luminance-derived bump map (1-channel grayscale PNG)
  const bumpBuf = Buffer.alloc(fw * fh);
  for (let i = 0; i < fw * fh; i++) {
    const r = fData[i * 4];
    const g = fData[i * 4 + 1];
    const b = fData[i * 4 + 2];
    const a = fData[i * 4 + 3];
    if (a === 0) {
      bumpBuf[i] = 128;
    } else {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // Blend toward mid-gray weighted by alpha so transparent seams stay neutral
      const af = a / 255;
      bumpBuf[i] = Math.round(128 * (1 - af) + lum * af);
    }
  }

  await sharp(bumpBuf, { raw: { width: fw, height: fh, channels: 1 } })
    .blur(0.6)
    .png({ compressionLevel: 9 })
    .toFile(BUMP_OUT);

  const aspect = fw / fh;
  const albedoBytes = fs.statSync(ALBEDO_OUT).size;
  const bumpBytes = fs.statSync(BUMP_OUT).size;

  console.log('--- FEATHER TEXTURE OUTPUT ---');
  console.log(`Albedo: ${ALBEDO_OUT} (${Math.round(albedoBytes / 1024)} KB)`);
  console.log(`Bump:   ${BUMP_OUT} (${Math.round(bumpBytes / 1024)} KB)`);
  console.log(`FINAL_WIDTH=${fw}`);
  console.log(`FINAL_HEIGHT=${fh}`);
  console.log(`FINAL_ASPECT=${aspect.toFixed(6)}`);
  console.log(`CORNER_ALPHAS=[${fCorners.join(', ')}]`);

  if (fCorners.some((a) => a !== 0)) {
    throw new Error(`Corner alpha check FAILED: expected all 0, got [${fCorners.join(', ')}]`);
  }
  console.log('CORNER_ALPHA_CHECK=PASS');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
