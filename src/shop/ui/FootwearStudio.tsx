import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useCartStore } from "../../lib/cart";

export type ShoeCategory = "all" | "runner" | "court" | "cleat";

export type ShoeModel = {
	id: string;
	code: string;
	name: string;
	category: Exclude<ShoeCategory, "all">;
	subtitle: string;
	basePrice: number;
	image: string;
	shelfGlow: string;
	finishes: Array<{
		id: string;
		label: string;
		swatch: string;
		filter: string;
	}>;
};

export const SHOE_MODELS: ShoeModel[] = [
	{
		id: "hangar-01",
		code: "HANGAR 01",
		name: "Cobalt Air Runner",
		category: "runner",
		subtitle: "Sculpted performance mesh with translucent full-length air unit",
		basePrice: 175,
		image: "/footwear/cobalt-runner.webp",
		shelfGlow: "rgba(0, 255, 102, 0.45)",
		finishes: [
			{ id: "cobalt", label: "Signature Cobalt", swatch: "#2236FF", filter: "none" },
			{ id: "crimson", label: "Matchday Crimson", swatch: "#B91C1C", filter: "hue-rotate(138deg) saturate(1.15)" },
			{ id: "emerald", label: "Pitch Emerald", swatch: "#10B981", filter: "hue-rotate(-78deg) saturate(0.95)" },
			{ id: "obsidian", label: "Stealth Graphite", swatch: "#262626", filter: "saturate(0.12) brightness(0.92)" },
		],
	},
	{
		id: "plinth-02",
		code: "PLINTH 02",
		name: "Court Leather Terracotta",
		category: "court",
		subtitle: "Full-grain Italian calfskin with terracotta suede heel",
		basePrice: 165,
		image: "/footwear/court-terracotta.webp",
		shelfGlow: "rgba(245, 158, 11, 0.45)",
		finishes: [
			{ id: "terracotta", label: "Terracotta Suede", swatch: "#C2512D", filter: "none" },
			{ id: "forest", label: "Forest Heel", swatch: "#10B981", filter: "hue-rotate(105deg) saturate(0.95)" },
			{ id: "cobalt-heel", label: "Victory Cobalt", swatch: "#2236FF", filter: "hue-rotate(-145deg) saturate(1.15)" },
			{ id: "triple-chalk", label: "Archive Chalk", swatch: "#D6D3CD", filter: "saturate(0.15) brightness(1.03)" },
		],
	},
	{
		id: "aero-03",
		code: "AERO 03",
		name: "Emerald Knit Match Cleat",
		category: "cleat",
		subtitle: "Engineered sock-knit upper with molded firm-ground stud plate",
		basePrice: 195,
		image: "/footwear/emerald-cleat.webp",
		shelfGlow: "rgba(16, 185, 129, 0.55)",
		finishes: [
			{ id: "emerald", label: "Forest Emerald", swatch: "#10B981", filter: "none" },
			{ id: "royal", label: "Royal Pitch Blue", swatch: "#1D4ED8", filter: "hue-rotate(68deg) saturate(1.25)" },
			{ id: "ruby", label: "Crimson Boot", swatch: "#991B1B", filter: "hue-rotate(195deg) saturate(1.2)" },
			{ id: "stealth", label: "Midnight Knit", swatch: "#18181B", filter: "saturate(0.15) brightness(0.84)" },
		],
	},
	{
		id: "tier-04",
		code: "TIER 04",
		name: "Onyx Suede Turf Trainer",
		category: "cleat",
		subtitle: "Obsidian suede & breathable mesh with lugged turf traction",
		basePrice: 160,
		image: "/footwear/onyx-trainer.webp",
		shelfGlow: "rgba(34, 54, 255, 0.42)",
		finishes: [
			{ id: "onyx", label: "Obsidian Metallic", swatch: "#1F2937", filter: "none" },
			{ id: "platinum", label: "Washed Concrete", swatch: "#9CA3AF", filter: "brightness(1.24) contrast(0.95)" },
			{ id: "navy-tint", label: "Deep Navy Wash", swatch: "#1E3A8A", filter: "sepia(0.35) hue-rotate(185deg) saturate(1.6)" },
		],
	},
	{
		id: "hangar-05",
		code: "HANGAR 05",
		name: "Crimson Velocity Runner",
		category: "runner",
		subtitle: "Deep crimson knit shell with visible heel cushion chamber",
		basePrice: 180,
		image: "/footwear/crimson-runner.webp",
		shelfGlow: "rgba(220, 38, 38, 0.52)",
		finishes: [
			{ id: "crimson-base", label: "Scarlet Red", swatch: "#DC2626", filter: "none" },
			{ id: "gold-amber", label: "Solar Amber", swatch: "#F59E0B", filter: "hue-rotate(36deg) saturate(1.1)" },
			{ id: "violet", label: "Ultraviolet", swatch: "#7C3AED", filter: "hue-rotate(-72deg) saturate(1.05)" },
		],
	},
	{
		id: "plinth-06",
		code: "PLINTH 06",
		name: "Court Leather Forest",
		category: "court",
		subtitle: "Clean white grain upper paired with pitch-green heel tab",
		basePrice: 165,
		image: "/footwear/forest-court.webp",
		shelfGlow: "rgba(16, 185, 129, 0.48)",
		finishes: [
			{ id: "forest-base", label: "Pitch Green", swatch: "#10B981", filter: "none" },
			{ id: "burgundy", label: "Wine Suede", swatch: "#9F1239", filter: "hue-rotate(-135deg) saturate(1.1)" },
			{ id: "slate", label: "Muted Slate", swatch: "#64748B", filter: "saturate(0.25) brightness(1.02)" },
		],
	},
];

