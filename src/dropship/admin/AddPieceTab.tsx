import { useCallback, useEffect, useState } from "react";
import { money } from "../../lib/checkout/order";
import { loadStoreCategories, type StoreCategory } from "../../shop/categories";
import {
	addDevPiece,
	type CustomPieceInput,
	listAllCatalogPieces,
	removeCustomPiece,
	setFirestoreCatalogCache,
	starterPiecesAsInputs,
	UGX,
	updatePieceOverride,
} from "../../shop/dev-catalog";
import {
	addFirestoreGalleryPhoto,
	deleteFirestorePiece,
	fetchFirestorePieces,
	toggleFirestorePieceRack,
	toggleFirestorePieceSold,
	upsertFirestorePiece,
} from "../../shop/firestore-store";

const GALLERY_STORAGE_KEY = "victory_store_gallery";

const PRODUCT_PHOTO_PROMPT = `Use the attached product photo as an exact visual reference. Do not alter the garment colors, logos, numbers, stitching, fabric pattern, or proportions.

Generate TWO separate e-commerce cutout photos for a vintage rack store:

1) FRONT VIEW (<slug>-front):
The exact garment hanging straight-on facing the camera on a slim wooden clothes hanger (top silver hook centered at the top edge). Natural hang with realistic fabric drape and shadows. Solid flat pure white background (#FFFFFF), zero studio props, zero floor/wall shadows, zero mannequins or people. Full garment plus hanger hook inside the frame with small even margin.

2) SIDE PROFILE (<slug>-side):
The exact same garment on the exact same wooden hanger, rotated 90 degrees into a narrow side-on profile as seen hanging compressed on a store rail (one sleeve and side seam facing the camera cleanly, narrow vertical silhouette matching standard rack jackets/shirts). Solid flat pure white background (#FFFFFF), zero props or wall shadows, full garment and hook inside the frame.`;

async function compressImageFile(file: File, maxDim = 640): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(new Error("Could not read file"));
		reader.onload = () => {
			const img = new Image();
			img.onerror = () => reject(new Error("Invalid image"));
			img.onload = () => {
				const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
				const width = Math.max(1, Math.round(img.width * scale));
				const height = Math.max(1, Math.round(img.height * scale));
				const canvas = document.createElement("canvas");
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					resolve(String(reader.result ?? ""));
					return;
				}
				ctx.drawImage(img, 0, 0, width, height);
				const hasAlpha = file.type === "image/png" || file.type === "image/webp";
				resolve(canvas.toDataURL(hasAlpha ? "image/webp" : "image/jpeg", 0.72));
			};
			img.src = String(reader.result ?? "");
		};
		reader.readAsDataURL(file);
	});
}

