import { useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useCartStore } from "../../lib/cart";
import { devCatalogItems } from "../dev-catalog";

export type StudioMode = "name-number" | "custom-build" | "team";
type StepId = "kit" | "colors" | "crest" | "identity" | "fit" | "roster" | "review";
type JerseyView = "front" | "back";
type PatternKind = "solid" | "center-panel" | "stripes" | "sash" | "hoops";
type CrestKind = "victory" | "portugal" | "crown" | "star" | "custom";
type SleevePatch = "none" | "champion" | "league" | "captain";
type FontStyle = "block" | "heritage" | "modern";
type InlineEditField = "name" | "number" | "sponsor" | "team" | null;

type StepDef = {
	id: StepId;
	label: string;
	heading: string;
	defaultView?: JerseyView;
};

const STEP_FLOWS: Record<StudioMode, StepDef[]> = {
	"name-number": [
		{ id: "kit", label: "Kit", heading: "Choose Your Kit", defaultView: "front" },
		{ id: "identity", label: "Name & #", heading: "Name & Number", defaultView: "back" },
		{ id: "fit", label: "Size", heading: "Select Size", defaultView: "back" },
		{ id: "review", label: "Finish", heading: "Review & Order", defaultView: "back" },
	],
	"custom-build": [
		{ id: "kit", label: "Base", heading: "Choose Starter Base", defaultView: "front" },
		{ id: "colors", label: "Colors", heading: "Colors & Pattern", defaultView: "front" },
		{ id: "crest", label: "Crest", heading: "Crest & Sponsor", defaultView: "front" },
		{ id: "identity", label: "Name & #", heading: "Back Name & Number", defaultView: "back" },
		{ id: "fit", label: "Size", heading: "Size & Sleeve Cut", defaultView: "front" },
		{ id: "review", label: "Finish", heading: "Review & Order" },
	],
	team: [
		{ id: "kit", label: "Base", heading: "Team Starter Base", defaultView: "front" },
		{ id: "colors", label: "Colors", heading: "Team Colors & Pattern", defaultView: "front" },
		{ id: "crest", label: "Crest", heading: "Club Crest & Sponsor", defaultView: "front" },
		{ id: "roster", label: "Roster", heading: "Build Squad Roster", defaultView: "back" },
		{ id: "review", label: "Finish", heading: "Review Team Order" },
	],
};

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

function getNameFontSize(name: string): number {
	const len = name.trim().length;
	if (len <= 6) return 26;
	if (len <= 9) return 23;
	if (len <= 11) return 19.5;
	return 16.5;
}

function getSponsorFontSize(text: string): number {
	const len = text.trim().length;
	if (len <= 7) return 24;
	if (len <= 11) return 19.5;
	if (len <= 15) return 15.5;
	return 13;
}

function JerseyCrestVector(props: { crest: CrestKind; logoDataUrl: string | null; collarColor: string }) {
	const { crest, logoDataUrl, collarColor } = props;
	if (crest === "custom" && logoDataUrl) {
		return (
			<image
				href={logoDataUrl}
				x="-20"
				y="-20"
				width="40"
				height="40"
				preserveAspectRatio="xMidYMid meet"
			/>
		);
	}
	if (crest === "portugal") {
		return (
			<g transform="translate(-17, -19)">
				<path d="M4 3 H30 V19 C30 29 17 36 17 36 C17 36 4 29 4 19 Z" fill="#8C1D24" stroke="#D4AF37" strokeWidth="2.4" />
				<circle cx="17" cy="17" r="7.5" fill="#145938" />
				<rect x="12.5" y="12.5" width="9" height="9" fill="#FFFFFF" rx="1.5" />
			</g>
		);
	}
	if (crest === "crown") {
		return (
			<g transform="translate(-17, -17)">
				<circle cx="17" cy="17" r="15" fill={collarColor} stroke="#D4AF37" strokeWidth="2" />
				<path d="M9 22 L11 11 L17 16 L23 11 L25 22 Z" fill="#D4AF37" />
			</g>
		);
	}
	if (crest === "star") {
		return (
			<g transform="translate(-17, -17)">
				<polygon points="17,2 21,12 32,12 23,19 26,30 17,23 8,30 11,19 2,12 13,12" fill="#D4AF37" stroke="#161514" strokeWidth="1.5" />
			</g>
		);
	}
	return (
		<g transform="translate(-17, -19)">
			<path d="M4 3 H30 V19 C30 29 17 36 17 36 C17 36 4 29 4 19 Z" fill={collarColor} stroke={contrastInk(collarColor) === "#FFFFFF" ? "#D4AF37" : "#161514"} strokeWidth="2.2" />
			<text
				x="17"
				y="22.5"
				textAnchor="middle"
				fontSize="12"
				fontWeight="900"
				fontFamily="'Archivo', sans-serif"
				fill={contrastInk(collarColor)}
			>
				VS
			</text>
		</g>
	);
}

