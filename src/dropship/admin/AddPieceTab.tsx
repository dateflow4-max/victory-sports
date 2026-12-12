import { useCallback, useEffect, useState } from "react";
import { addDevPiece } from "../../shop/dev-catalog";

const GALLERY_STORAGE_KEY = "victory_store_gallery";



const PRODUCT_PHOTO_PROMPT = `Use the attached product photo as an exact visual reference. Do not alter the garment colors, logos, numbers, stitching, fabric pattern, or proportions.

Generate TWO separate e-commerce cutout photos for a vintage rack store:

1) FRONT VIEW (<slug>-front):
The exact garment hanging straight-on facing the camera on a slim wooden clothes hanger (top silver hook centered at the top edge). Natural hang with realistic fabric drape and shadows. Solid flat pure white background (#FFFFFF), zero studio props, zero floor/wall shadows, zero mannequins or people. Full garment plus hanger hook inside the frame with small even margin.

2) SIDE PROFILE (<slug>-side):
The exact same garment on the exact same wooden hanger, rotated 90 degrees into a narrow side-on profile as seen hanging compressed on a store rail (one sleeve and side seam facing the camera cleanly, narrow vertical silhouette matching standard rack jackets/shirts). Solid flat pure white background (#FFFFFF), zero props or wall shadows, full garment and hook inside the frame.`;

async function compressImageFile(file: File, maxDim = 920): Promise<string> {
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
				resolve(canvas.toDataURL(hasAlpha ? "image/webp" : "image/jpeg", 0.86));
			};
			img.src = String(reader.result ?? "");
		};
		reader.readAsDataURL(file);
	});
}

