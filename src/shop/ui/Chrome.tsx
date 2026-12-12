import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SHOP } from "../../custom/shop.config";
import { STORE_CONFIG } from "../../custom/store.config";

// The storefront's announcement bar, header and footer. Nothing here links
// to /admin: the owner reaches it by its address.

const SCROLL_FADE_SELECTOR = [
	"[data-fade]",
	".m-sec-head",
	".m-review",
	".m-signup-copy",
	".gl-head",
	".gl-main-box",
	".gl-card",
	".fw-top",
	".fw-shelf-card",
	".g-head",
	".g-card",
	".p-name",
	".p-promises",
	".p-strip",
	".m-foot-links",
].join(", ");

function useScrollFade() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	useEffect(() => {
		if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (reduceMotion) return;

		const observed = new WeakSet<Element>();
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						entry.target.classList.add("vs-visible");
					} else {
						entry.target.classList.remove("vs-visible");
					}
				}
			},
			{ threshold: 0.06, rootMargin: "-16px 0px -24px 0px" },
		);

		const wireAll = () => {
			const vh = window.innerHeight || 800;
			const nodes = document.querySelectorAll(SCROLL_FADE_SELECTOR);
			nodes.forEach((el) => {
				if (
					el.closest(".cj-viewport, .fw-viewport, .r-rack, .r-pdp, .m-bag, .m-head") ||
					observed.has(el)
				) {
					return;
				}
				observed.add(el);
				el.classList.add("vs-scroll-fade");
				const rect = el.getBoundingClientRect();
				if (rect.top < vh * 0.96 && rect.bottom > 16) {
					el.classList.add("vs-visible");
				}
				observer.observe(el);
			});
		};

		const timer = window.setTimeout(wireAll, 300);

		const mainEl = document.querySelector(".dc main") ?? document.body;
		const mut = new MutationObserver(() => {
			wireAll();
		});
		mut.observe(mainEl, { childList: true, subtree: true });

		return () => {
			window.clearTimeout(timer);
			mut.disconnect();
			observer.disconnect();
		};
	}, [pathname]);
}

export function AnnouncementBar() {
	const claims = STORE_CONFIG.announcement;
	if (claims.length === 0) return null;
	return (
		<div className="m-bar">
			{claims.map((claim) => (
				<span key={claim}>{claim}</span>
			))}
		</div>
	);
}

/** The store's logo: its mark (store.config.ts `logo`) beside its name. */
export function Lockup(props: { name: string }) {
	const { lowercase, stacked } = STORE_CONFIG.logo;
	const name = lowercase ? props.name.toLowerCase() : props.name;
	return (
		<span className="m-lockup">
			<img
				src="/brand/logo.png"
				alt="Victory Sports Hub Logo"
				className="m-mark"
				style={{
					width: 32,
					height: 32,
					borderRadius: "50%",
					objectFit: "cover",
					border: "1.5px solid rgba(0, 255, 102, 0.45)",
					boxShadow: "0 0 10px rgba(0, 255, 102, 0.35)",
				}}
			/>
			<span style={{ color: "#121212" }}>{stacked ? name.replace(" ", "\n") : name}</span>
		</span>
	);
}

function MenuIcon(props: { open: boolean }) {
	return (
		<svg className={props.open ? "m-burger is-open" : "m-burger"} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
			<path className="b1" d="M3 7h18" />
			<path className="b2" d="M3 12h18" />
			<path className="b3" d="M3 17h18" />
		</svg>
	);
}

function NavLinks(props: { onPick?: () => void }) {
	return (
		<>
			{SHOP.nav.map((link) =>
				"params" in link ? (
					<Link key={link.label} to={link.to} params={link.params} onClick={props.onPick}>
						<span>{link.label}</span>
					</Link>
				) : (
					<Link key={link.label} to={link.to} onClick={props.onPick}>
						<span>{link.label}</span>
					</Link>
				),
			)}
		</>
	);
}

export function ShopHeader(props: {
	storeName: string;
	cartCount: number;
	onCartOpen: () => void;
}) {
	const [menu, setMenu] = useState(false);
	useScrollFade();

	return (
		<header className="m-head">
			<div className="m-head-row">
				<button type="button" className="m-icon m-menu-btn" aria-expanded={menu} aria-label={menu ? "Close menu" : "Open menu"} onClick={() => setMenu(!menu)}>
					<MenuIcon open={menu} />
				</button>
				<nav className="m-nav" aria-label="Shop">
					<NavLinks />
				</nav>
				<Link to="/" className="m-brand" aria-label={`${props.storeName} home`} onClick={() => setMenu(false)}>
					<Lockup name={props.storeName} />
				</Link>
				<div className="m-actions">
					<button type="button" className="m-bag-btn" onClick={props.onCartOpen} aria-label={`Open bag, ${props.cartCount} items`}>
						Bag ({props.cartCount})
					</button>
				</div>
			</div>
			<div className={menu ? "m-mobile-wrap is-open" : "m-mobile-wrap"} aria-hidden={!menu}>
				<div className="m-mobile-inner">
					<nav className="m-mobile-nav" aria-label="Shop">
						<NavLinks onPick={() => setMenu(false)} />
					</nav>
				</div>
			</div>
		</header>
	);
}

const SOCIAL_NAMES = { instagram: "Instagram", tiktok: "TikTok", pinterest: "Pinterest" } as const;

export function ShopFooter(props: { storeName: string }) {
	const socials = Object.entries(SHOP.footer.socials).filter(([, href]) => href.trim());
	// shop: one row of links, the © line and the socials; nothing decorative.
	return (
		<footer className="m-foot">
			<nav className="m-foot-links" aria-label="Help">
				<Link to="/collections/$label" params={{ label: "all" }}>Products</Link>
				<Link to="/customize">Custom Jerseys</Link>
				<Link to="/footwear">Footwear</Link>
				<Link to="/gallery">Gallery</Link>
				<Link to="/track">Track your order</Link>
				<a href="/policies/shipping-policy">Shipping</a>
				<a href="/policies/refund-policy">Returns</a>
				<Link to="/pages/about-us">About</Link>
				<Link to="/pages/contact">Contact</Link>
				<a href="/policies/privacy-policy">Privacy</a>
				<a href="/policies/terms-of-service">Terms</a>
			</nav>
			<div className="m-foot-base">
				<span>
					© {new Date().getFullYear()} {props.storeName}
				</span>
				<nav aria-label="Follow">
					{socials.map(([name, href]) => (
						<a key={name} href={href} target="_blank" rel="noreferrer">
							{SOCIAL_NAMES[name as keyof typeof SOCIAL_NAMES] ?? name}
						</a>
					))}
				</nav>
			</div>
		</footer>
	);
}
