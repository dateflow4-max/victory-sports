/**
 * Seed all products from data/products.json into Supabase.
 * Run once: node scripts/seed-supabase.mjs
 */
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env file
try {
  const env = readFileSync(resolve(process.cwd(), ".env"), "utf8");
  for (const line of env.split("\n")) {
    const [k, ...v] = line.split("=");
    if (k && v.length) process.env[k.trim()] = v.join("=").trim();
  }
} catch { /* no .env file */ }

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "";

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file first.");
  process.exit(1);
}

// All 12 products — merged from dev-catalog.ts and data/products.json
const pieces = [
  {
    slug: "racing-stripe-football-jersey",
    title: "Portugal Ronaldo #7 Polo Jersey",
    category: "jersey",
    era: "Y2K",
    condition: "9/10",
    size: "L",
    pit_to_pit: "23",
    length: "28",
    price_ugx: 145000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 10,
    description: "Cream textured knit center panel with Portugal crest and arched Ronaldo 7 print. Crimson and forest-green floral tapestry sleeves and sides, ribbed polo collar and cuffs.",
    photos: ["/catalog/racing-stripe-football-jersey-front.webp", "/catalog/racing-stripe-football-jersey-side.webp"],
  },
  {
    slug: "pro-match-football",
    title: "Victory Pro Match Football",
    category: "gear",
    era: "FIFA Spec",
    condition: "New",
    size: "Size 5",
    price_ugx: 120000,
    sold: false,
    show_on_rack: false,
    hidden: false,
    sort: 20,
    description: "Thermo-bonded 12-panel match football with micro-textured PU skin for true flight and zero water uptake. Built for match-day turf with air-lock bladder.",
    photos: ["/gear/match-ball-pro.jpg", "/gear/match-ball-closeup.jpg"],
  },
  {
    slug: "pro-carbon-shin-guards",
    title: "Aero Carbon Shin Guards",
    category: "gear",
    era: "Pro Armor",
    condition: "New",
    size: "Adult M",
    price_ugx: 65000,
    sold: false,
    show_on_rack: false,
    hidden: false,
    sort: 30,
    description: "Ultra-light forged carbon-composite outer shell paired with perforated hex-cell EVA impact cushioning and dual breathable compression sleeves.",
    photos: ["/gear/shin-guards-pro.jpg", "/gear/shin-guards-closeup.jpg"],
  },
  {
    slug: "ravenhawks-satin-jacket",
    title: "Ravenhawks Satin Jacket",
    category: "outerwear",
    era: "'90s",
    condition: "8/10",
    size: "XL",
    pit_to_pit: "26",
    length: "27",
    price_ugx: 165000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 40,
    description: "Quilted satin with chain-stitch script across the chest. Snap front, striped rib trim. Sheen worn soft at the elbows.",
    photos: ["/catalog/ravenhawks-satin-jacket-front.webp", "/catalog/ravenhawks-satin-jacket-side.webp"],
  },
  {
    slug: "glass-coyote-tour-tee",
    title: "Glass Coyote Tour Tee",
    category: "shirt",
    era: "'90s",
    condition: "8/10",
    size: "L",
    pit_to_pit: "22",
    length: "28",
    price_ugx: 95000,
    sold: true,
    show_on_rack: true,
    hidden: false,
    sort: 50,
    description: "Single-stitch cotton, faded to charcoal. Cracked front print, two pinholes by the hem. Boxy fit.",
    photos: ["/catalog/glass-coyote-tour-tee-front.webp", "/catalog/glass-coyote-tour-tee-side.webp"],
  },
  {
    slug: "faded-duck-work-jacket",
    title: "Faded Duck Work Jacket",
    category: "outerwear",
    era: "'90s",
    condition: "7/10",
    size: "L",
    pit_to_pit: "25",
    length: "25",
    price_ugx: 195000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 60,
    description: "Duck canvas sun faded to sand, blanket lining, corduroy collar. Paint marks and frayed cuffs, all original.",
    photos: ["/catalog/faded-duck-work-jacket-front.webp", "/catalog/faded-duck-work-jacket-side.webp"],
  },
  {
    slug: "forest-track-jacket",
    title: "Forest Track Jacket",
    category: "outerwear",
    era: "'90s",
    condition: "9/10",
    size: "M",
    pit_to_pit: "23",
    length: "26",
    price_ugx: 115000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 70,
    description: "Shiny nylon with cream yokes and sleeve stripes. Full zip, stand collar, elastic cuffs. Slight fade, no snags.",
    photos: ["/catalog/forest-track-jacket-front.webp", "/catalog/forest-track-jacket-side.webp"],
  },
  {
    slug: "brown-leather-bomber",
    title: "Brown Leather Bomber",
    category: "outerwear",
    era: "'90s",
    condition: "7/10",
    size: "L",
    pit_to_pit: "24",
    length: "25",
    price_ugx: 280000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 80,
    description: "Heavy leather worn soft, creased and lighter at the seams. Rib-knit collar, cuffs and hem, brass zip, two flap pockets. Lining intact.",
    photos: ["/catalog/brown-leather-bomber-front.webp", "/catalog/brown-leather-bomber-side.webp"],
  },
  {
    slug: "striped-mohair-cardigan",
    title: "Striped Mohair Cardigan",
    category: "shirt",
    era: "'90s",
    condition: "8/10",
    size: "M",
    pit_to_pit: "24",
    length: "27",
    price_ugx: 135000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 90,
    description: "Fuzzy mohair blend in faded mustard, olive, burgundy and charcoal stripes. Five mismatched buttons, slouchy fit, light pilling.",
    photos: ["/catalog/striped-mohair-cardigan-front.webp", "/catalog/striped-mohair-cardigan-side.webp"],
  },
  {
    slug: "no-signal-faded-hoodie",
    title: "No Signal Faded Hoodie",
    category: "outerwear",
    era: "'00s",
    condition: "7/10",
    size: "XL",
    pit_to_pit: "26",
    length: "27",
    price_ugx: 110000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 100,
    description: "Heavyweight fleece faded from black to brown. Cracked puff print, thrashed cuffs and hem, two small holes.",
    photos: ["/catalog/no-signal-faded-hoodie-front.webp", "/catalog/no-signal-faded-hoodie-side.webp"],
  },
  {
    slug: "camo-double-knee-pants",
    title: "Camo Double-Knee Pants",
    category: "pants",
    era: "'00s",
    condition: "7/10",
    size: "W34",
    waist: "34",
    inseam: "30",
    price_ugx: 160000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 110,
    description: "Faded woodland camo duck with double knees, a hammer loop and a utility pocket. Straight wide leg, frayed hems.",
    photos: ["/catalog/camo-double-knee-pants-front.webp", "/catalog/camo-double-knee-pants-side.webp"],
  },
  {
    slug: "racing-stripe-leather",
    title: "Racing Stripe Leather",
    category: "outerwear",
    era: "Y2K",
    condition: "8/10",
    size: "M",
    pit_to_pit: "21",
    length: "24",
    price_ugx: 210000,
    sold: false,
    show_on_rack: true,
    hidden: false,
    sort: 120,
    description: "Black leather with cream and red racing stripes. Snap collar, zip pockets, light cracking at the elbows. Cropped fit.",
    photos: ["/catalog/racing-stripe-leather-front.webp", "/catalog/racing-stripe-leather-side.webp"],
  },
];

