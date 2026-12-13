import { useState } from "react";
import {
	addStoreCategory,
	loadStoreCategories,
	removeStoreCategory,
	type StoreCategory,
} from "../../shop/categories";

export function CategoriesTab() {
	const [categories, setCategories] = useState<StoreCategory[]>(() => loadStoreCategories());
	const [newId, setNewId] = useState("");
	const [newLabel, setNewLabel] = useState("");
	const [msg, setMsg] = useState<string | null>(null);

	const handleAdd = (e: React.FormEvent) => {
		e.preventDefault();
		if (!newLabel.trim()) return;
		const id = newId.trim() || newLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
		const updated = addStoreCategory(id, newLabel.trim());
		setCategories(updated);
		setNewId("");
		setNewLabel("");
		setMsg(`Category "${newLabel.trim()}" added to storefront filters!`);
		setTimeout(() => setMsg(null), 3000);
	};

	const handleRemove = (id: string, label: string) => {
		const ok = window.confirm(`Remove category "${label}"?`);
		if (!ok) return;
		const updated = removeStoreCategory(id);
		setCategories(updated);
		setMsg(`Category "${label}" removed.`);
		setTimeout(() => setMsg(null), 3000);
	};

	return (
		<div className="ad-card">
			<div className="ad-row ad-between" style={{ marginBottom: 8 }}>
				<h2>Storefront Categories ({categories.length})</h2>
			</div>
			<p className="ad-hint">
				Manage the category tabs that appear on the All Products page (/collections/all) and in the
				Add Piece dropdown.
			</p>

			{msg ? (
				<div className="ad-status" data-tone="good" style={{ marginBottom: 12 }}>
					{msg}
				</div>
			) : null}

			<form onSubmit={handleAdd} style={{ display: "grid", gap: 12, margin: "16px 0 24px" }}>
				<h3>Add New Category</h3>
				<div className="ad-row" style={{ gap: 12 }}>
					<div className="ad-field" style={{ flex: 2, margin: 0 }}>
						<label htmlFor="cat-label">Display Name</label>
						<input
							id="cat-label"
							className="ad-input"
							required
							placeholder="e.g. Tracksuits, Fan Jerseys, 90s Vintage"
							value={newLabel}
							onChange={(e) => {
								setNewLabel(e.target.value);
								if (!newId) {
									setNewId(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_"));
								}
							}}
						/>
					</div>
					<div className="ad-field" style={{ flex: 1, margin: 0 }}>
						<label htmlFor="cat-id">Category Key (Slug)</label>
						<input
							id="cat-id"
							className="ad-input"
							placeholder="e.g. tracksuits"
							value={newId}
							onChange={(e) => setNewId(e.target.value)}
						/>
					</div>
					<button type="submit" className="ad-button" style={{ alignSelf: "flex-end", minHeight: 40 }}>
						+ Add Category
					</button>
				</div>
			</form>

			<ul className="ad-orders" style={{ marginTop: 12 }}>
				{categories.map((cat) => (
					<li key={cat.id} className="ad-order" style={{ alignItems: "center" }}>
						<div>
							<p className="ad-order-title">
								<strong>{cat.label}</strong>
								{cat.isDefault ? (
									<span className="ad-small" style={{ marginLeft: 8, color: "var(--ad-muted)" }}>
										(Default)
									</span>
								) : null}
							</p>
							<p className="ad-small ad-mono">Key: {cat.id}</p>
						</div>
						<div className="ad-order-actions">
							{!cat.isDefault ? (
								<button
									type="button"
									className="ad-link-button"
									onClick={() => handleRemove(cat.id, cat.label)}
								>
									Delete
								</button>
							) : null}
						</div>
					</li>
				))}
			</ul>
		</div>
	);
}