export function AddPieceTab() {
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("jersey");
	const [era, setEra] = useState("Y2K");
	const [condition, setCondition] = useState("9/10");
	const [size, setSize] = useState("L");
	const [pitToPit, setPitToPit] = useState("23");
	const [length, setLength] = useState("28");
	const [waist, setWaist] = useState("32");
	const [inseam, setInseam] = useState("30");
	const [price, setPrice] = useState("145");
	const [description, setDescription] = useState("");

	// Multi-image support
	const [frontPhoto, setFrontPhoto] = useState("/catalog/racing-stripe-football-jersey-front.webp");
	const [sidePhoto, setSidePhoto] = useState("");
	const [backPhoto, setBackPhoto] = useState("");
	const [extraPhotos, setExtraPhotos] = useState<string[]>([]);
	const [extraUrlInput, setExtraUrlInput] = useState("");
	const [successSlug, setSuccessSlug] = useState<string | null>(null);
	const [copiedPrompt, setCopiedPrompt] = useState(false);

	// Store Gallery uploader state
	const [galleryTitle, setGalleryTitle] = useState("");
	const [galleryCaption, setGalleryCaption] = useState("");
	const [galleryImage, setGalleryImage] = useState("");
	const [gallerySaved, setGallerySaved] = useState(false);
	const refreshInventoryAndGallery = useCallback(() => {
		try {
			const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
			if (!raw) {
				// no-op
			}
		} catch {}
	}, []);

	useEffect(() => {
		refreshInventoryAndGallery();
		const onUpdate = () => refreshInventoryAndGallery();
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
		for (const file of Array.from(files).slice(0, 8)) {
			const dataUrl = await compressImageFile(file);
			urls.push(dataUrl);
		}
		setExtraPhotos((prev) => [...prev, ...urls]);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!title.trim()) return;
		const slug = title
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "");
		const numPrice = Number(price) || 100;
		const front = frontPhoto.trim() || "/catalog/racing-stripe-football-jersey-front.webp";
		const side = sidePhoto.trim() || front;
		const orderedPhotos = [
			front,
			side,
			...(backPhoto.trim() ? [backPhoto.trim()] : []),
			...extraPhotos.map((u) => u.trim()).filter(Boolean),
		];

		await addDevPiece({
			slug,
			title: title.trim(),
			category,
			era: era.trim(),
			condition: condition.trim(),
			size: size.trim(),
			pitToPit: pitToPit.trim(),
			length: length.trim(),
			waist: category === "pants" ? waist.trim() : undefined,
			inseam: category === "pants" ? inseam.trim() : undefined,
			price: numPrice,
			description: description.trim() || title.trim(),
			photoUrl: front,
			photos: orderedPhotos,
		});

		setSuccessSlug(slug);
		setTitle("");
		setDescription("");
		setBackPhoto("");
		setExtraPhotos([]);
		refreshInventoryAndGallery();
	};

	const handleAddGalleryPhoto = (e: React.FormEvent) => {
		e.preventDefault();
		if (!galleryTitle.trim() || !galleryImage.trim()) return;
		try {
			const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
			const existing = raw ? JSON.parse(raw) : [];
			const next = [
				{
					id: `gal-${Date.now()}`,
					title: galleryTitle.trim(),
					caption: galleryCaption.trim() || "Inside Victory Sports",
					src: galleryImage.trim(),
				},
				...(Array.isArray(existing) ? existing : []),
			];
			window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
			setGallerySaved(true);
			setGalleryTitle("");
			setGalleryCaption("");
			setGalleryImage("");
			refreshInventoryAndGallery();
			window.dispatchEvent(new Event("victory:admin-update"));
		} catch {
			// ignore storage error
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
				<h2>Add a new piece (Multi-image)</h2>
				<p>
					Upload or paste URLs for Front (shown on All Products & Rack hover), Side (rack rail
					profile), Back, and extra close-up photos. All photos appear in the piece's extended
					product view.
				</p>

				{successSlug ? (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 16 }}>
						Piece published to Victory Sports!{" "}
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
								onChange={(e) => setCategory(e.target.value)}
							>
								<option value="jersey">Jersey</option>
								<option value="shirt">Shirt / Top</option>
								<option value="pants">Pants</option>
								<option value="outerwear">Jacket / Outerwear</option>
								<option value="footwear">Footwear</option>
							</select>
						</div>
					</div>

					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1 }}>
							<label htmlFor="piece-era">Era</label>
							<input
								id="piece-era"
								className="ad-input"
								type="text"
								placeholder="Y2K, ’90s, ’80s"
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
								placeholder="9/10"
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
							<label htmlFor="piece-price">Price ($)</label>
							<input
								id="piece-price"
								className="ad-input"
								type="number"
								placeholder="145"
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
					) : (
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
					)}

					<div className="ad-section" style={{ marginTop: 4 }}>
						<h3>Product Photos (Front, Side, Back & Extended Gallery)</h3>
						<div style={{ display: "grid", gap: 12 }}>
							<div className="ad-field" style={{ margin: 0 }}>
								<label htmlFor="piece-front">1. Front Photo (Required — Grid & Rack Hover)</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-front"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder="/catalog/... or https://..."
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
								<label htmlFor="piece-side">2. Side Profile Photo (Rack hanging view — optional)</label>
								<div className="ad-row" style={{ gap: 8 }}>
									<input
										id="piece-side"
										className="ad-input"
										style={{ flex: 1 }}
										type="text"
										placeholder="Leave blank to reuse Front photo"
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

					<button type="submit" className="ad-button">
						Publish to Rack & All Products
					</button>
				</form>
			</div>

			<div className="ad-card">
				<h2>Add Store Interior Gallery Photo</h2>
				<p>Upload new photos of how Victory Sports looks inside to appear on /gallery.</p>
				{gallerySaved ? (
					<div className="ad-status" data-tone="good" style={{ marginBottom: 12 }}>
						Added to Store Gallery! <a href="/gallery" target="_blank" rel="noreferrer">View Gallery ↗</a>
					</div>
				) : null}
				<form onSubmit={handleAddGalleryPhoto} style={{ display: "grid", gap: 12 }}>
					<div className="ad-row" style={{ gap: 12 }}>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="gal-title">Area Title</label>
							<input
								id="gal-title"
								className="ad-input"
								required
								placeholder="e.g. Match Kit Pressing Bar"
								value={galleryTitle}
								onChange={(e) => setGalleryTitle(e.target.value)}
							/>
						</div>
						<div className="ad-field" style={{ flex: 1, margin: 0 }}>
							<label htmlFor="gal-caption">Short Caption</label>
							<input
								id="gal-caption"
								className="ad-input"
								placeholder="Custom numbers pressed same-day"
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
					<ol className="ad-list" style={{ marginTop: 14 }}>
						<li>Upload or attach your original garment photo + paste the prompt above.</li>
						<li>
							Ask the agent to replace solid <code>#FFFFFF</code> background with transparent alpha
							(anti-aliased edge) and crop tightly around the garment + hanger hook, scaled to{" "}
							<code>1000px</code> tall WebP (<code>&lt;slug&gt;-front.webp</code> and{" "}
							<code>&lt;slug&gt;-side.webp</code>).
						</li>
						<li>
							If replacing a static 360-frame product slot, set <code>hasFrames = false</code> for
							that slug in <code>src/shop/dev-catalog.ts</code> so the rail only swaps cleanly
							between side and front.
						</li>
						<li>
							Upload both WebPs (plus any Back or Detail shots) in the Multi-image form above.
						</li>
					</ol>
				</details>
			</div>
		</>
	);
}
