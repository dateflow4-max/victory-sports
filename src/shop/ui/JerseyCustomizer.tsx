import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useCartStore } from "../../lib/cart";
import { money } from "../../lib/checkout/order";
import { listAllCatalogPieces, UGX } from "../dev-catalog";

type PresetJersey = {
	id: string;
	slug: string;
	name: string;
	team: string;
	price: number;
	image: string;
	defaultName: string;
	defaultNumber: string;
	fontColor: string;
	accentColor: string;
	bgTone: string;
};

const PRESET_JERSEYS: PresetJersey[] = [
	{
		id: "portugal-ronaldo",
		slug: "racing-stripe-football-jersey",
		name: "Portugal Ronaldo #7 Polo Jersey",
		team: "Portugal National Team",
		price: 145000,
		image: "/catalog/racing-stripe-football-jersey-front.webp",
		defaultName: "RONALDO",
		defaultNumber: "7",
		fontColor: "#ffffff",
		accentColor: "#d97706",
		bgTone: "#1c1917",
	},
	{
		id: "argentina-messi",
		slug: "racing-stripe-football-jersey",
		name: "Argentina Albiceleste #10 Kit",
		team: "Argentina National Team",
		price: 155000,
		image: "/catalog/racing-stripe-football-jersey-front.webp",
		defaultName: "MESSI",
		defaultNumber: "10",
		fontColor: "#0f172a",
		accentColor: "#38bdf8",
		bgTone: "#f0f9ff",
	},
	{
		id: "arsenal-home",
		slug: "forest-track-jacket",
		name: "Arsenal Red & White Home Jersey",
		team: "Arsenal FC",
		price: 145000,
		image: "/catalog/forest-track-jacket-front.webp",
		defaultName: "SAKA",
		defaultNumber: "7",
		fontColor: "#ffffff",
		accentColor: "#dc2626",
		bgTone: "#991b1b",
	},
	{
		id: "madrid-home",
		slug: "ravenhawks-satin-jacket",
		name: "Real Madrid Royal White Jersey",
		team: "Real Madrid",
		price: 150000,
		image: "/catalog/ravenhawks-satin-jacket-front.webp",
		defaultName: "BELLINGHAM",
		defaultNumber: "5",
		fontColor: "#1e1b4b",
		accentColor: "#eab308",
		bgTone: "#f8fafc",
	},
];

