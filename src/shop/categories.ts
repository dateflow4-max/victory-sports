export type StoreCategory = {
	id: string;
	label: string;
	isDefault?: boolean;
};

export const DEFAULT_CATEGORIES: StoreCategory[] = [
	{ id: "all", label: "All", isDefault: true },
	{ id: "jersey", label: "Jerseys", isDefault: true },
	{ id: "team_kits", label: "Team Kits", isDefault: true },
	{ id: "retro", label: "Retro & Vintage", isDefault: true },
	{ id: "shirt", label: "Shirts & Tops", isDefault: true },
	{ id: "outerwear", label: "Jackets & Outerwear", isDefault: true },
	{ id: "pants", label: "Pants & Shorts", isDefault: true },
	{ id: "footwear", label: "Footwear", isDefault: true },
	{ id: "gear", label: "Balls & Gear", isDefault: true },
];

const CATEGORIES_KEY = "victory_store_categories";

export function loadStoreCategories(): StoreCategory[] {
	if (typeof window === "undefined") return DEFAULT_CATEGORIES;
	try {
		const raw = window.localStorage.getItem(CATEGORIES_KEY);
		if (!raw) return DEFAULT_CATEGORIES;
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed) && parsed.length > 0) {
			const map = new Map<string, StoreCategory>();
			for (const def of DEFAULT_CATEGORIES) map.set(def.id, def);
			for (const item of parsed) {
				if (item && typeof item.id === "string" && typeof item.label === "string") {
					map.set(item.id, { id: item.id, label: item.label, isDefault: item.isDefault ?? false });
				}
			}
			return Array.from(map.values());
		}
	} catch {
		// fallback
	}
	return DEFAULT_CATEGORIES;
}

export function saveStoreCategories(list: StoreCategory[]): void {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(CATEGORIES_KEY, JSON.stringify(list));
		window.dispatchEvent(new Event("victory:categories-update"));
		window.dispatchEvent(new Event("victory:admin-update"));
	} catch {
		// ignore
	}
}

export function addStoreCategory(id: string, label: string): StoreCategory[] {
	const current = loadStoreCategories();
	const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
	const cleanLabel = label.trim();
	if (!cleanId || !cleanLabel) return current;
	const filtered = current.filter((c) => c.id !== cleanId);
	const next = [...filtered, { id: cleanId, label: cleanLabel, isDefault: false }];
	saveStoreCategories(next);
	return next;
}

export function removeStoreCategory(id: string): StoreCategory[] {
	const current = loadStoreCategories();
	const next = current.filter((c) => c.id !== id);
	saveStoreCategories(next);
	return next;
}
