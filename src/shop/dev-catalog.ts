import { frameSequence } from "../custom/frames";
import type { Amount } from "../lib/checkout/order";
import type { PlanChoice } from "../lib/storefront-account";
import type { ProductView } from "../lib/variant-selection";
import type { CatalogItem } from "./catalog.server";
import { shopMeta } from "./meta";

// The store's catalog as the blueprint ships it, for `bun run dev` on a
// computer with no Whop login: the pages then show these products instead
// of reading the business's catalog. The live store never reads this file;
// it reads the products on the Whop business (catalog.server.ts).

export type DevProduct = {
	slug: string;
	title: string;
	headline: string;
	description: string;
	metadata: Record<string, string>;
	/** Photo addresses, in gallery order. */
	photos: string[];
	/** Option names and their values, in order (none: one price). */
	options: { name: string; values: string[] }[];
	/** Price for each combination of option values, by its values joined with "|". */
	price: (values: string[]) => number;
	note?: (values: string[]) => string | null;
	/** Option combinations shown as sold out. */
	soldOut?: (values: string[]) => boolean;
};

// One piece per product: one size, one price, stock 1. Photos: the piece
// facing out, then side-on (the rack turns it from one to the other).
type Piece = {
	slug: string;
	title: string;
	era: string;
	condition: string;
	size: string;
	/** Tops: pit to pit and length. Pants: waist and inseam. Inches. */
	measures?: Record<"pit_to_pit" | "length", string> | Record<"waist" | "inseam", string>;
	price: number;
	sold?: boolean;
	description: string;
	photos?: string[];
	category?: string;
	tag?: string;
};

const BASE_PIECES: Piece[] = [
	{ slug: "racing-stripe-football-jersey", title: "Portugal Ronaldo #7 Polo Jersey", era: "Y2K", condition: "9/10", size: "L", category: "jersey", measures: { pit_to_pit: "23", length: "28" }, price: 145, description: "Cream textured knit center panel with Portugal crest and arched Ronaldo 7 print. Crimson and forest-green floral tapestry sleeves and sides, ribbed polo collar and cuffs." },
	{ slug: "pro-match-football", title: "Victory Pro Match Football", era: "FIFA Spec", condition: "New", size: "Size 5", category: "gear", tag: "gear", price: 68, photos: ["/gear/match-ball-pro.jpg", "/gear/match-ball-closeup.jpg"], description: "Thermo-bonded 12-panel match football with micro-textured PU skin for true flight and zero water uptake. Built for match-day turf with air-lock bladder." },
	{ slug: "pro-carbon-shin-guards", title: "Aero Carbon Shin Guards", era: "Pro Armor", condition: "New", size: "Adult M", category: "gear", tag: "gear", price: 48, photos: ["/gear/shin-guards-pro.jpg", "/gear/shin-guards-closeup.jpg"], description: "Ultra-light forged carbon-composite outer shell paired with perforated hex-cell EVA impact cushioning and dual breathable compression sleeves." },
	{ slug: "ravenhawks-satin-jacket", title: "Ravenhawks Satin Jacket", era: "’90s", condition: "8/10", size: "XL", category: "outerwear", measures: { pit_to_pit: "26", length: "27" }, price: 140, description: "Quilted satin with chain-stitch script across the chest. Snap front, striped rib trim. Sheen worn soft at the elbows." },
	{ slug: "glass-coyote-tour-tee", title: "Glass Coyote Tour Tee", era: "’90s", condition: "8/10", size: "L", category: "shirt", measures: { pit_to_pit: "22", length: "28" }, price: 85, sold: true, description: "Single-stitch cotton, faded to charcoal. Cracked front print, two pinholes by the hem. Boxy fit." },
	{ slug: "faded-duck-work-jacket", title: "Faded Duck Work Jacket", era: "’90s", condition: "7/10", size: "L", category: "outerwear", measures: { pit_to_pit: "25", length: "25" }, price: 165, description: "Duck canvas sun faded to sand, blanket lining, corduroy collar. Paint marks and frayed cuffs, all original." },
	{ slug: "forest-track-jacket", title: "Forest Track Jacket", era: "’90s", condition: "9/10", size: "M", category: "outerwear", measures: { pit_to_pit: "23", length: "26" }, price: 85, description: "Shiny nylon with cream yokes and sleeve stripes. Full zip, stand collar, elastic cuffs. Slight fade, no snags." },
	{ slug: "brown-leather-bomber", title: "Brown Leather Bomber", era: "’90s", condition: "7/10", size: "L", category: "outerwear", measures: { pit_to_pit: "24", length: "25" }, price: 260, description: "Heavy leather worn soft, creased and lighter at the seams. Rib-knit collar, cuffs and hem, brass zip, two flap pockets. Lining intact." },
	{ slug: "striped-mohair-cardigan", title: "Striped Mohair Cardigan", era: "’90s", condition: "8/10", size: "M", category: "shirt", measures: { pit_to_pit: "24", length: "27" }, price: 120, description: "Fuzzy mohair blend in faded mustard, olive, burgundy and charcoal stripes. Five mismatched buttons, slouchy fit, light pilling." },
	{ slug: "no-signal-faded-hoodie", title: "No Signal Faded Hoodie", era: "’00s", condition: "7/10", size: "XL", category: "outerwear", measures: { pit_to_pit: "26", length: "27" }, price: 95, description: "Heavyweight fleece faded from black to brown. Cracked puff print, thrashed cuffs and hem, two small holes." },
	{ slug: "camo-double-knee-pants", title: "Camo Double-Knee Pants", era: "’00s", condition: "7/10", size: "W34", category: "pants", measures: { waist: "34", inseam: "30" }, price: 145, description: "Faded woodland camo duck with double knees, a hammer loop and a utility pocket. Straight wide leg, frayed hems." },
	{ slug: "racing-stripe-leather", title: "Racing Stripe Leather", era: "Y2K", condition: "8/10", size: "M", category: "outerwear", measures: { pit_to_pit: "21", length: "24" }, price: 175, description: "Black leather with cream and red racing stripes. Snap collar, zip pockets, light cracking at the elbows. Cropped fit." },
];

