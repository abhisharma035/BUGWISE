const TOKEN_KEY = "bugwise_auth_token";
const USER_KEY = "bugwise_auth_user";

function storage() {
    return typeof localStorage !== "undefined" ? localStorage : null;
}

export function getAuthToken() {
    try {
        return storage()?.getItem(TOKEN_KEY) || "";
    } catch {
        return "";
    }
}

export function getAuthUser() {
    try {
        const raw = storage()?.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function setAuthSession(token, user) {
    try {
        storage()?.setItem(TOKEN_KEY, token);
        storage()?.setItem(USER_KEY, JSON.stringify(user));
        if (user?.name) {
            storage()?.setItem(
                "bugwise_profile",
                JSON.stringify({ name: user.name, email: user.email || "" })
            );
        }
        if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("bugwise-auth-change"));
        }
    } catch {
        // ignore storage errors
    }
}

export function clearAuthSession() {
    try {
        storage()?.removeItem(TOKEN_KEY);
        storage()?.removeItem(USER_KEY);
        if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("bugwise-auth-change"));
        }
    } catch {
        // ignore storage errors
    }
}

export function getWorkspacePreferences() {
    const defaults = { defaultPage: "/", sortOrder: "newest", pageSize: "25", compact: false };
    try {
        const raw = storage()?.getItem("bugwise_workspace_preferences");
        return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
        return defaults;
    }
}

export function getAIPreferences() {
    const defaults = {
        showConfidenceScores: true,
        confidenceThreshold: "default",
        duplicateDetection: true,
        requireHumanReview: true,
        automaticTeamRouting: true,
        explanationDetail: "detailed",
    };
    try {
        const raw = storage()?.getItem("bugwise_ai_preferences");
        return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
        return defaults;
    }
}
