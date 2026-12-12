import { createFileRoute } from "@tanstack/react-router";
import { tabTitle } from "../custom/store";
import { CustomJerseyStudio, type StudioMode } from "../shop/ui/CustomJerseyStudio";

export const Route = createFileRoute("/customize")({
	validateSearch: (search: Record<string, unknown>): { mode?: StudioMode; jersey?: string } => {
		const mode =
			search.mode === "name-number" || search.mode === "custom-build" || search.mode === "team"
				? search.mode
				: undefined;
		const jersey = typeof search.jersey === "string" && search.jersey ? search.jersey : undefined;
		return { ...(mode ? { mode } : {}), ...(jersey ? { jersey } : {}) };
	},
	head: () => ({
		meta: tabTitle("Custom Jerseys"),
	}),
	component: CustomizeRoute,
});

function CustomizeRoute() {
	const search = Route.useSearch();
	return <CustomJerseyStudio initialMode={search.mode} initialJerseySlug={search.jersey} />;
}
