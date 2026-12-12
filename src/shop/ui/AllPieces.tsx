import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SHOP } from "../../custom/shop.config";
import type { Catalog } from "../catalog.server";
import { devCatalogItems, readStoredCustomPieces } from "../dev-catalog";
import { pieceOf } from "../rack";
import { priceText } from "./Cards";
import { SHOE_MODELS } from "./FootwearStudio";
import { PhonePhoto } from "./PhonePhoto";

type ProductTab = "all" | "apparel" | "footwear" | "gear";

const GRID_STYLES = `
.g-root { max-width: 1296px; margin: 0 auto; padding: 24px 48px 72px; }
.g-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px 24px; }
.g-title-group { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; }
.g-title { font-size: clamp(28px, 3vw, 40px); font-weight: 500; letter-spacing: -.02em; line-height: 1.05; }
.g-tabs { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--soft); border-radius: 10px; border: 1px solid var(--line); }
.g-tab { height: 32px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent; font-size: 12px; font-weight: 600; color: var(--muted); white-space: nowrap; transition: background .2s, color .2s; cursor: pointer; }
.g-tab[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.g-search { height: 42px; width: min(320px, 100%); padding: 0 14px; border: 1px solid var(--line); border-radius: 999px; background: var(--soft); font-size: 14px; color: var(--ink); outline: none; }
.g-search:focus { border-color: var(--ink); background: var(--paper); }
.g-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 36px 16px; margin: 28px 0 0; padding: 0; list-style: none; }
.g-card { display: flex; flex-direction: column; gap: 4px; }
.g-photo { position: relative; display: block; aspect-ratio: 3 / 4; margin-bottom: 8px; border-radius: 4px; background: var(--soft); overflow: hidden; transition: background .25s; }
.g-card:hover .g-photo { background: var(--chip); }
.g-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: 7% 9%; transition: transform .35s cubic-bezier(.16, 1, .3, 1); }
.g-gear-photo img { padding: 0; object-fit: cover; }
.g-card:hover .g-photo img { transform: scale(1.03); }
.g-shoe-photo { background: radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.1) 0%, rgba(245, 158, 11, 0.06) 40%, var(--soft) 80%); }
.g-shoe-photo img { padding: 14% 8% 18%; }
.g-shoe-ledge {
	position: absolute;
	left: 12%;
	right: 12%;
	bottom: 13%;
	height: 5px;
	border-radius: 999px;
	background: linear-gradient(90deg, rgba(18,18,18,0.06), rgba(18,18,18,0.28), rgba(18,18,18,0.06));
	box-shadow: 0 6px 18px var(--ledge-glow, rgba(16, 185, 129, 0.45));
	pointer-events: none;
}
.g-card.sold .g-photo img { filter: grayscale(1); opacity: .55; }
.g-name { font-size: 15px; font-weight: 500; }
.g-line { display: flex; justify-content: space-between; gap: 8px; font-size: 14px; font-variant-numeric: tabular-nums; }
.g-line span:last-child { color: var(--muted); }
.g-views { font-size: 12px; color: var(--muted); }
.g-card.sold .g-name, .g-card.sold .g-line span:first-child { color: var(--muted); }
.g-note { margin-top: 28px; font-size: 15px; color: var(--body); }
@media (max-width: 1100px) { .g-root { padding-inline: 32px; } .g-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 760px) {
	.g-root { padding: 16px var(--pad) 56px; }
	.g-title { font-size: 28px; }
	.g-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 8px; margin-top: 20px; }
	.g-name { font-size: 14px; }
	.g-line { font-size: 13px; }
}
`;

const CATEGORY_LABEL: Record<string, string> = {
	runner: "Runner",
	court: "Court",
	cleat: "Cleat",
};

