// Cuts client logos out of the portfolio artwork. Originals are only read, never changed.
//
//   node scripts/extract-logos.mjs            build public/images/clients/*.png + src/content/clients.json
//   node scripts/extract-logos.mjs --preview  also write a review sheet to the system temp folder
//
// Each logo is cropped from a post where it sits on a plain or gently graded
// background. The background is modelled as a smooth surface fitted to the crop's
// border, pixels are made transparent by their distance from it, edge colours
// are recovered (un-mixed from the background), stray texture specks are dropped
// and the result is trimmed. Logos keep their original colours.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

sharp.cache(false);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "assets/portfolio-source");
const OUT = join(root, "public/images/clients");

/**
 * slug → source file, crop as fractions of the original [x0, y0, x1, y1],
 * and the colour distance range [t0, t1] over which a pixel goes from
 * transparent to opaque.
 */
const plan = [
  { slug: "miraas", file: "Miraas.....png", crop: [0.09, 0.012, 0.28, 0.125], key: [34, 90] },
  { slug: "shahjee-emporium", file: "shahjee Emporium..png", crop: [0.806, 0.02, 0.988, 0.135], key: [40, 100] },
  { slug: "craft-india", file: "Craft India Posts.jpg", crop: [0.005, 0.02, 0.4, 0.1], key: [40, 100] },
  { slug: "cemtac", file: "Cemtac Posts_.png", crop: [0.64, 0.012, 0.995, 0.1], key: [70, 130] },
  { slug: "brixley", file: "Brixley Posts_ (1).jpg", crop: [0.33, 0.004, 0.67, 0.12], key: [40, 100] },
  { slug: "aw-designs", file: "Aw-Designsi.jpg", crop: [0.37, 0.005, 0.63, 0.16], key: [40, 100] },
  { slug: "perfect-vision", file: "Perfect Vision (2).jpg", crop: [0.33, 0.02, 0.67, 0.17], key: [40, 100] },
  { slug: "ujala-cygnus", file: "Amandeep Posts..jpg", crop: [0.005, 0.01, 0.418, 0.095], key: [40, 100] },
  { slug: "travel-connection", file: "Travel Connection.jpg", crop: [0.01, 0.008, 0.46, 0.075], key: [40, 100] },
  { slug: "deli-france", file: "Deli France -.jpg", crop: [0.74, 0.01, 0.99, 0.14], key: [40, 100] },
  { slug: "walnut-tree", file: "walnut-tree.png", crop: [0.02, 0.025, 0.27, 0.115], key: [40, 100] },
  { slug: "jamkash", file: "Jamkash.jpg", crop: [0.03, 0.02, 0.44, 0.124], key: [50, 110] },
];

const preview = process.argv.includes("--preview");
mkdirSync(OUT, { recursive: true });

const results = {};
const sheet = [];

