import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCartStore } from "../../lib/cart";
import { devCatalogItems } from "../dev-catalog";

export type StudioMode = "name-number" | "custom-build" | "team";
type ActiveModule = "base" | "colors" | "logo" | "sponsor" | "identity" | "fit" | null;
type JerseyView = "front" | "back";
type PatternKind = "solid" | "center-panel" | "stripes" | "sash" | "hoops";
type CrestKind = "victory" | "portugal" | "crown" | "star" | "custom";
type SleevePatch = "none" | "champion" | "league" | "captain";
type FontStyle = "block" | "heritage" | "modern";
type InlineEditField = "name" | "number" | "sponsor" | "team" | null;

type PreprintedPreset = {
	slug: string;
	title: string;
	teamName: string;
	primaryColor: string;
	secondaryColor: string;
	collarColor: string;
	pattern: PatternKind;
	sponsorText: string;
	defaultName: string;
	defaultNumber: string;
	image: string;
	lockFrontPhoto?: boolean;
	price: number;
};

const PREPRINTED_PRESETS: PreprintedPreset[] = [
	{
		slug: "racing-stripe-football-jersey",
		title: "Portugal Ronaldo #7 Polo Jersey",
		teamName: "Portugal Heritage",
		primaryColor: "#F2ECE0",
		secondaryColor: "#145938",
		collarColor: "#8C1D24",
		pattern: "center-panel",
		sponsorText: "PORTUGAL",
		defaultName: "RONALDO",
		defaultNumber: "7",
		image: "/catalog/racing-stripe-football-jersey-front.webp",
		lockFrontPhoto: true,
		price: 145,
	},
	{
		slug: "victory-home-navy",
		title: "Victory Sports Home Match Kit",
		teamName: "Victory FC",
		primaryColor: "#14213D",
		secondaryColor: "#2236FF",
		collarColor: "#FFFFFF",
		pattern: "sash",
		sponsorText: "VICTORY ATHLETICS",
		defaultName: "SILVA",
		defaultNumber: "10",
		image: "/jerseys/blank-front.webp",
		price: 120,
	},
	{
		slug: "crimson-classic-home",
		title: "Crimson Heritage Club Jersey",
		teamName: "Crimson Athletic",
		primaryColor: "#9E1B24",
		secondaryColor: "#F4F1EA",
		collarColor: "#161514",
		pattern: "stripes",
		sponsorText: "MATCHDAY 98",
		defaultName: "SANTOS",
		defaultNumber: "9",
		image: "/jerseys/blank-front.webp",
		price: 125,
	},
];

const CLUB_TEMPLATES = [
	{ id: "blank", label: "Blank Chalk", team: "Victory FC", primary: "#F8F7F4", secondary: "#2236FF", collar: "#161514", pattern: "solid" as PatternKind },
	{ id: "victory", label: "Victory Navy", team: "Victory FC", primary: "#14213D", secondary: "#2236FF", collar: "#FFFFFF", pattern: "sash" as PatternKind },
	{ id: "lisbon", label: "Lisbon Cream", team: "Portugal Heritage", primary: "#F2ECE0", secondary: "#145938", collar: "#8C1D24", pattern: "center-panel" as PatternKind },
	{ id: "milan", label: "Milan Rosso", team: "Milano Club", primary: "#9E1B24", secondary: "#161514", collar: "#FFFFFF", pattern: "stripes" as PatternKind },
	{ id: "emerald", label: "Emerald SC", team: "Emerald SC", primary: "#0F5132", secondary: "#D4AF37", collar: "#F8F7F4", pattern: "hoops" as PatternKind },
	{ id: "sky", label: "Sky United", team: "Sky United", primary: "#6CABDD", secondary: "#1C2C5B", collar: "#FFFFFF", pattern: "solid" as PatternKind },
];

const COLOR_SWATCHES = [
	"#161514",
	"#FFFFFF",
	"#F2ECE0",
	"#2236FF",
	"#14213D",
	"#9E1B24",
	"#145938",
	"#D4AF37",
	"#6CABDD",
	"#EA580C",
];

const PRINT_COLORS = [
	{ label: "Auto Contrast", value: "auto", hex: "#FFFFFF" },
	{ label: "Crisp White", value: "#FFFFFF", hex: "#FFFFFF" },
	{ label: "Obsidian Ink", value: "#161514", hex: "#161514" },
	{ label: "Match Gold", value: "#FACC15", hex: "#FACC15" },
	{ label: "Victory Cobalt", value: "#2236FF", hex: "#2236FF" },
	{ label: "Crimson Red", value: "#DC2626", hex: "#DC2626" },
];

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

type RosterMember = {
	id: string;
	name: string;
	number: string;
	size: string;
	sleeve: "Short" | "Long";
};

function contrastInk(hex: string): string {
	const clean = hex.replace("#", "");
	if (clean.length !== 6) return "#111111";
	const r = Number.parseInt(clean.slice(0, 2), 16);
	const g = Number.parseInt(clean.slice(2, 4), 16);
	const b = Number.parseInt(clean.slice(4, 6), 16);
	const luma = 0.299 * r + 0.587 * g + 0.114 * b;
	return luma > 155 ? "#161514" : "#FFFFFF";
}

