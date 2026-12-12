import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SHOP } from "../../custom/shop.config";
import type { Catalog } from "../catalog.server";
import { devCatalogItems, readStoredCustomPieces } from "../dev-catalog";
import { pieceOf } from "../rack";
import { priceText } from "./Cards";
import { PhonePhoto } from "./PhonePhoto";

// Every piece as a grid (/collections/all, the header's Products link): its
// front photo on the soft panel, its name, price and size. Pieces for sale
// come first in rack order; sold ones last, greyed. Each card opens the
// piece's own page (/piece/<slug>) with its full multi-image extended view.

const GRID_STYLES = `
.g-root { max-width: 1296px; margin: 0 auto; padding: 24px 48px 72px; }
.g-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 24px; }
.g-title { font-size: clamp(28px, 3vw, 40px); font-weight: 500; letter-spacing: -.02em; line-height: 1.05; }
.g-search { height: 42px; width: min(320px, 100%); padding: 0 14px; border: 1px solid var(--line); border-radius: 999px; background: var(--soft); font-size: 14px; color: var(--ink); outline: none; }
.g-search:focus { border-color: var(--ink); background: var(--paper); }
.g-sub { font-size: 14px; color: var(--muted); }
.g-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 36px 16px; margin: 28px 0 0; padding: 0; list-style: none; }
.g-card { display: flex; flex-direction: column; gap: 4px; }
.g-photo { position: relative; display: block; aspect-ratio: 3 / 4; margin-bottom: 8px; border-radius: 4px; background: var(--soft); overflow: hidden; transition: background .25s; }
.g-card:hover .g-photo { background: var(--chip); }
.g-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; padding: 7% 9%; }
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

export function AllPieces(props: { catalog: Catalog }) {
	const [extraItems, setExtraItems] = useState<Catalog["items"]>([]);
	const [searchQuery, setSearchQuery] = useState("");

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
	
	const filtered = pieces.filter((piece) => {
		if (!searchQuery.trim()) return true;
		const q = searchQuery.toLowerCase();
		return (
			piece.title.toLowerCase().includes(q) ||
			(piece.size && piece.size.toLowerCase().includes(q)) ||
			(piece.details && piece.details.toLowerCase().includes(q)) ||
			(piece.era && piece.era.toLowerCase().includes(q))
		);
	});

	const shown = [
		...filtered.filter((piece) => piece.available),
		...filtered.filter((piece) => !piece.available),
	];

	return (
		<>
			<style>{GRID_STYLES}</style>
			<div className="g-root">
				<div className="g-head">
					<div>
						<h1 className="g-title">{SHOP.products.title}</h1>
					</div>
					<input
						type="search"
						className="g-search"
						placeholder="Search jerseys, size, club..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						aria-label="Search products"
					/>
				</div>
				{props.catalog.unread ? (
					<p className="g-note" role="alert">
						The pieces didn't load. Refresh the page to try again.
					</p>
				) : shown.length === 0 ? (
					<p className="g-note">No matching pieces found. Try a different search term.</p>
				) : (
					<ul className="g-grid">
						{shown.map((piece, at) => (
							<li key={piece.id}>
								<Link
									className={piece.available ? "g-card" : "g-card sold"}
									to="/piece/$slug"
									params={{ slug: piece.slug }}
								>
									<span className="g-photo">
										<PhonePhoto src={piece.front ?? ""} loading={at < 4 ? "eager" : "lazy"} />
									</span>
									<span className="g-name">{piece.title}</span>
									<span className="g-line">
										<span>{piece.available ? priceText(piece.price) : "Sold"}</span>
										<span>{piece.size ? `Size ${piece.size}` : ""}</span>
									</span>
									{piece.photoCount > 2 ? (
										<span className="g-views">{piece.photoCount} photos · Extended view</span>
									) : null}
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>
		</>
	);
}
