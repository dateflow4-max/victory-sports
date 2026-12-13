import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useCartStore } from "../../lib/cart";
import { triggerFlyToBag } from "./bag-motion";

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
		basePrice: 195000,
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
		basePrice: 185000,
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
		basePrice: 220000,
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
		basePrice: 180000,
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
		basePrice: 210000,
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
		basePrice: 185000,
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

const CATEGORY_NAME: Record<Exclude<ShoeCategory, "all">, string> = {
	runner: "Runner",
	court: "Court",
	cleat: "Match Cleat",
};

const FW_STYLES = `
.fw-page {
	max-width: 1296px;
	margin: 0 auto;
	padding: 16px var(--pad) 72px;
}
.fw-head-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 18px;
}
.fw-back-link {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	height: 36px;
	padding: 0;
	border: 0;
	background: transparent;
	font-size: 14px;
	font-weight: 500;
	color: var(--ink);
	cursor: pointer;
	transition: color .2s ease;
}
.fw-back-link:hover { color: var(--accent); }
.fw-counter {
	font-size: 13px;
	color: var(--muted);
	font-variant-numeric: tabular-nums;
	letter-spacing: .04em;
}

.fw-layout {
	display: grid;
	grid-template-columns: minmax(0, 1.32fr) minmax(340px, 0.88fr);
	gap: 44px;
	align-items: start;
}

/* Left Column: Editorial Stage + Model Selector Rail */
.fw-stage-col {
	display: flex;
	flex-direction: column;
	gap: 14px;
	min-width: 0;
}
.fw-stage-card {
	position: relative;
	border-radius: 14px;
	background: radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.09) 0%, rgba(245, 158, 11, 0.05) 38%, var(--soft) 80%);
	padding: 28px 24px 26px;
	min-height: clamp(360px, 54vh, 520px);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: space-between;
	overflow: hidden;
	touch-action: pan-y;
	cursor: grab;
	user-select: none;
}
.fw-stage-card:active { cursor: grabbing; }

.fw-stage-nav {
	position: absolute;
	top: 50%;
	left: 16px;
	right: 16px;
	transform: translateY(-50%);
	display: flex;
	justify-content: space-between;
	pointer-events: none;
	z-index: 4;
}
.fw-nav-btn {
	pointer-events: auto;
	width: 40px;
	height: 40px;
	border-radius: 50%;
	border: 1px solid var(--line);
	background: var(--paper);
	color: var(--ink);
	display: grid;
	place-items: center;
	cursor: pointer;
	transition: background .2s ease, color .2s ease, border-color .2s ease, transform .2s ease;
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
}
.fw-nav-btn:hover {
	background: var(--ink);
	border-color: var(--ink);
	color: var(--paper);
	transform: scale(1.05);
}

.fw-hero-wrap {
	position: relative;
	width: 100%;
	flex: 1;
	min-height: 250px;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 16px 36px 12px;
	will-change: transform;
	animation: fw-enter .32s cubic-bezier(.16, 1, .3, 1) both;
}
@keyframes fw-enter {
	from { opacity: 0; transform: scale(.94) translateY(8px); }
	to { opacity: 1; transform: scale(1) translateY(0); }
}
.fw-hero-img {
	display: block;
	width: auto;
	height: auto;
	max-width: 100%;
	max-height: clamp(220px, 38vh, 360px);
	object-fit: contain;
	transition: filter .22s ease, transform .3s ease;
	pointer-events: none;
	user-select: none;
	-webkit-user-drag: none;
}
.fw-stage-card:hover .fw-hero-img { transform: scale(1.025); }

.fw-pedestal-bar {
	width: min(74%, 500px);
	height: 8px;
	border-radius: 999px;
	background: linear-gradient(90deg, rgba(18,18,18,0.06), rgba(18,18,18,0.28), rgba(18,18,18,0.06));
	box-shadow: 0 12px 30px 4px var(--pedestal-glow, rgba(16, 185, 129, 0.4)), 0 4px 16px rgba(245, 158, 11, 0.28);
	flex: none;
}

.fw-model-rail {
	display: grid;
	grid-template-columns: repeat(6, minmax(0, 1fr));
	gap: 8px;
}
.fw-model-thumb {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	padding: 10px 6px 8px;
	border: 1px solid var(--line);
	border-radius: 10px;
	background: var(--paper);
	cursor: pointer;
	transition: border-color .2s ease, background .2s ease, transform .2s ease;
	min-width: 0;
}
.fw-model-thumb:hover {
	border-color: var(--ink);
	transform: translateY(-2px);
}
.fw-model-thumb[aria-pressed="true"] {
	border-color: var(--ink);
	background: var(--soft);
	box-shadow: inset 0 0 0 1px var(--ink);
}
.fw-model-thumb img {
	width: 100%;
	height: 44px;
	object-fit: contain;
	pointer-events: none;
}
.fw-model-thumb span {
	font-size: 11px;
	font-weight: 600;
	color: var(--ink);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	max-width: 100%;
}

/* Right Column: Contiguous Purchase Module */
.fw-buy-col {
	position: sticky;
	top: 86px;
	display: flex;
	flex-direction: column;
	gap: 20px;
	min-width: 0;
}
.fw-kicker {
	font-size: 12px;
	letter-spacing: .08em;
	text-transform: uppercase;
	color: var(--muted);
}
.fw-title {
	margin: 4px 0 0;
	font-size: clamp(26px, 2.7vw, 38px);
	font-weight: 800;
	letter-spacing: -.025em;
	line-height: 1.02;
	text-transform: uppercase;
	text-wrap: balance;
}
.fw-subtitle {
	margin: 10px 0 0;
	font-size: 15px;
	line-height: 1.5;
	color: var(--body);
}
.fw-price-row {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12px;
	padding-bottom: 18px;
	border-bottom: 1px solid var(--line);
}
.fw-price {
	font-size: 26px;
	font-weight: 800;
	letter-spacing: -.015em;
	font-variant-numeric: tabular-nums;
}
.fw-stock-note {
	font-size: 13px;
	color: var(--muted);
}

.fw-section {
	display: flex;
	flex-direction: column;
	gap: 10px;
}
.fw-sec-label {
	display: flex;
	justify-content: space-between;
	align-items: baseline;
	font-size: 13px;
	color: var(--muted);
}
.fw-sec-label strong {
	color: var(--ink);
	font-weight: 600;
}

.fw-swatches {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
}
.fw-swatch-btn {
	width: 36px;
	height: 36px;
	padding: 3px;
	border-radius: 50%;
	border: 1px solid var(--line);
	background: var(--paper);
	cursor: pointer;
	transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
}
.fw-swatch-btn:hover { transform: scale(1.06); border-color: var(--ink); }
.fw-swatch-btn[aria-pressed="true"] {
	border-color: var(--ink);
	box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--ink);
}
.fw-swatch-fill {
	display: block;
	width: 100%;
	height: 100%;
	border-radius: 50%;
}

.fw-size-grid {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 8px;
}
.fw-size-btn {
	min-height: 44px;
	padding: 0 8px;
	border: 1px solid var(--line);
	border-radius: 8px;
	background: var(--paper);
	color: var(--ink);
	font-size: 13px;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
	cursor: pointer;
	transition: background .18s ease, color .18s ease, border-color .18s ease;
}
.fw-size-btn:hover { border-color: var(--ink); }
.fw-size-btn[aria-pressed="true"] {
	background: var(--ink);
	border-color: var(--ink);
	color: var(--paper);
}

.fw-actions {
	display: flex;
	flex-direction: column;
	gap: 10px;
	padding-top: 4px;
}
.fw-primary-btn {
	width: 100%;
	height: 52px;
	padding: 0 24px;
	border: 0;
	border-radius: 999px;
	background: var(--accent);
	color: var(--accent-ink) !important;
	font-size: 15px;
	font-weight: 700;
	white-space: nowrap;
	cursor: pointer;
	transition: background .2s ease;
}
.fw-primary-btn:hover { background: var(--ink); }

.fw-secondary-btn {
	width: 100%;
	height: 48px;
	padding: 0 24px;
	border: 1px solid var(--ink);
	border-radius: 999px;
	background: transparent;
	color: var(--ink) !important;
	font-size: 14px;
	font-weight: 600;
	white-space: nowrap;
	cursor: pointer;
	transition: background .2s ease, color .2s ease;
}
.fw-secondary-btn:hover {
	background: var(--ink);
	color: var(--paper) !important;
}

.fw-promises {
	display: grid;
	gap: 6px;
	padding-top: 14px;
	border-top: 1px solid var(--line);
	font-size: 13px;
	color: var(--muted);
	line-height: 1.45;
}

@media (max-width: 960px) {
	.fw-layout {
		grid-template-columns: 1fr;
		gap: 24px;
	}
	.fw-buy-col {
		position: static;
	}
}

@media (max-width: 768px) {
	.fw-page {
		padding: 12px var(--pad) 92px;
	}
	.fw-head-row {
		margin-bottom: 12px;
	}
	.fw-stage-card {
		min-height: 290px;
		padding: 18px 14px 20px;
		border-radius: 12px;
	}
	.fw-stage-nav {
		left: 10px;
		right: 10px;
	}
	.fw-nav-btn {
		width: 36px;
		height: 36px;
	}
	.fw-hero-wrap {
		min-height: 205px;
		padding: 10px 28px;
	}
	.fw-hero-img {
		max-height: 210px;
	}
	.fw-model-rail {
		display: flex;
		overflow-x: auto;
		scrollbar-width: none;
		gap: 8px;
		padding-bottom: 2px;
	}
	.fw-model-rail::-webkit-scrollbar { display: none; }
	.fw-model-thumb {
		flex: 0 0 92px;
		padding: 8px 6px;
	}
	.fw-title {
		font-size: 25px;
	}
	.fw-price {
		font-size: 23px;
	}
}
`;

