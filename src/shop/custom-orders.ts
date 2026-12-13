import type { CartLine } from "../lib/cart-migrate";
import { ADMIN_EMAIL, auth } from "../lib/firebase";
import {
	createFirestoreOrder,
	fetchFirestoreOrders,
	updateFirestoreOrderStatus,
} from "./firestore-store";

export type FulfillmentMethod = "pickup" | "delivery";

export type MobilePaymentProvider =
	| "momo"
	| "mpesa"
	| "airtel_money"
	| "cash"
	| "apple_pay"
	| "google_pay"
	| "card";

export type CustomOrderStatus =
	| "pending"
	| "preparing"
	| "ready_for_pickup"
	| "out_for_delivery"
	| "completed";

export type DriverLocation = {
	lat: number;
	lng: number;
	accuracy?: number;
	mapsUrl: string;
	capturedAt: string;
};

export type CustomOrderRecord = {
	id: string;
	createdAt: string;
	status: CustomOrderStatus;
	customer: {
		name: string;
		email: string;
		phone: string;
	};
	fulfillment: FulfillmentMethod;
	deliveryAddress?: {
		street: string;
		city: string;
		landmark?: string;
		notes?: string;
	};
	driverLocation?: DriverLocation;
	payment: {
		method: MobilePaymentProvider;
		label: string;
		mobileNumber?: string;
		reference?: string;
		totalUnits: number;
		currency: string;
		promoCode?: string;
	};
	items: CartLine[];
};

const STORAGE_KEY = "victory_sports_orders";

export function googleMapsUrl(lat: number, lng: number): string {
	return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function createOrderId(): string {
	const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
	const ts = Date.now().toString().slice(-4);
	return `VS-${ts}${rand}`;
}

export function readLocalOrders(): CustomOrderRecord[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as CustomOrderRecord[]) : [];
	} catch {
		return [];
	}
}

export function saveLocalOrder(order: CustomOrderRecord): void {
	if (typeof window === "undefined") return;
	try {
		const existing = readLocalOrders().filter((entry) => entry.id !== order.id);
		existing.unshift(order);
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 100)));
		window.dispatchEvent(new Event("victory:admin-update"));
	} catch {
		// ignore quota errors
	}
}

export function updateLocalOrderStatus(id: string, status: CustomOrderStatus): void {
	if (typeof window === "undefined") return;
	try {
		const updated = readLocalOrders().map((entry) =>
			entry.id === id ? { ...entry, status } : entry,
		);
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
		window.dispatchEvent(new Event("victory:admin-update"));
	} catch {
		// ignore
	}
}

export async function submitCustomOrder(order: CustomOrderRecord): Promise<CustomOrderRecord> {
	saveLocalOrder(order);
	if (typeof window !== "undefined") {
		try {
			await createFirestoreOrder(order);
		} catch {
			// Firestore failure does not block WhatsApp order handoff
		}
	}
	try {
		const response = await fetch("/api/custom-orders", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "create", order }),
		});
		if (response.ok) {
			const data = (await response.json()) as { order?: CustomOrderRecord };
			if (data.order) return data.order;
		}
	} catch {
		// Local copy already persisted
	}
	return order;
}

export async function fetchAllCustomOrders(): Promise<CustomOrderRecord[]> {
	const local = readLocalOrders();
	const merged = new Map<string, CustomOrderRecord>();

	if (typeof window !== "undefined" && auth.currentUser?.email === ADMIN_EMAIL) {
		try {
			const fsOrders = await fetchFirestoreOrders();
			for (const item of fsOrders) merged.set(item.id, item);
		} catch {
			// fallback to API / local
		}
	}

	try {
		const response = await fetch("/api/custom-orders", { cache: "no-store" });
		if (response.ok) {
			const data = (await response.json()) as { orders?: CustomOrderRecord[] };
			if (Array.isArray(data.orders)) {
				for (const item of data.orders) {
					if (!merged.has(item.id)) merged.set(item.id, item);
				}
			}
		}
	} catch {
		// fallback to local
	}

	for (const item of local) {
		if (!merged.has(item.id)) merged.set(item.id, item);
	}

	return Array.from(merged.values()).sort(
		(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	);
}

export async function changeCustomOrderStatus(
	id: string,
	status: CustomOrderStatus,
): Promise<void> {
	updateLocalOrderStatus(id, status);
	if (typeof window !== "undefined" && auth.currentUser?.email === ADMIN_EMAIL) {
		try {
			await updateFirestoreOrderStatus(id, status);
		} catch {
			// offline or not in Firestore yet
		}
	}
	try {
		await fetch("/api/custom-orders", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "status", id, status }),
		});
	} catch {
		// local copy already updated
	}
}
