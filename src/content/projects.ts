import type { Category, MediaImage, Project } from "@/types";

import media from "./media.json";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  Faisal's real work, from the shared Google Drive folder.
 *
 *  · Titles are the brand names shown on the artwork / in the file names.
 *  · No client, year or description is set: none was provided. Add them
 *    (client, year, summary) only once confirmed; empty fields are never
 *    rendered.
 *  · Image files + dimensions come from scripts/prepare-images.mjs
 *    (src/content/media.json). In Phase 5 this file seeds MongoDB.
 * ─────────────────────────────────────────────────────────────────────────
 */

type MediaKey = keyof typeof media;

/** A web copy from media.json plus its alt text. */
function art(key: MediaKey, alt: string): MediaImage {
  const entry = media[key];
  const { src, width, height, tone } = entry;
  return { src, width, height, tone, alt, ...("transparent" in entry && { transparent: true }) };
}

export const portrait: MediaImage = art(
  "about/portrait",
  "Black-and-white portrait of Faisal, looking to the side against a dark background",
);

export const categories: Category[] = [
  { slug: "fashion-craft", name: "Fashion & craft" },
  { slug: "home-interiors", name: "Home & interiors" },
  { slug: "property", name: "Property & construction" },
  { slug: "healthcare", name: "Healthcare" },
  { slug: "hospitality", name: "Hospitality & travel" },
  { slug: "food-retail", name: "Food & retail" },
  { slug: "print-media", name: "Print & media" },
];

type ProjectInput = Omit<Project, "cover" | "order" | "categoryName">;

