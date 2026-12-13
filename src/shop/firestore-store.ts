import {
	collection,
	deleteDoc,
	doc,
	getDoc,
	getDocs,
	limit,
	orderBy,
	query,
	serverTimestamp,
	setDoc,
	Timestamp,
	updateDoc,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import type { GalleryPhoto } from "../custom/store-profile";
import type { CustomOrderRecord, CustomOrderStatus } from "./custom-orders";
import type { CustomPieceInput } from "./dev-catalog";

export type FirestorePieceDoc = {
	id: string;
	slug: string;
	title: string;
	category: string;
	era?: string;
	condition?: string;
	size?: string;
	pitToPit?: string;
	length?: string;
	waist?: string;
	inseam?: string;
	priceUgx: number;
	sold: boolean;
	description?: string;
	photos: string[];
	showOnRack?: boolean;
	sort?: number;
	createdAt?: unknown;
	updatedAt?: unknown;
};

function tsToIso(value: unknown): string {
	if (value instanceof Timestamp) return value.toDate().toISOString();
	if (typeof value === "string") return value;
	return new Date().toISOString();
}

export function docToCustomPiece(data: FirestorePieceDoc): CustomPieceInput {
	const photos = Array.isArray(data.photos) && data.photos.length > 0
		? data.photos
		: ["/catalog/racing-stripe-football-jersey-front.webp"];
	return {
		slug: data.slug,
		title: data.title,
		category: data.category || "jersey",
		showOnRack:
			typeof data.showOnRack === "boolean"
				? data.showOnRack
				: data.category !== "gear" && data.category !== "footwear",
		era: data.era ?? "Y2K",
		condition: data.condition ?? "9/10",
		size: data.size ?? "L",
		pitToPit: data.pitToPit ?? "",
		length: data.length ?? "",
		waist: data.waist,
		inseam: data.inseam,
		price: typeof data.priceUgx === "number" ? data.priceUgx : 100000,
		sold: Boolean(data.sold),
		description: data.description ?? data.title,
		photoUrl: photos[0] ?? "",
		photos,
	};
}

export async function fetchFirestorePieces(): Promise<CustomPieceInput[]> {
	if (typeof window === "undefined") return [];
	try {
		const q = query(collection(db, "pieces"), orderBy("sort", "asc"), limit(60));
		const snap = await getDocs(q);
		return snap.docs.map((d) => docToCustomPiece(d.data() as FirestorePieceDoc));
	} catch (error) {
		handleFirestoreError(error, OperationType.LIST, "pieces");
	}
}

export async function upsertFirestorePiece(
	piece: CustomPieceInput,
	sortIndex = 5,
): Promise<void> {
	const slug = piece.slug.trim();
	const path = `pieces/${slug}`;
	const ref = doc(db, "pieces", slug);
	const photos = (piece.photos && piece.photos.length > 0 ? piece.photos : [piece.photoUrl])
		.map((s) => s.trim())
		.filter(Boolean)
		.slice(0, 8);

	const payloadSize = JSON.stringify({ ...piece, photos }).length;
	if (payloadSize > 850_000) {
		throw new Error("Images are too large together for a single catalog item. Remove 1–2 photos or use smaller images.");
	}

	try {
		const existing = await getDoc(ref);
		const validCat = ["jersey", "shirt", "pants", "outerwear", "footwear", "gear"].includes(
			piece.category ?? "jersey",
		)
			? (piece.category ?? "jersey")
			: "jersey";

		const body: Record<string, unknown> = {
			id: slug,
			slug,
			title: piece.title.trim().slice(0, 140),
			category: validCat,
			showOnRack:
				typeof piece.showOnRack === "boolean"
					? piece.showOnRack
					: validCat !== "gear" && validCat !== "footwear",
			era: (piece.era || "Y2K").slice(0, 40),
			condition: (piece.condition || "9/10").slice(0, 40),
			size: (piece.size || "L").slice(0, 40),
			priceUgx: Math.max(0, Math.round(Number(piece.price) || 0)),
			sold: Boolean(piece.sold),
			description: (piece.description || piece.title).slice(0, 2000),
			photos,
			sort: sortIndex,
			updatedAt: serverTimestamp(),
			createdAt: existing.exists()
				? (existing.data().createdAt ?? serverTimestamp())
				: serverTimestamp(),
		};

		if (piece.pitToPit) body.pitToPit = piece.pitToPit.slice(0, 20);
		if (piece.length) body.length = piece.length.slice(0, 20);
		if (piece.waist) body.waist = piece.waist.slice(0, 20);
		if (piece.inseam) body.inseam = piece.inseam.slice(0, 20);

		await setDoc(ref, body);
	} catch (error) {
		handleFirestoreError(error, OperationType.WRITE, path);
	}
}

export async function toggleFirestorePieceSold(
	slug: string,
	sold: boolean,
): Promise<void> {
	const path = `pieces/${slug}`;
	try {
		await updateDoc(doc(db, "pieces", slug), {
			sold,
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.UPDATE, path);
	}
}

export async function toggleFirestorePieceRack(
	slug: string,
	showOnRack: boolean,
): Promise<void> {
	const path = `pieces/${slug}`;
	try {
		await updateDoc(doc(db, "pieces", slug), {
			showOnRack,
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.UPDATE, path);
	}
}

export async function deleteFirestorePiece(slug: string): Promise<void> {
	const path = `pieces/${slug}`;
	try {
		await deleteDoc(doc(db, "pieces", slug));
	} catch (error) {
		handleFirestoreError(error, OperationType.DELETE, path);
	}
}

export async function fetchFirestoreGallery(): Promise<GalleryPhoto[]> {
	if (typeof window === "undefined") return [];
	try {
		const q = query(collection(db, "gallery"), orderBy("createdAt", "desc"), limit(40));
		const snap = await getDocs(q);
		return snap.docs.map((d) => {
			const data = d.data() as {
				id: string;
				title: string;
				caption: string;
				src: string;
				area?: string;
			};
			return {
				id: data.id,
				title: data.title,
				caption: data.caption,
				src: data.src,
				area: data.area || "Showroom Upload",
			};
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.LIST, "gallery");
	}
}

export async function addFirestoreGalleryPhoto(photo: GalleryPhoto): Promise<void> {
	const path = `gallery/${photo.id}`;
	try {
		await setDoc(doc(db, "gallery", photo.id), {
			id: photo.id,
			title: photo.title.slice(0, 120),
			caption: photo.caption.slice(0, 240),
			area: photo.area || "Showroom Upload",
			src: photo.src.slice(0, 350000),
			createdAt: serverTimestamp(),
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.CREATE, path);
	}
}

export async function deleteFirestoreGalleryPhoto(id: string): Promise<void> {
	const path = `gallery/${id}`;
	try {
		await deleteDoc(doc(db, "gallery", id));
	} catch (error) {
		handleFirestoreError(error, OperationType.DELETE, path);
	}
}

export async function createFirestoreOrder(order: CustomOrderRecord): Promise<void> {
	const path = `orders/${order.id}`;
	try {
		const cleanItems = order.items.slice(0, 50).map((item) => ({
			planId: item.planId,
			title: item.title,
			quantity: item.quantity,
			size: item.size ?? "",
			detail: item.detail ?? "",
			priceUgx: item.shown ? Math.round(item.shown.units) : 0,
			image: item.image && item.image.length < 300 ? item.image : "",
		}));

		const payload: Record<string, unknown> = {
			id: order.id,
			status: "pending",
			customerName: order.customer.name.slice(0, 120),
			customerPhone: order.customer.phone.slice(0, 40),
			fulfillment: order.fulfillment,
			totalUgx: Math.max(0, Math.round(order.payment.totalUnits)),
			currency: "ugx",
			items: cleanItems,
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp(),
		};

		if (order.customer.email) payload.customerEmail = order.customer.email.slice(0, 160);
		if (order.deliveryAddress?.street) payload.deliveryStreet = order.deliveryAddress.street.slice(0, 240);
		if (order.deliveryAddress?.city) payload.deliveryCity = order.deliveryAddress.city.slice(0, 120);
		if (order.deliveryAddress?.landmark) payload.deliveryLandmark = order.deliveryAddress.landmark.slice(0, 160);
		if (order.deliveryAddress?.notes) payload.deliveryNotes = order.deliveryAddress.notes.slice(0, 500);
		if (order.driverLocation?.mapsUrl) payload.mapsUrl = order.driverLocation.mapsUrl.slice(0, 400);
		if (typeof order.driverLocation?.lat === "number") payload.lat = order.driverLocation.lat;
		if (typeof order.driverLocation?.lng === "number") payload.lng = order.driverLocation.lng;
		if (order.payment.promoCode) payload.promoCode = order.payment.promoCode.slice(0, 40);

		await setDoc(doc(db, "orders", order.id), payload);
	} catch (error) {
		handleFirestoreError(error, OperationType.CREATE, path);
	}
}

export async function fetchFirestoreOrders(): Promise<CustomOrderRecord[]> {
	if (typeof window === "undefined") return [];
	try {
		const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(100));
		const snap = await getDocs(q);
		return snap.docs.map((d) => {
			const raw = d.data() as Record<string, unknown>;
			const items = Array.isArray(raw.items)
				? (raw.items as Array<Record<string, unknown>>).map((it) => ({
						planId: String(it.planId ?? ""),
						title: String(it.title ?? "Item"),
						quantity: Number(it.quantity ?? 1),
						size: typeof it.size === "string" && it.size ? it.size : undefined,
						detail: typeof it.detail === "string" && it.detail ? it.detail : undefined,
						image: typeof it.image === "string" && it.image ? it.image : undefined,
						shown: {
							units: Number(it.priceUgx ?? 0),
							money: { currency: "ugx", decimals: 0, displayDecimals: 0 },
						},
					}))
				: [];
			return {
				id: String(raw.id ?? d.id),
				createdAt: tsToIso(raw.createdAt),
				status: (raw.status as CustomOrderStatus) ?? "pending",
				customer: {
					name: String(raw.customerName ?? ""),
					email: String(raw.customerEmail ?? ""),
					phone: String(raw.customerPhone ?? ""),
				},
				fulfillment: raw.fulfillment === "pickup" ? "pickup" : "delivery",
				...(raw.deliveryStreet
					? {
							deliveryAddress: {
								street: String(raw.deliveryStreet),
								city: String(raw.deliveryCity ?? ""),
								landmark: typeof raw.deliveryLandmark === "string" ? raw.deliveryLandmark : undefined,
								notes: typeof raw.deliveryNotes === "string" ? raw.deliveryNotes : undefined,
							},
						}
					: {}),
				...(raw.mapsUrl
					? {
							driverLocation: {
								lat: Number(raw.lat ?? 0),
								lng: Number(raw.lng ?? 0),
								mapsUrl: String(raw.mapsUrl),
								capturedAt: tsToIso(raw.createdAt),
							},
						}
					: {}),
				payment: {
					method: "cash",
					label: "WhatsApp Order",
					totalUnits: Number(raw.totalUgx ?? 0),
					currency: "ugx",
					promoCode: typeof raw.promoCode === "string" ? raw.promoCode : undefined,
				},
				items,
			};
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.LIST, "orders");
	}
}

export async function updateFirestoreOrderStatus(
	id: string,
	status: CustomOrderStatus,
): Promise<void> {
	const path = `orders/${id}`;
	try {
		await updateDoc(doc(db, "orders", id), {
			status,
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		handleFirestoreError(error, OperationType.UPDATE, path);
	}
}