export type CustomPieceInput = {
	slug: string;
	title: string;
	era: string;
	condition: string;
	size: string;
	pitToPit: string;
	length: string;
	waist?: string;
	inseam?: string;
	category?: string;
	price: number;
	sold?: boolean;
	description: string;
	photoUrl: string;
	photos?: string[];
};

export type PieceOverride = {
	sold?: boolean;
	price?: number;
};

const CUSTOM_PIECES_STORAGE_KEY = "whop_custom_pieces";
const PIECE_OVERRIDES_STORAGE_KEY = "victory_piece_overrides";

type GlobalWithCustomPieces = typeof globalThis & {
	__victoryCustomPieces?: CustomPieceInput[];
	__victoryPieceOverrides?: Record<string, PieceOverride>;
};

function customInputToPiece(input: CustomPieceInput): Piece {
	const list = (input.photos ?? [input.photoUrl]).map((url) => url.trim()).filter(Boolean);
	const front = list[0] || input.photoUrl.trim() || "/catalog/racing-stripe-football-jersey-front.webp";
	const side = list[1] || front;
	const rest = list.slice(2);
	const photos = [front, side, ...rest];
	const isPants = input.category === "pants" || (Boolean(input.waist) && Boolean(input.inseam));
	return {
		slug: input.slug,
		title: input.title,
		era: input.era,
		condition: input.condition,
		size: input.size,
		category: input.category ?? "jersey",
		measures: isPants
			? { waist: input.waist || "32", inseam: input.inseam || "30" }
			: { pit_to_pit: input.pitToPit || "23", length: input.length || "27" },
		price: input.price,
		sold: input.sold,
		description: input.description,
		photos,
	};
}

export function readPieceOverrides(): Record<string, PieceOverride> {
	const merged: Record<string, PieceOverride> = {};
	const g = globalThis as GlobalWithCustomPieces;
	if (g.__victoryPieceOverrides) {
		Object.assign(merged, g.__victoryPieceOverrides);
	}
	if (typeof window !== "undefined") {
		try {
			const raw = window.localStorage.getItem(PIECE_OVERRIDES_STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (parsed && typeof parsed === "object") {
					Object.assign(merged, parsed as Record<string, PieceOverride>);
				}
			}
		} catch {
			// ignore storage error
		}
	}
	return merged;
}

