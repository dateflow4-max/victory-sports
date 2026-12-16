import { getApp, getApps, initializeApp } from "firebase/app";
import { type Analytics, getAnalytics, isSupported, logEvent } from "firebase/analytics";
import { GoogleAuthProvider, getAuth } from "firebase/auth";
import {
	doc,
	type Firestore,
	getDocFromServer,
	getFirestore,
} from "firebase/firestore";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import firebaseConfig from "../../firebase-applet-config.json";

export const ADMIN_EMAIL = "dateflow2.0@gmail.com";

export const OperationType = {
	CREATE: "create",
	UPDATE: "update",
	DELETE: "delete",
	LIST: "list",
	GET: "get",
	WRITE: "write",
} as const;

export type OperationType = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
	error: string;
	operationType: OperationType;
	path: string | null;
	authInfo: {
		userId: string | undefined;
		email: string | null | undefined;
		emailVerified: boolean | undefined;
		isAnonymous: boolean | undefined;
		tenantId: string | null | undefined;
		providerInfo: Array<{
			providerId: string;
			displayName: string | null;
			email: string | null;
			photoUrl: string | null;
		}>;
	};
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestore(): Firestore {
	return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = createFirestore();
export const storage = getStorage(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

let analyticsPromise: Promise<Analytics | null> | null = null;

export function getFirebaseAnalytics(): Promise<Analytics | null> {
	if (typeof window === "undefined" || !firebaseConfig.measurementId) {
		return Promise.resolve(null);
	}
	if (!analyticsPromise) {
		analyticsPromise = isSupported()
			.then((ok) => (ok ? getAnalytics(app) : null))
			.catch(() => null);
	}
	return analyticsPromise;
}

export function trackFirebaseEvent(
	eventName: string,
	params?: Record<string, string | number>,
): void {
	if (typeof window === "undefined" || !firebaseConfig.measurementId) return;
	void getFirebaseAnalytics().then((analytics) => {
		if (analytics) {
			try {
				logEvent(analytics, eventName, params);
			} catch {
				// non-fatal
			}
		}
	});
}

export function isVideoUrl(src: string): boolean {
	const clean = src.trim().toLowerCase().split("?")[0] ?? "";
	return (
		clean.startsWith("data:video/") ||
		clean.endsWith(".mp4") ||
		clean.endsWith(".webm") ||
		clean.endsWith(".mov") ||
		clean.endsWith(".m4v")
	);
}

// ─── Supabase Storage upload (replaces Firebase Storage) ───────────────────
// Images go to the "pieces" or "gallery" bucket in your Supabase project.
// Both buckets must be set to Public in the Supabase dashboard.
export async function uploadMediaToFirebase(
	file: File,
	folder: "pieces" | "gallery" = "pieces",
): Promise<string> {
	// Import supabase lazily so this file stays usable even without Supabase configured
	const { supabase, isSupabaseConfigured } = await import("./supabase");
	if (!isSupabaseConfigured) {
		throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
	}

	const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
	const base = file.name
		.replace(/\.[^.]+$/, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.slice(0, 40) || "media";
	const path = `${Date.now()}-${base}.${ext || "bin"}`;

	const { data, error } = await supabase.storage
		.from(folder)
		.upload(path, file, {
			contentType: file.type || "application/octet-stream",
			cacheControl: "31536000",
			upsert: false,
		});

	if (error) throw new Error(`Upload failed: ${error.message}`);

	const { data: urlData } = supabase.storage.from(folder).getPublicUrl(data.path);
	return urlData.publicUrl;
}

export function handleFirestoreError(
	error: unknown,
	operationType: OperationType,
	path: string | null,
): never {
	const currentUser = auth.currentUser;
	const errInfo: FirestoreErrorInfo = {
		error: error instanceof Error ? error.message : String(error),
		authInfo: {
			userId: currentUser?.uid,
			email: currentUser?.email,
			emailVerified: currentUser?.emailVerified,
			isAnonymous: currentUser?.isAnonymous,
			tenantId: currentUser?.tenantId,
			providerInfo:
				currentUser?.providerData.map((provider) => ({
					providerId: provider.providerId,
					displayName: provider.displayName,
					email: provider.email,
					photoUrl: provider.photoURL,
				})) || [],
		},
		operationType,
		path,
	};
	console.error("Firestore Error:", JSON.stringify(errInfo));
	throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
	if (connectionTested || typeof window === "undefined") return;
	if (typeof navigator !== "undefined" && navigator.onLine === false) return;
	connectionTested = true;
	try {
		await getDocFromServer(doc(db, "test", "connection"));
	} catch (error) {
		if (error instanceof Error && error.message.includes("the client is offline")) {
			console.warn("Firestore connection unreachable in current browser session; using cached catalog fallback.");
		}
	}
}