function SvgPatternFill(props: {
	idPrefix: string;
	pattern: PatternKind;
	primaryColor: string;
	secondaryColor: string;
	collarColor: string;
}) {
	const { idPrefix, pattern, primaryColor, secondaryColor, collarColor } = props;
	if (pattern === "stripes") {
		return (
			<pattern id={`${idPrefix}-pat`} width="44" height="500" patternUnits="userSpaceOnUse">
				<rect x="0" y="0" width="22" height="500" fill={primaryColor} />
				<rect x="22" y="0" width="22" height="500" fill={secondaryColor} />
			</pattern>
		);
	}
	if (pattern === "hoops") {
		return (
			<pattern id={`${idPrefix}-pat`} width="420" height="64" patternUnits="userSpaceOnUse">
				<rect x="0" y="0" width="420" height="32" fill={primaryColor} />
				<rect x="0" y="32" width="420" height="32" fill={secondaryColor} />
			</pattern>
		);
	}
	if (pattern === "sash") {
		return (
			<linearGradient id={`${idPrefix}-pat`} x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stopColor={primaryColor} />
				<stop offset="40%" stopColor={primaryColor} />
				<stop offset="40.5%" stopColor={collarColor} />
				<stop offset="42.5%" stopColor={collarColor} />
				<stop offset="43%" stopColor={secondaryColor} />
				<stop offset="56%" stopColor={secondaryColor} />
				<stop offset="56.5%" stopColor={collarColor} />
				<stop offset="58.5%" stopColor={collarColor} />
				<stop offset="59%" stopColor={primaryColor} />
				<stop offset="100%" stopColor={primaryColor} />
			</linearGradient>
		);
	}
	if (pattern === "center-panel") {
		return (
			<linearGradient id={`${idPrefix}-pat`} x1="0%" y1="0%" x2="100%" y2="0%">
				<stop offset="0%" stopColor={secondaryColor} />
				<stop offset="32%" stopColor={secondaryColor} />
				<stop offset="32.4%" stopColor={collarColor} />
				<stop offset="34.2%" stopColor={collarColor} />
				<stop offset="34.6%" stopColor={primaryColor} />
				<stop offset="65.4%" stopColor={primaryColor} />
				<stop offset="65.8%" stopColor={collarColor} />
				<stop offset="67.6%" stopColor={collarColor} />
				<stop offset="68%" stopColor={secondaryColor} />
				<stop offset="100%" stopColor={secondaryColor} />
			</linearGradient>
		);
	}
	return (
		<linearGradient id={`${idPrefix}-pat`} x1="0%" y1="0%" x2="0%" y2="100%">
			<stop offset="0%" stopColor={primaryColor} />
			<stop offset="100%" stopColor={primaryColor} />
		</linearGradient>
	);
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
	onJumpToStep: (step: StepId) => void;
}) {
	const isLockedPhotoFront = props.view === "front" && props.usePreprintedFrontPhoto;
	const autoInk = contrastInk(props.primaryColor);
	const resolvedPrintInk = props.printColor === "auto" ? autoInk : props.printColor;
	const strokeInk = resolvedPrintInk === "#161514" ? "#FFFFFF" : "#111111";
	const needsOutline =
		props.pattern === "stripes" ||
		props.pattern === "hoops" ||
		props.pattern === "sash" ||
		props.printColor !== "auto";

	const numFontFamily =
		props.fontStyle === "heritage"
			? "Georgia, 'Times New Roman', serif"
			: props.fontStyle === "modern"
				? "'Archivo', system-ui, sans-serif"
				: "'Archivo', 'Arial Black', sans-serif";

	const nameFontFamily =
		props.fontStyle === "heritage"
			? "Georgia, 'Times New Roman', serif"
			: "'Archivo', 'Helvetica Neue', sans-serif";

	const reactId = useId().replace(/:/g, "");
	const isLongSleeve = props.sleeveStyle === "Long";
	const idPrefix = `cj-${reactId}`;

	const torsoPath =
		"M 162,46 Q 210,60 258,46 L 314,68 L 312,172 Q 306,286 314,436 Q 210,454 106,436 Q 114,286 108,172 L 106,68 Z";

	const leftSleevePath = isLongSleeve
		? "M 108,68 L 28,266 L 62,282 L 114,174 Z"
		: "M 108,68 L 42,168 L 86,192 L 112,166 Z";

	const rightSleevePath = isLongSleeve
		? "M 312,68 L 392,266 L 358,282 L 306,174 Z"
		: "M 312,68 L 378,168 L 334,192 L 308,166 Z";

	const leftCuffPath = isLongSleeve
		? "M 28,266 L 62,282 L 66,272 L 32,256 Z"
		: "M 42,168 L 86,192 L 90,183 L 47,160 Z";

	const rightCuffPath = isLongSleeve
		? "M 392,266 L 358,282 L 354,272 L 388,256 Z"
		: "M 378,168 L 334,192 L 330,183 L 373,160 Z";

	const combinedClipPath = isLongSleeve
		? "M 162,46 Q 210,60 258,46 L 314,68 L 392,266 L 358,282 L 310,174 Q 306,286 314,436 Q 210,454 106,436 Q 114,286 110,174 L 62,282 L 28,266 L 106,68 Z"
		: "M 162,46 Q 210,60 258,46 L 314,68 L 378,168 L 334,192 L 310,172 Q 306,286 314,436 Q 210,454 106,436 Q 114,286 110,172 L 86,192 L 42,168 L 106,68 Z";

	const cleanName = props.playerName.trim() ? props.playerName.toUpperCase() : "PLAYER";
	const cleanNum = props.playerNumber.trim() || "0";
	const cleanSponsor = (props.sponsorText || "SPONSOR").toUpperCase();
	const cleanTeam = (props.teamName || "VICTORY FC").toUpperCase();

	if (isLockedPhotoFront) {
		return (
			<div className="cj-garment-box">
				<img
					src={props.preprintedFrontImage}
					alt="Pre-printed jersey front"
					className="cj-photo-img cj-photo-shadow"
					draggable={false}
					referrerPolicy="no-referrer"
				/>
			</div>
		);
	}

	return (
		<div className="cj-garment-box">
			<svg
				viewBox="0 0 420 480"
				className="cj-kit-svg"
				role="img"
				aria-label={`Custom jersey ${props.view} preview`}
			>
				<defs>
					<SvgPatternFill
						idPrefix={idPrefix}
						pattern={props.pattern}
						primaryColor={props.primaryColor}
						secondaryColor={props.secondaryColor}
						collarColor={props.collarColor}
					/>
					<clipPath id={`${idPrefix}-clip`}>
						<path d={combinedClipPath} />
					</clipPath>
					<pattern id={`${idPrefix}-mesh`} width="6" height="6" patternUnits="userSpaceOnUse">
						<circle cx="1.5" cy="1.5" r="0.65" fill="#000000" fillOpacity="0.06" />
						<circle cx="4.5" cy="4.5" r="0.65" fill="#ffffff" fillOpacity="0.08" />
					</pattern>
					<linearGradient id={`${idPrefix}-shade-x`} x1="0%" y1="0%" x2="100%" y2="0%">
						<stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
						<stop offset="16%" stopColor="#000000" stopOpacity="0.06" />
						<stop offset="46%" stopColor="#ffffff" stopOpacity="0.12" />
						<stop offset="76%" stopColor="#000000" stopOpacity="0.03" />
						<stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
					</linearGradient>
					<linearGradient id={`${idPrefix}-shade-y`} x1="0%" y1="0%" x2="0%" y2="100%">
						<stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
						<stop offset="32%" stopColor="#ffffff" stopOpacity="0.04" />
						<stop offset="78%" stopColor="#000000" stopOpacity="0.08" />
						<stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
					</linearGradient>
					<radialGradient id={`${idPrefix}-chest-glow`} cx="45%" cy="34%" r="48%">
						<stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
						<stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
					</radialGradient>
					<filter id={`${idPrefix}-shadow`} x="-10%" y="-8%" width="120%" height="120%">
						<feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#000000" floodOpacity="0.18" />
					</filter>
					<path id={`${idPrefix}-name-arc`} d="M 118,128 Q 210,104 302,128" />
				</defs>

				<g filter={`url(#${idPrefix}-shadow)`}>
					{props.view === "front" ? (
						<path d="M 162,46 Q 210,36 258,46 L 250,92 Q 210,112 170,92 Z" fill="#18181B" opacity="0.88" />
					) : null}

					<g clipPath={`url(#${idPrefix}-clip)`}>
						<path d={leftSleevePath} fill={`url(#${idPrefix}-pat)`} />
						<path d={rightSleevePath} fill={`url(#${idPrefix}-pat)`} />
						<path d={torsoPath} fill={`url(#${idPrefix}-pat)`} />

						<path d={leftCuffPath} fill={props.collarColor} />
						<path d={rightCuffPath} fill={props.collarColor} />

						{props.view === "front" ? (
							<path
								d="M 158,42 Q 210,94 262,42 L 253,54 Q 210,104 167,54 Z"
								fill={props.collarColor}
							/>
						) : (
							<path
								d="M 160,44 Q 210,60 260,44 L 256,56 Q 210,72 164,56 Z"
								fill={props.collarColor}
							/>
						)}

						<path d="M 108,68 Q 116,120 112,172" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.8" />
						<path d="M 312,68 Q 304,120 308,172" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.8" />
						<path d="M 110,172 Q 134,196 126,246" fill="none" stroke="#000000" strokeOpacity="0.12" strokeWidth="4" strokeLinecap="round" />
						<path d="M 310,172 Q 286,196 294,246" fill="none" stroke="#000000" strokeOpacity="0.12" strokeWidth="4" strokeLinecap="round" />
						<path d="M 140,360 Q 178,382 192,425" fill="none" stroke="#000000" strokeOpacity="0.06" strokeWidth="6" strokeLinecap="round" />
						<path d="M 285,350 Q 252,374 236,422" fill="none" stroke="#000000" strokeOpacity="0.06" strokeWidth="6" strokeLinecap="round" />
						{props.view === "back" ? (
							<path d="M 122,90 Q 210,104 298,90" fill="none" stroke="#000000" strokeOpacity="0.12" strokeWidth="1.5" />
						) : null}
						<path d="M 108,424 Q 210,442 312,424" fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="1.2" />

						<rect x="0" y="0" width="420" height="480" fill={`url(#${idPrefix}-mesh)`} />
						<rect x="0" y="0" width="420" height="480" fill={`url(#${idPrefix}-shade-x)`} />
						<rect x="0" y="0" width="420" height="480" fill={`url(#${idPrefix}-shade-y)`} />
						<rect x="0" y="0" width="420" height="480" fill={`url(#${idPrefix}-chest-glow)`} />

						{props.view === "front" ? (
							<g>
								<g transform="translate(262, 146)">
									<JerseyCrestVector crest={props.crest} logoDataUrl={props.logoDataUrl} collarColor={props.collarColor} />
								</g>

								{props.frontMiniNumber && cleanNum ? (
									<text
										x="154"
										y="154"
										textAnchor="middle"
										fontSize="22"
										fontWeight="900"
										fontFamily={numFontFamily}
										fill={resolvedPrintInk}
										stroke={needsOutline ? strokeInk : "none"}
										strokeWidth={needsOutline ? "3.2" : "0"}
										strokeLinejoin="round"
										paintOrder="stroke fill"
									>
										{cleanNum}
									</text>
								) : null}

								<text
									x="210"
									y="178"
									textAnchor="middle"
									fontSize={cleanTeam.length > 14 ? "8.5" : "10"}
									fontWeight="800"
									letterSpacing="2.4"
									fontFamily="'Archivo', sans-serif"
									fill={resolvedPrintInk}
									stroke={needsOutline ? strokeInk : "none"}
									strokeWidth={needsOutline ? "2.4" : "0"}
									strokeLinejoin="round"
									paintOrder="stroke fill"
									opacity="0.92"
								>
									{cleanTeam}
								</text>

								<text
									x="210"
									y="224"
									textAnchor="middle"
									fontSize={getSponsorFontSize(cleanSponsor)}
									fontWeight="900"
									letterSpacing="1.4"
									fontFamily="'Archivo', 'Arial Black', sans-serif"
									fill={resolvedPrintInk}
									stroke={needsOutline ? strokeInk : "none"}
									strokeWidth={needsOutline ? "4" : "0"}
									strokeLinejoin="round"
									paintOrder="stroke fill"
								>
									{cleanSponsor}
								</text>

								{props.sleevePatch !== "none" ? (
									<g transform="translate(342, 134) rotate(22)">
										<rect x="-20" y="-10" width="40" height="18" rx="4" fill="#D4AF37" stroke="#161514" strokeWidth="1" />
										<text x="0" y="3" textAnchor="middle" fontSize="8" fontWeight="900" fontFamily="'Archivo', sans-serif" fill="#161514">
											{props.sleevePatch === "captain" ? "CAPT C" : props.sleevePatch === "champion" ? "GOLD 26" : "PRO CUP"}
										</text>
									</g>
								) : null}
							</g>
						) : (
							<g>
								<text
									fontSize={getNameFontSize(cleanName)}
									fontWeight="900"
									letterSpacing={cleanName.length > 10 ? "1.6" : "3.2"}
									fontFamily={nameFontFamily}
									fill={resolvedPrintInk}
									stroke={needsOutline ? strokeInk : "none"}
									strokeWidth={needsOutline ? "4" : "0"}
									strokeLinejoin="round"
									paintOrder="stroke fill"
								>
									<textPath href={`#${idPrefix}-name-arc`} startOffset="50%" textAnchor="middle">
										{cleanName}
									</textPath>
								</text>

								<text
									x="210"
									y="314"
									textAnchor="middle"
									fontSize={cleanNum.length >= 3 ? "118" : "152"}
									fontWeight="900"
									letterSpacing="-4"
									fontFamily={numFontFamily}
									fill={resolvedPrintInk}
									stroke={needsOutline ? strokeInk : "none"}
									strokeWidth={needsOutline ? "7" : "0"}
									strokeLinejoin="round"
									paintOrder="stroke fill"
								>
									{cleanNum}
								</text>
							</g>
						)}
					</g>
				</g>
			</svg>

			{props.view === "front" && !props.readOnlyFront ? (
				<div className="cj-overlay-layer">
					<button
						type="button"
						className="cj-hotspot cj-spot-crest"
						onClick={(e) => {
							e.stopPropagation();
							props.onJumpToStep("crest");
						}}
						title="Click to edit crest"
					/>

					{props.frontMiniNumber && props.playerNumber ? (
						<button
							type="button"
							className="cj-hotspot cj-spot-mini-num"
							onClick={() => props.onStartInlineEdit("number")}
							title="Click to edit number"
						/>
					) : null}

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
							onClick={() => props.onStartInlineEdit("team")}
							title="Click to edit club text"
						/>
					)}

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
							className="cj-hotspot cj-spot-sponsor"
							onClick={() => props.onStartInlineEdit("sponsor")}
							title="Click directly to edit sponsor"
						/>
					)}
				</div>
			) : null}

			{props.view === "back" ? (
				<div className="cj-overlay-layer">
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
							className="cj-hotspot cj-spot-name"
							onClick={() => props.onStartInlineEdit("name")}
							title="Click directly on name to edit"
						/>
					)}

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
						/>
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