export async function updatePieceOverride(slug: string, patch: PieceOverride): Promise<void> {
	const g = globalThis as GlobalWithCustomPieces;
	if (!g.__victoryPieceOverrides) g.__victoryPieceOverrides = {};
	g.__victoryPieceOverrides[slug] = { ...g.__victoryPieceOverrides[slug], ...patch };

	if (typeof window !== "undefined") {
		try {
			const current = readPieceOverrides();
			current[slug] = { ...current[slug], ...patch };
			window.localStorage.setItem(PIECE_OVERRIDES_STORAGE_KEY, JSON.stringify(current));
			window.dispatchEvent(new Event("victory:admin-update"));
		} catch {
			// ignore quota errors
		}
		try {
			await fetch("/api/custom-pieces", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "override", slug, patch }),
			});
		} catch {
			// offline ok
		}
	}
}

export async function removeCustomPiece(slug: string): Promise<void> {
	const g = globalThis as GlobalWithCustomPieces;
	if (Array.isArray(g.__victoryCustomPieces)) {
		g.__victoryCustomPieces = g.__victoryCustomPieces.filter((entry) => entry.slug !== slug);
	}
	if (typeof window !== "undefined") {
		try {
			const existingRaw = window.localStorage.getItem(CUSTOM_PIECES_STORAGE_KEY);
			const existing = existingRaw ? (JSON.parse(existingRaw) as CustomPieceInput[]) : [];
			window.localStorage.setItem(
				CUSTOM_PIECES_STORAGE_KEY,
				JSON.stringify(existing.filter((entry) => entry.slug !== slug)),
			);
			window.dispatchEvent(new Event("victory:admin-update"));
		} catch {
			// ignore
		}
		try {
			await fetch("/api/custom-pieces", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "delete", slug }),
			});
		} catch {
			// ignore
		}
	}
}

export function readStoredCustomPieces(): CustomPieceInput[] {
	const map = new Map<string, CustomPieceInput>();
	const g = globalThis as GlobalWithCustomPieces;
	if (Array.isArray(g.__victoryCustomPieces)) {
		for (const item of g.__victoryCustomPieces) {
			if (item?.slug) map.set(item.slug, item);
		}
	}
	if (typeof window !== "undefined") {
		try {
			const raw = window.localStorage.getItem(CUSTOM_PIECES_STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					for (const item of parsed as CustomPieceInput[]) {
						if (item?.slug && !map.has(item.slug)) map.set(item.slug, item);
					}
				}
			}
		} catch {
			// ignore storage error
		}
	}
	return Array.from(map.values());
}

export async function addDevPiece(input: CustomPieceInput): Promise<void> {
	const g = globalThis as GlobalWithCustomPieces;
	if (!Array.isArray(g.__victoryCustomPieces)) {
		g.__victoryCustomPieces = [];
	}
	const filtered = g.__victoryCustomPieces.filter((entry) => entry.slug !== input.slug);
	filtered.unshift(input);
	g.__victoryCustomPieces = filtered;

	if (typeof window !== "undefined") {
		try {
			const existingRaw = window.localStorage.getItem(CUSTOM_PIECES_STORAGE_KEY);
			const existing = existingRaw ? (JSON.parse(existingRaw) as CustomPieceInput[]) : [];
			const next = [input, ...existing.filter((entry) => entry.slug !== input.slug)];
			window.localStorage.setItem(CUSTOM_PIECES_STORAGE_KEY, JSON.stringify(next));
			window.dispatchEvent(new Event("victory:admin-update"));
		} catch {
			// ignore quota errors
		}
		try {
			await fetch("/api/custom-pieces", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "upsert", piece: input }),
			});
		} catch {
			// ignore network errors in offline mode
		}
	}
}

export function listAllCatalogPieces(): Array<Piece & { isCustom: boolean }> {
	const overrides = readPieceOverrides();
	const customPieces = readStoredCustomPieces().map((item) => ({
		...customInputToPiece(item),
		isCustom: true,
	}));
	const merged: Array<Piece & { isCustom: boolean }> = [...customPieces];
	for (const base of BASE_PIECES) {
		if (!merged.some((entry) => entry.slug === base.slug)) {
			merged.push({ ...base, isCustom: false });
		}
	}
	return merged.map((entry) => {
		const ov = overrides[entry.slug];
		if (!ov) return entry;
		return {
			...entry,
			...(typeof ov.sold === "boolean" ? { sold: ov.sold } : {}),
			...(typeof ov.price === "number" && Number.isFinite(ov.price) ? { price: ov.price } : {}),
		};
	});
}