const SHOE_SIZES = ["US 6", "US 7", "US 8", "US 8.5", "US 9", "US 9.5", "US 10", "US 10.5", "US 11", "US 12", "US 13"];

const FW_STYLES = `
/* Overview Shelf Mode */
.dc:has(.fw-shelf-page) { overflow-x: clip; }
.dc .fw-shelf-page {
	max-width: 1400px;
	margin: 0 auto;
	padding: 16px var(--pad) 32px;
	min-height: calc(100svh - 68px);
	display: flex;
	flex-direction: column;
	justify-content: space-between;
}
.fw-top {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	align-items: center;
	gap: 12px 20px;
	padding-bottom: 14px;
	border-bottom: 1px solid var(--line);
}
.fw-h1 { font-size: clamp(24px, 2.8vw, 36px); font-weight: 800; letter-spacing: -.025em; line-height: 1; text-transform: uppercase; }
.fw-filters { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--soft); border-radius: 10px; border: 1px solid var(--line); }
.fw-filter { height: 34px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent; font-size: 12px; font-weight: 600; color: var(--muted); white-space: nowrap; transition: background .2s, color .2s; cursor: pointer; }
.fw-filter[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,.08); }

.fw-shelves { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 24px; margin: auto 0; padding: 18px 0; }
.fw-shelf-card {
	position: relative; display: flex; flex-direction: column; align-items: center; text-align: left;
	padding: 14px 16px 16px; border: 1px solid var(--line); border-radius: 14px; background: var(--paper);
	transition: transform .3s cubic-bezier(.16, 1, .3, 1), box-shadow .3s ease, border-color .3s ease;
	cursor: pointer;
}
.fw-shelf-card:hover { transform: translateY(-6px); border-color: var(--ink); box-shadow: 0 12px 30px rgba(0,0,0,0.08); }
.fw-shoe-stage { position: relative; width: 100%; aspect-ratio: 16 / 9.5; display: grid; place-items: center; padding: 4px 10px 12px; }
.fw-shoe-stage img { width: 88%; height: 88%; object-fit: contain; filter: drop-shadow(0 12px 18px rgba(0,0,0,0.14)); transition: transform .4s cubic-bezier(.16, 1, .3, 1); }
.fw-shelf-card:hover .fw-shoe-stage img { transform: scale(1.05) rotate(-1.5deg); }
.fw-ledge {
	position: relative; width: 100%; height: 7px; border-radius: 999px;
	background: linear-gradient(90deg, rgba(18,18,18,0.06) 0%, rgba(18,18,18,0.24) 50%, rgba(18,18,18,0.06) 100%);
	box-shadow: 0 6px 22px var(--ledge-glow, rgba(16, 185, 129, 0.45)), 0 2px 10px rgba(245, 158, 11, 0.3);
	transition: box-shadow .35s ease;
}
.fw-shelf-card:hover .fw-ledge { box-shadow: 0 8px 28px var(--ledge-glow, rgba(16, 185, 129, 0.7)), 0 4px 16px rgba(245, 158, 11, 0.5); }
.fw-card-meta { width: 100%; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-top: 12px; font-variant-numeric: tabular-nums; }
.fw-card-code { font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.fw-card-name { font-size: 15px; font-weight: 700; color: var(--ink); margin-top: 1px; }
.fw-card-cta { font-size: 12px; font-weight: 700; color: var(--accent); }

/* Strictly Zero-Scroll Viewing & Ordering Studio */
.dc:has(.fw-viewport) {
	height: 100svh;
	max-height: 100svh;
	min-height: 0 !important;
	overflow: hidden;
}
.dc:has(.fw-viewport) > main {
	flex: 1;
	min-height: 0;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}
.dc:has(.fw-viewport) .m-bar,
.dc:has(.fw-viewport) .m-head,
.dc:has(.fw-viewport) .m-foot {
	display: none;
}
.dc .fw-viewport {
	position: relative;
	width: 100%;
	flex: 1;
	height: 100%;
	min-height: 0;
	overflow: hidden;
	display: flex;
	flex-direction: column;
	background: var(--paper);
}

.fw-studio-topbar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 10px;
	padding: 10px var(--pad);
	border-bottom: 1px solid var(--line);
	background: var(--paper);
	z-index: 12;
	flex: none;
}
.fw-top-left, .fw-top-right { display: flex; align-items: center; gap: 10px; min-width: 0; }
.fw-top-left { flex: 1; }
.fw-top-right { flex: none; }
.fw-back-pill { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); font-size: 12px; font-weight: 700; white-space: nowrap; flex: none; transition: background .2s, color .2s, border-color .2s; cursor: pointer; }
.fw-back-pill:hover { border-color: var(--ink); background: var(--ink); color: var(--paper); }
.fw-title-block { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; }
.fw-title-main { font-size: clamp(14px, 1.8vw, 20px); font-weight: 800; text-transform: uppercase; letter-spacing: -.015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fw-title-code { font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

.fw-switch-pills { display: inline-flex; align-items: center; gap: 4px; padding: 2px; background: var(--soft); border-radius: 999px; border: 1px solid var(--line); flex: none; }
.fw-arrow-sm { width: 32px; height: 32px; border: 0; border-radius: 50%; background: var(--paper); font-size: 16px; font-weight: 700; display: grid; place-items: center; transition: background .2s, color .2s; cursor: pointer; }
.fw-arrow-sm:hover { background: var(--ink); color: var(--paper); }
.fw-bag-pill { height: 38px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--paper); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: background .2s, color .2s, border-color .2s; }
.fw-bag-pill:hover { border-color: var(--ink); background: var(--ink); color: var(--paper); }
.fw-buy-pill { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 18px; border-radius: 999px; border: 0; background: var(--accent); color: var(--accent-ink) !important; font-size: 13px; font-weight: 700; white-space: nowrap; cursor: pointer; transition: background .2s; }
.fw-buy-pill:hover { background: var(--ink); }

.fw-workspace { position: relative; flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: stretch; overflow: hidden; }
.fw-stage-center {
	position: relative; flex: 1; min-width: 0; min-height: 0; height: 100%;
	display: flex; flex-direction: column; align-items: center; justify-content: center;
	padding: 10px 20px 14px; overflow: hidden;
	background: radial-gradient(circle at 50% 40%, rgba(16, 185, 129, 0.12) 0%, rgba(245, 158, 11, 0.08) 32%, var(--soft) 78%);
}

.fw-carousel-wrap { position: relative; width: 100%; flex: 1; min-width: 0; min-height: 0; container-type: size; display: grid; place-items: center; overflow: hidden; touch-action: pan-y; cursor: grab; user-select: none; }
.fw-carousel-wrap:active { cursor: grabbing; }
.fw-peek { position: absolute; top: 50%; width: 20%; max-width: 240px; opacity: .22; filter: blur(1px) grayscale(0.2); pointer-events: none; transition: transform .28s cubic-bezier(.16, 1, .3, 1); }
.fw-peek.left { left: -4%; transform: translateY(-50%) scale(.84); }
.fw-peek.right { right: -4%; transform: translateY(-50%) scale(.84); }

.fw-active-box {
	position: relative;
	width: min(92cqw, calc(90cqh * 1.6), 680px);
	height: min(90cqh, calc(92cqw / 1.6), 420px);
	display: grid;
	place-items: center;
	animation: fw-shoe-in .32s cubic-bezier(.16, 1, .3, 1) both;
	cursor: grab;
	will-change: transform;
}
.fw-active-box:active { cursor: grabbing; }
@keyframes fw-shoe-in { from { opacity: 0; transform: scale(.93) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
.fw-active-img { width: 100%; height: 100%; object-fit: contain; transition: filter .22s ease, transform .3s ease; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.fw-active-box:hover .fw-active-img { transform: scale(1.03); }

.fw-pedestal-bar {
	position: relative; width: min(78%, 580px); height: 9px; border-radius: 999px;
	background: linear-gradient(90deg, rgba(18,18,18,0.08), rgba(18,18,18,0.34), rgba(18,18,18,0.08));
	box-shadow: 0 12px 34px 4px var(--pedestal-glow, rgba(16, 185, 129, 0.45)), 0 4px 18px rgba(245, 158, 11, 0.35);
	flex: none; margin-top: 4px;
}

/* Streamlined Bottom Control Bar (Colorways, Sizes & Immediate Order CTA) */
.fw-order-bar {
	flex: none;
	background: var(--paper);
	border-top: 1px solid var(--line);
	padding: 10px var(--pad) 12px;
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 10px 16px;
	z-index: 10;
}
.fw-group { display: flex; align-items: center; gap: 8px; min-width: 0; }
.fw-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); flex: none; }

.fw-swatches-inline { display: flex; align-items: center; gap: 6px; }
.fw-swatch-dot {
	width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid rgba(0,0,0,0.22);
	padding: 0; cursor: pointer; transition: transform .15s ease, outline .15s ease;
	display: grid; place-items: center; flex: none; background: transparent;
}
.fw-swatch-dot[aria-pressed="true"] { outline: 2px solid var(--accent); outline-offset: 2px; transform: scale(1.1); }
.fw-swatch-dot:hover { transform: scale(1.08); }
.fw-swatch-core { width: 100%; height: 100%; border-radius: 50%; }
.fw-finish-name { font-size: 12px; font-weight: 600; color: var(--ink); white-space: nowrap; }

.fw-sizes-inline {
	display: flex; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none;
	max-width: 420px; padding: 2px 0; -webkit-overflow-scrolling: touch; flex-wrap: nowrap;
}
.fw-size-chip {
	height: 28px; min-width: 40px; padding: 0 6px; border: 1px solid var(--line);
	border-radius: 6px; background: var(--paper); font-size: 11px; font-weight: 700;
	font-variant-numeric: tabular-nums; cursor: pointer; transition: background .15s, color .15s;
	flex-shrink: 0; white-space: nowrap;
}
.fw-size-chip[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.fw-size-chip:hover:not([aria-pressed="true"]) { border-color: var(--ink); }

.fw-direct-order-btn {
	height: 38px; padding: 0 20px; border-radius: 999px; border: 0;
	background: var(--accent); color: var(--accent-ink) !important; font-size: 13px; font-weight: 700;
	cursor: pointer; transition: background .2s, transform .15s; white-space: nowrap; flex: none;
}
.fw-direct-order-btn:hover { background: var(--ink); }

@media (max-width: 900px) {
	.fw-shelves { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	.fw-order-bar {
		flex-direction: column;
		align-items: stretch;
		gap: 8px;
		padding: 8px 12px 10px;
	}
	.fw-group { width: 100%; justify-content: flex-start; }
	.fw-sizes-inline { max-width: 100%; }
	.fw-direct-order-btn { width: 100%; text-align: center; height: 38px; }
}

@media (max-width: 600px) {
	.fw-shelves { grid-template-columns: 1fr; gap: 16px; }
	.fw-studio-topbar { padding: 8px 10px; gap: 6px; }
	.fw-bag-pill { display: none; }
	.fw-buy-pill { height: 34px; padding: 0 12px; font-size: 12px; }
	.fw-peek { display: none; }
}
`;

