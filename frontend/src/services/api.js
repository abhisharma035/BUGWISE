import { clearAuthSession, getAuthToken } from "./auth.js";

const API_BASE_URL =
    import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const API_KEY = import.meta.env?.VITE_API_KEY || "";

/** Turn a FastAPI error body (string, {detail}, or 422 list) into text. */
export function extractErrorMessage(data) {
    if (typeof data === "string") {
        return data || "API request failed.";
    }

    if (data && typeof data === "object") {
        const detail = data.detail ?? data.message;

        if (Array.isArray(detail)) {
            return detail
                .map((item) => {
                    const field = Array.isArray(item?.loc)
                        ? item.loc.filter((part) => part !== "body").join(".")
                        : "";
                    const text = item?.msg || "Invalid value";
                    return field ? `${field}: ${text}` : text;
                })
                .join("; ");
        }

        if (typeof detail === "string" && detail) {
            return detail;
        }
    }

    return "API request failed.";
}

export async function apiRequestWithMeta(endpoint, options = {}) {
    const token = getAuthToken();
    const buildHeaders = (authToken) => ({
        "Content-Type": "application/json",
        ...(API_KEY ? { "X-API-Key": API_KEY } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers,
    });

    let response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: buildHeaders(token),
    });

    if (response.status === 401 && token && !endpoint.startsWith("/api/v1/auth/login")) {
        clearAuthSession();
        if (!endpoint.startsWith("/api/v1/auth/")) {
            response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers: buildHeaders(""),
            });
        }
    }

    const contentType = response.headers.get("content-type");
    const data = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        throw new Error(extractErrorMessage(data));
    }

    const totalHeader = response.headers.get("X-Total-Count");
    const total = totalHeader === null ? null : Number(totalHeader);

    return {
        data,
        total: Number.isFinite(total) ? total : null,
    };
}

export async function apiRequest(endpoint, options = {}) {
    const { data } = await apiRequestWithMeta(endpoint, options);
    return data;
}

export const api = {
    get: (endpoint) =>
        apiRequest(endpoint),

    getWithMeta: (endpoint) =>
        apiRequestWithMeta(endpoint),

    post: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "POST",
            body: body === undefined ? undefined : JSON.stringify(body),
        }),

    put: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "PUT",
            body: JSON.stringify(body),
        }),

    patch: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "PATCH",
            body: JSON.stringify(body),
        }),

    delete: (endpoint) =>
        apiRequest(endpoint, {
            method: "DELETE",
        }),
};

export default api;
