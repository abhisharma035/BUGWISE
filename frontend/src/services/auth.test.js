import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
    clearAuthSession,
    getAIPreferences,
    getAuthToken,
    getAuthUser,
    getWorkspacePreferences,
    setAuthSession,
} from "./auth.js";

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
    delete globalThis.localStorage;
});

describe("auth session storage", () => {
    it("stores and clears JWT token and user profile", () => {
        installFakeStorage();
        setAuthSession("jwt-token-123", { id: "u1", name: "Maya Lin", email: "maya@co.io", role: "reviewer" });
        assert.equal(getAuthToken(), "jwt-token-123");
        assert.deepEqual(getAuthUser(), { id: "u1", name: "Maya Lin", email: "maya@co.io", role: "reviewer" });

        clearAuthSession();
        assert.equal(getAuthToken(), "");
        assert.equal(getAuthUser(), null);
    });

    it("returns safe defaults when preferences are missing or corrupted", () => {
        const store = installFakeStorage();
        assert.equal(getWorkspacePreferences().pageSize, "25");
        assert.equal(getAIPreferences().showConfidenceScores, true);

        store.set("bugwise_workspace_preferences", "{not-json");
        assert.equal(getWorkspacePreferences().compact, false);
    });
});
