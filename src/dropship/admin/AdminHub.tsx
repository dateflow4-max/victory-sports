import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { STORE_CONFIG } from "../../custom/store.config";
import { ADMIN_EMAIL, auth, db, googleProvider } from "../../lib/firebase";
import { AddPieceTab } from "./AddPieceTab";
import { CategoriesTab } from "./CategoriesTab";
import { MoneyTab } from "./MoneyTab";
import { OrdersTab, useAttention } from "./OrdersTab";
import { SetupTab } from "./SetupTab";

const ALL_TABS = [
	{ id: "orders", label: "Orders" },
	{ id: "add", label: "Inventory & Add Piece" },
	{ id: "categories", label: "Categories" },
	{ id: "money", label: "Money" },
	{ id: "setup", label: "Supplier" },
] as const;
const TABS = ALL_TABS.filter((entry) => entry.id !== "setup" || STORE_CONFIG.cjOption);

type TabId = (typeof ALL_TABS)[number]["id"];

function isTab(value: string): value is TabId {
	return TABS.some((entry) => entry.id === value);
}

export function AdminHub() {
	const [tab, setTab] = useState<TabId>("orders");
	const [fbUser, setFbUser] = useState<User | null>(null);
	const [authReady, setAuthReady] = useState(false);
	const [authError, setAuthError] = useState<string | null>(null);
	const [signingIn, setSigningIn] = useState(false);

	// Direct password access ("ryan")
	const [passcode, setPasscode] = useState("");
	const [passUnlocked, setPassUnlocked] = useState(() => {
		if (typeof window === "undefined") return false;
		return window.localStorage.getItem("victory_admin_passcode") === "ryan";
	});

	const attention = useAttention();
	const waiting = attention.report?.rows.length ?? 0;
	const late = attention.report?.rows.filter((row) => row.late).length ?? 0;

	useEffect(() => {
		const wanted = window.location.hash.replace(/^#/, "");
		if (isTab(wanted)) setTab(wanted);
	}, []);

	useEffect(() => {
		const unsub = onAuthStateChanged(auth, async (user) => {
			setFbUser(user);
			setAuthReady(true);
			if (user && user.email === ADMIN_EMAIL && user.emailVerified) {
				try {
					const ref = doc(db, "admins", user.uid);
					const snap = await getDoc(ref);
					if (!snap.exists()) {
						await setDoc(ref, {
							email: user.email,
							createdAt: serverTimestamp(),
						});
					}
				} catch {
					// Admin check also matches email directly in security rules
				}
			}
		});
		return () => unsub();
	}, []);

	const handlePasscodeSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		const clean = passcode.trim().toLowerCase();
		if (clean === "ryan") {
			if (typeof window !== "undefined") {
				window.localStorage.setItem("victory_admin_passcode", "ryan");
			}
			setPassUnlocked(true);
			setAuthError(null);
		} else {
			setAuthError("Incorrect password. Enter 'ryan' in small letters.");
		}
	};

	const handleLock = async () => {
		if (typeof window !== "undefined") {
			window.localStorage.removeItem("victory_admin_passcode");
		}
		setPassUnlocked(false);
		setPasscode("");
		if (fbUser) {
			await signOut(auth);
		}
	};

	const handleGoogleSignIn = async () => {
		setAuthError(null);
		setSigningIn(true);
		try {
			const res = await signInWithPopup(auth, googleProvider);
			if (res.user.email !== ADMIN_EMAIL) {
				setAuthError(`Signed in as ${res.user.email}. Only the store owner (${ADMIN_EMAIL}) has admin access.`);
				await signOut(auth);
			}
		} catch (error) {
			setAuthError(error instanceof Error ? error.message : "Could not sign in with Google.");
		} finally {
			setSigningIn(false);
		}
	};

	const choose = (id: TabId) => {
		setTab(id);
		try {
			window.history.replaceState(window.history.state, "", `#${id}`);
		} catch {
			// The tab still changes.
		}
	};

	const isAuthorizedOwner =
		passUnlocked ||
		(Boolean(fbUser) && fbUser?.email === ADMIN_EMAIL && fbUser?.emailVerified === true);

	if (!authReady && !passUnlocked) {
		return (
			<div className="ad-card">
				<h2>Checking admin session...</h2>
				<p className="ad-hint">Connecting to Victory Sports Hub database.</p>
			</div>
		);
	}

	if (!isAuthorizedOwner) {
		return (
			<div className="ad-card" style={{ maxWidth: 480, margin: "32px auto", padding: "28px 24px" }}>
				<h2 style={{ fontSize: 22, marginBottom: 8 }}>Victory Sports Store Admin</h2>
				<p className="ad-hint" style={{ marginBottom: 20 }}>
					Enter your store password to manage orders, add or remove clothes, edit pricing, and update categories.
				</p>

				{authError ? (
					<p className="ad-status" data-tone="bad" role="alert" style={{ marginBottom: 16 }}>
						{authError}
					</p>
				) : null}

				<form onSubmit={handlePasscodeSubmit} style={{ display: "grid", gap: 12 }}>
					<div className="ad-field" style={{ margin: 0 }}>
						<label htmlFor="admin-passcode" style={{ fontWeight: 600, fontSize: 13 }}>
							Admin Password (lowercase: ryan)
						</label>
						<input
							id="admin-passcode"
							type="password"
							className="ad-input"
							required
							autoFocus
							placeholder="Enter password..."
							value={passcode}
							onChange={(e) => setPasscode(e.target.value)}
							style={{ fontSize: 16, height: 44, padding: "0 14px" }}
						/>
					</div>
					<button type="submit" className="ad-button" style={{ minHeight: 44, fontSize: 14 }}>
						Unlock Admin Panel →
					</button>
				</form>

				<div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
					<div style={{ flex: 1, height: 1, background: "var(--ad-line)" }} />
					<span style={{ fontSize: 12, color: "var(--ad-muted)", textTransform: "uppercase" }}>or</span>
					<div style={{ flex: 1, height: 1, background: "var(--ad-line)" }} />
				</div>

				<button
					type="button"
					className="ad-button"
					data-kind="quiet"
					disabled={signingIn}
					onClick={() => void handleGoogleSignIn()}
					style={{ width: "100%", minHeight: 42 }}
				>
					{signingIn ? "Opening Google..." : "Sign in with Google (dateflow2.0@gmail.com)"}
				</button>
			</div>
		);
	}

	return (
		<>
			<div
				className="ad-row ad-between"
				style={{
					marginBottom: 12,
					padding: "10px 14px",
					borderRadius: 10,
					background: "var(--ad-soft)",
					fontSize: 13,
				}}
			>
				<span>
					Signed in as <strong>{passUnlocked ? "Owner (Passcode: ryan)" : fbUser?.email}</strong> · Firebase Live Database Active
				</span>
				<button
					type="button"
					className="ad-link-button"
					onClick={() => void handleLock()}
				>
					Lock Admin
				</button>
			</div>

			<div className="ad-tabs" role="tablist" aria-label="Hub">
				{TABS.map((entry) => (
					<button
						key={entry.id}
						type="button"
						role="tab"
						id={`ad-tab-${entry.id}`}
						aria-selected={entry.id === tab}
						aria-controls={`ad-panel-${entry.id}`}
						className="ad-tab"
						onClick={() => choose(entry.id)}
					>
						{entry.label}
						{entry.id === "orders" && waiting > 0 ? (
							<span className="ad-count" data-tone={late > 0 ? "bad" : undefined}>
								{waiting}
								<span className="ad-visually-hidden"> waiting{late > 0 ? `, ${late} late` : ""}</span>
							</span>
						) : null}
					</button>
				))}
			</div>
			<div role="tabpanel" id={`ad-panel-${tab}`} aria-labelledby={`ad-tab-${tab}`} className="ad-panel">
				{tab === "setup" ? <SetupTab openOrders={() => choose("orders")} /> : null}
				{tab === "orders" ? <OrdersTab attention={attention} reload={attention.load} /> : null}
				{tab === "money" ? <MoneyTab /> : null}
				{tab === "add" ? <AddPieceTab /> : null}
				{tab === "categories" ? <CategoriesTab /> : null}
			</div>
		</>
	);
}