for (const item of plan) {
  const path = join(SOURCE, item.file);
  const { width: W, height: H } = await sharp(path).metadata();
  const [x0, y0, x1, y1] = item.crop;
  const region = {
    left: Math.round(x0 * W),
    top: Math.round(y0 * H),
    width: Math.round((x1 - x0) * W),
    height: Math.round((y1 - y0) * H),
  };
  // Work at a manageable size; logos stay sharp at this scale.
  const scale = Math.min(1, 1600 / region.width);
  const { data, info } = await sharp(path)
    .extract(region)
    .resize(Math.round(region.width * scale))
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = key(data, info.width, info.height, item.key);
  const trimmed = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 0, lineArt: false })
    .png()
    .toBuffer({ resolveWithObject: true });

  // Store at most 320 px tall / 960 px wide: crisp at 2x for the strip's display sizes.
  const out = await sharp(trimmed.data)
    .resize({ width: 960, height: 320, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(join(OUT, `${item.slug}.png`), out.data);
  results[item.slug] = {
    src: `/images/clients/${item.slug}.png`,
    width: out.info.width,
    height: out.info.height,
  };
  console.log(item.slug.padEnd(20), `${out.info.width}x${out.info.height}`, `${(out.data.length / 1024).toFixed(0)} KB`);
  if (preview) sheet.push({ slug: item.slug, buf: out.data, ...out.info });
}

writeFileSync(join(root, "src/content/clients.json"), `${JSON.stringify(results, null, 2)}\n`);

if (preview) await writePreview(sheet);

/** Background keying: transparent where the pixel matches the fitted background. */
function key(src, w, h, [t0, t1]) {
  const bg = fitBackground(src, w, h);
  const out = Buffer.alloc(w * h * 4);
  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const dr = src[i * 3] - bg[i * 3];
    const dg = src[i * 3 + 1] - bg[i * 3 + 1];
    const db = src[i * 3 + 2] - bg[i * 3 + 2];
    const d = Math.sqrt(dr * dr + dg * dg + db * db);
    const t = Math.min(1, Math.max(0, (d - t0) / (t1 - t0)));
    alpha[i] = t * t * (3 - 2 * t);
  }
  despeckle(alpha, w, h);
  for (let i = 0; i < w * h; i++) {
    const a = alpha[i];
    for (let c = 0; c < 3; c++) {
      const p = src[i * 3 + c];
      const b = bg[i * 3 + c];
      // Un-mix the background from soft edges so no halo of it remains.
      const v = a > 0.02 ? b + (p - b) / a : p;
      out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out[i * 4 + 3] = Math.round(alpha[i] * 255);
  }
  return out;
}

/** Least-squares quadratic surface per channel, fitted to a ring of border pixels. */
function fitBackground(src, w, h) {
  const ring = Math.max(4, Math.round(Math.min(w, h) * 0.04));
  const rows = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= ring && x < w - ring && y >= ring && y < h - ring) continue;
      if ((x + y) % 3) continue;
      rows.push([x / w, y / h, y * w + x]);
    }
  }
  const basis = (u, v) => [1, u, v, u * u, v * v, u * v];
  let keep = rows;
  let coef;
  for (let pass = 0; pass < 3; pass++) {
    coef = [0, 1, 2].map((c) => solve(keep.map(([u, v]) => basis(u, v)), keep.map(([, , i]) => src[i * 3 + c])));
    // Drop border pixels that belong to the artwork (e.g. a logo touching the edge), refit.
    const err = keep.map(([u, v, i]) => {
      const b = basis(u, v);
      let s = 0;
      for (let c = 0; c < 3; c++) {
        const pred = coef[c].reduce((acc, k, j) => acc + k * b[j], 0);
        s += (src[i * 3 + c] - pred) ** 2;
      }
      return Math.sqrt(s);
    });
    const sorted = [...err].sort((a, b) => a - b);
    const limit = Math.max(12, sorted[Math.floor(sorted.length * 0.85)] * 1.5);
    keep = keep.filter((_, k) => err[k] <= limit);
  }
  const bg = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const b = basis(x / w, y / h);
      for (let c = 0; c < 3; c++) bg[(y * w + x) * 3 + c] = coef[c].reduce((acc, k, j) => acc + k * b[j], 0);
    }
  }
  return bg;
}

/** Normal equations with Gaussian elimination: tiny systems only. */
function solve(A, y) {
  const n = A[0].length;
  const M = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let r = 0; r < A.length; r++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) M[i][j] += A[r][i] * A[r][j];
      M[i][n] += A[r][i] * y[r];
    }
  }
  for (let i = 0; i < n; i++) M[i][i] += 1e-6;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i] / M[i][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return Array.from({ length: n }, (_, i) => M[i][n] / M[i][i]);
}

/** Remove isolated specks (paper grain, cloud edges) smaller than a fraction of the area. */
function despeckle(alpha, w, h) {
  const minArea = Math.max(12, Math.round(w * h * 0.00012));
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || alpha[start] < 0.08) continue;
    const comp = [];
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      comp.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!seen[j] && alpha[j] >= 0.08) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (comp.length < minArea) for (const i of comp) alpha[i] = 0;
  }
}

async function writePreview(items) {
  const tileW = 520;
  const tileH = 170;
  const comps = [];
  for (const [k, it] of items.entries()) {
    const fit = await sharp(it.buf).resize({ width: tileW - 40, height: tileH - 40, fit: "inside" }).png().toBuffer();
    const top = k * tileH;
    for (const [col, bgc] of [[0, "checker"], [1, "#dcdcdc"]]) {
      const left = col * tileW;
      const base =
        bgc === "checker"
          ? Buffer.from(
              `<svg width="${tileW}" height="${tileH}"><defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#bbb"/><rect x="10" y="10" width="10" height="10" fill="#bbb"/></pattern></defs><rect width="100%" height="100%" fill="#fff"/><rect width="100%" height="100%" fill="url(#p)"/></svg>`,
            )
          : Buffer.from(`<svg width="${tileW}" height="${tileH}"><rect width="100%" height="100%" fill="${bgc}"/></svg>`);
      comps.push({ input: base, left, top });
      comps.push({ input: fit, left: left + 20, top: top + 20 });
    }
    comps.push({
      input: Buffer.from(`<svg width="300" height="18"><text x="4" y="13" font-size="12" font-family="Arial">${it.slug}</text></svg>`),
      left: 0,
      top,
    });
  }
  const file = join(tmpdir(), "faisal-clients-preview.png");
  await sharp({ create: { width: tileW * 2, height: tileH * items.length, channels: 3, background: "#fff" } })
    .composite(comps)
    .png()
    .toFile(file);
  console.log("preview:", file);
}
