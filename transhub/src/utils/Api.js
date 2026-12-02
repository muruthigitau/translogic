import { notify } from "@/utils/notify";

const handle403Error = () => {
	window.location.href = "/403";
};

const handle401Error = () => {
	window.location.href = "/login";
};

let requestQueue = [];
let requestInProgress = false;
const urlLastProcessed = new Map();

const processQueue = () => {
	if (requestQueue.length === 0 || requestInProgress) return;

	const urlCount = {};
	requestQueue.forEach((request) => {
		const requestUrl = request.getUrl;
		urlCount[requestUrl] = (urlCount[requestUrl] || 0) + 1;
	});

	Object.entries(urlCount).forEach(([url, count]) => {
		if (count > 900) {
			console.error(
				`Requests for URL ${url} exceeded the allowed limit. All similar requests were killed.`
			);
			requestQueue = requestQueue.filter((request) => request.getUrl !== url);
		}
	});

	if (requestQueue.length === 0) return;

	const { requestFunc, getUrl, resolve, reject } = requestQueue.shift();
	const currentTime = Date.now();
	const lastProcessedTime = urlLastProcessed.get(getUrl) || 0;

	if (currentTime - lastProcessedTime < 100) {
		requestQueue.push({ requestFunc, getUrl, resolve, reject });
		setTimeout(processQueue, 100 - (currentTime - lastProcessedTime));
		return;
	}

	urlLastProcessed.set(getUrl, currentTime);
	requestInProgress = true;

	requestFunc()
		.then(resolve)
		.catch(reject)
		.finally(() => {
			requestInProgress = false;
			if (requestQueue.length > 0) {
				setTimeout(processQueue, 33);
			}
		});
};

const enqueueRequest = (requestFunc, getUrl) => {
	return new Promise((resolve, reject) => {
		requestQueue.push({ requestFunc, getUrl, resolve, reject });
		if (!requestInProgress) {
			processQueue();
		}
	});
};

const formatParams = (params) => {
	const formattedParams = {};
	for (const [key, value] of Object.entries(params || {})) {
		if (value !== undefined && value !== null && value !== "") {
			if (Array.isArray(value) || typeof value === "object") {
				formattedParams[key] = JSON.stringify(value);
			} else {
				formattedParams[key] = value;
			}
		}
	}
	return formattedParams;
};

const extractErrorMessage = (payload) => {
	if (!payload) return "";
	if (payload._server_messages) {
		try {
			return JSON.parse(payload._server_messages)
				.map((entry) => {
					try {
						return JSON.parse(entry).message;
					} catch {
						return entry;
					}
				})
				.join("\n");
		} catch {
			return payload._server_messages;
		}
	}
	if (payload.exception) return payload.exception;
	if (payload.message) return payload.message;
	return "";
};

const getCsrfToken = () => {
	const token = window.csrf_token;
	if (token && !String(token).includes("{{")) return token;
	if (window.frappe?.boot?.csrf_token) return window.frappe.boot.csrf_token;
	const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
	return match ? decodeURIComponent(match[1]) : "";
};

/**
 * Minimal Frappe request client.
 *
 * The desk's `frappeRequest` helper is not available in this standalone app,
 * so the few utilities below share this fetch-based implementation instead.
 * Resolves with `message` when the API wraps the result, matching Frappe's
 * own request behaviour.
 */
const request = async ({ url, method = "GET", params, data }) => {
	const query = params ? new URLSearchParams(formatParams(params)).toString() : "";
	const fullUrl = `${window.location.origin}${url}${query ? `?${query}` : ""}`;

	const headers = {
		Accept: "application/json",
		"X-Frappe-CSRF-Token": getCsrfToken(),
	};

	let body;
	if (data instanceof FormData) {
		body = data;
	} else if (data !== undefined && data !== null && method !== "GET") {
		headers["Content-Type"] = "application/json";
		body = JSON.stringify(data);
	}

	const response = await fetch(fullUrl, {
		method,
		headers,
		body,
		credentials: "include",
	});

	const text = await response.text();
	let payload = {};
	if (text) {
		try {
			payload = JSON.parse(text);
		} catch {
			payload = { message: text };
		}
	}

	if (!response.ok) {
		const error = new Error(
			extractErrorMessage(payload) || `Request failed (${response.status})`
		);
		error.httpStatus = response.status;
		error.response = payload;
		throw error;
	}

	// Frappe returns warnings (e.g. "over billing allowance") with HTTP 200.
	// Surface them so the user sees the styled message instead of silence.
	if (payload && payload._server_messages) {
		notify.warning(extractErrorMessage(payload));
	}

	return payload && Object.prototype.hasOwnProperty.call(payload, "message")
		? payload.message
		: payload;
};

export const fetchAll = async (params = {}, endpoint) => {
	const formattedParams = formatParams(params);

	return enqueueRequest(async () => {
		try {
			const response = await request({
				url: `/api/method/${endpoint}`,
				method: "GET",
				params: formattedParams,
			});
			return {
				success: "Return successfully",
				data: response,
			};
		} catch (error) {
			if (error.httpStatus === 401) handle401Error();
			if (error.httpStatus === 403) handle403Error();
			return {
				error: error,
				message: error.message,
			};
		}
	}, endpoint);
};

