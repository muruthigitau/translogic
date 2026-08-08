import { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

const useKeyEvents = (printCallback, saveCallback, duplicateCallback) => {
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();

	useEffect(() => {
		const logKeyPress = (event) => {
			if (event.ctrlKey && event.key === "b") {
				event.preventDefault();
				handleCtrlB();
			} else if (event.ctrlKey && event.key === "p") {
				event.preventDefault();
				handleCtrlP();
			} else if (event.ctrlKey && event.key === "s") {
				event.preventDefault();
				handleCtrlS();
			} else if (event.ctrlKey && event.key === "d") {
				event.preventDefault();
				handleCtrlD();
			} else if (event.ctrlKey && event.key === "z") {
				event.preventDefault();
				handleCtrlZ();
			} else if (event.ctrlKey && event.key === "y") {
				event.preventDefault();
				handleCtrlY();
			}
		};

		const handleCtrlB = () => {
			const pathname = location.pathname;
			const slug = searchParams.get("slug");
			const id = searchParams.get("id");
			const hasIdOrSlug = id || slug;

			let newPath;

			if (hasIdOrSlug) {
				newPath = pathname.replace(/\/[^\/]+$/, `/new`);
			} else {
				newPath = pathname + "/new";
			}

			if (hasIdOrSlug) {
				newPath = newPath + (slug ? `?slug=${slug}` : `?id=${id}`);
			}

			navigate(newPath);
		};

		const handleCtrlP = () => {
			if (typeof printCallback === "function") {
				printCallback();
			}
		};

		const handleCtrlS = () => {
			if (typeof saveCallback === "function") {
				saveCallback();
			}
		};

		const handleCtrlD = () => {
			if (typeof duplicateCallback === "function") {
				duplicateCallback();
			}
		};

		const handleCtrlZ = () => {};

		const handleCtrlY = () => {};

		window.addEventListener("keydown", logKeyPress);

		return () => {
			window.removeEventListener("keydown", logKeyPress);
		};
	}, [location, searchParams, navigate, printCallback, saveCallback, duplicateCallback]);

	return null;
};

export default useKeyEvents;
