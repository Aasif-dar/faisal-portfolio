// Builds web copies of the portfolio artwork. Originals are only read, never changed.
//
//   node scripts/prepare-images.mjs
//
// Source:  assets/portfolio-source/   (originals from Google Drive, git-ignored)
//          assets/profile/            (original portrait)
// Output:  public/images/work/<slug>/<slug>-NN.webp
//          public/images/about/faisal-portrait.jpg
//          src/content/media.json     (dimensions + tone for every web copy)
//
// To add work: drop the originals into assets/portfolio-source/, list them under
// a slug below (first file = cover), run the script, then describe the project
// in src/content/projects.ts.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

sharp.cache(false);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "assets/portfolio-source");
const PUBLIC = join(root, "public");

/** Fit inside this box: 4:5 posts → 1440×1800, banners → 2400 wide, tall formats → 1800 high. */
const BOX = { width: 2400, height: 1800 };

const plan = {
  miraas: ["Miraas.jpg", "Miraas__.png", "Miraas.....png", "Miraas.png"],
  "shahjee-emporium": ["shahjee-.png", "shahjee poster.jpg", "shahjee Emporium..png", "shahjee_.jpg"],
  "the-carpet-house": ["CH.jpg", "CH_.jpg", "CH.png"],
  "craft-india": ["Craft India Posts_.jpg", "Craft India Posts.jpg", "Craft India Posts.png"],
  "a-and-c": ["A&C.jpg", "A&C (1).jpg", "A&C_.jpg"],
  "aijaz-furnishers": ["2.png", "3.png", "4.png"],
  cemtac: ["Cemtac Posts_.jpg", "Cemtac Posts-.jpg", "Cemtac Posts_.png", "Cemtac Posts.jpg.jpeg"],
  kommerling: ["Kommerling.jpg", "Kommerling.....jpg", "Kommerling (1).jpg", "Kommerling POSTS.jpg"],
  brixley: ["Brixley Posts_ (1).jpg", "Brixley.jpg", "Brixley Posts_.jpg", "Brixley Posts........jpg"],
  "aw-designs": ["Aw-Designs.png", "Aw-Designsi.jpg", "Aw-Designs.jpg", "Aw-Designs (1).jpg"],
  "perfect-vision": [
    "Perfect Vision poster.jpg",
    "Perfect Vision post.jpg",
    "Perfect Vision...png",
    "Perfect Vision.jpg",
    "Perfect Vision posts_.jpg",
    "Perfect Vision (2).jpg",
  ],
  "dr-junaid-khurshid": ["9.png", "10.png", "11.png", "8.png", "7.png", "Dr Junaid...jpg"],
  "ujala-cygnus-amandeep": [
    "Amandeep Posts..jpg",
    "Amandeep Posts (1).jpg",
    "Amandeep Posts w.jpg",
    "Amandeep_Td.png",
    "Ujala Cygnus id.png",
    "Design Collaterals/Amandeep Banner(new).jpg",
    "Design Collaterals/Ujala Cygnus stande.png",
    "Design Collaterals/Ujala Cygnus-standee.png",
  ],
  "avora-mountain-resort": ["Avora.jpg", "Avora-6.jpg"],
  "walnut-tree": ["walnut-tree.png", "walnut-tree.jpg"],
  "de-villaz": ["DE.jpg", "DE_.jpg"],
  "travel-connection": ["Travel Connection Posts.jpg", "Travel Connection.jpg", "Travel Connection FD.jpg"],
  "rrr-realtors": ["RRR Posts (1).jpg", "RRR Posts.jpg", "-RRR Posts.jpg"],
  "deli-france": ["Deli France -.jpg", "Deli France Posts.jpg", "Deli France..jpg"],
  "jamkash-vehicleades": ["Jamkash baleno..png", "Jamkash.jpg", "Design Collaterals/Jamkash.jpg"],
  bookmarks: [
    "Book Marks/5.png",
    "Book Marks/6.png",
    "Book Marks/7.png",
    "Book Marks/10.png",
    "Book Marks/9.png",
    "Book Marks/8.png",
    "Book Marks/11.png",
    "Book Marks/BM..png",
  ],
  "namda-sazi-by-moon-light": ["moon light cover.jpg"],
  "handa-bangles": ["handa_bangles.jpg"],
  mirtex: ["Mirtex Posts.png"],
};

const hex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Average colour of the artwork, ignoring transparent pixels: used to tint its mount. */
async function tone(input) {
  // stats() reads its input, so flatten + shrink into a buffer first.
  const flat = await sharp(input).flatten({ background: "#e4e0d7" }).resize(48, 48, { fit: "inside" }).toBuffer();
  const { channels } = await sharp(flat).stats();
  return hex({ r: channels[0].mean, g: channels[1].mean, b: channels[2].mean });
}

const media = {};
let count = 0;

for (const [slug, files] of Object.entries(plan)) {
  const dir = join(PUBLIC, "images/work", slug);
  mkdirSync(dir, { recursive: true });
  for (const [i, rel] of files.entries()) {
    const nn = String(i + 1).padStart(2, "0");
    const input = join(SOURCE, rel);
    const out = join(dir, `${slug}-${nn}.webp`);
    const pipeline = sharp(input, { limitInputPixels: false })
      .rotate()
      .resize({ ...BOX, fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb");
    const info = await pipeline.webp({ quality: 88, effort: 5, smartSubsample: true }).toFile(out);
    const { isOpaque } = await sharp(out).stats();
    media[`${slug}/${nn}`] = {
      src: `/images/work/${slug}/${slug}-${nn}.webp`,
      width: info.width,
      height: info.height,
      tone: await tone(out),
      // Shaped pieces (die-cut bookmarks) must not get a rectangular shadow.
      ...(isOpaque ? {} : { transparent: true }),
    };
    count++;
  }
  console.log(`${slug}: ${files.length}`);
}

// Portrait: 2:3 crop of the original that keeps the face and leaves out the overlaid name.
const portraitDir = join(PUBLIC, "images/about");
mkdirSync(portraitDir, { recursive: true });
const portrait = await sharp(join(root, "assets/profile/faisal-portrait-original.png"))
  .extract({ left: 520, top: 58, width: 602, height: 903 })
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(join(portraitDir, "faisal-portrait.jpg"));
media["about/portrait"] = {
  src: "/images/about/faisal-portrait.jpg",
  width: portrait.width,
  height: portrait.height,
  tone: "#0c0c0c",
};

writeFileSync(join(root, "src/content/media.json"), JSON.stringify(media, null, 2) + "\n");
console.log(`wrote ${count} artworks + portrait`);
