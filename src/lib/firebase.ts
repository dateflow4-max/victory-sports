import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth } from "firebase/auth";
import {
	doc,
	type Firestore,
	getDocFromServer,
	getFirestore,
	initializeFirestore,
} from "firebase/firestore";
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
	try {
		return initializeFirestore(
			app,
			{ experimentalForceLongPolling: true },
			firebaseConfig.firestoreDatabaseId,
		);
	} catch {
		return getFirestore(app, firebaseConfig.firestoreDatabaseId);
	}
}

export const db = createFirestore();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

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
	connectionTested = true;
	try {
		await getDocFromServer(doc(db, "test", "connection"));
	} catch (error) {
		if (error instanceof Error && error.message.includes("the client is offline")) {
			console.error("Please check your Firebase configuration.");
		}
	}
}
