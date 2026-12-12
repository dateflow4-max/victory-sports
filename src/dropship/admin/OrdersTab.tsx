import type { PaymentsTableElementHandle } from "@whop/elements-react";
import { Dashboard, PaymentDetailElement, PaymentsTableElement } from "@whop/elements-react";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { STORE_CONFIG } from "../../custom/store.config";
import {
	changeCustomOrderStatus,
	createOrderId,
	type CustomOrderRecord,
	type CustomOrderStatus,
	fetchAllCustomOrders,
	googleMapsUrl,
	submitCustomOrder,
} from "../../shop/custom-orders";
import { HOLD_FIX, HOLD_TITLE } from "../holds";
import { storeSendsOrders } from "../order-sender";
import { type SendWaitingResult, sendWaitingOrders } from "../suppliers/cj/send-waiting";
import { adminAnswer } from "./AdminFrame";
import { ElementTokenNote, HubElements } from "./HubElements";
import { ago, hubCall, shortDate, useElementToken } from "./hub-client";
import {
	type AttentionGroup,
	type AttentionReport,
	type AttentionRow,
	type BrowserBatch,
	CJ_CHECK_TEXT,
	type CjCancelCode,
	cjCancelText,
	deletableAtCj,
	GROUP_ORDER,
	GROUP_TEXT,
	GROUP_TITLE,
	hoursText,
	MYCJ,
	PAY_IN_MYCJ,
	PAY_IN_MYCJ_WHOP_FULFILLMENT,
	payOnCj,
	postageLine,
	postageNote,
	type RetryAnswer,
	retryable,
	retryText,
	SPEED_GOAL_HOURS,
	waitingForBrowser,
} from "./hub-shared";

// The Orders tab: Victory Sports Mobile/Custom/GPS Delivery Orders + Whop
// Needs attention & Whop Payments Table.

type Tone = "good" | "bad" | "neutral";
type Note = { tone: Tone; text: string };
type Busy = null | "retry_all" | "tracking" | "browser" | { retry: string } | { delete: string };

const ORDERS = "/api/admin/orders";
const RETRY_GAP_MS = 1_200;
const BROWSER_CHUNK = 25;
const TRACKING_CHUNK = 50;

const ORDER_STATUS_LABELS: Record<CustomOrderStatus, string> = {
	pending: "Pending confirmation",
	preparing: "Preparing / Printing",
	ready_for_pickup: "Ready for store pickup",
	out_for_delivery: "Out for delivery",
	completed: "Completed",
};

function statusTone(status: CustomOrderStatus): "good" | "caution" | undefined {
	if (status === "completed") return "good";
	if (status === "pending" || status === "preparing") return "caution";
	return undefined;
}

function formatMoney(units: number): string {
	return `$${(units / 100).toFixed(2)}`;
}

function buildProductionSpec(order: CustomOrderRecord): string {
	const lines = [
		`ORDER ${order.id} — ${formatMoney(order.payment.totalUnits)} (${ORDER_STATUS_LABELS[order.status]})`,
		`Customer: ${order.customer.name} · ${order.customer.phone} · ${order.customer.email}`,
		`Payment: ${order.payment.label}${order.payment.mobileNumber ? ` (${order.payment.mobileNumber})` : ""}${order.payment.promoCode ? ` · Promo ${order.payment.promoCode}` : ""}`,
		`Fulfillment: ${order.fulfillment === "pickup" ? "Store Pickup" : "Driver GPS Delivery"}`,
	];
	if (order.deliveryAddress) {
		lines.push(
			`Address: ${order.deliveryAddress.street}${order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ""}${order.deliveryAddress.landmark ? ` (${order.deliveryAddress.landmark})` : ""}`,
		);
	}
	if (order.driverLocation) {
		lines.push(`Driver Google Maps Pin: ${order.driverLocation.mapsUrl}`);
	}
	lines.push("Items:");
	for (const item of order.items) {
		const spec = item.customSpec;
		lines.push(`- ${item.title} x${item.quantity}${item.size ? ` (Size ${item.size})` : ""}`);
		if (spec) {
			if (spec.modeLabel) lines.push(`  Mode: ${spec.modeLabel}`);
			if (spec.teamName) lines.push(`  Team: ${spec.teamName}`);
			if (spec.playerName || spec.playerNumber) {
				lines.push(`  Back print: ${spec.playerName ?? ""} #${spec.playerNumber ?? ""}`);
			}
			if (spec.sponsorText) lines.push(`  Sponsor: ${spec.sponsorText}`);
			if (spec.primaryColor) {
				lines.push(
					`  Colors: Primary ${spec.primaryColor}${spec.secondaryColor ? `, Secondary ${spec.secondaryColor}` : ""}${spec.collarColor ? `, Collar ${spec.collarColor}` : ""}`,
				);
			}
			if (spec.roster && spec.roster.length > 0) {
				lines.push(
					`  Squad Roster (${spec.roster.length}): ${spec.roster.map((p) => `#${p.number} ${p.name} (${p.size})`).join("; ")}`,
				);
			}
			if (spec.shoeModel) {
				lines.push(
					`  Footwear: ${spec.shoeModel} (${spec.shoeColorway ?? ""})${spec.charms?.length ? ` · Charms: ${spec.charms.join(", ")}` : ""}${spec.engraving ? ` · Plate: ${spec.engraving}` : ""}`,
				);
			}
			if (spec.notes) lines.push(`  Notes: ${spec.notes}`);
		}
	}
	return lines.join("\n");
}