function CrestArtwork({ crest, logoDataUrl, collarColor }: { crest: CrestKind; logoDataUrl: string | null; collarColor: string }) {
	if (crest === "custom" && logoDataUrl) {
		return <img src={logoDataUrl} alt="Custom club logo" className="cj-crest-img" referrerPolicy="no-referrer" />;
	}
	if (crest === "portugal") {
		return (
			<svg viewBox="0 0 36 40" className="cj-crest-svg" aria-hidden="true">
				<path d="M5 4 H31 V20 C31 30 18 37 18 37 C18 37 5 30 5 20 Z" fill="#8C1D24" stroke="#D4AF37" strokeWidth="2.5" />
				<circle cx="18" cy="18" r="8" fill="#145938" />
				<rect x="13" y="13" width="10" height="10" fill="#FFFFFF" rx="1.5" />
			</svg>
		);
	}
	if (crest === "crown") {
		return (
			<svg viewBox="0 0 36 36" className="cj-crest-svg" aria-hidden="true">
				<circle cx="18" cy="18" r="15" fill={collarColor} stroke="#D4AF37" strokeWidth="2" />
				<path d="M10 23 L12 12 L18 17 L24 12 L26 23 Z" fill="#D4AF37" />
			</svg>
		);
	}
	if (crest === "star") {
		return (
			<svg viewBox="0 0 36 36" className="cj-crest-svg" aria-hidden="true">
				<polygon points="18,3 22,13 33,13 24,20 27,31 18,24 9,31 12,20 3,13 14,13" fill="#D4AF37" stroke="#161514" strokeWidth="1.5" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 36 40" className="cj-crest-svg" aria-hidden="true">
			<path d="M5 4 H31 V20 C31 30 18 37 18 37 C18 37 5 30 5 20 Z" fill={collarColor} stroke="#161514" strokeWidth="2.2" />
			<text x="18" y="23" textAnchor="middle" fontSize="13" fontWeight="900" fill={contrastInk(collarColor)}>
				VS
			</text>
		</svg>
	);
}

function buildPatternBackground(primary: string, secondary: string, collar: string, pattern: PatternKind): string {
	switch (pattern) {
		case "stripes":
			return `repeating-linear-gradient(90deg, ${primary} 0%, ${primary} 9%, ${secondary} 9%, ${secondary} 18%)`;
		case "hoops":
			return `repeating-linear-gradient(180deg, ${primary} 0%, ${primary} 12%, ${secondary} 12%, ${secondary} 24%)`;
		case "sash":
			return `linear-gradient(132deg, ${primary} 0%, ${primary} 41%, ${collar} 41%, ${collar} 43%, ${secondary} 43%, ${secondary} 56%, ${collar} 56%, ${collar} 58%, ${primary} 58%, ${primary} 100%)`;
		case "center-panel":
			return `linear-gradient(90deg, ${secondary} 0%, ${secondary} 34%, ${collar} 34%, ${collar} 36%, ${primary} 36%, ${primary} 64%, ${collar} 64%, ${collar} 66%, ${secondary} 66%, ${secondary} 100%)`;
		default:
			return primary;
	}
}

function RealPhotoJerseyStage(props: {
	view: JerseyView;
	usePreprintedFrontPhoto: boolean;
	preprintedFrontImage: string;
	primaryColor: string;
	secondaryColor: string;
	collarColor: string;
	printColor: string;
	fontStyle: FontStyle;
	sleevePatch: SleevePatch;
	pattern: PatternKind;
	teamName: string;
	playerName: string;
	playerNumber: string;
	sponsorText: string;
	crest: CrestKind;
	logoDataUrl: string | null;
	frontMiniNumber: boolean;
	sleeveStyle: "Short" | "Long";
	readOnlyFront: boolean;
	editingField: InlineEditField;
	onStartInlineEdit: (field: InlineEditField) => void;
	onTeamChange: (val: string) => void;
	onSponsorChange: (val: string) => void;
	onPlayerNameChange: (val: string) => void;
	onPlayerNumberChange: (val: string) => void;
	onOpenModule: (mod: ActiveModule) => void;
}) {
	const photoUrl =
		props.view === "front" && props.usePreprintedFrontPhoto
			? props.preprintedFrontImage
			: props.view === "front"
				? "/jerseys/blank-front.webp"
				: "/jerseys/blank-back.webp";

	const maskUrl =
		props.view === "front"
			? "/jerseys/blank-front-mask.webp"
			: "/jerseys/blank-back-mask.webp";

	const isLockedPhotoFront = props.view === "front" && props.usePreprintedFrontPhoto;
	const autoInk = contrastInk(props.primaryColor);
	const resolvedPrintInk = props.printColor === "auto" ? autoInk : props.printColor;
	const highContrastBand = props.pattern === "stripes" || props.pattern === "hoops" || props.pattern === "sash";
	const patternBg = buildPatternBackground(props.primaryColor, props.secondaryColor, props.collarColor, props.pattern);
	const outlineShadow =
		resolvedPrintInk === "#FFFFFF" || resolvedPrintInk === "#FACC15"
			? "0 2px 0 rgba(0,0,0,0.5), 0 6px 14px rgba(0,0,0,0.28)"
			: "0 1px 0 rgba(255,255,255,0.45), 0 4px 10px rgba(0,0,0,0.16)";

	const fontFamily =
		props.fontStyle === "heritage"
			? "Georgia, 'Times New Roman', serif"
			: props.fontStyle === "modern"
				? "'Archivo', system-ui, sans-serif"
				: "var(--display), 'Arial Black', sans-serif";

	return (
		<div className="cj-garment-box">
			{!isLockedPhotoFront ? (
				<div
					className="cj-color-mask"
					style={{
						background: patternBg,
						WebkitMaskImage: `url(${maskUrl})`,
						maskImage: `url(${maskUrl})`,
					}}
				/>
			) : null}

			<img
				src={photoUrl}
				alt={`Real jersey ${props.view} photo`}
				className={isLockedPhotoFront ? "cj-photo-img cj-photo-shadow" : "cj-photo-img cj-photo-multiply cj-photo-shadow"}
				draggable={false}
				referrerPolicy="no-referrer"
			/>

			{/* Interactive Hotspot Overlays on Front */}
			{props.view === "front" && !isLockedPhotoFront ? (
				<div className="cj-overlay-layer">
					{/* Crest Hotspot */}
					<button
						type="button"
						className="cj-hotspot cj-spot-crest"
						onClick={(e) => {
							e.stopPropagation();
							props.onOpenModule("logo");
						}}
						title={props.readOnlyFront ? "Pre-printed crest" : "Click to change crest or upload logo"}
						disabled={props.readOnlyFront}
					>
						<CrestArtwork crest={props.crest} logoDataUrl={props.logoDataUrl} collarColor={props.collarColor} />
						{!props.readOnlyFront ? <span className="cj-spot-tip">Logo</span> : null}
					</button>

					{/* Optional Sleeve Badge */}
					{props.sleevePatch !== "none" ? (
						<span className="cj-sleeve-badge">
							{props.sleevePatch === "captain" ? "CAPTAIN C" : props.sleevePatch === "champion" ? "GOLD 26" : "PRO CUP"}
						</span>
					) : null}

					{/* Mini Chest Number */}
					{props.frontMiniNumber && props.playerNumber ? (
						<button
							type="button"
							className="cj-hotspot cj-spot-mini-num"
							onClick={() => props.onStartInlineEdit("number")}
							title="Click to edit number"
						>
							<span className="cj-mini-num-txt" style={{ color: resolvedPrintInk, textShadow: outlineShadow, fontFamily }}>
								{props.playerNumber}
							</span>
						</button>
					) : null}

					{/* Team Label Hotspot */}
					{props.editingField === "team" ? (
						<input
							autoFocus
							maxLength={20}
							className="cj-inline-input cj-spot-team-in"
							value={props.teamName}
							onChange={(e) => props.onTeamChange(e.target.value)}
							onBlur={() => props.onStartInlineEdit(null)}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape") props.onStartInlineEdit(null);
							}}
							aria-label="Edit team name on jersey"
						/>
					) : (
						<button
							type="button"
							className="cj-hotspot cj-spot-team"
							onClick={() => !props.readOnlyFront && props.onStartInlineEdit("team")}
							disabled={props.readOnlyFront}
							title="Click to edit club text"
						>
							<span className="cj-team-txt" style={{ color: resolvedPrintInk, textShadow: outlineShadow }}>
								{(props.teamName || "TEAM NAME").toUpperCase()}
							</span>
						</button>
					)}

					{/* Sponsor Hotspot */}
					{props.editingField === "sponsor" ? (
						<input
							autoFocus
							maxLength={18}
							className="cj-inline-input cj-spot-sponsor-in"
							value={props.sponsorText}
							onChange={(e) => props.onSponsorChange(e.target.value)}
							onBlur={() => props.onStartInlineEdit(null)}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape") props.onStartInlineEdit(null);
							}}
							aria-label="Edit sponsor text on jersey"
						/>
					) : (
						<button
							type="button"
							className={highContrastBand ? "cj-hotspot cj-spot-sponsor cj-sponsor-plate" : "cj-hotspot cj-spot-sponsor"}
							onClick={() => !props.readOnlyFront && props.onStartInlineEdit("sponsor")}
							disabled={props.readOnlyFront}
							title="Click directly to edit sponsor"
						>
							<span
								className="cj-sponsor-txt"
								style={{
									color: highContrastBand ? "#161514" : resolvedPrintInk,
									textShadow: highContrastBand ? "none" : outlineShadow,
								}}
							>
								{(props.sponsorText || "SPONSOR").toUpperCase()}
							</span>
						</button>
					)}
				</div>
			) : null}

			{/* Interactive Hotspot Overlays on Back */}
			{props.view === "back" ? (
				<div className="cj-overlay-layer">
					{/* Player Name Hotspot */}
					{props.editingField === "name" ? (
						<input
							autoFocus
							maxLength={14}
							className="cj-inline-input cj-spot-name-in"
							value={props.playerName}
							onChange={(e) => props.onPlayerNameChange(e.target.value.toUpperCase())}
							onBlur={() => props.onStartInlineEdit(null)}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape") props.onStartInlineEdit(null);
							}}
							placeholder="NAME"
							aria-label="Edit player name on back"
						/>
					) : (
						<button
							type="button"
							className={highContrastBand ? "cj-hotspot cj-spot-name cj-name-plate" : "cj-hotspot cj-spot-name"}
							onClick={() => props.onStartInlineEdit("name")}
							title="Click directly on name to type"
						>
							<span
								className="cj-big-name-txt"
								style={{
									color: highContrastBand ? "#161514" : resolvedPrintInk,
									textShadow: highContrastBand ? "none" : outlineShadow,
									fontFamily,
								}}
							>
								{props.playerName.trim() ? props.playerName.toUpperCase() : "PLAYER"}
							</span>
						</button>
					)}

					{/* Large Back Number Hotspot */}
					{props.editingField === "number" ? (
						<input
							autoFocus
							maxLength={3}
							inputMode="numeric"
							className="cj-inline-input cj-spot-num-in"
							value={props.playerNumber}
							onChange={(e) => props.onPlayerNumberChange(e.target.value.replace(/[^0-9]/g, ""))}
							onBlur={() => props.onStartInlineEdit(null)}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape") props.onStartInlineEdit(null);
							}}
							placeholder="7"
							aria-label="Edit player number on back"
						/>
					) : (
						<button
							type="button"
							className="cj-hotspot cj-spot-num"
							onClick={() => props.onStartInlineEdit("number")}
							title="Click directly on number to edit"
						>
							<span
								className="cj-big-num-txt"
								style={{
									color: highContrastBand ? "#FFFFFF" : resolvedPrintInk,
									textShadow: highContrastBand
										? "0 3px 0 #161514, 0 -2px 0 #161514, 2px 0 0 #161514, -2px 0 0 #161514, 0 8px 18px rgba(0,0,0,0.4)"
										: outlineShadow,
									fontFamily,
								}}
							>
								{props.playerNumber.trim() || "0"}
							</span>
						</button>
					)}
				</div>
			) : null}
		</div>
	);
}