export function AddPieceTab() {
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("jersey");
	const [showOnRack, setShowOnRack] = useState(true);
	const [era, setEra] = useState("Y2K");
	const [condition, setCondition] = useState("9/10");
	const [size, setSize] = useState("L");
	const [pitToPit, setPitToPit] = useState("23");
	const [length, setLength] = useState("28");
	const [waist, setWaist] = useState("32");
	const [inseam, setInseam] = useState("30");
	const [price, setPrice] = useState("145000");
	const [description, setDescription] = useState("");

	const [frontPhoto, setFrontPhoto] = useState("");
	const [sidePhoto, setSidePhoto] = useState("");
	const [backPhoto, setBackPhoto] = useState("");
	const [extraPhotos, setExtraPhotos] = useState<string[]>([]);
	const [extraUrlInput, setExtraUrlInput] = useState("");
	const [savingPiece, setSavingPiece] = useState(false);
	const [pieceError, setPieceError] = useState<string | null>(null);
	const [successSlug, setSuccessSlug] = useState<string | null>(null);
	const [copiedPrompt, setCopiedPrompt] = useState(false);

	// Dynamic categories
	const [categories, setCategories] = useState<StoreCategory[]>(() =>
		loadStoreCategories().filter((c) => c.id !== "all"),
	);

	// Edit Piece State
	const [editingPiece, setEditingPiece] = useState<ReturnType<typeof listAllCatalogPieces>[number] | null>(null);
	const [editTitle, setEditTitle] = useState("");
	const [editCategory, setEditCategory] = useState("jersey");
	const [editPrice, setEditPrice] = useState("");
	const [editSize, setEditSize] = useState("");
	const [editEra, setEditEra] = useState("");
	const [editCondition, setEditCondition] = useState("");
	const [editPitToPit, setEditPitToPit] = useState("");
	const [editLength, setEditLength] = useState("");
	const [editWaist, setEditWaist] = useState("");
	const [editInseam, setEditInseam] = useState("");
	const [editShowOnRack, setEditShowOnRack] = useState(true);
	const [editDescription, setEditDescription] = useState("");
	const [editFrontPhoto, setEditFrontPhoto] = useState("");
	const [editSidePhoto, setEditSidePhoto] = useState("");
	const [savingEdit, setSavingEdit] = useState(false);
	const [editError, setEditError] = useState<string | null>(null);

	// Inventory management state
	const [catalogItems, setCatalogItems] = useState(() => listAllCatalogPieces());
	const [fsSlugs, setFsSlugs] = useState<Set<string>>(new Set());
	const [syncingStarter, setSyncingStarter] = useState(false);
	const [inventoryMsg, setInventoryMsg] = useState<string | null>(null);

	// Store Gallery uploader state
	const [galleryTitle, setGalleryTitle] = useState("");
	const [galleryCaption, setGalleryCaption] = useState("");
	const [galleryImage, setGalleryImage] = useState("");
	const [gallerySaved, setGallerySaved] = useState(false);
	const [galleryError, setGalleryError] = useState<string | null>(null);

	const refreshInventoryAndGallery = useCallback(async () => {
		try {
			const fsPieces = await fetchFirestorePieces();
			setFsSlugs(new Set(fsPieces.map((p) => p.slug)));
			if (fsPieces.length > 0) {
				setFirestoreCatalogCache(fsPieces);
			}
		} catch {
			// Fallback to local list
		}
		setCatalogItems(listAllCatalogPieces());
	}, []);

	useEffect(() => {
		void refreshInventoryAndGallery();
		const onUpdate = () => setCatalogItems(listAllCatalogPieces());
		window.addEventListener("victory:admin-update", onUpdate);
		return () => window.removeEventListener("victory:admin-update", onUpdate);
	}, [refreshInventoryAndGallery]);

	const handleSingleUpload = async (
		file: File | undefined,
		setter: (value: string) => void,
	) => {
		if (!file) return;
		const dataUrl = await compressImageFile(file);
		setter(dataUrl);
	};

	const handleMultiUpload = async (files: FileList | null) => {
		if (!files || files.length === 0) return;
		const urls: string[] = [];
		for (const file of Array.from(files).slice(0, 6)) {
			const dataUrl = await compressImageFile(file);
			urls.push(dataUrl);
		}
		setExtraPhotos((prev) => [...prev, ...urls].slice(0, 5));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!title.trim()) return;
		const front = frontPhoto.trim();
		if (!front) {
			setPieceError("Please upload or paste Photo 1 (Front view) before publishing.");
			return;
		}
		setPieceError(null);
		setSavingPiece(true);
		const slug = title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "");
		const numPrice = Math.max(0, Math.round(Number(price) || 120000));
		const allowRack = showOnRack && category !== "gear" && category !== "footwear";
		const side = sidePhoto.trim() || front;
		const orderedPhotos = [
			front,
			side,
			...(backPhoto.trim() ? [backPhoto.trim()] : []),
			...extraPhotos.map((u) => u.trim()).filter(Boolean),
		].slice(0, 8);

		const newPiece = {
			slug,
			title: title.trim(),
			category,
			showOnRack: allowRack,
			era: era.trim(),
			condition: condition.trim(),
			size: size.trim(),
			pitToPit: pitToPit.trim(),
			length: length.trim(),
			waist: category === "pants" ? waist.trim() : undefined,
			inseam: category === "pants" ? inseam.trim() : undefined,
			price: numPrice,
			sold: false,
			description: description.trim() || title.trim(),
			photoUrl: front,
			photos: orderedPhotos,
		};

		try {
			await upsertFirestorePiece(newPiece, 1);
			await addDevPiece(newPiece);
			setSuccessSlug(slug);
			setTitle("");
			setDescription("");
			setFrontPhoto("");
			setSidePhoto("");
			setBackPhoto("");
			setExtraPhotos([]);
			await refreshInventoryAndGallery();
		} catch (err) {
			setPieceError(err instanceof Error ? err.message : "Could not save piece to Firebase.");
		} finally {
			setSavingPiece(false);
		}
	};

	const handleToggleSold = async (piece: ReturnType<typeof listAllCatalogPieces>[number]) => {
		const nextSold = !piece.sold;
		setInventoryMsg(null);
		try {
			if (fsSlugs.has(piece.slug)) {
				await toggleFirestorePieceSold(piece.slug, nextSold);
			} else {
				const starter = starterPiecesAsInputs().find((s) => s.slug === piece.slug);
				if (starter) {
					await upsertFirestorePiece({ ...starter, sold: nextSold }, 20);
				}
			}
			await updatePieceOverride(piece.slug, { sold: nextSold });
			await refreshInventoryAndGallery();
		} catch (err) {
			setInventoryMsg(err instanceof Error ? err.message : "Could not update piece status.");
		}
	};

	const handleToggleRack = async (piece: ReturnType<typeof listAllCatalogPieces>[number]) => {
		const nextRack = piece.showOnRack === false;
		setInventoryMsg(null);
		try {
			if (fsSlugs.has(piece.slug)) {
				await toggleFirestorePieceRack(piece.slug, nextRack);
			} else {
				const starter = starterPiecesAsInputs().find((s) => s.slug === piece.slug);
				if (starter) {
					await upsertFirestorePiece({ ...starter, showOnRack: nextRack }, 20);
				}
			}
			await updatePieceOverride(piece.slug, { showOnRack: nextRack });
			await refreshInventoryAndGallery();
		} catch (err) {
			setInventoryMsg(err instanceof Error ? err.message : "Could not update placement.");
		}
	};

	useEffect(() => {
		const syncCats = () =>
			setCategories(loadStoreCategories().filter((c) => c.id !== "all"));
		window.addEventListener("victory:categories-update", syncCats);
		return () => window.removeEventListener("victory:categories-update", syncCats);
	}, []);

	const handleStartEdit = (piece: ReturnType<typeof listAllCatalogPieces>[number]) => {
		setEditingPiece(piece);
		setEditTitle(piece.title);
		setEditCategory(piece.category ?? "jersey");
		setEditPrice(String(piece.price));
		setEditSize(piece.size ?? "L");
		setEditEra(piece.era ?? "Y2K");
		setEditCondition(piece.condition ?? "9/10");
		const isPants = piece.category === "pants" || (piece.measures && "waist" in piece.measures);
		setEditPitToPit(piece.measures && "pit_to_pit" in piece.measures ? piece.measures.pit_to_pit : "");
		setEditLength(piece.measures && "length" in piece.measures ? piece.measures.length : "");
		setEditWaist(isPants && piece.measures && "waist" in piece.measures ? piece.measures.waist : "");
		setEditInseam(isPants && piece.measures && "inseam" in piece.measures ? piece.measures.inseam : "");
		setEditShowOnRack(piece.showOnRack !== false);
		setEditDescription(piece.description ?? piece.title);
		setEditFrontPhoto(piece.photos?.[0] ?? `/catalog/${piece.slug}-front.webp`);
		setEditSidePhoto(piece.photos?.[1] ?? piece.photos?.[0] ?? "");
		setEditError(null);
	};

	const handleSaveEdit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!editingPiece || !editTitle.trim()) return;
		setSavingEdit(true);
		setEditError(null);
		const numPrice = Math.max(0, Math.round(Number(editPrice) || editingPiece.price));
		const allowRack = editShowOnRack && editCategory !== "gear" && editCategory !== "footwear";
		const front = editFrontPhoto.trim() || editingPiece.photos?.[0] || "/catalog/racing-stripe-football-jersey-front.webp";
		const side = editSidePhoto.trim() || front;
		const rest = (editingPiece.photos ?? []).slice(2);
		const updatedPhotos = [front, side, ...rest];

		const updatedPiece: CustomPieceInput = {
			slug: editingPiece.slug,
			title: editTitle.trim(),
			category: editCategory,
			showOnRack: allowRack,
			era: editEra.trim(),
			condition: editCondition.trim(),
			size: editSize.trim(),
			pitToPit: editPitToPit.trim(),
			length: editLength.trim(),
			waist: editCategory === "pants" ? editWaist.trim() : undefined,
			inseam: editCategory === "pants" ? editInseam.trim() : undefined,
			price: numPrice,
			sold: editingPiece.sold === true,
			description: editDescription.trim() || editTitle.trim(),
			photoUrl: front,
			photos: updatedPhotos,
		};

		try {
			await upsertFirestorePiece(updatedPiece, 1);
			await updatePieceOverride(editingPiece.slug, {
				title: updatedPiece.title,
				category: updatedPiece.category,
				price: updatedPiece.price,
				size: updatedPiece.size,
				era: updatedPiece.era,
				condition: updatedPiece.condition,
				showOnRack: updatedPiece.showOnRack,
				description: updatedPiece.description,
				photos: updatedPiece.photos,
			});
			await refreshInventoryAndGallery();
			setInventoryMsg(`Saved changes to "${updatedPiece.title}"!`);
			setEditingPiece(null);
		} catch (err) {
			setEditError(err instanceof Error ? err.message : "Could not save changes to Firebase.");
		} finally {
			setSavingEdit(false);
		}
	};

	const handleDelete = async (slug: string, pieceTitle: string) => {
		const ok = window.confirm(`Permanently remove "${pieceTitle}" from the store catalog?`);
		if (!ok) return;
		setInventoryMsg(null);
		try {
			if (fsSlugs.has(slug)) {
				await deleteFirestorePiece(slug);
			}
			await removeCustomPiece(slug);
			await updatePieceOverride(slug, { hidden: true });
			await refreshInventoryAndGallery();
			setInventoryMsg(`"${pieceTitle}" has been removed from catalog.`);
		} catch (err) {
			setInventoryMsg(err instanceof Error ? err.message : "Could not remove piece.");
		}
	};

	const handleSyncStarter = async () => {
		setSyncingStarter(true);
		setInventoryMsg(null);
		try {
			const starters = starterPiecesAsInputs();
			for (let i = 0; i < starters.length; i += 1) {
				const item = starters[i];
				if (!item) continue;
				if (!fsSlugs.has(item.slug)) {
					await upsertFirestorePiece(item, (i + 1) * 10);
				}
			}
			await refreshInventoryAndGallery();
			setInventoryMsg("Starter catalog synced to Firebase Firestore.");
		} catch (err) {
			setInventoryMsg(err instanceof Error ? err.message : "Could not sync starter catalog.");
		} finally {
			setSyncingStarter(false);
		}
	};

	const handleAddGalleryPhoto = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!galleryTitle.trim() || !galleryImage.trim()) return;
		setGalleryError(null);
		const photo = {
			id: `gal-${Date.now()}`,
			title: galleryTitle.trim(),
			caption: galleryCaption.trim() || "Inside Victory Sports",
			src: galleryImage.trim(),
			area: "Showroom Upload",
		};
		try {
			await addFirestoreGalleryPhoto(photo);
			try {
				const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
				const existing = raw ? JSON.parse(raw) : [];
				const next = [photo, ...(Array.isArray(existing) ? existing : [])];
				window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
			} catch {}
			setGallerySaved(true);
			setGalleryTitle("");
			setGalleryCaption("");
			setGalleryImage("");
			window.dispatchEvent(new Event("victory:admin-update"));
		} catch (err) {
			setGalleryError(err instanceof Error ? err.message : "Could not upload gallery photo to Firebase.");
		}
	};

	const allPreviewPhotos = [
		frontPhoto.trim(),
		sidePhoto.trim(),
		backPhoto.trim(),
		...extraPhotos,
	].filter(Boolean);

	return (
		<>
			<div className="ad-card">
				<h2>Add a new piece to Firebase Catalog</h2>
				<p>
					Upload or paste URLs for Front (shown on All Products & Rack hover), Side (rack rail
					profile), Back, and extra close-up photos. Published pieces sync live for all visitors.
				</p>

				{pieceError ? (
					<div className="ad-status" data-tone="bad" role="alert" style={{ marginBottom: 16 }}>
						{pieceError}
					</div>
				) : null}

				{successSlug ? (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 16 }}>
						Piece published to Firebase!{" "}
						<a href={`/piece/${successSlug}`} target="_blank" rel="noreferrer">
							Open extended product page ↗
						</a>{" "}
						·{" "}
						<a href="/collections/all" target="_blank" rel="noreferrer">
							View All Products ↗
						</a>
					</div>
				) : null}

				<form onSubmit={(e) => void handleSubmit(e)} style={{ display: "grid", gap: 16, marginTop: 16 }}>
					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 2, minWidth: 220 }}>
							<label htmlFor="piece-title">Piece title</label>
							<input
								id="piece-title"
								className="ad-input"
								type="text"
								required
								placeholder="e.g. Retro Brazil #10 Match Jersey"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1, minWidth: 140 }}>
							<label htmlFor="piece-cat">Category</label>
							<select
								id="piece-cat"
								className="ad-select"
								value={category}
								onChange={(e) => {
									const nextCat = e.target.value;
									setCategory(nextCat);
									setShowOnRack(nextCat !== "gear" && nextCat !== "footwear");
								}}
							>
								{categories.map((c) => (
									<option key={c.id} value={c.id}>
										{c.label}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="ad-field" style={{ margin: 0 }}>
						<label htmlFor="piece-placement">Where should this piece appear?</label>
						<div className="ad-row" style={{ gap: 8, flexWrap: "wrap" }}>
							<button
								type="button"
								className="ad-button ad-button-sm"
								data-kind={showOnRack && category !== "gear" && category !== "footwear" ? undefined : "quiet"}
								disabled={category === "gear" || category === "footwear"}
								onClick={() => setShowOnRack(true)}
							>
								Home Page Rack (Animated) + All Products
							</button>
							<button
								type="button"
								className="ad-button ad-button-sm"
								data-kind={!showOnRack || category === "gear" || category === "footwear" ? undefined : "quiet"}
								onClick={() => setShowOnRack(false)}
							>
								All Products Only
							</button>
						</div>
						<p className="ad-hint" style={{ marginTop: 6 }}>
							{category === "gear" || category === "footwear"
								? "Gear & Footwear list directly in All Products (and on their dedicated shop tabs)."
								: showOnRack
									? "Home Rack pieces hang on the spinning rail (up to 12 items) AND show in All Products. Upload 2 transparent PNG cutouts (Front + Side profile) for the best turn animation — or upload 1 Front cutout and it auto-folds on the rail."
									: "This piece skips the Home Page rail and appears directly in All Products & category filters. Only 1 Front photo is required."}
						</p>
					</div>

					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1 }}>
							<label htmlFor="piece-era">Era / Spec</label>
							<input
								id="piece-era"
								className="ad-input"
								type="text"
								placeholder="Y2K, ’90s, FIFA Spec"
								value={era}
								onChange={(e) => setEra(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1 }}>
							<label htmlFor="piece-condition">Condition</label>
							<input
								id="piece-condition"
								className="ad-input"
								type="text"
								placeholder="9/10 or New"
								value={condition}
								onChange={(e) => setCondition(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1 }}>
							<label htmlFor="piece-size">Size</label>
							<input
								id="piece-size"
								className="ad-input"
								type="text"
								placeholder="S, M, L, XL"
								value={size}
								onChange={(e) => setSize(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1 }}>
							<label htmlFor="piece-price">Price (UGX)</label>
							<input
								id="piece-price"
								className="ad-input"
								type="number"
								placeholder="145000"
								value={price}
								onChange={(e) => setPrice(e.target.value)}
							/>
						</div>
					</div>

					{category === "pants" ? (
						<div className="ad-row" style={{ gap: 12 }}>
							<div className="ad-field" style={{ flex: 1 }}>
								<label htmlFor="piece-waist">Waist (in)</label>
								<input
									id="piece-waist"
									className="ad-input"
									type="text"
									value={waist}
									onChange={(e) => setWaist(e.target.value)}
								/>
							</div>
							<div className="ad-field" style={{ flex: 1 }}>
								<label htmlFor="piece-inseam">Inseam (in)</label>
								<input
									id="piece-inseam"
									className="ad-input"
									type="text"
									value={inseam}
									onChange={(e) => setInseam(e.target.value)}
								/>
							</div>
						</div>
					) : category !== "gear" ? (
						<div className="ad-row" style={{ gap: 12 }}>
							<div className="ad-field" style={{ flex: 1 }}>
								<label htmlFor="piece-pit">Pit to pit (in)</label>
								<input
									id="piece-pit"
									className="ad-input"
									type="text"
									placeholder="23"
									value={pitToPit}
									onChange={(e) => setPitToPit(e.target.value)}
								/>
							</div>
							<div className="ad-field" style={{ flex: 1 }}>
								<label htmlFor="piece-length">Length (in)</label>
								<input
									id="piece-length"
									className="ad-input"
									type="text"
									placeholder="28"
									value={length}
									onChange={(e) => setLength(e.target.value)}
								/>
							</div>
						</div>
					) : null}

					<div className="ad-section" style={{ marginTop: 4 }}>
						<h3>
							{showOnRack && category !== "gear" && category !== "footwear"
								? "Product Photos (2 Transparent Cutouts Recommended for Rack Animation)"
								: "Product Photos (1 Front Photo Required + Optional Extra Views)"}
						</h3>
						<div style={{ display: "grid", gap: 12 }}>
							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="piece-front">
									1. Front Photo (Required — Card, PDP &amp; Rack Turned Forward)
								</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-front"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder="Upload PNG/WebP or paste image URL..."
										value={frontPhoto}
										onChange={(e) => setFrontPhoto(e.target.value)}
									/>
									<input
										type="file"
										accept="image/*"
										aria-label="Upload front photo"
										onChange={(e) => void handleSingleUpload(e.target.files?.[0], setFrontPhoto)}
									/>
								</div>
							</div>

							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="piece-side">
									2. Side Profile Photo (Recommended for Home Rack spin — transparent PNG on same hanger)
								</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-side"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder={
											showOnRack
												? "Upload 90° side profile (or leave blank to auto-fold Front)"
												: "Optional side view (not needed for All Products Only)"
										}
										value={sidePhoto}
										onChange={(e) => setSidePhoto(e.target.value)}
									/>
									<input
										type="file"
										accept="image/*"
										aria-label="Upload side photo"
										onChange={(e) => void handleSingleUpload(e.target.files?.[0], setSidePhoto)}
									/>
								</div>
							</div>

							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="piece-back">3. Back View Photo (Extended product page)</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-back"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder="Optional back print / jersey number view"
										value={backPhoto}
										onChange={(e) => setBackPhoto(e.target.value)}
									/>
									<input
										type="file"
										accept="image/*"
										aria-label="Upload back photo"
										onChange={(e) => void handleSingleUpload(e.target.files?.[0], setBackPhoto)}
									/>
								</div>
							</div>

							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="piece-extra-url">4. Additional Gallery Photos (Crests, tags, stitching)</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-extra-url"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder="Paste extra image URL and click Add"
										value={extraUrlInput}
										onChange={(e) => setExtraUrlInput(e.target.value)}
									/>
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind="quiet"
										onClick={() => {
											if (!extraUrlInput.trim()) return;
											setExtraPhotos((prev) => [...prev, extraUrlInput.trim()]);
											setExtraUrlInput("");
										}}
									>
										Add URL
									</button>
									<input
										type="file"
										accept="image/*"
										multiple
										aria-label="Upload extra gallery photos"
										onChange={(e) => void handleMultiUpload(e.target.files)}
									/>
								</div>
							</div>

							{allPreviewPhotos.length > 0 ? (
								<div className="ad-photos" style={{ marginTop: 4 }}>
									{allPreviewPhotos.map((src, idx) => (
										<div
											key={`${src.slice(0, 24)}-${idx}`}
											className="ad-photo"
											aria-pressed="true"
											style={{ cursor: "default" }}
										>
											<img src={src} alt={`Preview ${idx + 1}`} style={{ objectFit: "contain" }} />
											<span className="ad-photo-mark">{idx + 1}</span>
										</div>
									))}
								</div>
							) : null}
						</div>
					</div>

					<div className="ad-field">
						<label htmlFor="piece-desc">Description & details</label>
						<textarea
							id="piece-desc"
							className="ad-input ad-textarea"
							style={{ minHeight: 96 }}
							placeholder="Crest details, fabric, stitching, flaws..."
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
					</div>

					<button type="submit" className="ad-button" disabled={savingPiece}>
						{savingPiece
							? "Publishing to Firebase..."
							: showOnRack && category !== "gear" && category !== "footwear"
								? "Publish to Home Rack & All Products"
								: "Publish to All Products"}
					</button>
				</form>
			</div>

			<div className="ad-card">
				<div className="ad-row ad-between" style={{ marginBottom: 8 }}>
					<h2>Live Store Inventory ({catalogItems.length})</h2>
					<button
						type="button"
						className="ad-button ad-button-sm"
						data-kind="quiet"
						disabled={syncingStarter}
						onClick={() => void handleSyncStarter()}
					>
						{syncingStarter ? "Syncing..." : "Sync Starter Pieces to Firebase"}
					</button>
				</div>
				<p className="ad-hint">
					Edit pieces, toggle between Available and Sold, or move apparel between Home Rack and All Products Only.
				</p>
				{inventoryMsg ? (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 12 }}>
						{inventoryMsg}
					</div>
				) : null}

				{editingPiece ? (
					<div
						style={{
							padding: 16,
							background: "var(--ad-soft)",
							borderRadius: 10,
							margin: "16px 0",
							border: "1px solid var(--ad-line)",
						}}
					>
						<div className="ad-row ad-between" style={{ marginBottom: 12 }}>
							<h3 style={{ margin: 0 }}>Edit Piece: {editingPiece.title}</h3>
							<button
								type="button"
								className="ad-link-button"
								onClick={() => setEditingPiece(null)}
							>
								✕ Cancel Edit
							</button>
						</div>
						{editError ? (
							<div className="ad-status" data-tone="bad" style={{ marginBottom: 12 }}>
								{editError}
							</div>
						) : null}
						<form onSubmit={handleSaveEdit} style={{ display: "grid", gap: 12 }}>
							<div className="ad-row" style={{ gap: 12 }}>
								<div className="ad-field" style={{ flex: 2, margin: 0 }}>
									<label htmlFor="edit-piece-title">Piece Title</label>
									<input
										id="edit-piece-title"
										className="ad-input"
										required
										value={editTitle}
										onChange={(e) => setEditTitle(e.target.value)}
									/>
								</div>
								<div className="ad-field" style={{ flex: 1, margin: 0 }}>
									<label htmlFor="edit-piece-cat">Category</label>
									<select
										id="edit-piece-cat"
										className="ad-select"
										value={editCategory}
										onChange={(e) => {
											setEditCategory(e.target.value);
											setEditShowOnRack(e.target.value !== "gear" && e.target.value !== "footwear");
										}}
									>
										{categories.map((c) => (
											<option key={c.id} value={c.id}>
												{c.label}
											</option>
										))}
									</select>
								</div>
							</div>

							<div className="ad-row" style={{ gap: 12 }}>
								<div className="ad-field" style={{ flex: 1, margin: 0 }}>
									<label htmlFor="edit-piece-price">Price (UGX)</label>
									<input
										id="edit-piece-price"
										className="ad-input"
										type="number"
										value={editPrice}
										onChange={(e) => setEditPrice(e.target.value)}
									/>
								</div>
								<div className="ad-field" style={{ flex: 1, margin: 0 }}>
									<label htmlFor="edit-piece-size">Size</label>
									<input
										id="edit-piece-size"
										className="ad-input"
										value={editSize}
										onChange={(e) => setEditSize(e.target.value)}
									/>
								</div>
								<div className="ad-field" style={{ flex: 1, margin: 0 }}>
									<label htmlFor="edit-piece-era">Era / Spec</label>
									<input
										id="edit-piece-era"
										className="ad-input"
										value={editEra}
										onChange={(e) => setEditEra(e.target.value)}
									/>
								</div>
								<div className="ad-field" style={{ flex: 1, margin: 0 }}>
									<label htmlFor="edit-piece-cond">Condition</label>
									<input
										id="edit-piece-cond"
										className="ad-input"
										value={editCondition}
										onChange={(e) => setEditCondition(e.target.value)}
									/>
								</div>
							</div>

							{editCategory === "pants" ? (
								<div className="ad-row" style={{ gap: 12 }}>
									<div className="ad-field" style={{ flex: 1, margin: 0 }}>
										<label htmlFor="edit-piece-waist">Waist (in)</label>
										<input
											id="edit-piece-waist"
											className="ad-input"
											value={editWaist}
											onChange={(e) => setEditWaist(e.target.value)}
										/>
									</div>
									<div className="ad-field" style={{ flex: 1, margin: 0 }}>
										<label htmlFor="edit-piece-inseam">Inseam (in)</label>
										<input
											id="edit-piece-inseam"
											className="ad-input"
											value={editInseam}
											onChange={(e) => setEditInseam(e.target.value)}
										/>
									</div>
								</div>
							) : editCategory !== "gear" ? (
								<div className="ad-row" style={{ gap: 12 }}>
									<div className="ad-field" style={{ flex: 1, margin: 0 }}>
										<label htmlFor="edit-piece-pit">Pit to Pit (in)</label>
										<input
											id="edit-piece-pit"
											className="ad-input"
											value={editPitToPit}
											onChange={(e) => setEditPitToPit(e.target.value)}
										/>
									</div>
									<div className="ad-field" style={{ flex: 1, margin: 0 }}>
										<label htmlFor="edit-piece-len">Length (in)</label>
										<input
											id="edit-piece-len"
											className="ad-input"
											value={editLength}
											onChange={(e) => setEditLength(e.target.value)}
										/>
									</div>
								</div>
							) : null}

							<div className="ad-row" style={{ gap: 8, alignItems: "center" }}>
								<span style={{ fontSize: 13, fontWeight: 600 }}>Home Page Rack:</span>
								<button
									type="button"
									className="ad-button ad-button-sm"
									data-kind={editShowOnRack ? undefined : "quiet"}
									disabled={editCategory === "gear" || editCategory === "footwear"}
									onClick={() => setEditShowOnRack(true)}
								>
									On Home Rack
								</button>
								<button
									type="button"
									className="ad-button ad-button-sm"
									data-kind={!editShowOnRack ? undefined : "quiet"}
									onClick={() => setEditShowOnRack(false)}
								>
									All Products Only
								</button>
							</div>

							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="edit-piece-desc">Description</label>
								<textarea
									id="edit-piece-desc"
									className="ad-input ad-textarea"
									style={{ minHeight: 70 }}
									value={editDescription}
									onChange={(e) => setEditDescription(e.target.value)}
								/>
							</div>

							<div className="ad-row" style={{ gap: 10, marginTop: 6 }}>
								<button type="submit" className="ad-button" disabled={savingEdit}>
									{savingEdit ? "Saving Changes..." : "Save Changes to Firebase"}
								</button>
								<button
									type="button"
									className="ad-button"
									data-kind="quiet"
									onClick={() => setEditingPiece(null)}
								>
									Cancel
								</button>
							</div>
						</form>
					</div>
				) : null}

				<ul className="ad-orders">
					{catalogItems.map((item) => {
						const thumb = item.photos?.[0] ?? `/catalog/${item.slug}-front.webp`;
						const canRack = item.category !== "gear" && item.category !== "footwear";
						const onRack = canRack && item.showOnRack !== false;
						return (
							<li key={item.slug} className="ad-order" style={{ alignItems: "center" }}>
								<div className="ad-row" style={{ gap: 12, flex: 1 }}>
									<img
										src={thumb}
										alt=""
										style={{ width: 44, height: 44, objectFit: "contain", borderRadius: 6, background: "var(--ad-soft)" }}
									/>
									<div>
										<p className="ad-order-title">
											<strong>{item.title}</strong> · {money(item.price, UGX)}
										</p>
										<p className="ad-small">
											{item.size} · {item.era} · {onRack ? "Home Rack + All" : "All Products Only"} ·{" "}
											{fsSlugs.has(item.slug) ? "Firebase" : "Starter"}
										</p>
									</div>
								</div>
								<div className="ad-order-actions">
									{canRack ? (
										<button
											type="button"
											className="ad-button ad-button-sm"
											data-kind="quiet"
											onClick={() => void handleToggleRack(item)}
										>
											{onRack ? "Remove from Rack" : "Add to Rack"}
										</button>
									) : null}
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind={item.sold ? undefined : "quiet"}
										onClick={() => void handleToggleSold(item)}
									>
										{item.sold ? "Mark Available" : "Mark Sold"}
									</button>
									<button
										type="button"
										className="ad-button ad-button-sm"
										data-kind="quiet"
										onClick={() => handleStartEdit(item)}
									>
										Edit
									</button>
									<button
										type="button"
										className="ad-link-button"
										style={{ color: "#d93838" }}
										onClick={() => void handleDelete(item.slug, item.title)}
									>
										Remove
									</button>
								</div>
							</li>
						);
					})}
				</ul>
			</div>

			<div className="ad-card">
				<h2>Add Store Interior Gallery Photo</h2>
				<p>Upload new photos of how Victory Sports looks inside to appear on /gallery.</p>
				{galleryError ? (
					<div className="ad-status" data-tone="bad" role="alert" style={{ marginBottom: 12 }}>
						{galleryError}
					</div>
				) : null}
				{gallerySaved ? (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 12 }}>
						Added to Firebase Store Gallery! <a href="/gallery" target="_blank" rel="noreferrer">View Gallery ↗</a>
					</div>
				) : null}
				<form onSubmit={(e) => void handleAddGalleryPhoto(e)} style={{ display: "grid", gap: 12 }}>
					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="gal-title">Area Title</label>
							<input
								id="gal-title"
								className="ad-input"
								required
								placeholder="e.g. Match Kit Wall"
								value={galleryTitle}
								onChange={(e) => setGalleryTitle(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="gal-caption">Short Caption</label>
							<input
								id="gal-caption"
								className="ad-input"
								placeholder="Latest arrivals at Shop A2-144"
								value={galleryCaption}
								onChange={(e) => setGalleryCaption(e.target.value)}
							/>
						</div>
					</div>
					<div className="ad-row" style={{ gap: 8 }}>
						<input
							className="ad-input"
							style={{ flex: 1 }}
							type="text"
							placeholder="Paste gallery image URL or upload file..."
							value={galleryImage}
							onChange={(e) => setGalleryImage(e.target.value)}
						/>
						<input
							type="file"
							accept="image/*"
							aria-label="Upload gallery image"
							onChange={(e) => void handleSingleUpload(e.target.files?.[0], setGalleryImage)}
						/>
						<button type="submit" className="ad-button">
							Add to Gallery
						</button>
					</div>
				</form>
			</div>

			<div className="ad-card">
				<details className="ad-more">
					<summary>AI Agent Prompt & Step-by-Step Guide for New Rack Product Photos</summary>
					<p className="ad-hint">
						Copy this prompt when sending a photo of any new jersey, shirt, or pants to an AI
						agent so the front & side cutouts match the store rail cleanly:
					</p>
					<pre className="ad-pre">{PRODUCT_PHOTO_PROMPT}</pre>
					<button
						type="button"
						className="ad-button ad-button-sm"
						data-kind="quiet"
						onClick={() => {
							void navigator.clipboard.writeText(PRODUCT_PHOTO_PROMPT);
							setCopiedPrompt(true);
							setTimeout(() => setCopiedPrompt(false), 2000);
						}}
					>
						{copiedPrompt ? "Copied prompt!" : "Copy AI Prompt"}
					</button>
				</details>
			</div>
		</>
	);
}