export function FootwearStudio(props: { initialShoeId?: string }) {
	const navigate = useNavigate();
	const addLine = useCartStore((state) => state.addLine);
	const openCart = useCartStore((state) => state.openCart);

	const initialIdx = props.initialShoeId
		? SHOE_MODELS.findIndex((s) => s.id === props.initialShoeId)
		: 0;

	const [selectedIndex, setSelectedIndex] = useState<number>(initialIdx >= 0 ? initialIdx : 0);
	const [finishByShoe, setFinishByShoe] = useState<Record<string, string>>({});
	const [size, setSize] = useState("US 10");
	const [addedKey, setAddedKey] = useState<string | null>(null);

	const [dragOffset, setDragOffset] = useState(0);
	const [isDragging, setIsDragging] = useState(false);
	const dragStartX = useRef<number | null>(null);
	const wheelLockRef = useRef(0);

	useEffect(() => {
		if (!props.initialShoeId) return;
		const idx = SHOE_MODELS.findIndex((s) => s.id === props.initialShoeId);
		if (idx >= 0) setSelectedIndex(idx);
	}, [props.initialShoeId]);

	const activeShoe = SHOE_MODELS[selectedIndex] ?? SHOE_MODELS[0];
	const activeFinish =
		activeShoe.finishes.find((f) => f.id === finishByShoe[activeShoe.id]) ??
		activeShoe.finishes[0];
	const selectionKey = `${activeShoe.id}:${activeFinish.id}:${size}`;
	const isInBag = addedKey === selectionKey;

	const stepShoe = (delta: number) => {
		setSelectedIndex((cur) => (cur + delta + SHOE_MODELS.length) % SHOE_MODELS.length);
	};

	const submitShoe = (goCheckout: boolean, sourceEl?: Element | null) => {
		const planId = `dev-footwear-${activeShoe.id}-${Date.now().toString(36)}`;

		addLine({
			planId,
			title: `${activeShoe.name} (${activeFinish.label})`,
			quantity: 1,
			image: activeShoe.image,
			size,
			shown: {
				units: Math.round(activeShoe.basePrice),
				money: { currency: "ugx", decimals: 0, displayDecimals: 0 },
			},
			detail: `Match Fit Footwear · ${size} · ${activeFinish.label}`,
			customSpec: {
				category: "footwear",
				modeLabel: "Victory Sports Footwear",
				shoeModel: activeShoe.name,
				shoeColorway: activeFinish.label,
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
		triggerFlyToBag(sourceEl ?? null, activeShoe.image);
		setAddedKey(selectionKey);
	};

	return (
		<>
			<style>{FW_STYLES}</style>
			<div className="fw-page">
				<div className="fw-head-row">
					<button
						type="button"
						className="fw-back-link"
						onClick={() => {
							if (window.history.length > 1) {
								window.history.back();
							} else {
								void navigate({ to: "/collections/$label", params: { label: "all" } });
							}
						}}
					>
						<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
							<path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
						</svg>
						Back to store
					</button>
					<span className="fw-counter">
						{String(selectedIndex + 1).padStart(2, "0")} / {String(SHOE_MODELS.length).padStart(2, "0")}
					</span>
				</div>

				<div className="fw-layout">
					<div className="fw-stage-col">
						<div
							className="fw-stage-card"
							onPointerDown={(e) => {
								if ((e.target as HTMLElement).closest("button")) return;
								dragStartX.current = e.clientX;
								setIsDragging(true);
								setDragOffset(0);
								try {
									e.currentTarget.setPointerCapture(e.pointerId);
								} catch {}
							}}
							onPointerMove={(e) => {
								if (dragStartX.current === null) return;
								setDragOffset(e.clientX - dragStartX.current);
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
								if (dx < -42) stepShoe(1);
								else if (dx > 42) stepShoe(-1);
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
									stepShoe(e.deltaX > 0 ? 1 : -1);
								}
							}}
						>
							<div className="fw-stage-nav">
								<button
									type="button"
									className="fw-nav-btn"
									aria-label="Previous shoe model"
									onClick={() => stepShoe(-1)}
								>
									<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
										<path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
									</svg>
								</button>
								<button
									type="button"
									className="fw-nav-btn"
									aria-label="Next shoe model"
									onClick={() => stepShoe(1)}
								>
									<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
										<path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
									</svg>
								</button>
							</div>

							<div
								key={activeShoe.id}
								className="fw-hero-wrap"
								style={{
									transform: `translate3d(${dragOffset}px, 0, 0) rotate(${dragOffset * 0.014}deg)`,
									transition: isDragging ? "none" : "transform .28s cubic-bezier(.16, 1, .3, 1)",
								}}
							>
								<img
									src={activeShoe.image}
									alt={`${activeShoe.name} in ${activeFinish.label}`}
									className="fw-hero-img"
									draggable={false}
									style={{ filter: `${activeFinish.filter} drop-shadow(0 18px 24px rgba(0,0,0,0.16))` }}
									referrerPolicy="no-referrer"
								/>
							</div>

							<div
								className="fw-pedestal-bar"
								style={{ "--pedestal-glow": activeShoe.shelfGlow } as React.CSSProperties}
								aria-hidden="true"
							/>
						</div>

						<div className="fw-model-rail" role="group" aria-label="Select footwear model">
							{SHOE_MODELS.map((shoe, idx) => (
								<button
									key={shoe.id}
									type="button"
									className="fw-model-thumb"
									aria-pressed={idx === selectedIndex}
									onClick={() => setSelectedIndex(idx)}
								>
									<img src={shoe.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
									<span>{shoe.code}</span>
								</button>
							))}
						</div>
					</div>

					<aside className="fw-buy-col" aria-label="Footwear options and purchase">
						<div>
							<p className="fw-kicker">
								{activeShoe.code} · {CATEGORY_NAME[activeShoe.category]}
							</p>
							<h1 className="fw-title">{activeShoe.name}</h1>
							<p className="fw-subtitle">{activeShoe.subtitle}</p>
						</div>

						<div className="fw-price-row">
							<strong className="fw-price">UGX {activeShoe.basePrice.toLocaleString("en-US")}</strong>
							<span className="fw-stock-note">Pickup or Rider Delivery</span>
						</div>

						<div className="fw-section">
							<div className="fw-sec-label">
								<span>Colorway</span>
								<strong>{activeFinish.label}</strong>
							</div>
							<div className="fw-swatches" role="group" aria-label="Colorway">
								{activeShoe.finishes.map((finish) => (
									<button
										key={finish.id}
										type="button"
										className="fw-swatch-btn"
										aria-pressed={activeFinish.id === finish.id}
										aria-label={finish.label}
										title={finish.label}
										onClick={() =>
											setFinishByShoe((cur) => ({ ...cur, [activeShoe.id]: finish.id }))
										}
									>
										<span className="fw-swatch-fill" style={{ background: finish.swatch }} />
									</button>
								))}
							</div>
						</div>

						<div className="fw-section">
							<div className="fw-sec-label">
								<span>Size (US)</span>
								<strong>{size}</strong>
							</div>
							<div className="fw-size-grid" role="group" aria-label="Select shoe size">
								{SHOE_SIZES.map((s) => (
									<button
										key={s}
										type="button"
										className="fw-size-btn"
										aria-pressed={size === s}
										onClick={() => setSize(s)}
									>
										{s}
									</button>
								))}
							</div>
						</div>

						<div className="fw-actions">
							<button
								type="button"
								className="fw-primary-btn"
								onClick={() => submitShoe(true)}
							>
								Buy it now · UGX {activeShoe.basePrice.toLocaleString("en-US")}
							</button>
							<button
								type="button"
								className="fw-secondary-btn"
								onClick={(e) => (isInBag ? openCart() : submitShoe(false, e.currentTarget))}
							>
								{isInBag ? "In your bag" : "Add to bag"}
							</button>
						</div>

						<div className="fw-promises">
							<span>Same-day Kampala dispatch &amp; GPS delivery</span>
							<span>In-store fitting at Arua Park Plaza, Shop A2-144</span>
						</div>
					</aside>
				</div>
			</div>
		</>
	);
}