.cj-price-tag {
	font-size: 14px;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
	color: var(--ink);
	white-space: nowrap;
}
.cj-bag-pill {
	height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--line);
	background: var(--paper); font-size: 13px; font-weight: 600; white-space: nowrap;
}
.cj-bag-pill:hover { border-color: var(--ink); background: var(--ink); color: var(--paper); }

/* Split Workspace: Live Jersey Stage + Docked Onboarding Step Panel */
.cj-workspace {
	position: relative;
	flex: 1;
	min-height: 0;
	min-width: 0;
	width: 100%;
	display: grid;
	grid-template-columns: minmax(0, 1fr) 430px;
	overflow: hidden;
}
.cj-stage-center {
	container-type: size;
	position: relative;
	width: 100%;
	height: 100%;
	min-width: 0;
	min-height: 0;
	display: grid;
	place-items: center;
	padding: 16px 24px;
	overflow: hidden;
	background: radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.08) 0%, rgba(245, 158, 11, 0.05) 35%, transparent 72%);
}

.cj-garment-box {
	position: relative;
	width: 100%;
	height: 100%;
	display: grid;
	place-items: center;
	user-select: none;
}
.cj-stage-center .cj-garment-box {
	height: min(92cqh, calc(92cqw * 1.14));
	width: min(92cqw, calc(92cqh / 1.14));
}
.cj-kit-svg { width: 100%; height: 100%; display: block; overflow: visible; }
.cj-photo-img { position: relative; z-index: 2; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.cj-photo-shadow { filter: drop-shadow(0 16px 24px rgba(0,0,0,0.14)); }

.cj-overlay-layer { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.cj-hotspot {
	position: absolute; pointer-events: auto; border: 1.5px dashed transparent; border-radius: 8px; background: transparent;
	padding: 0; transform: translate(-50%, -50%); transition: border-color .15s, background .15s;
}
.cj-hotspot:hover { border-color: var(--accent); background: rgba(34, 54, 255, 0.08); cursor: pointer; }

.cj-spot-crest { left: 62.4%; top: 30.5%; width: 13%; height: 11%; }
.cj-spot-mini-num { left: 36.6%; top: 30.5%; width: 11%; height: 8%; }
.cj-spot-team { left: 50%; top: 36.5%; width: 42%; height: 5.5%; }
.cj-spot-sponsor { left: 50%; top: 45%; width: 46%; height: 10%; }
.cj-spot-name { left: 50%; top: 24%; width: 46%; height: 10%; }
.cj-spot-num { left: 50%; top: 53%; width: 38%; height: 32%; }

.cj-inline-input {
	position: absolute; pointer-events: auto; transform: translate(-50%, -50%); z-index: 8;
	border: 2px solid var(--accent); border-radius: 8px; background: rgba(255,255,255,0.98); color: #161514;
	text-align: center; font-weight: 800; box-shadow: 0 10px 26px rgba(0,0,0,0.22); outline: none;
}
.cj-spot-team-in { left: 50%; top: 36.5%; width: 170px; height: 34px; font-size: 13px; }
.cj-spot-sponsor-in { left: 50%; top: 45%; width: 196px; height: 38px; font-size: 15px; }
.cj-spot-name-in { left: 50%; top: 24%; width: 196px; height: 40px; font-size: 16px; text-transform: uppercase; }
.cj-spot-num-in { left: 50%; top: 53%; width: 120px; height: 84px; font-size: 48px; }

/* Docked Step-by-Step Guided Panel */
.cj-step-panel {
	display: flex;
	flex-direction: column;
	min-height: 0;
	border-left: 1px solid var(--line);
	background: var(--paper);
	z-index: 10;
}
.cj-step-head {
	padding: 16px 20px 14px;
	border-bottom: 1px solid var(--line);
	display: flex;
	flex-direction: column;
	gap: 10px;
	flex: none;
}
.cj-step-pills {
	display: flex;
	gap: 4px;
	overflow-x: auto;
	scrollbar-width: none;
}
.cj-step-pills::-webkit-scrollbar { display: none; }
.cj-step-pill {
	flex: 1 0 auto;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 5px;
	height: 30px;
	padding: 0 9px;
	border-radius: 7px;
	border: 1px solid var(--line);
	background: var(--soft);
	font-size: 11px;
	font-weight: 600;
	color: var(--muted);
	white-space: nowrap;
	font-variant-numeric: tabular-nums;
	transition: background .15s, color .15s, border-color .15s;
}
.cj-step-pill:hover { border-color: var(--ink); color: var(--ink); }
.cj-step-pill[aria-current="step"] {
	background: var(--ink);
	border-color: var(--ink);
	color: var(--paper);
}
.cj-step-pill.done {
	background: var(--paper);
	border-color: var(--ink);
	color: var(--ink);
}
.cj-step-title-row {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12px;
}
.cj-step-title {
	font-size: 18px;
	font-weight: 700;
	letter-spacing: -.015em;
	color: var(--ink);
}
.cj-step-counter {
	font-size: 12px;
	font-weight: 600;
	color: var(--muted);
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}

.cj-step-body {
	flex: 1;
	min-height: 0;
	overflow-y: auto;
	scrollbar-width: thin;
	padding: 18px 20px;
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.cj-field-label {
	display: block;
	font-size: 12px;
	font-weight: 600;
	color: var(--muted);
	margin-bottom: 6px;
}

.cj-step-foot {
	padding: 12px 20px 14px;
	border-top: 1px solid var(--line);
	background: var(--paper);
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	flex: none;
}
.cj-btn-back {
	height: 44px;
	padding: 0 18px;
	border-radius: 999px;
	border: 1px solid var(--line);
	background: var(--paper);
	font-size: 14px;
	font-weight: 600;
	color: var(--ink);
	white-space: nowrap;
}
.cj-btn-back:hover { border-color: var(--ink); background: var(--soft); }
.cj-btn-next {
	flex: 1;
	height: 44px;
	padding: 0 20px;
	border-radius: 999px;
	border: 0;
	background: var(--ink);
	color: var(--paper);
	font-size: 14px;
	font-weight: 700;
	white-space: nowrap;
	transition: background .15s;
}
.cj-btn-next:hover { background: var(--accent); color: var(--accent-ink); }
.cj-btn-order {
	flex: 1;
	height: 44px;
	padding: 0 20px;
	border-radius: 999px;
	border: 0;
	background: var(--accent);
	color: var(--accent-ink);
	font-size: 14px;
	font-weight: 700;
	white-space: nowrap;
}
.cj-btn-order:hover { background: var(--ink); }
.cj-btn-order:disabled { opacity: .45; cursor: not-allowed; }

/* Summary Review List */
.cj-summary {
	border: 1px solid var(--line);
	border-radius: 10px;
	background: var(--soft);
	padding: 14px;
	display: grid;
	gap: 10px;
}
.cj-sum-row {
	display: flex;
	justify-content: space-between;
	align-items: baseline;
	gap: 12px;
	font-size: 13px;
}
.cj-sum-row span { color: var(--muted); }
.cj-sum-row strong { font-weight: 600; color: var(--ink); text-align: right; }
.cj-sum-total {
	padding-top: 10px;
	border-top: 1px solid var(--line);
	display: flex;
	justify-content: space-between;
	align-items: baseline;
	font-size: 16px;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
}

/* Entry Type Picker */
.cj-type-gate { flex: 1; min-height: 0; width: 100%; max-width: 1120px; margin: 0 auto; padding: 20px var(--pad); display: flex; flex-direction: column; justify-content: center; gap: 18px; overflow-y: auto; }
.cj-type-head h1 { font-size: clamp(24px, 3vw, 38px); font-weight: 800; text-transform: uppercase; letter-spacing: -.025em; line-height: 1.02; }
.cj-type-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.cj-type-card {
	display: flex; flex-direction: column; justify-content: space-between; gap: 14px; padding: 20px;
	border: 1px solid var(--line); border-radius: 14px; background: var(--soft); text-align: left;
	transition: transform .22s ease, border-color .22s ease, box-shadow .22s ease;
}
.cj-type-card:hover { transform: translateY(-4px); border-color: var(--ink); background: var(--paper); box-shadow: 0 12px 28px rgba(0,0,0,0.08); }
.cj-type-preview { height: 150px; display: grid; place-items: center; }
.cj-type-preview img { max-height: 140px; max-width: 100%; object-fit: contain; filter: drop-shadow(0 8px 16px rgba(0,0,0,0.12)); }
.cj-type-preview .cj-garment-box { width: 122px; height: 138px; pointer-events: none; }
.cj-type-copy { display: flex; flex-direction: column; gap: 4px; }
.cj-type-title { font-size: 18px; font-weight: 800; color: var(--ink); line-height: 1.15; }
.cj-type-cta { font-size: 13px; font-weight: 700; color: var(--accent); }
.cj-type-back { height: 34px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); font-size: 12px; font-weight: 600; white-space: nowrap; }
.cj-type-back:hover { background: var(--ink); color: var(--paper); border-color: var(--ink); }

.cj-swatches { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.cj-swatch { width: 28px; height: 28px; padding: 0; border-radius: 50%; border: 1px solid rgba(0,0,0,0.24); flex: none; }
.cj-swatch[aria-pressed="true"] { outline: 2px solid var(--accent); outline-offset: 2px; }
.cj-color-native { width: 32px; height: 28px; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: none; cursor: pointer; }
.cj-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cj-chip-btn { height: 38px; padding: 0 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); font-size: 13px; font-weight: 600; white-space: nowrap; }
.cj-chip-btn[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }

.cj-input, .cj-select { width: 100%; height: 42px; padding: 0 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); color: var(--ink); font-size: 14px; }
.cj-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.cj-sizes { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.cj-size-btn { height: 42px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); font-size: 13px; font-weight: 700; }
.cj-size-btn[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.cj-mini-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.cj-mini-card { display: flex; flex-direction: column; gap: 4px; padding: 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); text-align: left; font-size: 12px; min-width: 0; overflow: hidden; }
.cj-mini-thumb { width: 76px; height: 84px; margin: 0 auto; pointer-events: none; overflow: hidden; display: grid; place-items: center; flex: none; }
.cj-mini-thumb .cj-garment-box { width: 72px; height: 82px; }
.cj-mini-card strong { font-size: 12px; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cj-mini-card[aria-pressed="true"] { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); background: var(--soft); }
.cj-roster-row { display: grid; grid-template-columns: 1.3fr 56px 64px auto; gap: 6px; align-items: center; }

@media (max-width: 960px) {
	.cj-workspace { grid-template-columns: minmax(0, 1fr) 360px; }
}

@media (max-width: 860px) {
	.dc .cj-viewport { height: 100%; min-height: 0; }
	.cj-type-gate { padding: 14px var(--pad) 20px; gap: 12px; justify-content: flex-start; }
	.cj-type-grid { grid-template-columns: 1fr; gap: 10px; flex: none; }
	.cj-type-card { flex-direction: row; align-items: center; justify-content: flex-start; padding: 12px 14px; gap: 14px; }
	.cj-type-preview { height: 68px; width: 68px; flex: none; }
	.cj-type-preview img { max-height: 64px; }
	.cj-type-preview .cj-garment-box { width: 58px; height: 66px; }
	.cj-type-copy { flex: 1; min-width: 0; }
	.cj-type-title { font-size: 15px; }
	.cj-topbar { padding: 8px 12px; gap: 8px; }
	.cj-mode-pills { display: none; }
	.cj-view-btn { padding: 0 10px; font-size: 12px; height: 30px; }
	.cj-bag-pill { display: none; }
	.cj-workspace {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(190px, 42svh) minmax(0, 1fr);
	}
	.cj-stage-center { padding: 8px 12px; }
	.cj-step-panel {
		border-left: 0;
		border-top: 1px solid var(--line);
	}
	.cj-step-head { padding: 10px 14px; gap: 8px; }
	.cj-step-title { font-size: 16px; }
	.cj-step-body { padding: 12px 14px; gap: 12px; }
	.cj-step-foot { padding: 10px 14px 12px; }
	.cj-sizes { grid-template-columns: repeat(3, 1fr); }
	.cj-input, .cj-select { font-size: 16px; height: 42px; }
}
`;

export function CustomJerseyStudio(props: { initialMode?: StudioMode; initialJerseySlug?: string }) {
	const navigate = useNavigate();
	const addLine = useCartStore((state) => state.addLine);
	const openCart = useCartStore((state) => state.openCart);
	const fileRef = useRef<HTMLInputElement>(null);

	const [pickedType, setPickedType] = useState<boolean>(Boolean(props.initialMode || props.initialJerseySlug));
	const [mode, setMode] = useState<StudioMode>(props.initialMode ?? "custom-build");
	const skipKitStep = props.initialMode === "name-number" && Boolean(props.initialJerseySlug);
	const [stepIndex, setStepIndex] = useState<number>(skipKitStep ? 1 : 0);
	const [view, setView] = useState<JerseyView>(skipKitStep ? "back" : "front");
	const [editingField, setEditingField] = useState<InlineEditField>(null);

	const steps = STEP_FLOWS[mode];
	const currentStep = steps[Math.min(stepIndex, steps.length - 1)] ?? steps[0];
	const isFirstStep = stepIndex === 0;
	const isLastStep = stepIndex >= steps.length - 1;
	const nextStep = !isLastStep ? steps[stepIndex + 1] : null;

	const goToStep = (index: number) => {
		const clamped = Math.max(0, Math.min(steps.length - 1, index));
		setStepIndex(clamped);
		setEditingField(null);
		const target = steps[clamped];
		if (target?.defaultView) {
			setView(target.defaultView);
		}
	};

	const jumpToStepId = (id: StepId) => {
		const idx = steps.findIndex((s) => s.id === id);
		if (idx !== -1) goToStep(idx);
	};

	const startMode = (nextMode: StudioMode) => {
		setMode(nextMode);
		setStepIndex(0);
		setEditingField(null);
		setView(STEP_FLOWS[nextMode][0]?.defaultView ?? "front");
		setPickedType(true);
	};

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
			jumpToStepId("roster");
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
							<button type="button" className="cj-type-card" onClick={() => startMode("name-number")}>
								<div className="cj-type-preview">
									<img src="/catalog/racing-stripe-football-jersey-front.webp" alt="Pre-printed club kits" referrerPolicy="no-referrer" />
								</div>
								<div className="cj-type-copy">
									<div className="cj-type-title">Pre-Printed Player Kits</div>
									<span className="cj-type-cta">Start Step-by-Step →</span>
								</div>
							</button>

							<button type="button" className="cj-type-card" onClick={() => startMode("custom-build")}>
								<div className="cj-type-preview">
									<RealPhotoJerseyStage
										view="front"
										usePreprintedFrontPhoto={false}
										preprintedFrontImage=""
										primaryColor="#14213D"
										secondaryColor="#2236FF"
										collarColor="#FFFFFF"
										printColor="#FFFFFF"
										fontStyle="block"
										sleevePatch="none"
										pattern="sash"
										teamName="VICTORY FC"
										playerName="PLAYER"
										playerNumber="10"
										sponsorText="VICTORY"
										crest="victory"
										logoDataUrl={null}
										frontMiniNumber={true}
										sleeveStyle="Short"
										readOnlyFront={true}
										editingField={null}
										onStartInlineEdit={() => {}}
										onTeamChange={() => {}}
										onSponsorChange={() => {}}
										onPlayerNameChange={() => {}}
										onPlayerNumberChange={() => {}}
										onJumpToStep={() => {}}
									/>
								</div>
								<div className="cj-type-copy">
									<div className="cj-type-title">Build Blank Custom</div>
									<span className="cj-type-cta">Start From Blank →</span>
								</div>
							</button>

							<button type="button" className="cj-type-card" onClick={() => startMode("team")}>
								<div className="cj-type-preview">
									<RealPhotoJerseyStage
										view="back"
										usePreprintedFrontPhoto={false}
										preprintedFrontImage=""
										primaryColor="#0F5132"
										secondaryColor="#D4AF37"
										collarColor="#F8F7F4"
										printColor="#FFFFFF"
										fontStyle="block"
										sleevePatch="none"
										pattern="hoops"
										teamName="EMERALD SC"
										playerName="CAPTAIN"
										playerNumber="10"
										sponsorText="VICTORY"
										crest="victory"
										logoDataUrl={null}
										frontMiniNumber={true}
										sleeveStyle="Short"
										readOnlyFront={true}
										editingField={null}
										onStartInlineEdit={() => {}}
										onTeamChange={() => {}}
										onSponsorChange={() => {}}
										onPlayerNameChange={() => {}}
										onPlayerNumberChange={() => {}}
										onJumpToStep={() => {}}
									/>
								</div>
								<div className="cj-type-copy">
									<div className="cj-type-title">Team &amp; Squad Order</div>
									<span className="cj-type-cta">Design Team Kit →</span>
								</div>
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

				<header className="cj-topbar">
					<div className="cj-top-left">
						<button type="button" className="cj-type-back" onClick={() => setPickedType(false)}>
							← Modes
						</button>
						<div className="cj-mode-pills" role="group" aria-label="Jersey mode">
							<button type="button" className="cj-mode-pill" aria-pressed={mode === "name-number"} onClick={() => startMode("name-number")}>
								Pre-Printed
							</button>
							<button type="button" className="cj-mode-pill" aria-pressed={mode === "custom-build"} onClick={() => startMode("custom-build")}>
								Blank Custom
							</button>
							<button type="button" className="cj-mode-pill" aria-pressed={mode === "team"} onClick={() => startMode("team")}>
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
						<span className="cj-price-tag">${totalPrice}</span>
						<button type="button" className="cj-bag-pill" onClick={() => handleOrder(false)}>
							+ Bag
						</button>
					</div>
				</header>

				<div className="cj-workspace">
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
							onStartInlineEdit={setEditingField}
							onTeamChange={setTeamName}
							onSponsorChange={setSponsorText}
							onPlayerNameChange={(val) => {
								if (mode === "team" && roster.length > 0) {
									setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, name: val } : r)));
								} else {
									setPlayerName(val);
								}
							}}
							onPlayerNumberChange={(val) => {
								if (mode === "team" && roster.length > 0) {
									setRoster((cur) => cur.map((r, i) => (i === 0 ? { ...r, number: val } : r)));
								} else {
									setPlayerNumber(val);
								}
							}}
							onJumpToStep={jumpToStepId}
						/>
					</main>

					<aside className="cj-step-panel" aria-label="Step-by-step jersey customizer">
						<div className="cj-step-head">
							<div className="cj-step-pills" role="tablist" aria-label="Customization steps">
								{steps.map((step, idx) => (
									<button
										key={step.id}
										type="button"
										role="tab"
										className={idx < stepIndex ? "cj-step-pill done" : "cj-step-pill"}
										aria-selected={idx === stepIndex}
										aria-current={idx === stepIndex ? "step" : undefined}
										onClick={() => goToStep(idx)}
									>
										<span>{idx + 1}.</span>
										<span>{step.label}</span>
									</button>
								))}
							</div>
							<div className="cj-step-title-row">
								<h2 className="cj-step-title">{currentStep.heading}</h2>
								<span className="cj-step-counter">
									{stepIndex + 1} / {steps.length}
								</span>
							</div>
						</div>

						<div className="cj-step-body">
							{currentStep.id === "kit" ? (
								mode === "name-number" ? (
									<div className="cj-mini-grid">
										{allJerseys.map((p) => (
											<button
												key={p.slug}
												type="button"
												className="cj-mini-card"
												aria-pressed={selectedPresetSlug === p.slug}
												onClick={() => {
													setSelectedPresetSlug(p.slug);
													setView("front");
												}}
											>
												{p.lockFrontPhoto ? (
													<img src={p.image} alt={p.title} style={{ width: "100%", height: 84, objectFit: "contain" }} referrerPolicy="no-referrer" />
												) : (
													<div className="cj-mini-thumb">
														<RealPhotoJerseyStage
															view="front"
															usePreprintedFrontPhoto={false}
															preprintedFrontImage=""
															primaryColor={p.primaryColor}
															secondaryColor={p.secondaryColor}
															collarColor={p.collarColor}
															printColor="auto"
															fontStyle="block"
															sleevePatch="none"
															pattern={p.pattern}
															teamName={p.teamName}
															playerName={p.defaultName}
															playerNumber={p.defaultNumber}
															sponsorText={p.sponsorText}
															crest="victory"
															logoDataUrl={null}
															frontMiniNumber={false}
															sleeveStyle="Short"
															readOnlyFront={true}
															editingField={null}
															onStartInlineEdit={() => {}}
															onTeamChange={() => {}}
															onSponsorChange={() => {}}
															onPlayerNameChange={() => {}}
															onPlayerNumberChange={() => {}}
															onJumpToStep={() => {}}
														/>
													</div>
												)}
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
													setView("front");
												}}
											>
												<div className="cj-mini-thumb">
													<RealPhotoJerseyStage
														view="front"
														usePreprintedFrontPhoto={false}
														preprintedFrontImage=""
														primaryColor={tpl.primary}
														secondaryColor={tpl.secondary}
														collarColor={tpl.collar}
														printColor="auto"
														fontStyle="block"
														sleevePatch="none"
														pattern={tpl.pattern}
														teamName={tpl.team}
														playerName="PLAYER"
														playerNumber="10"
														sponsorText={sponsorText}
														crest="victory"
														logoDataUrl={null}
														frontMiniNumber={false}
														sleeveStyle="Short"
														readOnlyFront={true}
														editingField={null}
														onStartInlineEdit={() => {}}
														onTeamChange={() => {}}
														onSponsorChange={() => {}}
														onPlayerNameChange={() => {}}
														onPlayerNumberChange={() => {}}
														onJumpToStep={() => {}}
													/>
												</div>
												<strong>{tpl.label}</strong>
												<span style={{ color: "var(--muted)", textTransform: "capitalize" }}>{tpl.pattern}</span>
											</button>
										))}
									</div>
								)
							) : null}

							{currentStep.id === "colors" ? (
								<>
									<div>
										<span className="cj-field-label">Primary Color</span>
										<div className="cj-swatches">
											{COLOR_SWATCHES.map((c) => (
												<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={primaryColor.toLowerCase() === c.toLowerCase()} onClick={() => setPrimaryColor(c)} />
											))}
											<input type="color" className="cj-color-native" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} aria-label="Custom primary color" />
										</div>
									</div>
									<div>
										<span className="cj-field-label">Secondary Pattern Color</span>
										<div className="cj-swatches">
											{COLOR_SWATCHES.slice(0, 8).map((c) => (
												<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={secondaryColor.toLowerCase() === c.toLowerCase()} onClick={() => setSecondaryColor(c)} />
											))}
											<input type="color" className="cj-color-native" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} aria-label="Custom secondary color" />
										</div>
									</div>
									<div>
										<span className="cj-field-label">Collar &amp; Trim Color</span>
										<div className="cj-swatches">
											{COLOR_SWATCHES.slice(0, 6).map((c) => (
												<button key={c} type="button" className="cj-swatch" style={{ background: c }} aria-pressed={collarColor.toLowerCase() === c.toLowerCase()} onClick={() => setCollarColor(c)} />
											))}
											<input type="color" className="cj-color-native" value={collarColor} onChange={(e) => setCollarColor(e.target.value)} aria-label="Custom trim color" />
										</div>
									</div>
									<div>
										<span className="cj-field-label">Kit Pattern</span>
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
								</>
							) : null}

							{currentStep.id === "crest" ? (
								<>
									<div>
										<label className="cj-field-label" htmlFor="step-team">Club / Team Label</label>
										<input id="step-team" className="cj-input" maxLength={20} value={teamName} onChange={(e) => setTeamName(e.target.value)} />
									</div>
									<div>
										<label className="cj-field-label" htmlFor="step-sponsor">Front Chest Sponsor</label>
										<input id="step-sponsor" className="cj-input" maxLength={18} value={sponsorText} onChange={(e) => setSponsorText(e.target.value)} placeholder="VICTORY AIR" />
									</div>
									<div>
										<span className="cj-field-label">Crest Style</span>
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
										<button type="button" className="cj-chip-btn" style={{ width: "100%" }} onClick={() => fileRef.current?.click()}>
											{logoDataUrl ? "Replace Uploaded Logo" : "Upload Custom Crest Logo (PNG/JPG)"}
										</button>
									</div>
									<div>
										<span className="cj-field-label">Sleeve Badge (+$8)</span>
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
									<label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
										<input type="checkbox" checked={frontMiniNumber} onChange={(e) => setFrontMiniNumber(e.target.checked)} />
										Show mini squad number on chest
									</label>
								</>
							) : null}

							{currentStep.id === "identity" ? (
								<>
									<div className="cj-row2">
										<div>
											<label className="cj-field-label" htmlFor="step-pname">Player Name</label>
											<input
												id="step-pname"
												className="cj-input"
												maxLength={14}
												value={playerName}
												onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
												placeholder="RONALDO"
											/>
										</div>
										<div>
											<label className="cj-field-label" htmlFor="step-pnum">Squad #</label>
											<input
												id="step-pnum"
												className="cj-input"
												maxLength={3}
												inputMode="numeric"
												value={playerNumber}
												onChange={(e) => setPlayerNumber(e.target.value.replace(/[^0-9]/g, ""))}
												placeholder="7"
											/>
										</div>
									</div>
									<div>
										<span className="cj-field-label">Lettering Font</span>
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
										<span className="cj-field-label">Print Ink Color</span>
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
								</>
							) : null}

							{currentStep.id === "fit" ? (
								<>
									<div>
										<span className="cj-field-label">Select Size</span>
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
											<span className="cj-field-label">Sleeve Cut</span>
											<div className="cj-row2">
												<button type="button" className="cj-chip-btn" aria-pressed={sleeveStyle === "Short"} onClick={() => setSleeveStyle("Short")}>
													Short Sleeve ($125)
												</button>
												<button type="button" className="cj-chip-btn" aria-pressed={sleeveStyle === "Long"} onClick={() => setSleeveStyle("Long")}>
													Long Sleeve (+$15)
												</button>
											</div>
										</div>
									) : null}
									<div>
										<label className="cj-field-label" htmlFor="step-notes">Tailoring Note (Optional)</label>
										<input id="step-notes" className="cj-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Heat press or fit note..." />
									</div>
								</>
							) : null}

							{currentStep.id === "roster" ? (
								<>
									<div style={{ display: "grid", gap: 8 }}>
										{roster.map((player, idx) => (
											<div key={player.id} className="cj-roster-row">
												<input
													className="cj-input"
													style={{ height: 38 }}
													placeholder={`Player ${idx + 1} name`}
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
													onClick={() => setRoster((cur) => cur.filter((r) => r.id !== player.id))}
													aria-label={`Remove ${player.name || `player ${idx + 1}`}`}
												>
													×
												</button>
											</div>
										))}
									</div>
									<button
										type="button"
										className="cj-chip-btn"
										style={{ width: "100%" }}
										onClick={() => {
											setRoster((cur) => [...cur, { id: `r-${Date.now()}`, name: "", number: String(cur.length + 1), size: "L", sleeve: "Short" }]);
											setView("back");
										}}
									>
										+ Add Player ({roster.length >= 10 ? "$95/kit" : "$110/kit · 10+ = $95"})
									</button>
									<div>
										<label className="cj-field-label" htmlFor="roster-notes">Team Delivery / Press Note (Optional)</label>
										<input id="roster-notes" className="cj-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Match date or sleeve preference..." />
									</div>
								</>
							) : null}

							{currentStep.id === "review" ? (
								<>
									<div className="cj-summary">
										<div className="cj-sum-row">
											<span>Kit Type</span>
											<strong>
												{mode === "name-number"
													? selectedPreset.title
													: mode === "custom-build"
														? `${teamName || "Custom Club"} (${pattern})`
														: `${teamName || "Squad Kit"} Team Order`}
											</strong>
										</div>
										{mode !== "name-number" ? (
											<>
												<div className="cj-sum-row">
													<span>Sponsor</span>
													<strong>{sponsorText || "None"}</strong>
												</div>
												<div className="cj-sum-row">
													<span>Crest &amp; Patch</span>
													<strong style={{ textTransform: "capitalize" }}>
														{crest === "custom" ? "Uploaded Logo" : crest}
														{sleevePatch !== "none" ? ` · ${sleevePatch}` : ""}
													</strong>
												</div>
											</>
										) : null}
										{mode === "team" ? (
											<div className="cj-sum-row">
												<span>Squad Count</span>
												<strong>{roster.length} {roster.length === 1 ? "player" : "players"}</strong>
											</div>
										) : (
											<>
												<div className="cj-sum-row">
													<span>Back Print</span>
													<strong>{playerName || "PLAYER"} #{playerNumber || "0"}</strong>
												</div>
												<div className="cj-sum-row">
													<span>Size &amp; Fit</span>
													<strong>{mode === "custom-build" ? `${size} · ${sleeveStyle} Sleeve` : size}</strong>
												</div>
											</>
										)}
										<div className="cj-sum-total">
											<span>Total</span>
											<span>${totalPrice}</span>
										</div>
									</div>

									{mode === "team" && roster.length === 0 ? (
										<button type="button" className="cj-chip-btn" style={{ width: "100%" }} onClick={() => jumpToStepId("roster")}>
											Add at least 1 player to roster →
										</button>
									) : null}

									<button type="button" className="cj-bag-pill" style={{ width: "100%", height: 44 }} onClick={() => handleOrder(false)}>
										Add to Bag
									</button>
								</>
							) : null}
						</div>

						<div className="cj-step-foot">
							<button
								type="button"
								className="cj-btn-back"
								onClick={() => (isFirstStep ? setPickedType(false) : goToStep(stepIndex - 1))}
							>
								← {isFirstStep ? "Modes" : "Back"}
							</button>
							{!isLastStep && nextStep ? (
								<button type="button" className="cj-btn-next" onClick={() => goToStep(stepIndex + 1)}>
									Next: {nextStep.label} →
								</button>
							) : (
								<button
									type="button"
									className="cj-btn-order"
									disabled={mode === "team" && roster.length === 0}
									onClick={() => handleOrder(true)}
								>
									Finish &amp; Order ${totalPrice} →
								</button>
							)}
						</div>
					</aside>
				</div>
			</div>
		</>
	);
}