const list: ProjectInput[] = [
  // ── Featured (homepage) ────────────────────────────────────────────────
  {
    slug: "miraas",
    title: "Miraas",
    category: "fashion-craft",
    format: "Social media posts",
    featured: true,
    gallery: [
      art("miraas/01", "Miraas post: a model in a purple paisley pashmina stands in a carved wooden doorway, “Rooted in Heritage”"),
      art("miraas/02", "Miraas post: close-up of a magenta shawl with dense Kashmiri embroidery, “Timeless Traditions”"),
      art("miraas/03", "Miraas post: a beige pashmina with fine floral embroidery held open, “The Art of Pashmina”"),
      art("miraas/04", "Miraas post: a model in red with an embroidered stole, “Elegance in Every Thread”"),
    ],
  },
  {
    slug: "cemtac",
    title: "Cemtac",
    category: "property",
    format: "Social media posts",
    featured: true,
    gallery: [
      art("cemtac/01", "Cemtac post: a cement bag on a lit pedestal inside a house-shaped arch, “Har Mausam ke liye Taiyaar”"),
      art("cemtac/02", "Cemtac post: a cement bag on a highway at sunset, “Strong Foundations, Endless Miles”"),
      art("cemtac/03", "Cemtac post: a cement mixer truck and bags in front of a construction site, “The Strength Behind Every Great Structure”"),
      art("cemtac/04", "Cemtac post: a mixer truck crossing from cracked earth to solid concrete, “From Uncertain Ground to Lasting Strength”"),
    ],
  },
  {
    slug: "shahjee-emporium",
    title: "Shahjee Emporium",
    category: "fashion-craft",
    format: "Social media posts",
    featured: true,
    gallery: [
      art("shahjee-emporium/01", "Shahjee post: a man in a white shawl with red borders against a dark doorway, “The Art of Hashikar”"),
      art("shahjee-emporium/02", "Shahjee post: a man wrapped in a cream paisley shawl in a carved stone street, “The Legacy Within”"),
      art("shahjee-emporium/03", "Shahjee post: a woman in a turquoise shawl in a modern interior, “The Regal Shawl”"),
      art("shahjee-emporium/04", "Shahjee post: a brass vase lit on a wooden stand, “Kashmir Handmade Artistry”"),
    ],
  },
  {
    slug: "perfect-vision",
    title: "Perfect Vision",
    category: "healthcare",
    format: "Social media posts",
    featured: true,
    gallery: [
      art("perfect-vision/01", "Perfect Vision post: an eye split by a water line, a myth and a fact about dry eyes"),
      art("perfect-vision/02", "Perfect Vision post: one hand passing an eye to another, “What is Eye Donation?”"),
      art("perfect-vision/03", "Perfect Vision post: a child lit by a tablet screen, “Too Much Screen Time Can Dim Their Bright Tomorrow”"),
      art("perfect-vision/04", "Perfect Vision post: a blurred hand on teal, “The hand is not moving”, about cataract checks"),
      art("perfect-vision/05", "Perfect Vision post: portraits in circles around an eye, “One Donor Can Restore Vision”"),
      art("perfect-vision/06", "Perfect Vision post: a cartoon eyeball eating a healthy meal, “Eat Right, See Bright”"),
    ],
  },
  {
    slug: "bookmarks",
    title: "Bookmarks",
    category: "print-media",
    format: "Bookmark series",
    featured: true,
    gallery: [
      art("bookmarks/01", "Bookmark: a crescent moon above clouds, “Be joyful in hope, patient in affliction, faithful in prayer”"),
      art("bookmarks/02", "Bookmark: a full moon over a starry sky, “Just One More Chapter”"),
      art("bookmarks/03", "Bookmark: a violet watercolour with a butterfly, “Take a Break”"),
      art("bookmarks/04", "Bookmark: a watercolour sunset with a pine tree beside a lake"),
      art("bookmarks/05", "Bookmark: bare branches and three birds on pale paper"),
      art("bookmarks/06", "Bookmark: a warrior silhouette against flames, “Fear not; Allah protects you”"),
      art("bookmarks/07", "Bookmark: white Arabic calligraphy on a dark patterned band"),
      art("bookmarks/08", "Coffin-shaped bookmark, “R.I.P. — Reading in Peace”"),
    ],
  },
  {
    slug: "the-carpet-house",
    title: "The Carpet House",
    category: "home-interiors",
    format: "Social media posts",
    featured: true,
    gallery: [
      art("the-carpet-house/01", "The Carpet House post: a black-and-gold prayer mat beside a lantern, “Crafted Collection — Woven for Palaces”"),
      art("the-carpet-house/02", "The Carpet House post: a prayer mat with orange floral embroidery, “Crafted for Every Prayer”"),
      art("the-carpet-house/03", "The Carpet House post: a woman in a black-and-white printed shawl beside a wooden door, “The Warmth of a Whisper”"),
    ],
  },

  // ── Archive ────────────────────────────────────────────────────────────
  {
    slug: "craft-india",
    title: "Craft India",
    category: "fashion-craft",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("craft-india/01", "Craft India post: a maroon embroidered shawl draped over a plinth, “Threads That Outlived Empires”"),
      art("craft-india/02", "Craft India post: a black embroidered shawl over a chair beside flowers, “Kashmiri Craft. Timeless Style.”"),
      art("craft-india/03", "Craft India post: an ivory shawl on a dress form, “Artisan Woven with Intricate Sozni”"),
    ],
  },
  {
    slug: "dr-junaid-khurshid",
    title: "Dr Junaid Khurshid",
    category: "healthcare",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("dr-junaid-khurshid/01", "Dr Junaid Khurshid post: a face measured with callipers, “Millimeters Make Masterpieces”"),
      art("dr-junaid-khurshid/02", "Dr Junaid Khurshid post: a profile with before-and-after jawline photos, “Jawline Filler”"),
      art("dr-junaid-khurshid/03", "Dr Junaid Khurshid post: a woman with closed eyes and treatment lines, “Botox — Refresh. Refine. Rejuvenate.”"),
      art("dr-junaid-khurshid/04", "Dr Junaid Khurshid post: cosmetic and functional benefits side by side, “Rhinoplasty: Beyond Beauty”"),
      art("dr-junaid-khurshid/05", "Dr Junaid Khurshid post: a half-tanned face and the effects of sun damage, “Your Skin Remembers Every Sunburn”"),
      art("dr-junaid-khurshid/06", "Dr Junaid Khurshid post: a table of myths and facts, “Aesthetic Surgery?”"),
    ],
  },
  {
    slug: "kommerling",
    title: "Kömmerling",
    category: "home-interiors",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("kommerling/01", "Kömmerling post: a bright uPVC window bay with a plant, “Where Elegance Meets Endurance”"),
      art("kommerling/02", "Kömmerling post: a labelled cutaway of a uPVC window profile"),
      art("kommerling/03", "Kömmerling post: a white window framed by potted flowers, “Open to Views. Close to Distractions.”"),
      art("kommerling/04", "Kömmerling post: a brick house with white windows, “Designed to Be Seen. Made to Be Lived.”"),
    ],
  },
  {
    slug: "a-and-c",
    title: "A&C",
    category: "home-interiors",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("a-and-c/01", "A&C post: a Kashmiri carpet with the stag logo, “Woven Stories of Kashmir”"),
      art("a-and-c/02", "A&C post: a pictorial silk carpet on display, “Artisan Kashmir Carpet”"),
      art("a-and-c/03", "A&C post: a carpet hanging on a warm wall above a console, “From Skilled Hands to Your Home”"),
    ],
  },
  {
    slug: "avora-mountain-resort",
    title: "Avora Mountain Resort",
    category: "hospitality",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("avora-mountain-resort/01", "Avora post: a timber A-frame bedroom with room photographs below"),
      art("avora-mountain-resort/02", "Avora post: an angled photo collage of the resort, “Stay. Unwind. Belong.”"),
    ],
  },
  {
    slug: "ujala-cygnus-amandeep",
    title: "Ujala Cygnus & Amandeep",
    category: "healthcare",
    format: "Social media & event print",
    featured: false,
    gallery: [
      art("ujala-cygnus-amandeep/01", "Hospital post: a cup of pink noon chai by a lake, “Nun Chai Apni Pehchaan Hai”"),
      art("ujala-cygnus-amandeep/02", "Hospital post: an elderly couple walking, “More Moments. More Memories. Pain Free.”"),
      art("ujala-cygnus-amandeep/03", "Hospital post: a plate of wazwan, “Wazwaan ka Mazaa, Sehat ka Khayal!”"),
      art("ujala-cygnus-amandeep/04", "Hospital post: a doctor and a schoolboy’s shadow, “Happy Teacher’s Day!”"),
      art("ujala-cygnus-amandeep/05", "Hospital post: a tricolour emblem inviting staff to an Independence Day flag hoisting"),
      art("ujala-cygnus-amandeep/06", "Hospital banner for a free health camp with a blood pressure check photograph"),
      art("ujala-cygnus-amandeep/07", "Hospital standee welcoming the chief guest, with a portrait"),
      art("ujala-cygnus-amandeep/08", "Hospital standee, “Pathways to Health”, with the hospital building"),
    ],
  },
  {
    slug: "brixley",
    title: "Brixley",
    category: "property",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("brixley/01", "Brixley post: a double-height staircase in a finished home, “Design a space that captures hearts”"),
      art("brixley/02", "Brixley post: a modern kitchen with large windows, “Designing the Everyday”"),
      art("brixley/03", "Brixley post: masons laying brick, “Every Layer, Built to Matter”"),
      art("brixley/04", "Brixley post: custom wardrobes and kitchen units, “Spaces That Belong”"),
    ],
  },
  {
    slug: "deli-france",
    title: "Deli France",
    category: "food-retail",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("deli-france/01", "Deli France post: a brownie on a plate, “Triple Chocolate Brownie — The Art of Indulgence”"),
      art("deli-france/02", "Deli France post: a chocolate muffin beside a coffee cup, “Triple Chocolate Muffin”"),
      art("deli-france/03", "Deli France post: pistachio cookies among pistachios, “Pistachio Velvet Cookie — A Taste of Paris”"),
    ],
  },
  {
    slug: "aijaz-furnishers",
    title: "Aijaz Furnishers",
    category: "home-interiors",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("aijaz-furnishers/01", "Aijaz Furnishers post: a green Persian rug on a gold and navy layout, “Persian Heritage. Modern Luxury.”"),
      art("aijaz-furnishers/02", "Aijaz Furnishers post: rolled blue carpets under an ornamental frame, “The Art of Refined Living”"),
      art("aijaz-furnishers/03", "Aijaz Furnishers post: green floral curtains in a sunlit living room, “Premium Floral Curtains”"),
    ],
  },
  {
    slug: "travel-connection",
    title: "Travel Connection",
    category: "hospitality",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("travel-connection/01", "Travel Connection post: a torn-paper photo collage of Ladakh, “Explore Ladakh”"),
      art("travel-connection/02", "Travel Connection post: arched photos of Kashmir’s mountains and lakes, “Explore Kashmir”"),
      art("travel-connection/03", "Travel Connection post: a father and child on a lake shore at sunset, “Happy Father’s Day”"),
    ],
  },
  {
    slug: "namda-sazi-by-moon-light",
    title: "Namda Sazi by Moon Light",
    category: "print-media",
    format: "Episode cover",
    featured: false,
    gallery: [
      art("namda-sazi-by-moon-light/01", "Episode cover: a host seated in front of artisans felting namda rugs under a full moon, “Kashmiri Namda Sazi by Moon Light”"),
    ],
  },
  {
    slug: "walnut-tree",
    title: "Walnut Tree",
    category: "hospitality",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("walnut-tree/01", "Walnut Tree post: rafting on a river below forested mountains, “Find Your Adventure”"),
      art("walnut-tree/02", "Walnut Tree post: a dining room, towel swans and a garden, “Stay Naturally”"),
    ],
  },
  {
    slug: "aw-designs",
    title: "AW Designs",
    category: "property",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("aw-designs/01", "AW Designs post: a red-brick house beside interior photographs, “Home Redefined”"),
      art("aw-designs/02", "AW Designs post: a multi-storey building lit at dusk, “We Build the Future”"),
      art("aw-designs/03", "AW Designs post: three project photographs under service icons, “One Company, Complete Solution”"),
      art("aw-designs/04", "AW Designs post: a restaurant interior in a circular frame, “From Vision to Reality”"),
    ],
  },
  {
    slug: "handa-bangles",
    title: "Handa Bangles",
    category: "fashion-craft",
    format: "Social media post",
    featured: false,
    gallery: [art("handa-bangles/01", "Handa Bangles post: a gold necklace and earrings on a teal bust, “Opulence Defined”")],
  },
  {
    slug: "de-villaz",
    title: "De Villaz",
    category: "hospitality",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("de-villaz/01", "De Villaz post: a wood-panelled hotel room, “A stay that feels like home”"),
      art("de-villaz/02", "De Villaz post: the hotel entrance with room and guest photographs, “Welcomed with Warmth, Rested in Luxury”"),
    ],
  },
  {
    slug: "rrr-realtors",
    title: "RRR Realtors",
    category: "property",
    format: "Social media posts",
    featured: false,
    gallery: [
      art("rrr-realtors/01", "RRR Realtors post: the Dubai skyline and marina in an olive frame, “Invest in Dubai Properties”"),
      art("rrr-realtors/02", "RRR Realtors post: the Burj Khalifa against olive shapes, “Move Your Capital. Move Your Future.”"),
      art("rrr-realtors/03", "RRR Realtors post: Dubai landmarks in arched frames above a travel offer"),
    ],
  },
  {
    slug: "jamkash-vehicleades",
    title: "Jamkash Vehicleades",
    category: "food-retail",
    format: "Social media & standee",
    featured: false,
    gallery: [
      art("jamkash-vehicleades/01", "Jamkash post: a blue Maruti Suzuki Baleno at night, “The New Baleno — Booking Openings”"),
      art("jamkash-vehicleades/02", "Jamkash post: a car in front of Hazratbal shrine, an Eid Milad-un-Nabi greeting"),
      art("jamkash-vehicleades/03", "Jamkash standee welcoming a Maruti Suzuki service head to Kashmir"),
    ],
  },
  {
    slug: "mirtex",
    title: "Mirtex",
    category: "fashion-craft",
    format: "Social media post",
    featured: false,
    gallery: [art("mirtex/01", "Mirtex post: close-up of a camel shawl with fine embroidery, “When Craft Becomes Legacy”")],
  },
];

const categoryNames = new Map(categories.map((c) => [c.slug, c.name]));

export const projects: Project[] = list.map((project, i) => ({
  ...project,
  categoryName: categoryNames.get(project.category) ?? "",
  cover: project.gallery[0],
  order: i + 1,
}));
