import { useEffect, useState } from "react";
import {
	createSupabasePromoCode,
	deleteSupabasePromoCode,
	fetchSupabasePromoCodes,
	updateSupabasePromoCode,
	type SupabasePromoCode,
} from "../../shop/supabase-store";

// ─── Types ─────────────────────────────────────────────────────────────────

type ModalMode = "add" | "edit" | null;

const EMPTY_FORM = {
	code: "",
	type: "percentage" as "percentage" | "fixed",
	value: "",
	minOrderUgx: "",
	maxUsesTotal: "",
	maxUsesPerUser: "1",
	expiresAt: "",
	active: true,
	description: "",
};

function emptyForm() {
	return { ...EMPTY_FORM };
}

function promoToForm(p: SupabasePromoCode) {
	return {
		code: p.code,
		type: p.type,
		value: String(p.value),
		minOrderUgx: p.min_order_ugx ? String(p.min_order_ugx) : "",
		maxUsesTotal: p.max_uses_total ? String(p.max_uses_total) : "",
		maxUsesPerUser: p.max_uses_per_user ? String(p.max_uses_per_user) : "1",
		expiresAt: p.expires_at ? p.expires_at.slice(0, 10) : "",
		active: p.active,
		description: p.description ?? "",
	};
}

type FormState = ReturnType<typeof emptyForm>;

function formErrors(f: FormState): string[] {
	const errs: string[] = [];
	const code = f.code.trim().toUpperCase();
	if (!code) errs.push("Code is required.");
	if (!/^[A-Z0-9_-]{2,32}$/.test(code)) errs.push("Code must be 2–32 characters: letters, numbers, _ or -.");
	const val = Number(f.value);
	if (!f.value || isNaN(val) || val <= 0) errs.push("Discount value must be a positive number.");
	if (f.type === "percentage" && val > 100) errs.push("Percentage discount cannot exceed 100.");
	if (f.maxUsesTotal && (isNaN(Number(f.maxUsesTotal)) || Number(f.maxUsesTotal) < 1))
		errs.push("Total uses limit must be at least 1.");
	if (f.maxUsesPerUser && (isNaN(Number(f.maxUsesPerUser)) || Number(f.maxUsesPerUser) < 1))
		errs.push("Per-user limit must be at least 1.");
	if (f.expiresAt && isNaN(Date.parse(f.expiresAt))) errs.push("Expiry date is invalid.");
	return errs;
}

function statusLabel(p: SupabasePromoCode): { label: string; tone: string } {
	if (!p.active) return { label: "Disabled", tone: "bad" };
	if (p.expires_at && new Date(p.expires_at) < new Date()) return { label: "Expired", tone: "bad" };
	if (p.max_uses_total && p.uses_count >= p.max_uses_total) return { label: "Limit Reached", tone: "caution" };
	return { label: "Active", tone: "good" };
}

function formatDiscount(p: SupabasePromoCode): string {
	if (p.type === "percentage") return `${p.value}% off`;
	return `UGX ${p.value.toLocaleString("en-US")} off`;
}

// ─── Modal Form ─────────────────────────────────────────────────────────────