export const fetchData = async (params = {}, endpoint) => {
	const formattedParams = formatParams(params);

	return enqueueRequest(async () => {
		try {
			const response = await request({
				url: `/api/method/${endpoint}`,
				method: "GET",
				params: formattedParams,
			});
			return {
				success: "Return successfully",
				data: response,
			};
		} catch (error) {
			if (error.httpStatus === 401) handle401Error();
			if (error.httpStatus === 403) handle403Error();
			return {
				error: error,
				message: error.message,
			};
		}
	}, endpoint);
};

export const postData = async (formData = {}, endpoint) => {
	try {
		const response = await request({
			url: `/api/method/${endpoint}`,
			method: "POST",
			data: formData,
		});
		return {
			success: "Added successfully",
			data: response,
		};
	} catch (error) {
		if (error.httpStatus === 401) handle401Error();
		notify.error(error);
		return {
			error: error,
			message: error.message,
		};
	}
};

export const updateData = async (formData = {}, endpoint) => {
	try {
		const response = await request({
			url: `/api/method/${endpoint}`,
			method: "PUT",
			data: formData,
		});
		return {
			success: "Added successfully",
			data: response,
		};
	} catch (error) {
		if (error.httpStatus === 401) handle401Error();
		notify.error(error);
		return {
			error: error,
			message: error.message,
		};
	}
};

export const updateData1 = async (formData = {}, endpoint) => {
	return enqueueRequest(async () => {
		try {
			const transformFormData = (data) => {
				return Object.fromEntries(
					Object.entries(data).map(([key, value]) => {
						if (
							Array.isArray(value) &&
							value.length > 0 &&
							typeof value[0] === "object"
						) {
							return [key, value.map((item) => item.id)];
						}
						return [key, value];
					})
				);
			};

			const response = await request({
				url: `/api/method/${endpoint}`,
				method: "PUT",
				data: transformFormData(formData),
			});
			return {
				success: "Updated successfully",
				data: response,
			};
		} catch (error) {
			if (error.httpStatus === 401) handle401Error();
			if (error.httpStatus === 403) handle403Error();
			notify.error(error);
			return {
				error: error,
				message: error.message,
			};
		}
	}, endpoint);
};

export const deleteData = async (endpoint) => {
	return enqueueRequest(async () => {
		try {
			await request({
				url: `/api/method/${endpoint}`,
				method: "DELETE",
			});
			return {
				success: "Deleted successfully",
			};
		} catch (error) {
			if (error.httpStatus === 401) handle401Error();
			if (error.httpStatus === 403) handle403Error();
			notify.error(error);
			return {
				error: error,
				message: error.message,
			};
		}
	}, endpoint);
};

const handleApiRequest = async (endpoint, formData = {}) => {
	return enqueueRequest(async () => {
		try {
			const response = await request({
				url: `/api/method/${endpoint}`,
				method: "POST",
				data: formData,
			});
			return {
				success: "Operation successful",
				data: response,
			};
		} catch (error) {
			notify.error(error);
			return {
				error: error,
				message: error.message || "An error occurred",
			};
		}
	}, endpoint);
};

export const login = async (formData = {}) => {
	return handleApiRequest("login", formData);
};

export const validateOtp = async (formData = {}) => {
	return handleApiRequest("otp/activate", formData);
};

export const resendOtp = async (formData = {}) => {
	return handleApiRequest("resend-otp", formData);
};

export const logout = async () => {
	return handleApiRequest("logout", {});
};

export const fetchJSON = async (filePath) => {
	try {
		const response = await request({
			url: "/api/method/onerc_knowledge_hub.api.load_file",
			method: "GET",
			params: { filePath },
		});
		return response;
	} catch (error) {
		console.error(error.message);
		throw error;
	}
};

export const uploadFile = async (file, folder, filename, isPrivate, options = {}) => {
	try {
		const formData = new FormData();
		formData.append("file", file);
		formData.append("folder", folder);
		formData.append("filename", filename);
		formData.append("is_private", isPrivate ? "1" : "0");
		if (options.doctype) formData.append("doctype", options.doctype);
		if (options.docname) formData.append("docname", options.docname);

		const response = await fetch("/api/method/upload_file", {
			method: "POST",
			body: formData,
			headers: {
				"X-Frappe-CSRF-Token": window.csrf_token || "",
			},
		});

		if (response.status === 201 || response.status === 200) {
			const data = await response.json();
			return {
				success: "File uploaded successfully",
				url: data.message?.file_url || data.file_url,
			};
		} else if (response.status === 401) {
			handle401Error();
			return { error: "401 error" };
		}

		const errorData = await response.json();
		throw new Error(errorData.message || "Upload failed");
	} catch (error) {
		if (error.status === 401) {
			handle401Error();
		}
		notify.error(error);
		return {
			error: error,
			message: error.message,
		};
	}
};
