import { Link } from "react-router-dom";
import { getDocRoute } from "@/utils/docRoutes";

/**
 * A value that points at another document.
 *
 * Renders a real anchor through the router, so a plain click navigates inside
 * the hub (same tab) while Cmd/Ctrl/middle click opens the page in a new tab.
 * Falls back to plain text when the link is empty or unknown.
 */
const DocLink = ({
	doctype,
	name,
	children,
	className,
	title,
	onClick,
	stopPropagation = true,
}) => {
	const route = getDocRoute(doctype, name);
	const label = children ?? name;

	if (!route) return <span className={className}>{label}</span>;

	return (
		<Link
			to={route}
			title={title || [doctype, name].filter(Boolean).join(" ")}
			onClick={(event) => {
				if (stopPropagation) event.stopPropagation();
				onClick?.(event);
			}}
			className={[
				"inline-flex max-w-full items-center gap-1 text-purple-700 underline-offset-2",
				"transition-colors hover:text-purple-900 hover:underline",
				className,
			]
				.filter(Boolean)
				.join(" ")}
		>
			<span className="truncate">{label}</span>
		</Link>
	);
};

export default DocLink;
