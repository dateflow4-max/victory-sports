import { createFileRoute } from "@tanstack/react-router";
import { tabTitle } from "../custom/store";
import { FootwearStudio } from "../shop/ui/FootwearStudio";

export const Route = createFileRoute("/footwear")({
	head: () => ({
		meta: tabTitle("Footwear & Jewelry"),
	}),
	component: FootwearStudio,
});