const STUDIO_STYLES = `
/* Strictly Zero-Scroll Locked Viewport Studio */
.dc:has(.cj-viewport) {
	height: 100svh;
	min-height: 0 !important;
	overflow: hidden;
}
.dc:has(.cj-viewport) > main {
	flex: 1;
	min-height: 0;
	display: flex;
	flex-direction: column;
}
.dc:has(.cj-viewport) .m-bar,
.dc:has(.cj-viewport) .m-foot {
	display: none;
}
.dc .cj-viewport {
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

.cj-topbar {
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
.cj-top-left, .cj-top-right { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
.cj-mode-pills { display: inline-flex; gap: 3px; padding: 3px; background: var(--soft); border-radius: 8px; border: 1px solid var(--line); }
.cj-mode-pill { height: 32px; padding: 0 12px; border: 0; border-radius: 6px; background: transparent; font-size: 12px; font-weight: 600; color: var(--muted); white-space: nowrap; }
.cj-mode-pill[aria-pressed="true"] { background: var(--ink); color: var(--paper); }

.cj-view-toggle { display: inline-flex; gap: 3px; padding: 3px; background: var(--soft); border-radius: 8px; border: 1px solid var(--line); }
.cj-view-btn { height: 32px; padding: 0 14px; border: 0; border-radius: 6px; background: transparent; font-size: 12px; font-weight: 700; color: var(--muted); white-space: nowrap; }
.cj-view-btn[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

.cj-buy-pill {
	display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 16px;
	border-radius: 999px; border: 0; background: var(--accent); color: var(--accent-ink) !important;
	font-size: 13px; font-weight: 700; white-space: nowrap;
}
.cj-buy-pill:hover { background: var(--ink); }
.cj-bag-pill {
	height: 38px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--line);
	background: var(--paper); font-size: 13px; font-weight: 600; white-space: nowrap;
}
.cj-bag-pill:hover { border-color: var(--ink); background: var(--ink); color: var(--paper); }

/* Center Workspace: Full Uncropped Jersey + Right Floating Tool Buttons */
.cj-workspace { position: relative; flex: 1; min-height: 0; min-width: 0; width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; overflow: hidden; }
.cj-stage-center { container-type: size; position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; display: grid; place-items: center; padding: 10px 14px 28px; overflow: hidden; }

.cj-garment-box {
	position: relative;
	height: min(92cqh, calc(92cqw * 1.21));
	width: min(92cqw, calc(92cqh / 1.21));
	display: grid;
	place-items: center;
	user-select: none;
}
.cj-color-mask { position: absolute; inset: 0; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center; mask-position: center; transition: background .18s ease; }
.cj-photo-img { position: relative; z-index: 2; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.cj-photo-multiply { mix-blend-mode: multiply; opacity: 0.96; }
.cj-photo-shadow { filter: drop-shadow(0 16px 24px rgba(0,0,0,0.14)); }

.cj-overlay-layer { position: absolute; inset: 0; z-index: 4; }
.cj-hotspot {
	position: absolute; border: 1.5px dashed transparent; border-radius: 8px; background: transparent;
	padding: 2px 6px; transform: translate(-50%, -50%); transition: border-color .15s, background .15s;
}
.cj-hotspot:not(:disabled):hover { border-color: var(--accent); background: rgba(34, 54, 255, 0.1); cursor: pointer; }
.cj-hotspot:disabled { cursor: default; }

/* Explicit span typography inside buttons (immune to .dc button { font: inherit }) */
.cj-spot-crest { left: 61%; top: 37%; width: 44px; height: 44px; display: grid; place-items: center; padding: 2px; }
.cj-crest-svg { width: 32px; height: 34px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.22)); }
.cj-crest-img { width: 34px; height: 34px; object-fit: contain; }
.cj-spot-tip { position: absolute; bottom: -14px; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--accent); opacity: 0; white-space: nowrap; }
.cj-spot-crest:hover .cj-spot-tip { opacity: 1; }

.cj-sleeve-badge { position: absolute; right: 8%; top: 38%; padding: 3px 6px; border-radius: 4px; background: #D4AF37; color: #161514; font-size: 9px; font-weight: 800; letter-spacing: .06em; pointer-events: none; transform: rotate(16deg); box-shadow: 0 2px 6px rgba(0,0,0,0.2); }

.cj-spot-mini-num { left: 38%; top: 37%; }
.cj-mini-num-txt { display: block; font-size: clamp(12px, 3cqh, 16px); font-weight: 900; font-variant-numeric: tabular-nums; line-height: 1; }

.cj-spot-team { left: 50%; top: 44%; max-width: 64%; }
.cj-team-txt { display: block; font-size: clamp(9px, 2.2cqh, 11px); font-weight: 700; letter-spacing: .16em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.cj-spot-sponsor { left: 50%; top: 53%; max-width: 62%; }
.cj-sponsor-txt { display: block; font-size: clamp(12px, 3.4cqh, 20px); font-weight: 800; letter-spacing: .06em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cj-sponsor-plate { background: rgba(255,255,255,0.94); border-radius: 4px; padding: 3px 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.16); }

.cj-spot-name { left: 50%; top: 23%; max-width: 68%; }
.cj-big-name-txt { display: block; font-size: clamp(14px, 4.4cqh, 26px); font-weight: 900; letter-spacing: .12em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1; }
.cj-name-plate { background: rgba(255,255,255,0.92); border-radius: 4px; padding: 3px 10px; }

.cj-spot-num { left: 50%; top: 49%; min-width: 72px; }
.cj-big-num-txt { display: block; font-size: clamp(54px, 20cqh, 128px); font-weight: 900; line-height: 0.88; font-variant-numeric: tabular-nums; letter-spacing: -.02em; }

.cj-inline-input {
	position: absolute; transform: translate(-50%, -50%); z-index: 8;
	border: 2px solid var(--accent); border-radius: 8px; background: rgba(255,255,255,0.98); color: #161514;
	text-align: center; font-weight: 800; box-shadow: 0 10px 26px rgba(0,0,0,0.22); outline: none;
}
.cj-spot-team-in { left: 50%; top: 44%; width: 170px; height: 34px; font-size: 13px; }
.cj-spot-sponsor-in { left: 50%; top: 53%; width: 196px; height: 38px; font-size: 15px; }
.cj-spot-name-in { left: 50%; top: 23%; width: 196px; height: 40px; font-size: 16px; text-transform: uppercase; }
.cj-spot-num-in { left: 50%; top: 49%; width: 120px; height: 84px; font-size: 48px; }

.cj-stage-caption { position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); font-size: 12px; color: var(--muted); white-space: nowrap; pointer-events: none; }

/* Side Tool Buttons Rail */
.cj-side-rail {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding: 12px var(--pad) 12px 8px;
	z-index: 15;
}
.cj-tool-btn {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	min-width: 154px;
	height: 46px;
	padding: 0 14px;
	border: 1px solid var(--line);
	border-radius: 10px;
	background: var(--paper);
	font-size: 13px;
	font-weight: 700;
	box-shadow: 0 2px 6px rgba(0,0,0,0.04);
	transition: border-color .15s, background .15s, color .15s, transform .15s;
}
.cj-tool-btn:hover { border-color: var(--ink); transform: translateX(-2px); }
.cj-tool-btn[aria-expanded="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.cj-tool-sub { font-size: 11px; font-weight: 500; opacity: .7; max-width: 68px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Entry Type Picker (Zero Scroll) */
.cj-type-gate { flex: 1; min-height: 0; width: 100%; max-width: 1120px; margin: 0 auto; padding: 20px var(--pad); display: flex; flex-direction: column; justify-content: center; gap: 18px; overflow: hidden; }
.cj-type-head h1 { font-size: clamp(24px, 3vw, 38px); font-weight: 800; text-transform: uppercase; letter-spacing: -.025em; line-height: 1.02; }
.cj-type-head p { font-size: 14px; color: var(--body); margin-top: 6px; }
.cj-type-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.cj-type-card {
	display: flex; flex-direction: column; justify-content: space-between; gap: 14px; padding: 20px;
	border: 1px solid var(--line); border-radius: 14px; background: var(--soft); text-align: left;
	transition: transform .22s ease, border-color .22s ease, box-shadow .22s ease;
}
.cj-type-card:hover { transform: translateY(-4px); border-color: var(--ink); background: var(--paper); box-shadow: 0 12px 28px rgba(0,0,0,0.08); }
.cj-type-preview { height: 150px; display: grid; place-items: center; }
.cj-type-preview img { max-height: 140px; max-width: 100%; object-fit: contain; filter: drop-shadow(0 8px 16px rgba(0,0,0,0.12)); }
.cj-type-title { font-size: 18px; font-weight: 800; color: var(--ink); line-height: 1.15; }
.cj-type-desc { font-size: 13px; color: var(--body); line-height: 1.4; margin-top: 4px; }
.cj-type-cta { font-size: 13px; font-weight: 700; color: var(--accent); }
.cj-type-back { height: 34px; padding: 0 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); font-size: 11px; font-weight: 700; white-space: nowrap; }
.cj-type-back:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }

/* Floating Popover Module Card (Strictly Zero Scrollbars) */
.cj-module-pop {
	position: absolute;
	right: calc(var(--pad) + 172px);
	top: 50%;
	transform: translateY(-50%);
	width: min(390px, calc(100vw - 210px));
	max-height: min(520px, calc(100% - 24px));
	overflow-y: auto;
	scrollbar-width: thin;
	background: var(--paper);
	border: 1px solid var(--ink);
	border-radius: 12px;
	padding: 14px;
	box-shadow: 0 18px 42px rgba(0,0,0,0.18);
	z-index: 25;
	display: flex;
	flex-direction: column;
	gap: 10px;
	box-sizing: border-box;
	animation: cj-pop-in .18s cubic-bezier(.16, 1, .3, 1) both;
}
@keyframes cj-pop-in { from { opacity: 0; transform: translate(8px, -50%) scale(.97); } to { opacity: 1; transform: translate(0, -50%) scale(1); } }
@media (max-height: 700px) and (min-width: 861px) {
	.cj-module-pop {
		top: 10px;
		bottom: 10px;
		transform: none;
		max-height: calc(100% - 20px);
	}
}
.cj-mod-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--line); }
.cj-mod-head strong { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.cj-mod-close { height: 30px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--soft); font-size: 12px; font-weight: 700; }
.cj-mod-close:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }

.cj-swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.cj-swatch { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 1px solid rgba(0,0,0,0.24); flex: none; }
.cj-swatch[aria-pressed="true"] { outline: 2px solid var(--accent); outline-offset: 2px; }
.cj-color-native { width: 30px; height: 26px; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: none; cursor: pointer; }
.cj-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.cj-chip-btn { height: 34px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper); font-size: 12px; font-weight: 600; }
.cj-chip-btn[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }

.cj-input, .cj-select { width: 100%; height: 40px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper); color: var(--ink); font-size: 14px; }
.cj-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cj-sizes { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.cj-size-btn { height: 38px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper); font-size: 13px; font-weight: 700; }
.cj-size-btn[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.cj-mini-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.cj-mini-card { display: flex; flex-direction: column; gap: 3px; padding: 7px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); text-align: left; font-size: 11px; min-width: 0; }
.cj-mini-card strong { font-size: 12px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cj-mini-card[aria-pressed="true"] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.cj-roster-row { display: grid; grid-template-columns: 1.3fr 54px 62px auto; gap: 5px; align-items: center; }

@media (max-width: 860px) {
	.dc .cj-viewport { height: 100%; min-height: 0; }
	.cj-type-gate { padding: 12px var(--pad); gap: 10px; justify-content: flex-start; }
	.cj-type-grid { grid-template-columns: 1fr; gap: 8px; flex: 1; min-height: 0; }
	.cj-type-card { flex-direction: row; align-items: center; padding: 10px 12px; gap: 12px; }
	.cj-type-preview { height: 64px; width: 64px; flex: none; }
	.cj-type-preview img { max-height: 60px; }
	.cj-type-title { font-size: 15px; }
	.cj-type-desc { font-size: 11px; }
	.cj-topbar { padding: 6px 10px; gap: 6px; flex-wrap: nowrap; }
	.cj-top-left { gap: 4px; flex: 1; min-width: 0; }
	.cj-mode-pills { display: none; }
	.cj-view-btn { padding: 0 10px; font-size: 11px; height: 30px; }
	.cj-bag-pill { display: none; }
	.cj-buy-pill { height: 34px; padding: 0 12px; font-size: 12px; }
	.cj-workspace { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
	.cj-stage-center { padding: 6px 8px; }
	.cj-stage-caption { display: none; }
	/* Wrap Dock on Mobile: ZERO horizontal scrolling */
	.cj-side-rail {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		justify-content: center;
		overflow: visible;
		padding: 6px 8px 8px;
		border-top: 1px solid var(--line);
		background: var(--paper);
		gap: 5px;
	}
	.cj-tool-btn { min-width: 0; flex: 0 1 auto; height: 36px; padding: 0 10px; gap: 4px; font-size: 12px; border-radius: 8px; }
	.cj-tool-btn:hover { transform: none; }
	.cj-tool-sub { display: none; }
	.cj-module-pop {
		position: fixed;
		left: 10px;
		right: 10px;
		bottom: 64px;
		top: auto;
		transform: none;
		width: auto;
		max-height: calc(100svh - 130px);
		overflow-y: auto;
		scrollbar-width: thin;
		padding: 12px;
		gap: 8px;
		animation: cj-sheet-in .18s cubic-bezier(.16, 1, .3, 1) both;
		z-index: 40;
	}
	@keyframes cj-sheet-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
	.cj-sizes { grid-template-columns: repeat(3, 1fr); }
	.cj-input, .cj-select { font-size: 16px; height: 40px; }
}
`;

