import { useEffect } from "react";

const useKeySave = (onSave) => {
	useEffect(() => {
		const handleKeyDown = (event) => {
			if (event.ctrlKey) {
				switch (event.key) {
					case "s":
						event.preventDefault();
						if (onSave) onSave();
						break;
					default:
						break;
				}
			}
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [onSave]);

	return null;
};

export default useKeySave;