export function FootwearStudio(props: { initialShoeId?: string }) {
	const navigate = useNavigate();
	const addLine = useCartStore((state) => state.addLine);
	const openCart = useCartStore((state) => state.openCart);

	const initialIdx = props.initialShoeId
		? SHOE_MODELS.findIndex((s) => s.id === props.initialShoeId)
		: -1;

	const [category, setCategory] = useState<ShoeCategory>("all");
	const [selectedIndex, setSelectedIndex] = useState<number | null>(initialIdx >= 0 ? initialIdx : null);
	const [finishByShoe, setFinishByShoe] = useState<Record<string, string>>({});
	const [size, setSize] = useState("US 10");
	const [added, setAdded] = useState(false);

	// Pointer + trackpad swipe gesture state for mobile & desktop
	const [dragOffset, setDragOffset] = useState(0);
	const [isDragging, setIsDragging] = useState(false);
	const dragStartX = useRef<number | null>(null);
	const didSwipeRef = useRef(false);
	const wheelLockRef = useRef(0);

	useEffect(() => {
		if (!props.initialShoeId) return;
		const idx = SHOE_MODELS.findIndex((s) => s.id === props.initialShoeId);
		if (idx >= 0) setSelectedIndex(idx);
	}, [props.initialShoeId]);

	const visibleShoes =
		category === "all"
			? SHOE_MODELS
			: SHOE_MODELS.filter((shoe) => shoe.category === category);

	const activeShoe = selectedIndex !== null ? SHOE_MODELS[selectedIndex] ?? SHOE_MODELS[0] : null;
	const prevShoe =
		selectedIndex !== null
			? SHOE_MODELS[(selectedIndex - 1 + SHOE_MODELS.length) % SHOE_MODELS.length]
			: null;
	const nextShoe =
		selectedIndex !== null ? SHOE_MODELS[(selectedIndex + 1) % SHOE_MODELS.length] : null;

	const activeFinish = activeShoe
		? activeShoe.finishes.find((f) => f.id === finishByShoe[activeShoe.id]) ??
			activeShoe.finishes[0]
		: null;

	const submitShoe = (goCheckout: boolean, overrideShoe?: ShoeModel) => {
		const targetShoe = overrideShoe ?? activeShoe;
		if (!targetShoe) return;
		const targetFinish = targetShoe.finishes.find((f) => f.id === finishByShoe[targetShoe.id]) ?? targetShoe.finishes[0];
		const planId = `dev-footwear-${targetShoe.id}-${Date.now().toString(36)}`;

		addLine({
			planId,
			title: `${targetShoe.name} (${targetFinish.label})`,
			quantity: 1,
			image: targetShoe.image,
			size,
			shown: {
				units: Math.round(targetShoe.basePrice * 100),
				money: { currency: "usd", decimals: 2, displayDecimals: 2 },
			},
			detail: `Match Fit Footwear · ${size} · ${targetFinish.label}`,
			customSpec: {
				category: "footwear",
				modeLabel: "Victory Sports Footwear",
				shoeModel: targetShoe.name,
				shoeColorway: targetFinish.label,
				size,
			},
		});

		if (goCheckout) {
			void navigate({
				to: "/checkout/$planId",
				params: { planId },
				search: { quantity: 1, items: `${planId}:1` },
			});
			return;
		}
		setAdded(true);
		openCart();
	};

	if (selectedIndex === null || !activeShoe || !activeFinish) {
		return (
			<>
				<style>{FW_STYLES}</style>
				<div className="fw-shelf-page">
					<header className="fw-top">
						<div>
							<h1 className="fw-h1">Footwear</h1>
						</div>

						<div className="fw-filters" role="group" aria-label="Filter footwear silhouettes">
							{(
								[
									["all", "All Silhouettes"],
									["runner", "Runners"],
									["court", "Court Leather"],
									["cleat", "Cleats & Turf"],
								] as const
							).map(([val, label]) => (
								<button
									key={val}
									type="button"
									className="fw-filter"
									aria-pressed={category === val}
									onClick={() => setCategory(val)}
								>
									{label}
								</button>
							))}
						</div>
					</header>

					<section className="fw-shelves" aria-label="Footwear collection shelves">
						{visibleShoes.map((shoe) => {
							const globalIdx = SHOE_MODELS.findIndex((m) => m.id === shoe.id);
							return (
								<article
									key={shoe.id}
									className="fw-shelf-card"
									style={{ "--ledge-glow": shoe.shelfGlow } as React.CSSProperties}
									onClick={() => {
										setSelectedIndex(globalIdx);
										setAdded(false);
									}}
								>
									<div className="fw-shoe-stage">
										<img
											src={shoe.image}
											alt={`${shoe.name} side profile`}
											loading="eager"
											referrerPolicy="no-referrer"
										/>
									</div>
									<div className="fw-ledge" aria-hidden="true" />
									<div className="fw-card-meta">
										<div>
											<div className="fw-card-code">{shoe.code}</div>
											<div className="fw-card-name">{shoe.name}</div>
										</div>
										<div style={{ textAlign: "right" }}>
											<strong style={{ display: "block", fontSize: 16 }}>${shoe.basePrice}</strong>
											<button
												type="button"
												className="fw-card-cta"
												style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
												onClick={(e) => {
													e.stopPropagation();
													submitShoe(true, shoe);
												}}
											>
												Order Now →
											</button>
										</div>
									</div>
								</article>
							);
						})}
					</section>
				</div>
			</>
		);
	}

	return (
		<>
			<style>{FW_STYLES}</style>
			<div className="fw-viewport">
				{/* Slim Top Bar */}
				<div className="fw-studio-topbar">
					<div className="fw-top-left">
						<button
							type="button"
							className="fw-back-pill"
							onClick={() => {
								setSelectedIndex(null);
								setAdded(false);
							}}
						>
							← Wall
						</button>
						<div className="fw-title-block">
							<strong className="fw-title-main">{activeShoe.name}</strong>
							<span className="fw-title-code">
								{activeShoe.code} · {String(selectedIndex + 1).padStart(2, "0")}/{String(SHOE_MODELS.length).padStart(2, "0")}
							</span>
						</div>
					</div>

					<div className="fw-top-right">
						<button
							type="button"
							className="fw-bag-pill"
							onClick={() => (added ? openCart() : submitShoe(false))}
						>
							{added ? "Open Bag" : "+ Bag"}
						</button>
						<button type="button" className="fw-buy-pill" onClick={() => submitShoe(true)}>
							<span>Order ${activeShoe.basePrice} →</span>
						</button>
					</div>
				</div>

				{/* Center Stage Presentation (Pure Swipe on Mobile & Desktop) */}
				<div className="fw-workspace">
					<div className="fw-stage-center">
						<div
							className="fw-carousel-wrap"
							onPointerDown={(e) => {
								dragStartX.current = e.clientX;
								didSwipeRef.current = false;
								setIsDragging(true);
								setDragOffset(0);
								try {
									e.currentTarget.setPointerCapture(e.pointerId);
								} catch {}
							}}
							onPointerMove={(e) => {
								if (dragStartX.current === null) return;
								const dx = e.clientX - dragStartX.current;
								if (Math.abs(dx) > 8) didSwipeRef.current = true;
								setDragOffset(dx);
							}}
							onPointerUp={(e) => {
								if (dragStartX.current === null) return;
								const dx = e.clientX - dragStartX.current;
								dragStartX.current = null;
								setIsDragging(false);
								setDragOffset(0);
								try {
									e.currentTarget.releasePointerCapture(e.pointerId);
								} catch {}
								if (dx < -42) {
									setSelectedIndex((selectedIndex + 1) % SHOE_MODELS.length);
									setAdded(false);
								} else if (dx > 42) {
									setSelectedIndex((selectedIndex - 1 + SHOE_MODELS.length) % SHOE_MODELS.length);
									setAdded(false);
								}
							}}
							onPointerCancel={() => {
								dragStartX.current = null;
								setIsDragging(false);
								setDragOffset(0);
							}}
							onWheel={(e) => {
								if (Math.abs(e.deltaX) > 24 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
									const now = Date.now();
									if (now - wheelLockRef.current < 360) return;
									wheelLockRef.current = now;
									if (e.deltaX > 0) {
										setSelectedIndex((selectedIndex + 1) % SHOE_MODELS.length);
									} else {
										setSelectedIndex((selectedIndex - 1 + SHOE_MODELS.length) % SHOE_MODELS.length);
									}
									setAdded(false);
								}
							}}
						>
							{prevShoe ? (
								<img
									src={prevShoe.image}
									alt=""
									aria-hidden="true"
									className="fw-peek left"
									draggable={false}
									style={{ transform: `translate3d(${dragOffset * 0.28}px, -50%, 0) scale(.84)` }}
									referrerPolicy="no-referrer"
								/>
							) : null}

							<div
								key={activeShoe.id}
								className="fw-active-box"
								style={{
									transform: `translate3d(${dragOffset}px, 0, 0) rotate(${dragOffset * 0.014}deg)`,
									transition: isDragging ? "none" : "transform .28s cubic-bezier(.16, 1, .3, 1)",
								}}
								onClick={() => {
									if (!didSwipeRef.current) submitShoe(true);
								}}
							>
								<img
									src={activeShoe.image}
									alt={`${activeShoe.name} in ${activeFinish.label}`}
									className="fw-active-img"
									draggable={false}
									style={{ filter: `${activeFinish.filter} drop-shadow(0 20px 28px rgba(0,0,0,0.18))` }}
									referrerPolicy="no-referrer"
								/>
							</div>

							{nextShoe ? (
								<img
									src={nextShoe.image}
									alt=""
									aria-hidden="true"
									className="fw-peek right"
									draggable={false}
									style={{ transform: `translate3d(${dragOffset * 0.28}px, -50%, 0) scale(.84)` }}
									referrerPolicy="no-referrer"
								/>
							) : null}
						</div>

						<div
							className="fw-pedestal-bar"
							style={{ "--pedestal-glow": activeShoe.shelfGlow } as React.CSSProperties}
							aria-hidden="true"
						/>
					</div>

					{/* Clean Bottom Control & Order Bar */}
					<footer className="fw-order-bar">
						<div className="fw-group">
							<span className="fw-lbl">Color:</span>
							<div className="fw-swatches-inline" role="group" aria-label="Shoe Colorway">
								{activeShoe.finishes.map((finish) => (
									<button
										key={finish.id}
										type="button"
										className="fw-swatch-dot"
										aria-pressed={activeFinish.id === finish.id}
										title={finish.label}
										onClick={() =>
											setFinishByShoe((cur) => ({ ...cur, [activeShoe.id]: finish.id }))
										}
									>
										<span className="fw-swatch-core" style={{ background: finish.swatch }} />
									</button>
								))}
							</div>
							<span className="fw-finish-name">{activeFinish.label}</span>
						</div>

						<div className="fw-group">
							<span className="fw-lbl">Size:</span>
							<div className="fw-sizes-inline" role="group" aria-label="Select Shoe Size">
								{SHOE_SIZES.map((s) => (
									<button
										key={s}
										type="button"
										className="fw-size-chip"
										aria-pressed={size === s}
										onClick={() => setSize(s)}
									>
										{s}
									</button>
								))}
							</div>
						</div>

						<button
							type="button"
							className="fw-direct-order-btn"
							onClick={() => submitShoe(true)}
						>
							Order Pair Now · ${activeShoe.basePrice} →
						</button>
					</footer>
				</div>
			</div>
		</>
	);
}
