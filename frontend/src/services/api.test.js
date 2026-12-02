import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { api, extractErrorMessage } from "./api.js";
import { clearAuthSession, getAuthToken, setAuthSession } from "./auth.js";

const realFetch = globalThis.fetch;

function mockFetch({ status = 200, body = {}, headers = {} } = {}) {
    const calls = [];

    globalThis.fetch = async (url, options) => {
        calls.push({ url, options });

        const isText = typeof body === "string";

        return {
            ok: status >= 200 && status < 300,
            status,
            headers: {
                get: (name) =>
                    ({
                        "content-type": isText ? "text/plain" : "application/json",
                        ...headers,
                    })[name] ?? null,
            },
            json: async () => body,
            text: async () => body,
        };
    };

    return calls;
}

function installFakeStorage() {
    const store = new Map();
    globalThis.localStorage = {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, val) => store.set(key, String(val)),
        removeItem: (key) => store.delete(key),
    };
    return store;
}

afterEach(() => {
    globalThis.fetch = realFetch;
    delete globalThis.localStorage;
});

describe("extractErrorMessage", () => {
    it("reads FastAPI detail strings", () => {
        assert.equal(extractErrorMessage({ detail: "Bug report not found." }), "Bug report not found.");
    });

    it("flattens 422 validation arrays", () => {
        const message = extractErrorMessage({
            detail: [{ loc: ["body", "summary"], msg: "too short" }],
        });
        assert.equal(message, "summary: too short");
    });

    it("falls back for unknown shapes", () => {
        assert.equal(extractErrorMessage({}), "API request failed.");
        assert.equal(extractErrorMessage(null), "API request failed.");
    });
});

describe("api client", () => {
    it("GET returns parsed JSON and targets the base URL", async () => {
        const calls = mockFetch({ body: [{ id: "1" }] });
        const data = await api.get("/api/v1/bugs/");
        assert.deepEqual(data, [{ id: "1" }]);
        assert.match(calls[0].url, /\/api\/v1\/bugs\/$/);
    });

    it("POST sends a JSON body", async () => {
        const calls = mockFetch({ status: 201, body: { id: "9" } });
        await api.post("/api/v1/bugs/", { summary: "hello" });
        assert.equal(calls[0].options.method, "POST");
        assert.equal(calls[0].options.body, JSON.stringify({ summary: "hello" }));
    });

    it("POST without a body sends none (analyze endpoint)", async () => {
        const calls = mockFetch({ body: {} });
        await api.post("/api/v1/bugs/1/analyze");
        assert.equal(calls[0].options.body, undefined);
    });

    it("PATCH uses the PATCH verb", async () => {
        const calls = mockFetch({ body: {} });
        await api.patch("/api/v1/bugs/1", { status: "Resolved" });
        assert.equal(calls[0].options.method, "PATCH");
    });

    it("throws the backend detail message on errors", async () => {
        mockFetch({ status: 404, body: { detail: "Bug report not found." } });
        await assert.rejects(() => api.get("/api/v1/bugs/x"), {
            message: "Bug report not found.",
        });
    });

    it("exposes the X-Total-Count header", async () => {
        mockFetch({ body: [], headers: { "X-Total-Count": "42" } });
        const { total } = await api.getWithMeta("/api/v1/bugs/");
        assert.equal(total, 42);
    });

    it("clears expired token and retries once without Authorization on 401", async () => {
        installFakeStorage();
        setAuthSession("expired-jwt", { id: "u1", name: "Maya", role: "developer" });

        const calls = [];
        globalThis.fetch = async (url, options) => {
            calls.push({ url, options });
            const hasAuth = Boolean(options?.headers?.Authorization);
            const status = hasAuth ? 401 : 200;
            const body = hasAuth ? { detail: "JWT token has expired." } : [{ id: "bug-1" }];
            return {
                ok: status === 200,
                status,
                headers: { get: (name) => (name === "content-type" ? "application/json" : null) },
                json: async () => body,
                text: async () => JSON.stringify(body),
            };
        };

        const data = await api.get("/api/v1/bugs/");
        assert.deepEqual(data, [{ id: "bug-1" }]);
        assert.equal(getAuthToken(), "");
        assert.equal(calls.length, 2);
        assert.equal(calls[0].options.headers.Authorization, "Bearer expired-jwt");
        assert.equal(calls[1].options.headers.Authorization, undefined);
    });

    it("does not clear session or retry on 401 from /api/v1/auth/login", async () => {
        installFakeStorage();
        setAuthSession("existing-jwt", { id: "u1", name: "Maya", role: "developer" });

        const calls = mockFetch({ status: 401, body: { detail: "Invalid credentials." } });
        await assert.rejects(() => api.post("/api/v1/auth/login", { email: "a@b.com", password: "bad" }), {
            message: "Invalid credentials.",
        });

        assert.equal(getAuthToken(), "existing-jwt");
        assert.equal(calls.length, 1);
        clearAuthSession();
    });
});