async function seed() {
  console.log(`Seeding ${pieces.length} products into Supabase...`);
  let ok = 0;
  let fail = 0;

  for (const piece of pieces) {
    const payload = {
      ...piece,
      photos: piece.photos,
      updated_at: new Date().toISOString(),
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/pieces`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok || res.status === 201 || res.status === 200) {
      console.log(`  ✅ ${piece.title}`);
      ok++;
    } else {
      const err = await res.text();
      console.log(`  ❌ ${piece.title}: ${err}`);
      fail++;
    }
  }

  console.log(`\nDone. ${ok} inserted, ${fail} failed.`);

  // Also seed default categories
  const categories = [
    { id: "all",      label: "All",              is_default: true,  sort: 0  },
    { id: "jersey",   label: "Jerseys",           is_default: true,  sort: 10 },
    { id: "retro",    label: "Retro Kits",        is_default: true,  sort: 20 },
    { id: "gear",     label: "Match Gear",        is_default: true,  sort: 30 },
    { id: "footwear", label: "Boots & Footwear",  is_default: true,  sort: 40 },
    { id: "pants",    label: "Shorts & Pants",    is_default: true,  sort: 50 },
    { id: "outerwear",label: "Jackets",           is_default: false, sort: 60 },
    { id: "shirt",    label: "Shirts & Tees",     is_default: false, sort: 70 },
  ];

  console.log(`\nSeeding ${categories.length} categories...`);
  const catRes = await fetch(`${SUPABASE_URL}/rest/v1/categories`, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "resolution=merge-duplicates",
    },
    body: JSON.stringify(categories),
  });
  if (catRes.ok) {
    console.log("  ✅ Categories seeded");
  } else {
    console.log("  ❌ Categories:", await catRes.text());
  }
}

seed().catch(console.error);
