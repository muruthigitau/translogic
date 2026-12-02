/**
 * Tiny store for the styled message dialog (validation errors, long server
 * messages). Kept outside React so plain utilities can open it.
 */
let state = null;
const listeners = new Set();

const emit = () => listeners.forEach((listener) => listener(state));

export const openMessageDialog = ({ title, blocks, tone = "error" }) => {
	state = { title, blocks, tone, key: Date.now() };
	emit();
};

export const closeMessageDialog = () => {
	state = null;
	emit();
};

export const subscribeMessageDialog = (listener) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

export const getMessageDialog = () => state;