export function CustomJerseyStudio(props: { initialMode?: StudioMode; initialJerseySlug?: string }) {
	const navigate = useNavigate();
	const addLine = useCartStore((state) => state.addLine);
	const openCart = useCartStore((state) => state.openCart);
	const fileRef = useRef<HTMLInputElement>(null);

	const [pickedType, setPickedType] = useState<boolean>(Boolean(props.initialMode || props.initialJerseySlug));
	const [mode, setMode] = useState<StudioMode>(props.initialMode ?? "custom-build");
	const [activeModule, setActiveModule] = useState<ActiveModule>(null);
	const [view, setView] = useState<JerseyView>(props.initialMode === "name-number" ? "back" : "front");
	const [editingField, setEditingField] = useState<InlineEditField>(null);

	const allJerseys = useMemo(() => {
		const catalogJerseys = devCatalogItems()
			.filter((item) => item.slug.includes("jersey") || item.title.toLowerCase().includes("jersey"))
			.map((item) => {
				const existing = PREPRINTED_PRESETS.find((p) => p.slug === item.slug);
				if (existing) return existing;
				return {
					slug: item.slug,
					title: item.title,
					teamName: "Victory Sports",
					primaryColor: "#F2ECE0",
					secondaryColor: "#2236FF",
					collarColor: "#161514",
					pattern: "solid" as PatternKind,
					sponsorText: "VICTORY",
					defaultName: "PLAYER",
					defaultNumber: "10",
					image: item.image ?? "/jerseys/blank-front.webp",
					price: (item.quick?.price?.units ?? 14500) / 100,
				};
			});
		const merged = [...catalogJerseys];
		for (const p of PREPRINTED_PRESETS) {
			if (!merged.some((m) => m.slug === p.slug)) merged.push(p);
		}
		return merged;
	}, []);

	const [selectedPresetSlug, setSelectedPresetSlug] = useState<string>(
		props.initialJerseySlug && allJerseys.some((j) => j.slug === props.initialJerseySlug)
			? props.initialJerseySlug
			: allJerseys[0]?.slug ?? "racing-stripe-football-jersey",
	);
	const selectedPreset =
		allJerseys.find((j) => j.slug === selectedPresetSlug) ?? allJerseys[0] ?? PREPRINTED_PRESETS[0];

	const [teamName, setTeamName] = useState("Victory FC");
	const [playerName, setPlayerName] = useState("RONALDO");
	const [playerNumber, setPlayerNumber] = useState("7");
	const [sponsorText, setSponsorText] = useState("VICTORY");
	const [primaryColor, setPrimaryColor] = useState("#14213D");
	const [secondaryColor, setSecondaryColor] = useState("#2236FF");
	const [collarColor, setCollarColor] = useState("#FFFFFF");
	const [printColor, setPrintColor] = useState("auto");
	const [fontStyle, setFontStyle] = useState<FontStyle>("block");
	const [sleevePatch, setSleevePatch] = useState<SleevePatch>("none");
	const [pattern, setPattern] = useState<PatternKind>("sash");
	const [crest, setCrest] = useState<CrestKind>("victory");
	const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
	const [sleeveStyle, setSleeveStyle] = useState<"Short" | "Long">("Short");
	const [frontMiniNumber, setFrontMiniNumber] = useState(true);
	const [size, setSize] = useState<string>("L");
	const [notes, setNotes] = useState("");

	const [roster, setRoster] = useState<RosterMember[]>([]);

	useEffect(() => {
		if (mode === "name-number") {
			setTeamName(selectedPreset.teamName);
			setPrimaryColor(selectedPreset.primaryColor);
			setSecondaryColor(selectedPreset.secondaryColor);
			setCollarColor(selectedPreset.collarColor);
			setPattern(selectedPreset.pattern);
			setSponsorText(selectedPreset.sponsorText);
			setPlayerName(selectedPreset.defaultName);
			setPlayerNumber(selectedPreset.defaultNumber);
			setCrest(selectedPreset.slug === "racing-stripe-football-jersey" ? "portugal" : "victory");
			setView("back");
		}
	}, [mode, selectedPreset]);

	const unitPrice = useMemo(() => {
		if (mode === "name-number") return selectedPreset.price;
		if (mode === "custom-build") return (sleeveStyle === "Long" ? 140 : 125) + (sleevePatch !== "none" ? 8 : 0);
		return roster.length >= 10 ? 95 : 110;
	}, [mode, selectedPreset.price, sleeveStyle, sleevePatch, roster.length]);

	const totalPrice = mode === "team" ? (roster.length === 0 ? 110 : unitPrice * roster.length) : unitPrice;

	const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				setLogoDataUrl(reader.result);
				setCrest("custom");
				setView("front");
			}
		};
		reader.readAsDataURL(file);
	};

	const toggleModule = (mod: ActiveModule) => {
		setEditingField(null);
		setActiveModule((cur) => (cur === mod ? null : mod));
		if (mod === "logo" || mod === "sponsor") setView("front");
		if (mod === "identity") setView("back");
	};

	const buildCartLine = () => {
		const idSuffix = Date.now().toString(36);
		if (mode === "name-number") {
			const cleanName = playerName.trim().toUpperCase() || "NONE";
			const cleanNum = playerNumber.trim() || "0";
			return {
				planId: `dev-custom-preprinted-${selectedPreset.slug}-${idSuffix}`,
				title: `${selectedPreset.title} (Custom #${cleanNum})`,
				quantity: 1,
				image: selectedPreset.image,
				slug: selectedPreset.slug,
				size,
				shown: { units: Math.round(unitPrice * 100), money: { currency: "usd", decimals: 2, displayDecimals: 2 } },
				detail: `Pre-printed kit · Back print: ${cleanName} #${cleanNum} · Size ${size}`,
				customSpec: {
					category: "preprinted_jersey" as const,
					modeLabel: "Pre-printed Jersey (Name & Number)",
					teamName: selectedPreset.teamName,
					playerName: cleanName,
					playerNumber: cleanNum,
					size,
				},
			};
		}
		if (mode === "custom-build") {
			const cleanTeam = teamName.trim() || "Custom Club";
			const cleanName = playerName.trim().toUpperCase();
			const cleanNum = playerNumber.trim();
			return {
				planId: `dev-custom-jersey-${idSuffix}`,
				title: `Custom Jersey — ${cleanTeam}`,
				quantity: 1,
				image: "/jerseys/blank-front.webp",
				size,
				shown: { units: Math.round(unitPrice * 100), money: { currency: "usd", decimals: 2, displayDecimals: 2 } },
				detail: `${cleanTeam} · ${cleanName || "Blank"} #${cleanNum || "—"} · Sponsor: ${sponsorText || "None"} · ${sleeveStyle} sleeve · Size ${size}`,
				customSpec: {
					category: "custom_jersey" as const,
					modeLabel: "Full Custom Jersey Builder",
					teamName: cleanTeam,
					playerName: cleanName,
					playerNumber: cleanNum,
					sponsorText: sponsorText.trim(),
					primaryColor,
					secondaryColor,
					collarColor,
					pattern,
					sleeveStyle,
					crestStyle: crest,
					logoDataUrl: logoDataUrl ?? undefined,
					size,
					notes: [sleevePatch !== "none" ? `Sleeve badge: ${sleevePatch}` : "", `Font: ${fontStyle}`, notes.trim()]
						.filter(Boolean)
						.join(" · ") || undefined,
				},
			};
		}
		const cleanTeam = teamName.trim() || "Squad Kit";
		const count = Math.max(1, roster.length);
		return {
			planId: `dev-team-kit-${idSuffix}`,
			title: `Team Order — ${cleanTeam} (${count} Jerseys)`,
			quantity: count,
			image: "/jerseys/blank-front.webp",
			shown: { units: Math.round(unitPrice * 100), money: { currency: "usd", decimals: 2, displayDecimals: 2 } },
			detail: `${cleanTeam} · ${count} player kits · Sponsor: ${sponsorText || "None"} · ${roster.map((r) => `#${r.number} ${r.name} (${r.size})`).slice(0, 3).join(", ")}${count > 3 ? ` +${count - 3} more` : ""}`,
			customSpec: {
				category: "team_kit" as const,
				modeLabel: "Team Roster Order",
				teamName: cleanTeam,
				sponsorText: sponsorText.trim(),
				primaryColor,
				secondaryColor,
				collarColor,
				pattern,
				crestStyle: crest,
				logoDataUrl: logoDataUrl ?? undefined,
				notes: notes.trim() || undefined,
				roster: roster.map((r) => ({
					name: r.name.trim().toUpperCase() || "PLAYER",
					number: r.number.trim() || "0",
					size: r.size,
					sleeve: r.sleeve,
				})),
			},
		};
	};

	const handleOrder = (goCheckout: boolean) => {
		if (mode === "team" && roster.length === 0) {
			setActiveModule("fit");
			return;
		}
		const line = buildCartLine();
		addLine(line);
		if (goCheckout) {
			void navigate({
				to: "/checkout/$planId",
				params: { planId: line.planId },
				search: { quantity: line.quantity, items: `${line.planId}:${line.quantity}` },
			});
			return;
		}
		openCart();
	};

	const activePlayerName = mode === "team" ? roster[0]?.name?.trim() || "CAPTAIN" : playerName;
	const activePlayerNumber = mode === "team" ? roster[0]?.number?.trim() || "10" : playerNumber;

	if (!pickedType) {
		return (
			<>
				<style>{STUDIO_STYLES}</style>
				<div className="cj-viewport">
					<section className="cj-type-gate" aria-label="Choose customization type">
						<div className="cj-type-head">
							<h1>Custom Jersey Studio</h1>
						</div>
						<div className="cj-type-grid">
							<button
								type="button"
								className="cj-type-card"
								onClick={() => {
									setMode("name-number");
									setView("back");
									setPickedType(true);
									setActiveModule(null);
								}}
							>
								<div className="cj-type-preview">
									<img src="/catalog/racing-stripe-football-jersey-front.webp" alt="Pre-printed club kits" referrerPolicy="no-referrer" />
								</div>
								<div>
									<div className="cj-type-title">Pre-Printed Player Kits</div>
									<p className="cj-type-desc">Pick Ronaldo #7 or store club jerseys, then customize Name, Number &amp; Size.</p>
								</div>
								<span className="cj-type-cta">Customize Print →</span>
							</button>

							<button
								type="button"
								className="cj-type-card"
								onClick={() => {
									setMode("custom-build");
									setView("front");
									setPickedType(true);
									setActiveModule(null);
								}}
							>
								<div className="cj-type-preview">
									<img src="/jerseys/blank-front.webp" alt="Build custom blank jersey" referrerPolicy="no-referrer" />
								</div>
								<div>
									<div className="cj-type-title">Build Blank Custom</div>
									<p className="cj-type-desc">Design from scratch: colors, patterns, crest logo upload, sponsor, sleeve patch &amp; #.</p>
								</div>
								<span className="cj-type-cta">Start From Blank →</span>
							</button>

							<button
								type="button"
								className="cj-type-card"
								onClick={() => {
									setMode("team");
									setView("front");
									setPickedType(true);
									setActiveModule("fit");
								}}
							>
								<div className="cj-type-preview">
									<img src="/jerseys/blank-back.webp" alt="Team squad kit builder" referrerPolicy="no-referrer" />
								</div>
								<div>
									<div className="cj-type-title">Team &amp; Squad Order</div>
									<p className="cj-type-desc">Outfit your full club roster with bulk pricing (10+ kits drop to $95 each).</p>
								</div>
								<span className="cj-type-cta">Build Team Roster →</span>
							</button>
						</div>
					</section>
				</div>
			</>
		);
	}

	return (
		<>
			<style>{STUDIO_STYLES}</style>
			<div className="cj-viewport">
				<input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleLogoUpload} />

				{/* Single Compact Top Control Bar */}
				<header className="cj-topbar">
					<div className="cj-top-left">
						<button
							type="button"
							className="cj-type-back"
							onClick={() => {
								setPickedType(false);
								setActiveModule(null);
							}}
						>
							← Types
						</button>
						<div className="cj-mode-pills" role="group" aria-label="Jersey mode">
							<button
								type="button"
								className="cj-mode-pill"
								aria-pressed={mode === "name-number"}
								onClick={() => {
									setMode("name-number");
									setActiveModule("base");
								}}
							>
								Pre-Printed
							</button>
							<button
								type="button"
								className="cj-mode-pill"
								aria-pressed={mode === "custom-build"}
								onClick={() => {
									setMode("custom-build");
									setActiveModule(null);
								}}
							>
								Blank Custom
							</button>
							<button
								type="button"
								className="cj-mode-pill"
								aria-pressed={mode === "team"}
								onClick={() => {
									setMode("team");
									setActiveModule("fit");
								}}
							>
								Team Kit
							</button>
						</div>

						<div className="cj-view-toggle" role="group" aria-label="Front or back view">
							<button type="button" className="cj-view-btn" aria-pressed={view === "front"} onClick={() => setView("front")}>
								Front
							</button>
							<button type="button" className="cj-view-btn" aria-pressed={view === "back"} onClick={() => setView("back")}>
								Back
							</button>
						</div>
					</div>

					<div className="cj-top-right">
						<button type="button" className="cj-bag-pill" onClick={() => handleOrder(false)}>
							+ Bag
						</button>
						<button type="button" className="cj-buy-pill" onClick={() => handleOrder(true)}>
							Order ${totalPrice} →
						</button>
					</div>
				</header>

				{/* Zero-Scroll Center Workspace */}
				<div className="cj-workspace" onClick={() => setActiveModule(null)}>
					<main className="cj-stage-center">
						<RealPhotoJerseyStage
							view={view}
							usePreprintedFrontPhoto={mode === "name-number" && Boolean(selectedPreset.lockFrontPhoto)}
							preprintedFrontImage={selectedPreset.image}
							primaryColor={primaryColor}
							secondaryColor={secondaryColor}
							collarColor={collarColor}
							printColor={printColor}
							fontStyle={fontStyle}
							sleevePatch={sleevePatch}
							pattern={pattern}
							teamName={teamName}
							playerName={activePlayerName}
							playerNumber={activePlayerNumber}
							sponsorText={sponsorText}
							crest={crest}
							logoDataUrl={logoDataUrl}
							frontMiniNumber={frontMiniNumber}
							sleeveStyle={sleeveStyle}
							readOnlyFront={mode === "name-number"}
							editingField={editingField}
							onStartInlineEdit={(f) => {
								setEditingField(f);
								if (f) setActiveModule(null);
							}}
							onTeamChange={setTeamName}
							onSponsorChange={setSponsorText}
							onPlayerNameChange={(val) => {
								if (mode === "team") {
									setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, name: val } : r)));
								} else {
									setPlayerName(val);
								}
							}}
							onPlayerNumberChange={(val) => {
								if (mode === "team") {
									setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, number: val } : r)));
								} else {
									setPlayerNumber(val);
								}
							}}
							onOpenModule={(m) => toggleModule(m)}
						/>
						<span className="cj-stage-caption">
							{view === "back"
								? "Click directly on Name or Number on the jersey, or use the side buttons"
								: "Click directly on Crest, Sponsor, or Team on the jersey, or use the side buttons"}
						</span>
					</main>

					{/* Side Action Buttons Rail (Never Requires Scrolling) */}
					<aside className="cj-side-rail" aria-label="Customization modules" onClick={(e) => e.stopPropagation()}>
						<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "base"} onClick={() => toggleModule("base")}>
							<span>Kit / Base</span>
							<span className="cj-tool-sub">{mode === "name-number" ? selectedPreset.teamName : teamName}</span>
						</button>
						{mode !== "name-number" ? (
							<>
								<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "colors"} onClick={() => toggleModule("colors")}>
									<span>Colors</span>
									<span className="cj-tool-sub" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
										<i style={{ width: 10, height: 10, borderRadius: "50%", background: primaryColor, border: "1px solid #999", display: "inline-block" }} />
										{pattern}
									</span>
								</button>
								<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "logo"} onClick={() => toggleModule("logo")}>
									<span>Logo &amp; Patch</span>
									<span className="cj-tool-sub">{crest === "custom" ? "Custom" : crest}</span>
								</button>
								<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "sponsor"} onClick={() => toggleModule("sponsor")}>
									<span>Sponsor</span>
									<span className="cj-tool-sub">{sponsorText || "None"}</span>
								</button>
							</>
						) : null}
						<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "identity"} onClick={() => toggleModule("identity")}>
							<span>Name &amp; #</span>
							<span className="cj-tool-sub">{activePlayerName || "—"} #{activePlayerNumber || "0"}</span>
						</button>
						<button type="button" className="cj-tool-btn" aria-expanded={activeModule === "fit"} onClick={() => toggleModule("fit")}>
							<span>{mode === "team" ? "Team Roster" : "Size & Cut"}</span>
							<span className="cj-tool-sub">{mode === "team" ? `${roster.length} kits` : `${size} · ${sleeveStyle}`}</span>
						</button>
					</aside>

					{/* Floating Module Popovers (Appear cleanly beside rail, zero scrolling) */}
					{activeModule === "base" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Kit base picker" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>{mode === "name-number" ? "Pre-Printed Jerseys" : "Club Starters & Blanks"}</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							{mode === "name-number" ? (
								<div className="cj-mini-grid">
									{allJerseys.map((p) => (
										<button
											key={p.slug}
											type="button"
											className="cj-mini-card"
											aria-pressed={selectedPresetSlug === p.slug}
											onClick={() => {
												setSelectedPresetSlug(p.slug);
												setActiveModule(null);
											}}
										>
											<img src={p.image} alt={p.title} style={{ width: "100%", height: 84, objectFit: "contain" }} referrerPolicy="no-referrer" />
											<strong>{p.title}</strong>
											<span style={{ color: "var(--muted)" }}>${p.price}</span>
										</button>
									))}
								</div>
							) : (
								<div className="cj-mini-grid">
									{CLUB_TEMPLATES.map((tpl) => (
										<button
											key={tpl.id}
											type="button"
											className="cj-mini-card"
											aria-pressed={teamName === tpl.team && primaryColor === tpl.primary}
											onClick={() => {
												setTeamName(tpl.team);
												setPrimaryColor(tpl.primary);
												setSecondaryColor(tpl.secondary);
												setCollarColor(tpl.collar);
												setPattern(tpl.pattern);
											}}
										>
											<div style={{ display: "flex", gap: 4 }}>
												<span style={{ width: 16, height: 16, borderRadius: "50%", background: tpl.primary, border: "1px solid #bbb" }} />
												<span style={{ width: 16, height: 16, borderRadius: "50%", background: tpl.secondary, border: "1px solid #bbb" }} />
											</div>
											<strong>{tpl.label}</strong>
											<span style={{ color: "var(--muted)" }}>{tpl.pattern}</span>
										</button>
									))}
								</div>
							)}
						</div>
					) : null}

					{activeModule === "colors" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Colors and pattern" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>Colors &amp; Pattern</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Primary Jersey Color</span>
								<div className="cj-swatches">
									{COLOR_SWATCHES.map((c) => (
										<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={primaryColor.toLowerCase() === c.toLowerCase()} onClick={() => setPrimaryColor(c)} />
									))}
									<input type="color" className="cj-color-native" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} aria-label="Custom primary color" />
								</div>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Secondary Pattern Color</span>
								<div className="cj-swatches">
									{COLOR_SWATCHES.slice(0, 8).map((c) => (
										<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={secondaryColor.toLowerCase() === c.toLowerCase()} onClick={() => setSecondaryColor(c)} />
									))}
									<input type="color" className="cj-color-native" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} aria-label="Custom secondary color" />
								</div>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Trim / Stripe Divider</span>
								<div className="cj-swatches">
									{COLOR_SWATCHES.slice(0, 6).map((c) => (
										<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={collarColor.toLowerCase() === c.toLowerCase()} onClick={() => setCollarColor(c)} />
									))}
									<input type="color" className="cj-color-native" value={collarColor} onChange={(e) => setCollarColor(e.target.value)} aria-label="Custom trim color" />
								</div>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Kit Pattern</span>
								<div className="cj-chips">
									{(
										[
											["solid", "Solid"],
											["center-panel", "Center Panel"],
											["stripes", "Stripes"],
											["sash", "Diagonal Sash"],
											["hoops", "Hoops"],
										] as const
									).map(([id, label]) => (
										<button key={id} type="button" className="cj-chip-btn" aria-pressed={pattern === id} onClick={() => setPattern(id)}>
											{label}
										</button>
									))}
								</div>
							</div>
						</div>
					) : null}

					{activeModule === "logo" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Club logo and badges" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>Crest Logo &amp; Sleeve Patch</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Choose Crest Style</span>
								<div className="cj-chips">
									{(
										[
											["victory", "Victory Shield"],
											["portugal", "Heritage Crest"],
											["crown", "Royal Crown"],
											["star", "Star"],
										] as const
									).map(([id, label]) => (
										<button key={id} type="button" className="cj-chip-btn" aria-pressed={crest === id} onClick={() => setCrest(id)}>
											{label}
										</button>
									))}
								</div>
							</div>
							<div>
								<button type="button" className="cj-buy-pill" style={{ width: "100%", justifyContent: "center" }} onClick={() => fileRef.current?.click()}>
									{logoDataUrl ? "Replace Uploaded Club Logo" : "Upload Your Own Logo (PNG/JPG)"}
								</button>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Sleeve Patch (+$8)</span>
								<div className="cj-chips">
									{(
										[
											["none", "None"],
											["league", "Pro Cup"],
											["champion", "Gold 26"],
											["captain", "Captain C"],
										] as const
									).map(([id, label]) => (
										<button key={id} type="button" className="cj-chip-btn" aria-pressed={sleevePatch === id} onClick={() => setSleevePatch(id)}>
											{label}
										</button>
									))}
								</div>
							</div>
						</div>
					) : null}

					{activeModule === "sponsor" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Front sponsor and club text" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>Front Sponsor &amp; Chest Text</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							<div>
								<label style={{ fontSize: 12, color: "var(--muted)" }} htmlFor="mod-team">Team / Club Label</label>
								<input id="mod-team" className="cj-input" maxLength={20} value={teamName} onChange={(e) => setTeamName(e.target.value)} />
							</div>
							<div>
								<label style={{ fontSize: 12, color: "var(--muted)" }} htmlFor="mod-sponsor">Front Sponsor Text</label>
								<input id="mod-sponsor" className="cj-input" maxLength={18} value={sponsorText} onChange={(e) => setSponsorText(e.target.value)} placeholder="VICTORY AIR" />
							</div>
							<label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
								<input type="checkbox" checked={frontMiniNumber} onChange={(e) => setFrontMiniNumber(e.target.checked)} />
								Show mini squad number on chest
							</label>
						</div>
					) : null}

					{activeModule === "identity" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Player name and number" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>Back Name, Number &amp; Print</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							<div className="cj-row2">
								<div>
									<label style={{ fontSize: 12, color: "var(--muted)" }} htmlFor="mod-pname">Player Name</label>
									<input
										id="mod-pname"
										className="cj-input"
										maxLength={14}
										value={activePlayerName}
										onChange={(e) => {
											const v = e.target.value.toUpperCase();
											if (mode === "team") {
												setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, name: v } : r)));
											} else {
												setPlayerName(v);
											}
										}}
									/>
								</div>
								<div>
									<label style={{ fontSize: 12, color: "var(--muted)" }} htmlFor="mod-pnum">Squad #</label>
									<input
										id="mod-pnum"
										className="cj-input"
										maxLength={3}
										inputMode="numeric"
										value={activePlayerNumber}
										onChange={(e) => {
											const v = e.target.value.replace(/[^0-9]/g, "");
											if (mode === "team") {
												setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, number: v } : r)));
											} else {
												setPlayerNumber(v);
											}
										}}
									/>
								</div>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Lettering Font</span>
								<div className="cj-chips">
									{(
										[
											["block", "Athletic Block"],
											["heritage", "Classic Serif"],
											["modern", "Clean Sans"],
										] as const
									).map(([id, label]) => (
										<button key={id} type="button" className="cj-chip-btn" aria-pressed={fontStyle === id} onClick={() => setFontStyle(id)}>
											{label}
										</button>
									))}
								</div>
							</div>
							<div>
								<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Print Ink Color</span>
								<div className="cj-swatches">
									{PRINT_COLORS.map((pc) => (
										<button
											key={pc.value}
											type="button"
											className="cj-swatch"
											style={{ background: pc.hex }}
											title={pc.label}
											aria-pressed={printColor === pc.value}
											onClick={() => setPrintColor(pc.value)}
										/>
									))}
								</div>
							</div>
						</div>
					) : null}

					{activeModule === "fit" ? (
						<div className="cj-module-pop" role="dialog" aria-label="Size, sleeve, and roster" onClick={(e) => e.stopPropagation()}>
							<div className="cj-mod-head">
								<strong>{mode === "team" ? `Squad Roster (${roster.length} Players)` : "Size & Sleeve Cut"}</strong>
								<button type="button" className="cj-mod-close" onClick={() => setActiveModule(null)}>Done</button>
							</div>
							{mode !== "team" ? (
								<>
									<div>
										<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Select Match Fit Size</span>
										<div className="cj-sizes">
											{SIZES.map((s) => (
												<button key={s} type="button" className="cj-size-btn" aria-pressed={size === s} onClick={() => setSize(s)}>
													{s}
												</button>
											))}
										</div>
									</div>
									{mode === "custom-build" ? (
										<div>
											<span style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>Sleeve Cut</span>
											<div className="cj-row2">
												<button type="button" className="cj-chip-btn" style={{ height: 40 }} aria-pressed={sleeveStyle === "Short"} onClick={() => setSleeveStyle("Short")}>
													Short Sleeve ($125)
												</button>
												<button type="button" className="cj-chip-btn" style={{ height: 40 }} aria-pressed={sleeveStyle === "Long"} onClick={() => setSleeveStyle("Long")}>
													Long Sleeve (+$15)
												</button>
											</div>
										</div>
									) : null}
								</>
							) : (
								<>
									<div style={{ display: "grid", gap: 6, maxHeight: 200, overflowY: "auto" }}>
										{roster.map((player, idx) => (
											<div key={player.id} className="cj-roster-row">
												<input
													className="cj-input"
													style={{ height: 38 }}
													placeholder={`Player ${idx + 1}`}
													value={player.name}
													onChange={(e) =>
														setRoster((cur) => cur.map((r) => (r.id === player.id ? { ...r, name: e.target.value.toUpperCase() } : r)))
													}
												/>
												<input
													className="cj-input"
													style={{ height: 38 }}
													placeholder="#"
													maxLength={3}
													inputMode="numeric"
													value={player.number}
													onChange={(e) =>
														setRoster((cur) => cur.map((r) => (r.id === player.id ? { ...r, number: e.target.value.replace(/[^0-9]/g, "") } : r)))
													}
												/>
												<select
													className="cj-select"
													style={{ height: 38, paddingInline: 6 }}
													value={player.size}
													onChange={(e) => setRoster((cur) => cur.map((r) => (r.id === player.id ? { ...r, size: e.target.value } : r)))}
												>
													{SIZES.map((s) => (
														<option key={s} value={s}>{s}</option>
													))}
												</select>
												<button
													type="button"
													className="cj-chip-btn"
													style={{ height: 38, paddingInline: 10 }}
													disabled={roster.length <= 1}
													onClick={() => setRoster((cur) => cur.filter((r) => r.id !== player.id))}
												>
													×
												</button>
											</div>
										))}
									</div>
									<button
										type="button"
										className="cj-chip-btn"
										onClick={() =>
											setRoster((cur) => [...cur, { id: `r-${Date.now()}`, name: "", number: String(cur.length + 1), size: "L", sleeve: "Short" }])
										}
									>
										+ Add Player ({roster.length >= 10 ? "$95/kit active" : "10+ = $95/kit"})
									</button>
								</>
							)}
							<div>
								<label style={{ fontSize: 12, color: "var(--muted)" }} htmlFor="mod-notes">Tailoring Note (Optional)</label>
								<input id="mod-notes" className="cj-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Heat press or fit note..." />
							</div>
						</div>
					) : null}
				</div>
			</div>
		</>
	);
}