export function AllPieces(props: { catalog: Catalog }) {
	const [extraItems, setExtraItems] = useState<Catalog["items"]>([]);
	const [searchQuery, setSearchQuery] = useState("");
	const [tab, setTab] = useState<ProductTab>("all");

	useEffect(() => {
		const local = readStoredCustomPieces();
		if (local.length === 0) return;
		const existingSlugs = new Set(props.catalog.items.map((entry) => entry.slug));
		const additions = devCatalogItems().filter(
			(item) => local.some((c) => c.slug === item.slug) && !existingSlugs.has(item.slug),
		);
		if (additions.length > 0) setExtraItems(additions);
	}, [props.catalog.items]);

	const allItems = [...extraItems, ...props.catalog.items];
	const pieces = allItems
		.map((item) => ({
			...pieceOf(item),
			photoCount: item.photos.length,
		}))
		.filter((piece) => piece.front);

	const q = searchQuery.trim().toLowerCase();

	const filteredPieces =
		tab === "footwear"
			? []
			: pieces.filter((piece) => {
					const isGear = piece.tag === "gear";
					if (tab === "apparel" && isGear) return false;
					if (tab === "gear" && !isGear) return false;
					if (!q) return true;
					return (
						piece.title.toLowerCase().includes(q) ||
						(piece.size && piece.size.toLowerCase().includes(q)) ||
						(piece.details && piece.details.toLowerCase().includes(q)) ||
						(piece.era && piece.era.toLowerCase().includes(q)) ||
						(isGear && "ball balls shin guards gear".includes(q))
					);
				});

	const shownPieces = [
		...filteredPieces.filter((piece) => piece.available),
		...filteredPieces.filter((piece) => !piece.available),
	];

	const shownShoes =
		tab === "apparel" || tab === "gear"
			? []
			: SHOE_MODELS.filter((shoe) => {
					if (!q) return true;
					return (
						shoe.name.toLowerCase().includes(q) ||
						shoe.category.toLowerCase().includes(q) ||
						shoe.code.toLowerCase().includes(q)
					);
				});

	const nothingFound = shownPieces.length === 0 && shownShoes.length === 0;

	return (
		<>
			<style>{GRID_STYLES}</style>
			<div className="g-root">
				<div className="g-head">
					<div className="g-title-group">
						<h1 className="g-title">{SHOP.products.title}</h1>
						<div className="g-tabs" role="group" aria-label="Filter products">
							{(
								[
									["all", "All"],
									["apparel", "Jerseys & Apparel"],
									["footwear", "Footwear"],
									["gear", "Balls & Gear"],
								] as const
							).map(([id, label]) => (
								<button
									key={id}
									type="button"
									className="g-tab"
									aria-pressed={tab === id}
									onClick={() => setTab(id)}
								>
									{label}
								</button>
							))}
						</div>
					</div>
					<input
						type="search"
						className="g-search"
						placeholder="Search jerseys, shoes, balls, shin guards..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						aria-label="Search products"
					/>
				</div>

				{props.catalog.unread && tab !== "footwear" ? (
					<p className="g-note" role="alert">
						The pieces didn't load. Refresh the page to try again.
					</p>
				) : nothingFound ? (
					<p className="g-note">No matching products found.</p>
				) : (
					<ul className="g-grid">
						{shownPieces.map((piece, at) => {
							const isGear = piece.tag === "gear";
							return (
								<li key={piece.id}>
									<Link
										className={piece.available ? "g-card" : "g-card sold"}
										to="/piece/$slug"
										params={{ slug: piece.slug }}
									>
										<span className={isGear ? "g-photo g-gear-photo" : "g-photo"}>
											<PhonePhoto src={piece.front ?? ""} loading={at < 4 ? "eager" : "lazy"} />
										</span>
										<span className="g-name">{piece.title}</span>
										<span className="g-line">
											<span>{piece.available ? priceText(piece.price) : "Sold"}</span>
											<span>{piece.size ? (isGear ? piece.size : `Size ${piece.size}`) : ""}</span>
										</span>
										{isGear && piece.photoCount >= 2 ? (
											<span className="g-views">{piece.photoCount} photos · Close-up view</span>
										) : piece.photoCount > 2 ? (
											<span className="g-views">{piece.photoCount} photos</span>
										) : null}
									</Link>
								</li>
							);
						})}

						{shownShoes.map((shoe) => (
							<li key={shoe.id}>
								<Link
									className="g-card"
									to="/footwear"
									search={{ shoe: shoe.id }}
								>
									<span
										className="g-photo g-shoe-photo"
										style={{ "--ledge-glow": shoe.shelfGlow } as React.CSSProperties}
									>
										<img
											src={shoe.image}
											alt={shoe.name}
											loading="lazy"
											referrerPolicy="no-referrer"
										/>
										<span className="g-shoe-ledge" aria-hidden="true" />
									</span>
									<span className="g-name">{shoe.name}</span>
									<span className="g-line">
										<span>${shoe.basePrice}</span>
										<span>{CATEGORY_LABEL[shoe.category] ?? shoe.category}</span>
									</span>
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>
		</>
	);
}