function buildDevProducts(): DevProduct[] {
	const mergedPieces = listAllCatalogPieces();
	return mergedPieces.map((piece, index) => {
		const isCustom = piece.isCustom;
		const hasFrames =
			!isCustom &&
			piece.slug !== "racing-stripe-football-jersey" &&
			frameSequence(piece.slug).length > 2;
		const photos =
			piece.photos && piece.photos.length > 0
				? piece.photos
				: [`/catalog/${piece.slug}-front.webp`, `/catalog/${piece.slug}-side.webp`];
		return {
			slug: piece.slug,
			title: piece.title,
			headline: `${piece.era}, ${piece.size}, ${piece.condition}`,
			description: piece.description,
			metadata: {
				era: piece.era,
				condition: piece.condition,
				size: piece.size,
				...(piece.measures ?? {}),
				sort: String((index + 1) * 10),
				kind: piece.measures && "waist" in piece.measures ? "bottom" : "top",
				...(piece.tag ? { tag: piece.tag } : {}),
				...(piece.category ? { category: piece.category } : {}),
				...(hasFrames ? { frames: "1" } : {}),
				starter: isCustom ? "0" : "1",
			},
			photos,
			options: [{ name: "size", values: [piece.size] }],
			price: () => piece.price,
			soldOut: () => piece.sold === true,
		};
	});
}

export const DEV_PRODUCTS: DevProduct[] = buildDevProducts();

const USD = { currency: "usd", decimals: 2, displayDecimals: 2 };

function amount(dollars: number): Amount {
	return { units: Math.round(dollars * 100), money: USD };
}

function combinations(options: DevProduct["options"]): string[][] {
	return options.reduce<string[][]>(
		(all, option) => all.flatMap((prefix) => option.values.map((value) => [...prefix, value])),
		[[]],
	);
}

function plansOf(product: DevProduct): PlanChoice[] {
	return combinations(product.options).map((values, index) => ({
		id: `dev-${product.slug}-${index}`,
		title: values.length > 0 ? values.join(", ") : null,
		price: amount(product.price(values)),
		shownPrice: amount(product.price(values)),
		attributes:
			product.options.length > 0
				? Object.fromEntries(product.options.map((option, at) => [option.name, values[at] ?? ""]))
				: null,
		available: !product.soldOut?.(values),
		checkout: null,
		note: product.note?.(values) ?? null,
	}));
}

export function devCatalogItems(): CatalogItem[] {
	return buildDevProducts()
		.map((product) => {
			const plans = plansOf(product);
			const opening = plans[0];
			return {
				id: `dev-${product.slug}`,
				title: product.title,
				slug: product.slug,
				image: product.photos[0] ?? null,
				photos: product.photos,
				headline: product.headline,
				description: product.description,
				priceLabel: opening ? `$${(opening.shownPrice?.units ?? 0) / 100}` : null,
				meta: shopMeta(product.metadata),
				quick: plans.length === 1 && opening ? { planId: opening.id, price: opening.shownPrice } : null,
				variants: plans.map((plan) => ({
					planId: plan.id,
					attributes: plan.attributes ?? {},
					available: plan.available,
					price: plan.shownPrice,
				})),
			};
		})
		.sort((a, b) => a.meta.sort - b.meta.sort);
}

export function devProductView(slug: string): ProductView | null {
	const product = buildDevProducts().find(
		(entry) => entry.slug === slug || `dev-${entry.slug}` === slug,
	);
	if (!product) return null;
	const plans = plansOf(product);
	return {
		id: `dev-${product.slug}`,
		title: product.title,
		headline: product.headline,
		description: product.description,
		image: product.photos[0] ?? null,
		gallery: product.photos,
		options: product.options.map((option) => ({
			name: option.name,
			label: option.name.charAt(0).toUpperCase() + option.name.slice(1),
			values: option.values,
		})),
		plans,
		defaultPlanId: plans[0]?.id ?? null,
	};
}

export function devProductMeta(slug: string) {
	const product = buildDevProducts().find(
		(entry) => entry.slug === slug || `dev-${entry.slug}` === slug,
	);
	return shopMeta(product?.metadata ?? null);
}
