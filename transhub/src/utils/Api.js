import ToastTemplates from "@/components/common/toast/ToastTemplates";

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
				`Requests for URL ${url} exceeded the allowed limit. All similar requests were killed.`,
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
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined && value !== null && value !== "") {
			if (Array.isArray(value)) {
				formattedParams[key] = JSON.stringify(value);
			} else {
				formattedParams[key] = value;
			}
		}
	}
	return formattedParams;
};

export const fetchAll = async (params = {}, endpoint) => {
	const formattedParams = formatParams(params);

	return enqueueRequest(async () => {
		try {
			const response = await window.frappeRequest({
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
			const response = await window.frappeRequest({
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
		const response = await window.frappeRequest({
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
		ToastTemplates.error(error.message);
		return {
			error: error,
			message: error.message,
		};
	}
};

export const updateData = async (formData = {}, endpoint) => {
	try {
		const response = await window.frappeRequest({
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
		ToastTemplates.error(error.message);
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
					}),
				);
			};

			const response = await window.frappeRequest({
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
			ToastTemplates.error(error.message);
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
			await window.frappeRequest({
				url: `/api/method/${endpoint}`,
				method: "DELETE",
			});
			return {
				success: "Deleted successfully",
			};
		} catch (error) {
			if (error.httpStatus === 401) handle401Error();
			if (error.httpStatus === 403) handle403Error();
			ToastTemplates.error(error.message);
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
			const response = await window.frappeRequest({
				url: `/api/method/${endpoint}`,
				method: "POST",
				data: formData,
			});
			return {
				success: "Operation successful",
				data: response,
			};
		} catch (error) {
			ToastTemplates.error(error.message);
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
		const response = await window.frappeRequest({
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

export const uploadFile = async (file, folder, filename, isPrivate) => {
	try {
		const formData = new FormData();
		formData.append("file", file);
		formData.append("folder", folder);
		formData.append("filename", filename);
		formData.append("is_private", isPrivate ? "1" : "0");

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
		ToastTemplates.error(error.message);
		return {
			error: error,
			message: error.message,
		};
	}
};