function VictoryCustomOrdersPanel() {
	const [orders, setOrders] = useState<CustomOrderRecord[]>([]);
	const [loading, setLoading] = useState(true);
	const [filter, setFilter] = useState<"all" | CustomOrderStatus>("all");
	const [search, setSearch] = useState("");
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [creatingDemo, setCreatingDemo] = useState(false);

	const reload = useCallback(async () => {
		setLoading(true);
		const list = await fetchAllCustomOrders();
		setOrders(list);
		setLoading(false);
	}, []);

	useEffect(() => {
		void reload();
	}, [reload]);

	const handleStatusChange = async (id: string, status: CustomOrderStatus) => {
		setOrders((prev) => prev.map((entry) => (entry.id === id ? { ...entry, status } : entry)));
		await changeCustomOrderStatus(id, status);
	};

	const handleCopyText = (key: string, text: string) => {
		void navigator.clipboard?.writeText(text).then(() => {
			setCopiedId(key);
			setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1800);
		});
	};

	const handleCreateDemoOrder = async () => {
		setCreatingDemo(true);
		const lat = 40.748817;
		const lng = -73.985428;
		const demo: CustomOrderRecord = {
			id: createOrderId(),
			createdAt: new Date().toISOString(),
			status: "pending",
			customer: {
				name: "Jordan Mensah",
				email: "jordan.mensah@example.com",
				phone: "+1 555-019-4827",
			},
			fulfillment: "delivery",
			deliveryAddress: {
				street: "350 5th Ave, Suite 21",
				city: "New York, NY",
				landmark: "Main Lobby Desk",
				notes: "Call upon arrival for hand-off",
			},
			driverLocation: {
				lat,
				lng,
				accuracy: 12,
				mapsUrl: googleMapsUrl(lat, lng),
				capturedAt: new Date().toISOString(),
			},
			payment: {
				method: "momo",
				label: "MTN MoMo Mobile Pay",
				mobileNumber: "+1 555-019-4827",
				reference: `MOMO-${Date.now().toString().slice(-6)}`,
				totalUnits: 29500,
				currency: "usd",
				promoCode: "WELCOME10",
			},
			items: [
				{
					planId: `demo-jersey-${Date.now().toString(36)}`,
					title: "Victory Sports Custom Match Kit (RONALDO #7)",
					quantity: 1,
					size: "L",
					image: "/jerseys/blank-back.webp",
					shown: { units: 12000, money: { currency: "usd", decimals: 2, displayDecimals: 2 } },
					detail: "Center Panel · White & Forest · #7 RONALDO",
					customSpec: {
						category: "custom_jersey",
						modeLabel: "Build Blank Custom",
						teamName: "Victory FC",
						playerName: "RONALDO",
						playerNumber: "7",
						sponsorText: "VICTORY",
						sleeveStyle: "short",
						pattern: "center-panel",
						primaryColor: "#145938",
						secondaryColor: "#F4F1EA",
						collarColor: "#145938",
						crestStyle: "shield-gold",
						size: "L",
					},
				},
				{
					planId: `demo-shoe-${Date.now().toString(36)}`,
					title: "Cobalt Air Runner (Signature Cobalt)",
					quantity: 1,
					size: "US 10",
					image: "/footwear/cobalt-runner.webp",
					shown: { units: 17500, money: { currency: "usd", decimals: 2, displayDecimals: 2 } },
					detail: "US 10 · Factory White laces · Heel #7",
					customSpec: {
						category: "footwear",
						modeLabel: "Custom Footwear & Jewelry",
						shoeModel: "Cobalt Air Runner",
						shoeColorway: "Signature Cobalt",
						playerNumber: "7",
						charms: ["Gold Engraved Lace Plate"],
						engraving: "VS-7",
						size: "US 10",
					},
				},
			],
		};
		await submitCustomOrder(demo);
		await reload();
		setCreatingDemo(false);
	};

	const counts = {
		all: orders.length,
		pending: orders.filter((o) => o.status === "pending").length,
		preparing: orders.filter((o) => o.status === "preparing").length,
		ready_for_pickup: orders.filter((o) => o.status === "ready_for_pickup").length,
		out_for_delivery: orders.filter((o) => o.status === "out_for_delivery").length,
		completed: orders.filter((o) => o.status === "completed").length,
	};

	const needle = search.trim().toLowerCase();
	const filteredOrders = orders.filter((order) => {
		if (filter !== "all" && order.status !== filter) return false;
		if (!needle) return true;
		const hay = [
			order.id,
			order.customer.name,
			order.customer.phone,
			order.customer.email,
			order.payment.label,
			order.deliveryAddress?.street ?? "",
			...order.items.map((i) => i.title),
		]
			.join(" ")
			.toLowerCase();
		return hay.includes(needle);
	});

	return (
		<section className="ad-card">
			<div className="ad-row ad-between" style={{ marginBottom: 8 }}>
				<div className="ad-row" style={{ gap: 8 }}>
					<h2>Customer &amp; Driver Dispatch Orders</h2>
					{counts.pending > 0 ? (
						<span className="ad-badge" data-tone="caution">
							{counts.pending} pending
						</span>
					) : null}
				</div>
				<div className="ad-row" style={{ gap: 10 }}>
					<button
						type="button"
						className="ad-button ad-button-sm"
						data-kind="quiet"
						disabled={creatingDemo}
						onClick={() => void handleCreateDemoOrder()}
					>
						{creatingDemo ? "Creating..." : "+ Sample Test Order"}
					</button>
					<button
						type="button"
						className="ad-link-button"
						disabled={loading}
						onClick={() => void reload()}
					>
						{loading ? "Refreshing..." : "Refresh orders"}
					</button>
				</div>
			</div>
			<p className="ad-hint">
				Manage custom jersey/team orders, footwear jewelry builds, Mobile Pay payments (MoMo,
				M-Pesa, Airtel Money, Apple/Google Pay, Card), pickup prep, and GPS-pinned driver dispatch links.
			</p>

			<div className="ad-row" style={{ gap: 6, marginTop: 10, marginBottom: 10 }}>
				{(
					[
						["all", `All (${counts.all})`],
						["pending", `Pending (${counts.pending})`],
						["preparing", `Preparing (${counts.preparing})`],
						["ready_for_pickup", `Pickup (${counts.ready_for_pickup})`],
						["out_for_delivery", `Out for Delivery (${counts.out_for_delivery})`],
						["completed", `Completed (${counts.completed})`],
					] as const
				).map(([key, label]) => (
					<button
						key={key}
						type="button"
						className="ad-button ad-button-sm"
						data-kind={filter === key ? undefined : "quiet"}
						style={{ minHeight: 34, fontSize: 13 }}
						onClick={() => setFilter(key)}
					>
						{label}
					</button>
				))}
			</div>

			<div style={{ marginBottom: 12 }}>
				<input
					type="search"
					className="ad-input"
					style={{ minHeight: 40, fontSize: 14 }}
					placeholder="Search by customer name, phone, order ID, or jersey/shoe item..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					aria-label="Search customer orders"
				/>
			</div>

			{filteredOrders.length === 0 ? (
				<div className="ad-empty">
					{loading
						? "Loading customer orders..."
						: orders.length === 0
							? "No mobile pay or custom studio orders yet. Click '+ Sample Test Order' above or complete a checkout on the storefront."
							: "No orders match your current filter/search."}
				</div>
			) : (
				<ul className="ad-orders">
					{filteredOrders.map((order) => (
						<li key={order.id} className="ad-order" style={{ flexDirection: "column", gap: 10 }}>
							<div className="ad-row ad-between" style={{ width: "100%", alignItems: "flex-start" }}>
								<div>
									<p className="ad-order-title">
										<strong>{order.customer.name}</strong> · {formatMoney(order.payment.totalUnits)} ·{" "}
										<span className="ad-mono">{order.id}</span>
									</p>
									<p className="ad-small">
										{new Date(order.createdAt).toLocaleString()} ·{" "}
										<a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a> ·{" "}
										{order.customer.email}
									</p>
								</div>
								<div className="ad-row" style={{ gap: 8 }}>
									<span className="ad-badge" data-tone={statusTone(order.status)}>
										{ORDER_STATUS_LABELS[order.status]}
									</span>
									<select
										aria-label={`Order ${order.id} status`}
										className="ad-select"
										style={{ width: "auto", minHeight: 34, fontSize: 13 }}
										value={order.status}
										onChange={(event) =>
											void handleStatusChange(order.id, event.target.value as CustomOrderStatus)
										}
									>
										{Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
											<option key={value} value={value}>
												{label}
											</option>
										))}
									</select>
								</div>
							</div>

							<div className="ad-row" style={{ gap: 6, width: "100%" }}>
								{order.status === "pending" ? (
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind="quiet"
										onClick={() => void handleStatusChange(order.id, "preparing")}
									>
										Start Preparing
									</button>
								) : null}
								{order.fulfillment === "pickup" && order.status !== "ready_for_pickup" && order.status !== "completed" ? (
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind="quiet"
										onClick={() => void handleStatusChange(order.id, "ready_for_pickup")}
									>
										Ready for Pickup
									</button>
								) : null}
								{order.fulfillment === "delivery" && order.status !== "out_for_delivery" && order.status !== "completed" ? (
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind="quiet"
										onClick={() => void handleStatusChange(order.id, "out_for_delivery")}
									>
										Dispatch Driver
									</button>
								) : null}
								{order.status !== "completed" ? (
									<button
										type="button"
										className="ad-button ad-button-sm"
										onClick={() => void handleStatusChange(order.id, "completed")}
									>
										Mark Completed
									</button>
								) : null}
								<button
									type="button"
									className="ad-button ad-button-sm"
									data-kind="quiet"
									onClick={() => handleCopyText(`spec-${order.id}`, buildProductionSpec(order))}
								>
									{copiedId === `spec-${order.id}` ? "Copied Spec!" : "Copy Production Spec"}
								</button>
							</div>

							<div
								style={{
									display: "grid",
									gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
									gap: 10,
									width: "100%",
									padding: 12,
									borderRadius: 10,
									background: "var(--ad-soft)",
									fontSize: 13,
								}}
							>
								<div>
									<strong>Payment:</strong> {order.payment.label}
									{order.payment.mobileNumber ? ` (${order.payment.mobileNumber})` : ""}
									{order.payment.promoCode ? ` · Promo ${order.payment.promoCode}` : ""}
									{order.payment.reference ? (
										<div className="ad-small ad-mono">Ref: {order.payment.reference}</div>
									) : null}
								</div>

								<div>
									<strong>Fulfillment:</strong>{" "}
									{order.fulfillment === "pickup" ? "Store Pickup" : "Driver Delivery"}
									{order.deliveryAddress ? (
										<div style={{ marginTop: 3 }}>
											{order.deliveryAddress.street}
											{order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ""}
											{order.deliveryAddress.landmark
												? ` (Landmark: ${order.deliveryAddress.landmark})`
												: ""}
											{order.deliveryAddress.notes ? (
												<div className="ad-small">Driver note: {order.deliveryAddress.notes}</div>
											) : null}
										</div>
									) : null}
									{order.driverLocation ? (
										<div style={{ marginTop: 6 }}>
											<div className="ad-row" style={{ gap: 6 }}>
												<a
													href={order.driverLocation.mapsUrl}
													target="_blank"
													rel="noreferrer"
													className="ad-button ad-button-sm"
													style={{ minHeight: 32, fontSize: 12 }}
												>
													Open Google Maps ↗
												</a>
												<button
													type="button"
													className="ad-button ad-button-sm"
													data-kind="quiet"
													style={{ minHeight: 32, fontSize: 12 }}
													onClick={() =>
														handleCopyText(
															`map-${order.id}`,
															order.driverLocation?.mapsUrl ?? "",
														)
													}
												>
													{copiedId === `map-${order.id}` ? "Copied Pin!" : "Copy Maps Link"}
												</button>
											</div>
											<div className="ad-small ad-mono" style={{ marginTop: 4 }}>
												{order.driverLocation.lat.toFixed(6)}, {order.driverLocation.lng.toFixed(6)}
												{order.driverLocation.accuracy
													? ` (±${Math.round(order.driverLocation.accuracy)}m)`
													: ""}
											</div>
										</div>
									) : null}
								</div>
							</div>

							<div style={{ display: "grid", gap: 8, width: "100%" }}>
								{order.items.map((item) => {
									const spec = item.customSpec;
									return (
										<div
											key={item.planId}
											style={{
												display: "flex",
												gap: 12,
												alignItems: "flex-start",
												padding: "8px 10px",
												border: "1px solid var(--ad-line)",
												borderRadius: 8,
												fontSize: 13,
											}}
										>
											{item.image ? (
												<img
													src={item.image}
													alt=""
													className="ad-thumb"
													style={{ width: 48, height: 48, objectFit: "contain" }}
												/>
											) : null}
											<div style={{ flex: 1, minWidth: 0 }}>
												<div style={{ fontWeight: 600 }}>
													{item.title} × {item.quantity}
													{item.size ? ` · Size ${item.size}` : ""}
												</div>
												{item.detail ? <div className="ad-small">{item.detail}</div> : null}
												{spec ? (
													<div style={{ marginTop: 6, display: "grid", gap: 4, fontSize: 12 }}>
														<div>
															<strong>Mode:</strong> {spec.modeLabel}
															{spec.teamName ? ` · Club/Team: ${spec.teamName}` : ""}
															{spec.sleeveStyle ? ` · Sleeve: ${spec.sleeveStyle}` : ""}
															{spec.pattern ? ` · Pattern: ${spec.pattern}` : ""}
															{spec.crestStyle ? ` · Crest: ${spec.crestStyle}` : ""}
														</div>
														{spec.playerName || spec.playerNumber || spec.sponsorText ? (
															<div>
																{spec.playerName ? `Player Name: ${spec.playerName} · ` : ""}
																{spec.playerNumber ? `Number #: ${spec.playerNumber} · ` : ""}
																{spec.sponsorText ? `Sponsor: ${spec.sponsorText}` : ""}
															</div>
														) : null}
														{spec.primaryColor ? (
															<div className="ad-row" style={{ gap: 8 }}>
																<span>Colors:</span>
																<span
																	style={{
																		display: "inline-block",
																		width: 12,
																		height: 12,
																		borderRadius: 3,
																		background: spec.primaryColor,
																		border: "1px solid var(--ad-line)",
																	}}
																/>
																{spec.secondaryColor ? (
																	<span
																		style={{
																			display: "inline-block",
																			width: 12,
																			height: 12,
																			borderRadius: 3,
																			background: spec.secondaryColor,
																			border: "1px solid var(--ad-line)",
																		}}
																	/>
																) : null}
																{spec.collarColor ? (
																	<span
																		style={{
																			display: "inline-block",
																			width: 12,
																			height: 12,
																			borderRadius: 3,
																			background: spec.collarColor,
																			border: "1px solid var(--ad-line)",
																		}}
																	/>
																) : null}
															</div>
														) : null}
														{spec.roster && spec.roster.length > 0 ? (
															<div style={{ marginTop: 4 }}>
																<strong>Squad Roster ({spec.roster.length} players):</strong>
																<ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
																	{spec.roster.map((player, idx) => (
																		<li key={`${player.name}-${player.number}-${idx}`}>
																			#{player.number} {player.name} — Size {player.size}
																			{player.sleeve ? ` (${player.sleeve} sleeve)` : ""}
																		</li>
																	))}
																</ul>
															</div>
														) : null}
														{spec.shoeModel ? (
															<div>
																<strong>Footwear:</strong> {spec.shoeModel} ({spec.shoeColorway})
																{spec.charms && spec.charms.length > 0
																	? ` · Jewelry: ${spec.charms.join(", ")}`
																	: ""}
																{spec.engraving ? ` · Lace plate: "${spec.engraving}"` : ""}
															</div>
														) : null}
														{spec.notes ? (
															<div className="ad-small">Custom note: {spec.notes}</div>
														) : null}
														{(spec.logoDataUrl || spec.artworkDataUrl) && (
															<div className="ad-row" style={{ gap: 10, marginTop: 4 }}>
																{spec.logoDataUrl ? (
																	<div>
																		<div className="ad-small">Uploaded Crest/Logo:</div>
																		<img
																			src={spec.logoDataUrl}
																			alt="Uploaded logo"
																			style={{
																				width: 56,
																				height: 56,
																				objectFit: "contain",
																				border: "1px solid var(--ad-line)",
																				borderRadius: 6,
																				background: "#fff",
																			}}
																		/>
																	</div>
																) : null}
																{spec.artworkDataUrl ? (
																	<div>
																		<div className="ad-small">Uploaded Shoe Artwork:</div>
																		<img
																			src={spec.artworkDataUrl}
																			alt="Shoe artwork"
																			style={{
																				width: 56,
																				height: 56,
																				objectFit: "contain",
																				border: "1px solid var(--ad-line)",
																				borderRadius: 6,
																				background: "#fff",
																			}}
																		/>
																	</div>
																) : null}
															</div>
														)}
													</div>
												) : null}
											</div>
										</div>
									);
								})}
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

function pause(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function isReport(value: unknown): value is AttentionReport {
	return (
		typeof value === "object" &&
		value !== null &&
		Array.isArray((value as AttentionReport).rows)
	);
}

function answerNote(answer: RetryAnswer): Note {
	if (answer.kind === "hold") {
		return {
			tone: "bad",
			text: `${HOLD_TITLE[answer.reason]}. ${HOLD_FIX[answer.reason]}${answer.detail ? ` (${answer.detail})` : ""}`,
		};
	}
	return retryText(answer);
}

function browserNote(entry: SendWaitingResult["results"][number]): Note {
	const { outcome, code } = entry;
	switch (outcome) {
		case "created":
			return {
				tone: "good",
				text: entry.paid
					? "Sent to CJ from this browser and paid from the CJ wallet."
					: "Sent to CJ from this browser.",
			};
		case "already_at_cj":
			return {
				tone: "good",
				text: entry.paid
					? "CJ already had this order; paid from the CJ wallet."
					: "CJ already has this order.",
			};
		case "tracking_found":
			return { tone: "good", text: "CJ has tracking for it; adding it on Whop." };
		case "refused":
			return {
				tone: "bad",
				text:
					entry.detail ??
					`CJ refused the order (code ${code ?? "unknown"}). Retry shows why, or send it from MyCJ.`,
			};
		case "connection_refused":
			return {
				tone: "bad",
				text: "CJ refused the saved connection. Reconnect CJ on Connect CJ.",
			};
		case "no_stock":
			return {
				tone: "bad",
				text: `${HOLD_TITLE.cj_out_of_stock}: CJ has it, kept out of CJ's cart and unpaid. ${HOLD_FIX.cj_out_of_stock}${entry.detail ? ` (${entry.detail})` : ""}`,
			};
		case "too_costly":
			return {
				tone: "bad",
				text: `${HOLD_TITLE.cj_postage_over}: CJ has it (MyCJ under Imported), kept out of CJ's cart. ${HOLD_FIX.cj_postage_over}${entry.detail ? ` (${entry.detail})` : ""}`,
			};
		case "not_paid":
			return {
				tone: "bad",
				text: entry.detail ?? "In CJ's cart, but not paid from the CJ wallet. Pay it in MyCJ.",
			};
		default:
			return { tone: "bad", text: entry.detail ?? "CJ is busy. Wait a minute, then try again." };
	}
}

function SpeedCard(props: { report: AttentionReport }) {
	const { speed, payMode, sender } = props.report;
	const slow = speed.medianHours !== null && speed.medianHours > SPEED_GOAL_HOURS;
	return (
		<section className="ad-card">
			<h2>Time from payment to tracking</h2>
			<p className="ad-hint">
				Orders paid in the last {props.report.days} days. The goal is a median of about{" "}
				{SPEED_GOAL_HOURS} h, like the best automated stores on Whop.
			</p>
			<div className="ad-stats">
				<div className="ad-stat">
					<span className="ad-stat-label">Median</span>
					<span
						className="ad-stat-value"
						data-tone={speed.medianHours === null ? undefined : slow ? "caution" : "good"}
					>
						{hoursText(speed.medianHours)}
					</span>
				</div>
				<div className="ad-stat">
					<span className="ad-stat-label">90% within</span>
					<span className="ad-stat-value">{hoursText(speed.p90Hours)}</span>
				</div>
				<div className="ad-stat">
					<span className="ad-stat-label">With tracking</span>
					<span className="ad-stat-value">{speed.tracked}</span>
				</div>
				<div className="ad-stat">
					<span className="ad-stat-label">Still waiting</span>
					<span className="ad-stat-value">{speed.waiting}</span>
				</div>
			</div>
			{speed.tracked === 0 ? (
				<p className="ad-hint">No orders with tracking yet.</p>
			) : speed.waiting > 0 ? (
				<p className="ad-hint">
					Orders still waiting aren't counted yet, so the figures can rise as they ship.
				</p>
			) : null}
			{slow && sender === "whop-fulfillment" ? (
				<p className="ad-warn" data-tone="caution">
					CJ ships an order only once it's paid, and Whop Fulfillment sends each one unpaid. Pay
					the day's orders every morning. {PAY_IN_MYCJ_WHOP_FULFILLMENT}
				</p>
			) : slow && payMode === "pay_in_cj" ? (
				<p className="ad-warn" data-tone="caution">
					CJ ships an order only once it's paid. Pay the day's batch every morning, or switch to
					Auto-pay with a funded CJ wallet. {PAY_IN_MYCJ}
				</p>
			) : null}
		</section>
	);
}

function OrderRow(props: {
	row: AttentionRow;
	note: Note | undefined;
	busy: Busy;
	onRetry: (paymentId: string) => void;
	onDelete: (paymentId: string) => void;
	onDetail: (paymentId: string) => void;
}) {
	const { row } = props;
	const busy = props.busy;
	const retrying = typeof busy === "object" && busy !== null && "retry" in busy && busy.retry === row.paymentId;
	const deleting = typeof busy === "object" && busy !== null && "delete" in busy && busy.delete === row.paymentId;
	const pay =
		row.group !== "unpaid_at_cj"
			? null
			: row.reason
				? {
						href: MYCJ.imported,
						text: "In MyCJ under Imported, not in CJ's cart.",
						link: "Open MyCJ",
					}
				: { ...payOnCj(row.cjStatus), link: "Pay on CJ" };
	const postage = postageNote(row);
	return (
		<li className="ad-order">
			<div className="ad-order-main">
				<p className="ad-order-title">
					<strong>{row.buyer ?? "Order"}</strong>
					{row.place ? ` · ${row.place}` : ""}
					{` · ${row.items} ${row.items === 1 ? "item" : "items"}`}
					{row.total ? ` · ${row.total}` : ""}
				</p>
				<p className="ad-small ad-mono">
					{row.paymentId} · paid {ago(row.paidAt)}
					{row.cjOrderCode
						? ` · CJ ${row.cjOrderCode}${row.cjStatus ? ` (${row.cjStatus})` : ""}`
						: ""}
				</p>
				{row.cjWarehouse ? <p className="ad-small">CJ warehouse: {row.cjWarehouse}</p> : null}
				{row.postage !== null ? <p className="ad-small">{postageLine(row.postage)}</p> : null}
				{postage ? (
					<span className="ad-badge" data-tone="caution">
						{postage}
					</span>
				) : null}
				{row.late ? (
					<span className="ad-badge" data-tone="bad">
						Late: promised to ship by {shortDate(row.shipBy)}
					</span>
				) : null}
				{row.reason && row.group !== "outside_store" ? (
					<p className="ad-order-text">
						<strong>{HOLD_TITLE[row.reason]}.</strong> {HOLD_FIX[row.reason]}
					</p>
				) : null}
				{row.group === "outside_store" ? (
					<p className="ad-order-text">{HOLD_FIX.outside_store}</p>
				) : null}
				{row.detail ? (
					<p className={row.group === "before_switch" ? "ad-order-text" : "ad-small"}>
						{row.detail}
					</p>
				) : null}
				{row.group === "before_switch" ? (
					<p className="ad-order-text">
						<a href={MYCJ.orders} target="_blank" rel="noreferrer">
							Open MyCJ
						</a>
					</p>
				) : null}
				{row.group === "refunded_unpaid_at_cj" ? (
					<p className="ad-order-text">
						{row.refund === "partial" ? "Partly refunded on Whop. " : "Refunded on Whop. "}
						{deletableAtCj(row)
							? "CJ still holds the order unpaid: don't pay it on MyCJ."
							: "CJ has it as Awaiting Payment: cancel it on MyCJ, and don't pay it."}{" "}
						<a href={MYCJ.orders} target="_blank" rel="noreferrer">
							Open MyCJ
						</a>
					</p>
				) : null}
				{pay ? (
					<p className="ad-order-text">
						{pay.text}{" "}
						<a href={pay.href} target="_blank" rel="noreferrer">
							{pay.link}
						</a>
					</p>
				) : null}
				{row.tracking ? (
					<p className="ad-order-text">
						CJ tracking: <span className="ad-mono">{row.tracking}</span>
					</p>
				) : null}
				{props.note ? (
					<p className="ad-status" data-tone={props.note.tone} role="status">
						{props.note.text}
					</p>
				) : null}
			</div>
			<div className="ad-order-actions">
				{retryable(row) ? (
					<button
						type="button"
						className="ad-button ad-button-sm"
						data-kind="quiet"
						disabled={props.busy !== null}
						onClick={() => props.onRetry(row.paymentId)}
					>
						{retrying ? "Retrying..." : "Retry"}
					</button>
				) : null}
				{deletableAtCj(row) ? (
					<button
						type="button"
						className="ad-button ad-button-sm"
						data-kind="quiet"
						disabled={props.busy !== null}
						onClick={() => props.onDelete(row.paymentId)}
					>
						{deleting ? "Deleting..." : "Delete at CJ"}
					</button>
				) : null}
				<button
					type="button"
					className="ad-link-button"
					onClick={() => props.onDetail(row.paymentId)}
				>
					Details
				</button>
			</div>
		</li>
	);
}

function AllOrders(props: {
	selected: string | null;
	onSelect: (paymentId: string | null) => void;
	onRefund: (paymentIds: string[]) => Promise<void>;
	tableRef: RefObject<PaymentsTableElementHandle | null>;
	storeSends: boolean;
}) {
	const { token, status } = useElementToken("orders");
	const detailRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (props.selected) detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
	}, [props.selected]);
	return (
		<section className="ad-card">
			<h2>Whop card & wallet payments</h2>
			<p className="ad-hint">
				{!STORE_CONFIG.cjOption
					? "Every Whop payment, with the buyer's address and its tracking. Ship each paid order, then add its tracking number to the payment."
					: props.storeSends
						? "Every payment, with its tracking, from Whop. Refunds made here also delete the CJ order while it's unpaid."
						: "Every payment, with its tracking, from Whop. Refunds made here refund the buyer on Whop. Whop Fulfillment cancels its CJ order only while it's still unpaid at CJ (with its Auto-cancel on refund setting on, the default). An order already paid in MyCJ has to be cancelled there by hand."}
			</p>
			{!token ? (
				<ElementTokenNote status={status} />
			) : (
				<HubElements>
					<Dashboard accessToken={token.token} accountId={token.accountId}>
						<div ref={detailRef}>
							{props.selected ? (
								<div className="ad-detail">
									<div className="ad-row ad-between">
										<h3>Payment</h3>
										<button
											type="button"
											className="ad-link-button"
											onClick={() => props.onSelect(null)}
										>
											Close
										</button>
									</div>
									<PaymentDetailElement
										key={props.selected}
										paymentId={props.selected}
										showJourney={false}
										onRefundRequested={({ paymentId }) => void props.onRefund([paymentId])}
									/>
								</div>
							) : null}
						</div>
						<PaymentsTableElement
							ref={props.tableRef}
							showTracking
							onPaymentSelected={({ paymentId }) => props.onSelect(paymentId)}
							onRefundRequested={({ paymentIds }) => void props.onRefund(paymentIds)}
						/>
					</Dashboard>
				</HubElements>
			)}
		</section>
	);
}

export type AttentionState = {
	report: AttentionReport | null;
	loading: boolean;
	error: string | null;
};

export function useAttention(): AttentionState & { load: () => Promise<void> } {
	const [state, setState] = useState<AttentionState>({
		report: null,
		loading: true,
		error: null,
	});
	const load = useCallback(async () => {
		setState((current) => ({ ...current, loading: true, error: null }));
		const answer = await hubCall<AttentionReport>(ORDERS, { action: "attention" });
		if (answer.ok && isReport(answer.value)) {
			setState({ report: answer.value, loading: false, error: null });
		} else {
			setState((current) => ({
				...current,
				loading: false,
				error: answer.ok ? adminAnswer(502).text : adminAnswer(answer.status).text,
			}));
		}
	}, []);
	useEffect(() => {
		void load();
	}, [load]);
	return { ...state, load };
}

export function OrdersTab(props: { attention: AttentionState; reload: () => Promise<void> }) {
	const { report, loading, error: loadError } = props.attention;
	const load = props.reload;
	const [busy, setBusy] = useState<Busy>(null);
	const [notice, setNotice] = useState<Note | null>(null);
	const [notes, setNotes] = useState<Record<string, Note>>({});
	const [selected, setSelected] = useState<string | null>(null);
	const tableRef = useRef<PaymentsTableElementHandle | null>(null);
	const storeSends = report ? report.sender === "store" : storeSendsOrders();

	const note = (paymentId: string, value: Note) =>
		setNotes((current) => ({ ...current, [paymentId]: value }));

	async function retryOne(paymentId: string): Promise<RetryAnswer | null> {
		const answer = await hubCall<RetryAnswer>(ORDERS, { action: "retry", paymentId });
		if (answer.ok && typeof answer.value.kind === "string") {
			note(paymentId, answerNote(answer.value));
			return answer.value;
		}
		note(paymentId, { tone: "bad", text: adminAnswer(answer.ok ? 502 : answer.status).text });
		return null;
	}

	async function retry(paymentId: string) {
		setBusy({ retry: paymentId });
		await retryOne(paymentId);
		setBusy(null);
	}

	async function deleteAtCj(paymentId: string) {
		const row = report?.rows.find((entry) => entry.paymentId === paymentId);
		const ok = window.confirm(
			row?.refund === "partial"
				? "This payment is only partly refunded, so the buyer may still be owed the item. Delete its CJ order anyway? It won't ship."
				: "Delete this refunded order at CJ? It won't ship, and it won't be in your next MyCJ batch.",
		);
		if (!ok) return;
		setBusy({ delete: paymentId });
		const answer = await hubCall<{ cj: CjCancelCode }>(ORDERS, {
			action: "delete_at_cj",
			paymentId,
			confirm: true,
		});
		note(
			paymentId,
			answer.ok && typeof answer.value.cj === "string"
				? cjCancelText(answer.value.cj)
				: { tone: "bad", text: adminAnswer(answer.ok ? 502 : answer.status).text },
		);
		setBusy(null);
		await load();
	}

	async function retryAll() {
		const ids = (report?.rows ?? []).filter(retryable).map((row) => row.paymentId);
		if (ids.length === 0) return;
		setBusy("retry_all");
		let busyAnswers = 0;
		for (const [index, id] of ids.entries()) {
			setNotice({ tone: "neutral", text: `Retrying ${index + 1} of ${ids.length}...` });
			const answer = await retryOne(id);
			if (answer?.kind === "retry" && answer.reason === "cj_throttled") busyAnswers += 1;
			if (busyAnswers >= 3) {
				setNotice({
					tone: "bad",
					text: "CJ keeps refusing the store's server. Use Send waiting orders to send them from this browser.",
				});
				setBusy(null);
				await load();
				return;
			}
			if (index < ids.length - 1) await pause(RETRY_GAP_MS);
		}
		setNotice({ tone: "good", text: "Retried every order that can be. Each shows how it went." });
		setBusy(null);
		await load();
	}

	async function postTracking() {
		const ids = (report?.rows ?? [])
			.filter((row) => row.group === "tracking_not_on_whop")
			.map((row) => row.paymentId)
			.slice(0, TRACKING_CHUNK);
		if (ids.length === 0) return;
		setBusy("tracking");
		setNotice({ tone: "neutral", text: "Adding CJ's tracking on Whop..." });
		const answer = await hubCall<{ posted: string[]; cj: string }>(ORDERS, {
			action: "post_tracking",
			paymentIds: ids,
		});
		if (answer.ok && Array.isArray(answer.value.posted)) {
			const posted = answer.value.posted.length;
			setNotice(
				answer.value.cj === "checked"
					? {
							tone: posted > 0 ? "good" : "neutral",
							text: `Added tracking to ${posted} ${posted === 1 ? "order" : "orders"}.`,
						}
					: {
							tone: "bad",
							text: `Added tracking to ${posted}. CJ didn't answer the store's server for the rest; Send waiting orders reads it from this browser.`,
						},
			);
		} else {
			setNotice(adminAnswer(answer.ok ? 502 : answer.status));
		}
		setBusy(null);
		await load();
	}

	async function sendFromBrowser() {
		const ids = (report?.rows ?? []).filter(waitingForBrowser).map((row) => row.paymentId);
		if (ids.length === 0) return;
		setBusy("browser");
		let sent = 0;
		let tracked = 0;
		let carted = 0;
		let short = 0;
		for (let start = 0; start < ids.length; start += BROWSER_CHUNK) {
			const chunk = ids.slice(start, start + BROWSER_CHUNK);
			setNotice({ tone: "neutral", text: "Getting the orders ready..." });
			const prepared = await hubCall<BrowserBatch | { error: string }>(ORDERS, {
				action: "browser_batch",
				paymentIds: chunk,
			});
			if (!prepared.ok || "error" in prepared.value || typeof prepared.value.token !== "string") {
				setNotice(
					prepared.ok && "error" in prepared.value
						? { tone: "bad", text: "CJ isn't connected, or its connection expired. Open Connect CJ." }
						: adminAnswer(prepared.ok ? 502 : prepared.status),
				);
				setBusy(null);
				if (start > 0) await load();
				return;
			}
			const batch = prepared.value;
			for (const held of batch.notSent) note(held.paymentId, answerNote(held.answer));
			const result = await sendWaitingOrders(batch, (progress) =>
				setNotice({
					tone: "neutral",
					text: `${progress.step}: ${Math.min(start + progress.done, ids.length)} of ${ids.length}...`,
				}),
			);
			for (const entry of result.results) note(entry.paymentId, browserNote(entry));
			sent += result.results.filter(
				(entry) => entry.outcome === "created" || entry.createdNow,
			).length;
			short += result.results.filter(
				(entry) => entry.outcome === "no_stock" || entry.outcome === "too_costly",
			).length;
			carted += result.carted;
			if (result.tracking.length > 0) {
				const posted = await hubCall<{ posted: string[] }>(ORDERS, {
					action: "browser_tracking",
					items: result.tracking,
				});
				if (posted.ok && Array.isArray(posted.value.posted)) tracked += posted.value.posted.length;
			}
			if (result.stopped) {
				setNotice({
					tone: "bad",
					text:
						result.stopped === "connection_refused"
							? "CJ refused the saved connection. Reconnect CJ on Connect CJ."
							: "CJ is busy. Wait a minute, then send the rest.",
				});
				setBusy(null);
				await load();
				return;
			}
		}
		setNotice({
			tone: short > 0 ? "bad" : "good",
			text: `Sent ${sent} ${sent === 1 ? "order" : "orders"} to CJ from this browser${tracked > 0 ? ` and added tracking to ${tracked}` : ""}.${short > 0 ? ` ${short} couldn't ship from CJ's stock at a profit and stayed out of CJ's cart: each one says why.` : ""}${report?.payMode === "pay_in_cj" && carted > 0 ? ` ${PAY_IN_MYCJ}` : ""}`,
		});
		setBusy(null);
		await load();
	}

	async function refund(paymentIds: string[]) {
		const ids = [...new Set(paymentIds)];
		if (ids.length === 0) return;
		const cjPart = !STORE_CONFIG.cjOption
			? "the payment is closed"
			: storeSends
				? "an unpaid CJ order is deleted"
				: "Whop Fulfillment cancels its CJ order only while it's still unpaid at CJ. An order already paid in MyCJ has to be cancelled there by hand";
		const ok = window.confirm(
			ids.length === 1
				? `Refund this payment in full? The buyer gets their money back, and ${cjPart}. This can't be undone.`
				: `Refund these ${ids.length} payments in full? The buyers get their money back, and ${cjPart}. This can't be undone.`,
		);
		if (!ok) return;
		let refunded = 0;
		const paidAtCj: string[] = [];
		for (const paymentId of ids) {
			const answer = await hubCall<{ code: string; cj: string | null }>("/api/admin/refund", {
				paymentId,
				confirm: true,
			});
			if (answer.ok && answer.value.code === "refunded") {
				refunded += 1;
				if (answer.value.cj === "too_late") paidAtCj.push(paymentId);
				note(
					paymentId,
					answer.value.cj === "failed"
						? {
								tone: "bad",
								text: "Refunded. CJ couldn't be asked to delete its order: check Needs attention.",
							}
						: answer.value.cj === "before_switch"
							? { tone: "bad", text: `Refunded. ${cjCancelText("before_switch").text}` }
							: STORE_CONFIG.cjOption && !storeSends
								? {
										tone: "good",
										text: "Refunded. If you already paid its order in MyCJ, cancel it there by hand.",
									}
								: { tone: "good", text: "Refunded." },
				);
			} else {
				note(paymentId, {
					tone: "bad",
					text:
						answer.ok && answer.value.code === "not_refundable"
							? "Whop says this payment can't be refunded."
							: "The refund didn't go through. Try again, or refund it on whop.com.",
				});
			}
		}
		setNotice({
			tone: refunded === ids.length ? "good" : "bad",
			text: `Refunded ${refunded} of ${ids.length}.${paidAtCj.length > 0 ? ` CJ won't delete the order for ${paidAtCj.join(", ")} any more: cancel it on MyCJ and don't pay it. If CJ was paid already, request cancellation there; CJ may keep its cost.` : ""}`,
		});
		void tableRef.current?.refresh();
		await load();
	}

	const rows = report?.rows ?? [];
	const late = rows.filter((row) => row.late).length;
	const groups = GROUP_ORDER.map((group) => ({
		group,
		rows: rows.filter((row) => row.group === group),
	})).filter((entry) => entry.rows.length > 0);
	const canRetry = rows.some(retryable);
	const hasTracking = rows.some((row) => row.group === "tracking_not_on_whop");
	const canSend = rows.some(waitingForBrowser);

	if (!STORE_CONFIG.cjOption) {
		return (
			<>
				<VictoryCustomOrdersPanel />
				{notice ? (
					<p className="ad-status" data-tone={notice.tone === "neutral" ? undefined : notice.tone}>
						{notice.text}
					</p>
				) : null}
				<AllOrders
					selected={selected}
					onSelect={setSelected}
					onRefund={refund}
					tableRef={tableRef}
					storeSends={storeSends}
				/>
			</>
		);
	}

	return (
		<>
			<VictoryCustomOrdersPanel />
			{report ? <SpeedCard report={report} /> : null}
			<section className="ad-card">
				<div className="ad-row ad-between">
					<h2>Needs attention</h2>
					<button
						type="button"
						className="ad-link-button"
						disabled={loading || busy !== null}
						onClick={() => void load()}
					>
						{loading ? "Checking..." : "Check again"}
					</button>
				</div>
				{loadError ? (
					<p className="ad-status" data-tone="bad" role="alert">
						{loadError}
					</p>
				) : null}
				{!report && loading ? (
					<p className="ad-hint">
						Checking the last 30 days of orders with {storeSends ? "Whop and CJ" : "Whop"}...
					</p>
				) : null}
				{report ? (
					<>
						<div className="ad-badges">
							<span className="ad-badge" data-tone={rows.length === 0 ? "good" : "caution"}>
								{rows.length === 0 ? "Nothing waiting" : `${rows.length} waiting`}
							</span>
							{late > 0 ? (
								<span className="ad-badge" data-tone="bad">
									{late} late versus promised
								</span>
							) : null}
							{groups.map((entry) => (
								<span key={entry.group} className="ad-badge">
									{GROUP_TITLE[entry.group]}: {entry.rows.length}
								</span>
							))}
						</div>
						<p className="ad-hint">
							{CJ_CHECK_TEXT[report.cj]} An order is late once it has no tracking{" "}
							{report.shipWithinDays} days after payment (shipWithinDays in the store's
							settings). The US mail-order rule wants late orders shipped, or the buyer told
							and offered a refund.
						</p>
						{!report.complete ? (
							<p className="ad-warn" data-tone="caution">
								Whop's list was too long to read in time: only orders back to{" "}
								{shortDate(report.readBackTo)} were checked.
							</p>
						) : null}
						{rows.length > 0 && storeSends ? (
							<div className="ad-row" style={{ margin: "12px 0" }}>
								<button
									type="button"
									className="ad-button"
									disabled={busy !== null || !canRetry}
									onClick={() => void retryAll()}
								>
									{busy === "retry_all" ? "Retrying..." : "Retry all"}
								</button>
								<button
									type="button"
									className="ad-button"
									data-kind="quiet"
									disabled={busy !== null || !hasTracking}
									onClick={() => void postTracking()}
								>
									{busy === "tracking" ? "Adding..." : "Post missing tracking"}
								</button>
								<button
									type="button"
									className="ad-button"
									data-kind="quiet"
									disabled={busy !== null || !canSend}
									onClick={() => void sendFromBrowser()}
								>
									{busy === "browser" ? "Sending..." : "Send waiting orders"}
								</button>
							</div>
						) : null}
						{rows.length > 0 && storeSends ? (
							<p className="ad-hint">
								Send waiting orders makes the CJ calls from this browser, for when CJ refuses
								the store's server. Keep this page open until it finishes.
							</p>
						) : null}
						{notice ? (
							<p className="ad-status" data-tone={notice.tone} role="status">
								{notice.text}
							</p>
						) : null}
						{groups.map((entry) => (
							<div key={entry.group} className="ad-section">
								<h3>
									{GROUP_TITLE[entry.group as AttentionGroup]} ({entry.rows.length})
								</h3>
								<p className="ad-hint">{GROUP_TEXT[entry.group]}</p>
								<ul className="ad-orders">
									{entry.rows.map((row) => (
										<OrderRow
											key={row.paymentId}
											row={row}
											note={notes[row.paymentId]}
											busy={busy}
											onRetry={(id) => void retry(id)}
											onDelete={(id) => void deleteAtCj(id)}
											onDetail={setSelected}
										/>
									))}
								</ul>
							</div>
						))}
					</>
				) : null}
			</section>
			<AllOrders
				selected={selected}
				onSelect={setSelected}
				onRefund={refund}
				tableRef={tableRef}
				storeSends={storeSends}
			/>
		</>
	);
}