function PromoModal(props: {
	mode: "add" | "edit";
	initial: FormState;
	onClose: () => void;
	onSave: (f: FormState) => Promise<void>;
}) {
	const [form, setForm] = useState<FormState>(props.initial);
	const [saving, setSaving] = useState(false);
	const [errors, setErrors] = useState<string[]>([]);

	const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
		const val = e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value;
		setForm((f) => ({ ...f, [k]: val }));
		setErrors([]);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const errs = formErrors(form);
		if (errs.length > 0) { setErrors(errs); return; }
		setSaving(true);
		try {
			await props.onSave(form);
			props.onClose();
		} catch (err) {
			setErrors([err instanceof Error ? err.message : "Could not save promo code."]);
		} finally {
			setSaving(false);
		}
	};

	return (
		<div
			style={{
				position: "fixed", inset: 0, zIndex: 200,
				background: "rgba(15,23,42,0.55)", backdropFilter: "blur(4px)",
				display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
			}}
			role="dialog"
			aria-modal="true"
			aria-label={props.mode === "add" ? "Create promo code" : "Edit promo code"}
			onClick={props.onClose}
		>
			<div
				onClick={(e) => e.stopPropagation()}
				style={{
					background: "#fff", borderRadius: 20, padding: 28, width: "min(540px, 100%)",
					maxHeight: "90vh", overflowY: "auto",
					boxShadow: "0 24px 64px rgba(15,23,42,0.22)",
					animation: "adModalIn .22s cubic-bezier(.16,1,.3,1)",
				}}
			>
				<div className="ad-row ad-between" style={{ marginBottom: 20 }}>
					<h2 style={{ margin: 0, fontSize: 20 }}>
						{props.mode === "add" ? "Create Promo Code" : "Edit Promo Code"}
					</h2>
					<button type="button" className="ad-link-button" onClick={props.onClose} aria-label="Close">✕</button>
				</div>

				{errors.length > 0 && (
					<div className="ad-status" data-tone="bad" role="alert" style={{ marginBottom: 16 }}>
						{errors.map((e, i) => <div key={i}>{e}</div>)}
					</div>
				)}

				<form onSubmit={(e) => void handleSubmit(e)} style={{ display: "grid", gap: 16 }}>
					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 2, margin: 0 }}>
							<label htmlFor="pc-code">Promo Code *</label>
							<input
								id="pc-code"
								className="ad-input"
								required
								placeholder="e.g. SAVE20, WELCOME10"
								value={form.code}
								onChange={set("code")}
								style={{ textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.08em" }}
								disabled={props.mode === "edit"}
							/>
							{props.mode === "edit" && (
								<span className="ad-hint" style={{ display: "block", marginTop: 4 }}>Code cannot be changed after creation.</span>
							)}
						</div>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="pc-type">Discount Type</label>
							<select id="pc-type" className="ad-select" value={form.type} onChange={set("type")}>
								<option value="percentage">Percentage (%)</option>
								<option value="fixed">Fixed Amount (UGX)</option>
							</select>
						</div>
					</div>

					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="pc-value">
								{form.type === "percentage" ? "Discount %" : "Discount Amount (UGX)"} *
							</label>
							<input
								id="pc-value"
								className="ad-input"
								type="number"
								required
								min="1"
								max={form.type === "percentage" ? 100 : undefined}
								placeholder={form.type === "percentage" ? "e.g. 15" : "e.g. 10000"}
								value={form.value}
								onChange={set("value")}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="pc-min-order">Min. Order (UGX)</label>
							<input
								id="pc-min-order"
								className="ad-input"
								type="number"
								placeholder="No minimum"
								value={form.minOrderUgx}
								onChange={set("minOrderUgx")}
							/>
						</div>
					</div>

					<div style={{ padding: "14px 16px", background: "var(--ad-soft)", borderRadius: 12 }}>
						<div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--ad-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Usage Limits</div>
						<div className="ad-row" style={{ gap: 12 }}>
							<div className="ad-field" style={{ flex: 1, margin: 0 }}>
								<label htmlFor="pc-max-total">Total Uses (blank = unlimited)</label>
								<input
									id="pc-max-total"
									className="ad-input"
									type="number"
									min="1"
									placeholder="Unlimited"
									value={form.maxUsesTotal}
									onChange={set("maxUsesTotal")}
								/>
							</div>
							<div className="ad-field" style={{ flex: 1, margin: 0 }}>
								<label htmlFor="pc-max-user">Uses Per Customer</label>
								<input
									id="pc-max-user"
									className="ad-input"
									type="number"
									min="1"
									placeholder="1"
									value={form.maxUsesPerUser}
									onChange={set("maxUsesPerUser")}
								/>
							</div>
						</div>
					</div>

					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="pc-expires">Expiry Date (optional)</label>
							<input
								id="pc-expires"
								className="ad-input"
								type="date"
								value={form.expiresAt}
								onChange={set("expiresAt")}
								min={new Date().toISOString().slice(0, 10)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1, margin: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
							<label className="ad-check" style={{ cursor: "pointer", marginBottom: 0 }}>
								<input
									type="checkbox"
									checked={form.active}
									onChange={set("active")}
								/>
								<span>Active (customers can use it)</span>
							</label>
						</div>
					</div>

					<div className="ad-field" style={{ margin: 0 }}>
						<label htmlFor="pc-desc">Internal Note (optional)</label>
						<input
							id="pc-desc"
							className="ad-input"
							placeholder="e.g. VIP only, October sale, friends & family"
							value={form.description}
							onChange={set("description")}
						/>
					</div>

					<div className="ad-row" style={{ gap: 10, marginTop: 4 }}>
						<button type="submit" className="ad-button" disabled={saving} style={{ flex: 1 }}>
							{saving ? "Saving..." : props.mode === "add" ? "Create Code" : "Save Changes"}
						</button>
						<button type="button" className="ad-button" data-kind="quiet" onClick={props.onClose}>
							Cancel
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

// ─── Main Tab ───────────────────────────────────────────────────────────────

export function PromoCodesTab() {
	const [codes, setCodes] = useState<SupabasePromoCode[]>([]);
	const [loading, setLoading] = useState(true);
	const [msg, setMsg] = useState<string | null>(null);
	const [err, setErr] = useState<string | null>(null);
	const [modalMode, setModalMode] = useState<ModalMode>(null);
	const [editing, setEditing] = useState<SupabasePromoCode | null>(null);
	const [deleting, setDeleting] = useState<string | null>(null);

	const load = async () => {
		setLoading(true);
		setErr(null);
		try {
			const list = await fetchSupabasePromoCodes();
			setCodes(list);
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Could not load promo codes.");
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { void load(); }, []);

	const openAdd = () => { setEditing(null); setModalMode("add"); };
	const openEdit = (p: SupabasePromoCode) => { setEditing(p); setModalMode("edit"); };
	const closeModal = () => { setModalMode(null); setEditing(null); };

	const handleSave = async (form: FormState) => {
		const payload: SupabasePromoCode = {
			code: form.code.trim().toUpperCase(),
			type: form.type,
			value: Number(form.value),
			min_order_ugx: form.minOrderUgx ? Number(form.minOrderUgx) : null,
			max_uses_total: form.maxUsesTotal ? Number(form.maxUsesTotal) : null,
			max_uses_per_user: form.maxUsesPerUser ? Number(form.maxUsesPerUser) : 1,
			expires_at: form.expiresAt ? form.expiresAt : null,
			active: form.active,
			uses_count: editing?.uses_count ?? 0,
			description: form.description.trim() || null,
			created_at: editing?.created_at,
		};

		if (modalMode === "edit" && editing) {
			await updateSupabasePromoCode(payload);
			setMsg(`Code "${payload.code}" updated.`);
		} else {
			await createSupabasePromoCode(payload);
			setMsg(`Code "${payload.code}" created.`);
		}
		setTimeout(() => setMsg(null), 3500);
		await load();
	};

	const handleDelete = async (code: string) => {
		const ok = window.confirm(
			`Delete promo code "${code}"? This cannot be undone. Any customer who has not used it yet will lose access.`,
		);
		if (!ok) return;
		setDeleting(code);
		setErr(null);
		try {
			await deleteSupabasePromoCode(code);
			setMsg(`Code "${code}" deleted.`);
			setTimeout(() => setMsg(null), 3500);
			await load();
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Could not delete promo code.");
		} finally {
			setDeleting(null);
		}
	};

	const handleToggleActive = async (p: SupabasePromoCode) => {
		try {
			await updateSupabasePromoCode({ ...p, active: !p.active });
			setMsg(`"${p.code}" ${!p.active ? "enabled" : "disabled"}.`);
			setTimeout(() => setMsg(null), 2500);
			await load();
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Could not update code.");
		}
	};

	return (
		<>
			<style>{`
				@keyframes adModalIn {
					from { opacity: 0; transform: scale(0.95) translateY(8px); }
					to   { opacity: 1; transform: scale(1) translateY(0); }
				}
			`}</style>

			{modalMode ? (
				<PromoModal
					mode={modalMode}
					initial={editing ? promoToForm(editing) : emptyForm()}
					onClose={closeModal}
					onSave={handleSave}
				/>
			) : null}

			<div className="ad-card">
				<div className="ad-row ad-between" style={{ marginBottom: 8 }}>
					<div>
						<h2 style={{ margin: 0 }}>Promo Codes ({codes.length})</h2>
						<p className="ad-hint" style={{ margin: "4px 0 0" }}>
							Create discount codes with per-user and total usage limits, expiry dates, and minimum order
							requirements. Codes are validated at checkout in real time.
						</p>
					</div>
					<button type="button" className="ad-button" onClick={openAdd}>
						+ New Code
					</button>
				</div>

				{err && (
					<div className="ad-status" data-tone="bad" role="alert" style={{ marginBottom: 12 }}>
						{err}
					</div>
				)}
				{msg && (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 12 }}>
						{msg}
					</div>
				)}

				{loading ? (
					<div className="ad-empty">Loading promo codes…</div>
				) : codes.length === 0 ? (
					<div className="ad-empty">
						No promo codes yet.{" "}
						<button type="button" className="ad-link-button" onClick={openAdd}>
							Create your first code →
						</button>
					</div>
				) : (
					<ul className="ad-orders" style={{ marginTop: 12 }}>
						{codes.map((p) => {
							const { label, tone } = statusLabel(p);
							const busy = deleting === p.code;
							return (
								<li key={p.code} className="ad-order" style={{ flexDirection: "column", gap: 10 }}>
									<div className="ad-row ad-between" style={{ width: "100%", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
										<div>
											<p className="ad-order-title">
												<strong
													className="ad-mono"
													style={{ fontSize: 17, letterSpacing: "0.08em" }}
												>
													{p.code}
												</strong>
												<span
													style={{
														marginLeft: 10,
														padding: "2px 10px",
														borderRadius: 999,
														fontSize: 12,
														fontWeight: 700,
														background: tone === "good" ? "#dcfce7" : tone === "caution" ? "#fef3c7" : "#fee2e2",
														color: tone === "good" ? "#166534" : tone === "caution" ? "#92400e" : "#991b1b",
													}}
												>
													{label}
												</span>
											</p>
											<p className="ad-small" style={{ marginTop: 3 }}>
												{formatDiscount(p)}
												{p.min_order_ugx ? ` · Min. order UGX ${p.min_order_ugx.toLocaleString("en-US")}` : ""}
											</p>
											<p className="ad-small" style={{ marginTop: 2 }}>
												Used {p.uses_count} time{p.uses_count !== 1 ? "s" : ""}
												{p.max_uses_total ? ` / ${p.max_uses_total} total limit` : " (no limit)"}
												{" · "}
												{p.max_uses_per_user === 1
													? "1 use per customer"
													: `${p.max_uses_per_user ?? "∞"} uses per customer`}
												{p.expires_at
													? ` · Expires ${new Date(p.expires_at).toLocaleDateString()}`
													: " · No expiry"}
											</p>
											{p.description && (
												<p className="ad-small" style={{ marginTop: 2, fontStyle: "italic", color: "var(--ad-muted)" }}>
													{p.description}
												</p>
											)}
										</div>
										<div className="ad-row" style={{ gap: 8, flexShrink: 0 }}>
											<button
												type="button"
												className="ad-button ad-button-sm"
												data-kind="quiet"
												onClick={() => void handleToggleActive(p)}
												disabled={busy}
											>
												{p.active ? "Disable" : "Enable"}
											</button>
											<button
												type="button"
												className="ad-button ad-button-sm"
												data-kind="quiet"
												onClick={() => openEdit(p)}
												disabled={busy}
											>
												Edit
											</button>
											<button
												type="button"
												className="ad-button ad-button-sm"
												data-kind="danger"
												disabled={busy}
												onClick={() => void handleDelete(p.code)}
											>
												{busy ? "Deleting…" : "Delete"}
											</button>
										</div>
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</div>

			<div className="ad-card">
				<h2>How promo codes work</h2>
				<ul className="ad-list" style={{ lineHeight: 1.7, fontSize: 14, marginTop: 10 }}>
					<li><strong>Percentage</strong> (e.g. 20%) — reduces the total by that fraction.</li>
					<li><strong>Fixed</strong> (e.g. UGX 10,000) — subtracts a flat amount from the total.</li>
					<li><strong>Total uses</strong> — the code stops working after this many total redemptions across all customers. Leave blank for unlimited.</li>
					<li><strong>Per-customer limit</strong> — how many times one customer's phone/email can redeem it. Set to 1 for one-time-per-person codes.</li>
					<li><strong>Min. order</strong> — the code only applies if the basket total is at or above this amount.</li>
					<li><strong>Expiry</strong> — the code becomes invalid after midnight on the expiry date.</li>
					<li>Codes are validated at checkout before the customer pays. Invalid or exhausted codes show an error and the full price is charged.</li>
				</ul>
			</div>
		</>
	);
}