const PATCHES = [
	{ id: "none", label: "No Sleeve Patch", cost: 0 },
	{ id: "ucl", label: "UEFA Champions League Starball (+UGX 15,000)", cost: 15000 },
	{ id: "epl", label: "Premier League Lion Badge (+UGX 15,000)", cost: 15000 },
	{ id: "world_cup", label: "FIFA World Cup Champions Badge (+UGX 15,000)", cost: 15000 },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

export function JerseyCustomizer() {
	const search = useRouterState({
		select: (state) => (state.location.search as Record<string, unknown>) ?? {},
	});
	const initialSlug = typeof search.piece === "string" ? search.piece : "";

	const [selectedPreset, setSelectedPreset] = useState<PresetJersey>(() => {
		if (initialSlug) {
			const found = PRESET_JERSEYS.find((p) => p.slug === initialSlug);
			if (found) return found;
		}
		return PRESET_JERSEYS[0]!;
	});

	const [customName, setCustomName] = useState(selectedPreset.defaultName);
	const [customNumber, setCustomNumber] = useState(selectedPreset.defaultNumber);
	const [selectedSize, setSelectedSize] = useState("L");
	const [selectedPatch, setSelectedPatch] = useState(PATCHES[0]!);
	const [addedToast, setAddedToast] = useState(false);

	const allPieces = useMemo(() => listAllCatalogPieces(), []);

	useEffect(() => {
		if (initialSlug) {
			const catalogPiece = allPieces.find((p) => p.slug === initialSlug);
			if (catalogPiece) {
				setSelectedPreset({
					id: catalogPiece.slug,
					slug: catalogPiece.slug,
					name: catalogPiece.title,
					team: catalogPiece.era ?? "Custom Match Kit",
					price: catalogPiece.price,
					image: catalogPiece.photos?.[0] ?? `/catalog/${catalogPiece.slug}-front.webp`,
					defaultName: "VICTORY",
					defaultNumber: "10",
					fontColor: "#ffffff",
					accentColor: "#2563eb",
					bgTone: "#18181b",
				});
				setCustomName("VICTORY");
				setCustomNumber("10");
			}
		}
	}, [initialSlug, allPieces]);

	const totalPrice = selectedPreset.price + selectedPatch.cost;

	const handleAddCustomToBag = () => {
		const planId = `custom-jersey-${selectedPreset.slug}-${Date.now().toString(36)}`;
		const detail = `${selectedPreset.team} · Custom #${customNumber} ${customName} · Size ${selectedSize}${selectedPatch.cost > 0 ? ` · ${selectedPatch.label.split("(")[0]?.trim()}` : ""}`;

		useCartStore.getState().addLine({
			planId,
			title: `${selectedPreset.name} (Custom Back Print)`,
			detail,
			image: selectedPreset.image,
			quantity: 1,
			shown: { units: totalPrice, money: UGX },
		});
		useCartStore.getState().openCart();
		setAddedToast(true);
		setTimeout(() => setAddedToast(false), 2400);
	};

	const buildWhatsAppUrl = () => {
		const text = `Hello Victory Sports Hub! I want to order a customized jersey:
- Jersey: ${selectedPreset.name}
- Back Name: ${customName.toUpperCase()}
- Back Number: #${customNumber}
- Size: ${selectedSize}
- Sleeve Patch: ${selectedPatch.label}
- Total Price: UGX ${totalPrice.toLocaleString("en-US")}

Delivery/Pickup details:`;
		return `https://wa.me/256772000111?text=${encodeURIComponent(text)}`;
	};

	return (
		<div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px 80px" }}>
			<div style={{ marginBottom: 20 }}>
				<Link to="/collections/$label" params={{ label: "all" }} className="ad-link-button" style={{ fontSize: 13 }}>
					← Back to All Pieces
				</Link>
			</div>

			<div style={{ textAlign: "center", marginBottom: 28 }}>
				<h1 style={{ fontSize: "clamp(26px, 3.2vw, 36px)", fontWeight: 800, letterSpacing: "-.02em", margin: "0 0 6px" }}>
					Official Jersey Printing Studio
				</h1>
				<p style={{ color: "var(--color-ink-muted)", fontSize: 14, margin: 0 }}>
					Add your name, match number, and official league sleeve patches to any jersey.
				</p>
			</div>

			<div
				style={{
					display: "grid",
					gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
					gap: 32,
					alignItems: "start",
				}}
			>
				{/* Visual Jersey Back Preview */}
				<div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
					<div
						style={{
							aspectRatio: "3 / 4",
							background: `radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.4) 100%), ${selectedPreset.bgTone}`,
							borderRadius: 16,
							position: "relative",
							display: "flex",
							flexDirection: "column",
							alignItems: "center",
							justifyContent: "center",
							boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
							overflow: "hidden",
							border: "1px solid rgba(0,0,0,0.08)",
							padding: "36px 20px",
						}}
					>
						{/* Subtle jersey texture overlay */}
						<div
							style={{
								position: "absolute",
								inset: 0,
								backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 2px, transparent 2px, transparent 6px)",
								pointerEvents: "none",
							}}
						/>

						{/* Collar Indicator */}
						<div
							style={{
								position: "absolute",
								top: 0,
								width: "44%",
								height: 22,
								borderBottomLeftRadius: 36,
								borderBottomRightRadius: 36,
								borderBottom: `4px solid ${selectedPreset.accentColor}`,
								background: "rgba(0,0,0,0.25)",
							}}
						/>

						{/* Patch pill */}
						{selectedPatch.id !== "none" ? (
							<div
								style={{
									position: "absolute",
									top: 28,
									right: 20,
									background: "rgba(255,255,255,0.92)",
									color: "#0f172a",
									padding: "4px 10px",
									borderRadius: 999,
									fontSize: 10,
									fontWeight: 800,
									letterSpacing: ".04em",
									boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
									textTransform: "uppercase",
								}}
							>
								★ {selectedPatch.label.split("(")[0]?.trim()}
							</div>
						) : null}

						{/* Player Name */}
						<div
							style={{
								fontSize: "clamp(24px, 4vw, 38px)",
								fontWeight: 900,
								letterSpacing: "0.14em",
								textTransform: "uppercase",
								color: selectedPreset.fontColor,
								textShadow: "0 3px 8px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.6)",
								fontFamily: "system-ui, -apple-system, sans-serif",
								transform: "perspective(400px) rotateX(8deg)",
								marginBottom: 12,
								textAlign: "center",
								wordBreak: "break-all",
								maxWidth: "88%",
							}}
						>
							{customName.trim() || "NAME"}
						</div>

						{/* Back Number */}
						<div
							style={{
								fontSize: "clamp(84px, 14vw, 140px)",
								fontWeight: 900,
								lineHeight: 0.9,
								letterSpacing: "-0.04em",
								color: selectedPreset.fontColor,
								textShadow: `0 8px 24px rgba(0,0,0,0.45), 2px 2px 0 ${selectedPreset.accentColor}`,
								fontFamily: "Impact, Haettenschweiler, 'Arial Black', sans-serif",
								transform: "perspective(400px) rotateX(6deg)",
								textAlign: "center",
							}}
						>
							{customNumber.trim() || "10"}
						</div>

						{/* Bottom Team/Brand Mark */}
						<div
							style={{
								position: "absolute",
								bottom: 24,
								fontSize: 11,
								fontWeight: 700,
								letterSpacing: ".12em",
								textTransform: "uppercase",
								color: "rgba(255,255,255,0.6)",
							}}
						>
							VICTORY OFFICIAL PRINT · {selectedSize}
						</div>
					</div>

					<div style={{ textAlign: "center", fontSize: 13, color: "var(--color-ink-muted)" }}>
						Authentic heat-press vinyl back lettering &amp; match-day badge.
					</div>
				</div>

				{/* Customization Controls */}
				<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
					{/* Pick Jersey */}
					<div>
						<label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".04em" }}>
							1. Select Match Jersey
						</label>
						<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
							{PRESET_JERSEYS.map((preset) => (
								<button
									key={preset.id}
									type="button"
									onClick={() => {
										setSelectedPreset(preset);
										setCustomName(preset.defaultName);
										setCustomNumber(preset.defaultNumber);
									}}
									style={{
										padding: "10px 12px",
										borderRadius: 10,
										border: `2px solid ${selectedPreset.id === preset.id ? "var(--color-ink)" : "var(--color-line)"}`,
										background: selectedPreset.id === preset.id ? "var(--color-chip)" : "var(--color-paper)",
										textAlign: "left",
										cursor: "pointer",
										transition: "all .18s ease",
									}}
								>
									<div style={{ fontSize: 13, fontWeight: 700, color: "var(--color-ink)" }}>{preset.name}</div>
									<div style={{ fontSize: 12, color: "var(--color-ink-muted)", marginTop: 2 }}>
										{money(preset.price, UGX)}
									</div>
								</button>
							))}
						</div>
					</div>

					{/* Custom Name & Number */}
					<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
						<div>
							<label htmlFor="jersey-name-input" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
								2. Back Name
							</label>
							<input
								id="jersey-name-input"
								type="text"
								maxLength={14}
								className="ad-input"
								placeholder="e.g. RONALDO"
								value={customName}
								onChange={(e) => setCustomName(e.target.value.toUpperCase())}
								style={{ height: 44, fontSize: 15, fontWeight: 700, letterSpacing: ".06em" }}
							/>
						</div>
						<div>
							<label htmlFor="jersey-num-input" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
								Number #
							</label>
							<input
								id="jersey-num-input"
								type="text"
								maxLength={3}
								className="ad-input"
								placeholder="7"
								value={customNumber}
								onChange={(e) => setCustomNumber(e.target.value.replace(/[^0-9]/g, ""))}
								style={{ height: 44, fontSize: 16, fontWeight: 800, textAlign: "center" }}
							/>
						</div>
					</div>

					{/* Size Picker */}
					<div>
						<label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
							3. Select Size
						</label>
						<div style={{ display: "flex", gap: 8 }}>
							{SIZES.map((sz) => (
								<button
									key={sz}
									type="button"
									onClick={() => setSelectedSize(sz)}
									style={{
										flex: 1,
										height: 42,
										borderRadius: 8,
										border: `1.5px solid ${selectedSize === sz ? "var(--color-ink)" : "var(--color-line)"}`,
										background: selectedSize === sz ? "var(--color-ink)" : "var(--color-paper)",
										color: selectedSize === sz ? "var(--color-paper)" : "var(--color-ink)",
										fontWeight: 700,
										fontSize: 14,
										cursor: "pointer",
									}}
								>
									{sz}
								</button>
							))}
						</div>
					</div>

					{/* Sleeve Patch Selection */}
					<div>
						<label htmlFor="jersey-patch-select" style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
							4. Competition Sleeve Patch
						</label>
						<select
							id="jersey-patch-select"
							className="ad-select"
							value={selectedPatch.id}
							onChange={(e) => {
								const found = PATCHES.find((p) => p.id === e.target.value);
								if (found) setSelectedPatch(found);
							}}
							style={{ height: 44, fontSize: 14 }}
						>
							{PATCHES.map((p) => (
								<option key={p.id} value={p.id}>
									{p.label}
								</option>
							))}
						</select>
					</div>

					{/* Price Total */}
					<div
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							padding: "16px 18px",
							borderRadius: 12,
							background: "var(--color-chip)",
							marginTop: 4,
						}}
					>
						<div>
							<div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--color-ink-muted)" }}>
								Custom Kit Total
							</div>
							<div style={{ fontSize: 22, fontWeight: 800, color: "var(--color-ink)" }}>
								UGX {totalPrice.toLocaleString("en-US")}
							</div>
						</div>
						<div style={{ fontSize: 12, color: "var(--color-ink-muted)", textAlign: "right" }}>
							Includes shipping &amp; custom print
						</div>
					</div>

					{/* Action Buttons */}
					<div style={{ display: "grid", gap: 10 }}>
						<button
							type="button"
							className="p-btn p-solid"
							onClick={handleAddCustomToBag}
							style={{
								height: 48,
								fontSize: 15,
								fontWeight: 700,
								cursor: "pointer",
							}}
						>
							{addedToast ? "✓ Added to Your Bag!" : "+ Add Customized Kit to Bag"}
						</button>

						<a
							href={buildWhatsAppUrl()}
							target="_blank"
							rel="noreferrer"
							className="p-btn"
							style={{
								height: 48,
								fontSize: 14,
								fontWeight: 600,
								textAlign: "center",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								gap: 8,
								background: "#25D366",
								color: "#ffffff",
								border: "none",
								borderRadius: 999,
								textDecoration: "none",
							}}
						>
							<span>Order Custom Kit on WhatsApp</span> →
						</a>
					</div>
				</div>
			</div>
		</div>
	);
}
