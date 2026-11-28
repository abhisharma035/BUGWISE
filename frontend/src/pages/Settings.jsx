
import { useEffect, useState } from "react";
import api from "../services/api";

import {
    User,
    Bell,
    Palette,
    Check,
    ChevronDown,
    Save,
    X,
    BrainCircuit,
    SlidersHorizontal,
    Database,
    Download,
    FileSpreadsheet,
    Info,
    ShieldCheck,
    Sparkles,
} from "lucide-react";

/* --------------------------------------------------
   SETTINGS SECTIONS
-------------------------------------------------- */

const settingItems = [
    {
        id: "profile",
        title: "Profile",
        description: "Manage your personal workspace information.",
        icon: User,
    },
    {
        id: "notifications",
        title: "Notifications",
        description: "Control the updates you want to receive.",
        icon: Bell,
    },
    {
        id: "appearance",
        title: "Appearance",
        description: "Manage the visual appearance of BugWise.",
        icon: Palette,
    },
    {
        id: "ai",
        title: "AI & Triage Preferences",
        description: "Configure AI analysis and bug triage preferences.",
        icon: BrainCircuit,
    },
    {
        id: "workspace",
        title: "Workspace Preferences",
        description: "Customize how you navigate and view bug reports.",
        icon: SlidersHorizontal,
    },
    {
        id: "data",
        title: "Data & Privacy",
        description: "Manage report exports and data information.",
        icon: Database,
    },
];

/* --------------------------------------------------
   DEFAULT SETTINGS
-------------------------------------------------- */

const defaultProfile = {
    name: "BugWise User",
    email: "",
};

const defaultNotifications = {
    analysis: true,
    review: true,
    updates: false,
};

const defaultAiPreferences = {
    showConfidenceScores: true,
    confidenceThreshold: "default",
    duplicateDetection: true,
    requireHumanReview: true,
    automaticTeamRouting: true,
    explanationDetail: "detailed",
};

const defaultWorkspacePreferences = {
    defaultPage: "/",
    sortOrder: "newest",
    pageSize: "25",
    compact: false,
};

/* --------------------------------------------------
   LOCAL STORAGE HELPER
-------------------------------------------------- */

function readStorage(key, fallback) {
    try {
        const stored = localStorage.getItem(key);

        return stored
            ? { ...fallback, ...JSON.parse(stored) }
            : fallback;
    } catch (error) {
        console.error(`Could not read ${key}:`, error);
        return fallback;
    }
}

/* --------------------------------------------------
   MAIN SETTINGS COMPONENT
-------------------------------------------------- */

export default function Settings() {
    const [activeSection, setActiveSection] = useState(null);

    const [saved, setSaved] = useState(false);
    const [isLoadingSettings, setIsLoadingSettings] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [settingsError, setSettingsError] = useState("");

    /* Profile */

    const [profile, setProfile] = useState(() =>
        readStorage("bugwise_profile", defaultProfile)
    );

    /* Notifications */

    const [notifications, setNotifications] = useState(() =>
        readStorage(
            "bugwise_notification_preferences",
            defaultNotifications
        )
    );

    /* Existing application preferences migration */

    const [legacyPreferences] = useState(() =>
        readStorage("bugwise_application_preferences", {
            confidence: true,
            compact: false,
        })
    );

    /* AI & Triage */

    const [aiPreferences, setAiPreferences] = useState(() =>
        readStorage("bugwise_ai_preferences", {
            ...defaultAiPreferences,
            showConfidenceScores: legacyPreferences.confidence,
        })
    );

    /* Workspace */

    const [workspacePreferences, setWorkspacePreferences] = useState(() =>
        readStorage("bugwise_workspace_preferences", {
            ...defaultWorkspacePreferences,
            compact: legacyPreferences.compact,
        })
    );

    /* --------------------------------------------------
       LOAD SETTINGS FROM FASTAPI + MONGODB
    -------------------------------------------------- */

    useEffect(() => {
        let cancelled = false;

        const loadSettings = async () => {
            setIsLoadingSettings(true);
            setSettingsError("");

            try {
                const response = await api.get("/api/v1/settings/");

                const data = response?.settings;

                if (!data) {
                    throw new Error("Invalid settings response from backend.");
                }

                if (cancelled) return;

                const mergedProfile = { ...defaultProfile, ...data.profile };
                const mergedNotifications = { ...defaultNotifications, ...data.notifications };
                const mergedAi = { ...defaultAiPreferences, ...data.aiPreferences };
                const mergedWorkspace = { ...defaultWorkspacePreferences, ...data.workspacePreferences };

                setProfile(mergedProfile);
                setNotifications(mergedNotifications);
                setAiPreferences(mergedAi);
                setWorkspacePreferences(mergedWorkspace);

                localStorage.setItem("bugwise_profile", JSON.stringify(mergedProfile));
                localStorage.setItem("bugwise_notification_preferences", JSON.stringify(mergedNotifications));
                localStorage.setItem("bugwise_ai_preferences", JSON.stringify(mergedAi));
                localStorage.setItem("bugwise_workspace_preferences", JSON.stringify(mergedWorkspace));
                window.dispatchEvent(new Event("bugwise-settings-change"));

            } catch (error) {
                if (!cancelled) {
                    console.error("Settings loading failed:", error);

                    setSettingsError(
                        error.message || "Could not load saved settings."
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingSettings(false);
                }
            }
        };

        loadSettings();

        return () => {
            cancelled = true;
        };
    }, []);

    /* --------------------------------------------------
       SECTION HANDLERS
    -------------------------------------------------- */

    const toggleSection = (id) => {
        setActiveSection((current) =>
            current === id ? null : id
        );

        setSaved(false);
    };

    const updateProfile = (key, value) => {
        setProfile((previous) => ({
            ...previous,
            [key]: value,
        }));

        setSaved(false);
    };

    const updateNotification = (key) => {
        setNotifications((previous) => ({
            ...previous,
            [key]: !previous[key],
        }));

        setSaved(false);
    };

    const updateAiPreference = (key, value) => {
        setAiPreferences((previous) => ({
            ...previous,
            [key]: value,
        }));

        setSaved(false);
    };

    const updateWorkspacePreference = (key, value) => {
        setWorkspacePreferences((previous) => ({
            ...previous,
            [key]: value,
        }));

        setSaved(false);
    };

    /* --------------------------------------------------
       SAVE SETTINGS TO FASTAPI + MONGODB
    -------------------------------------------------- */

    const handleSave = async () => {
        setIsSaving(true);
        setSaved(false);
        setSettingsError("");

        try {
            const payload = {
                profile,
                notifications,
                aiPreferences,
                workspacePreferences,
            };

            await api.put("/api/v1/settings/", payload);

            // Preserve compatibility with existing frontend preferences.
            localStorage.setItem(
                "bugwise_profile",
                JSON.stringify(profile)
            );

            localStorage.setItem(
                "bugwise_notification_preferences",
                JSON.stringify(notifications)
            );

            localStorage.setItem(
                "bugwise_ai_preferences",
                JSON.stringify(aiPreferences)
            );

            localStorage.setItem(
                "bugwise_workspace_preferences",
                JSON.stringify(workspacePreferences)
            );

            localStorage.setItem(
                "bugwise_application_preferences",
                JSON.stringify({
                    confidence: aiPreferences.showConfidenceScores,
                    compact: workspacePreferences.compact,
                })
            );

            // Keep BugWise in Dark Mode.
            document.documentElement.dataset.theme = "dark";
            document.documentElement.style.colorScheme = "dark";
            window.dispatchEvent(new Event("bugwise-settings-change"));

            setSaved(true);

        } catch (error) {
            console.error("Could not save BugWise settings:", error);

            setSettingsError(
                error.message || "Could not save settings to the backend."
            );

        } finally {
            setIsSaving(false);
        }
    };

    /* --------------------------------------------------
       COMMON STYLES
    -------------------------------------------------- */

    const inputClass =
        "bw-input w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

    const labelClass =
        "mb-2 block text-sm font-medium text-secondary";

    const activeItem = settingItems.find(
        (item) => item.id === activeSection
    );

    const ActiveIcon = activeItem?.icon;

    return (
        <div className="space-y-7 pb-6">

            {/* PAGE HEADER */}

            <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                    WORKSPACE
                </p>

                <h1 className="mt-2 text-3xl font-bold text-primary">
                    Settings
                </h1>

                <p className="mt-2 text-secondary">
                    Customize your BugWise profile, AI behavior and workspace preferences.
                </p>
            </div>

            {/* LOADING STATUS */}

            {isLoadingSettings && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-400">
                    Loading saved settings from MongoDB...
                </div>
            )}

            {/* ERROR STATUS */}

            {settingsError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                    <p className="text-sm font-semibold text-rose-300">
                        Settings operation failed
                    </p>

                    <p className="mt-1 text-sm text-rose-200/80">
                        {settingsError}
                    </p>
                </div>
            )}

            {/* SETTINGS OVERVIEW */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {settingItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            disabled={isLoadingSettings}
                            onClick={() => toggleSection(item.id)}
                            aria-expanded={isActive}
                            className={`bw-card rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-500/50 disabled:cursor-wait disabled:opacity-60 ${isActive
                                    ? "border-blue-500 ring-2 ring-blue-500/20"
                                    : "border-default"
                                }`}
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                                    <Icon size={22} />
                                </div>

                                <ChevronDown
                                    size={19}
                                    className={`text-secondary transition ${isActive ? "rotate-180" : ""
                                        }`}
                                />
                            </div>

                            <h2 className="font-semibold text-primary">
                                {item.title}
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-secondary">
                                {item.description}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* SELECTED SETTINGS PANEL */}

            {activeSection && (
                <div className="bw-card overflow-hidden rounded-2xl border border-default p-5 shadow-sm sm:p-6">

                    {/* PANEL HEADER */}

                    <div className="mb-7 flex items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                {ActiveIcon && (
                                    <ActiveIcon
                                        size={21}
                                        className="text-blue-400"
                                    />
                                )}

                                <h2 className="text-xl font-bold text-primary">
                                    {activeItem?.title}
                                </h2>
                            </div>

                            <p className="mt-2 text-sm text-secondary">
                                {activeItem?.description}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setActiveSection(null)}
                            className="shrink-0 rounded-lg p-2 text-secondary transition hover:bg-hover"
                            aria-label="Close settings panel"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* ==================================================
              1. PROFILE
          ================================================== */}

                    {activeSection === "profile" && (
                        <div className="max-w-xl space-y-6">

                            <div className="flex items-center gap-4 rounded-xl border border-default bg-hover p-4">
                                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/15 text-xl font-bold text-blue-400">
                                    {(profile.name || "B")
                                        .trim()
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>

                                <div>
                                    <p className="font-semibold text-primary">
                                        {profile.name || "BugWise User"}
                                    </p>

                                    <p className="mt-1 text-sm text-secondary">
                                        BugWise Workspace Profile
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label
                                    className={labelClass}
                                    htmlFor="display-name"
                                >
                                    Display Name
                                </label>

                                <input
                                    id="display-name"
                                    type="text"
                                    maxLength={100}
                                    value={profile.name}
                                    onChange={(event) =>
                                        updateProfile("name", event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Enter your display name"
                                />
                            </div>

                            <div>
                                <label
                                    className={labelClass}
                                    htmlFor="email-address"
                                >
                                    Email Address
                                </label>

                                <input
                                    id="email-address"
                                    type="email"
                                    maxLength={254}
                                    placeholder="Enter your email"
                                    value={profile.email}
                                    onChange={(event) =>
                                        updateProfile("email", event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </div>

                            <InfoBox>
                                Profile information is currently stored in the shared
                                BugWise workspace settings. Account-level profile
                                management can be added with authentication later.
                            </InfoBox>
                        </div>
                    )}

                    {/* ==================================================
              2. NOTIFICATIONS
          ================================================== */}

                    {activeSection === "notifications" && (
                        <div className="max-w-2xl space-y-5">

                            <ToggleOption
                                title="Analysis Completed"
                                description="Receive notification updates when bug analysis is completed."
                                checked={notifications.analysis}
                                onChange={() => updateNotification("analysis")}
                            />

                            <ToggleOption
                                title="Human Review"
                                description="Receive updates about reports requiring human review."
                                checked={notifications.review}
                                onChange={() => updateNotification("review")}
                            />

                            <ToggleOption
                                title="Application Updates"
                                description="Receive general BugWise application update notifications."
                                checked={notifications.updates}
                                onChange={() => updateNotification("updates")}
                            />

                            <InfoBox>
                                These preferences are saved in MongoDB. We will
                                connect them to the notification generation system
                                during the next integration stage.
                            </InfoBox>
                        </div>
                    )}

                    {/* ==================================================
              3. APPEARANCE
          ================================================== */}

                    {activeSection === "appearance" && (
                        <div className="max-w-2xl space-y-5">

                            <div className="rounded-2xl border border-slate-700 bg-slate-950 p-5">
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-semibold text-white">
                                            Dark Mode
                                        </p>

                                        <p className="mt-2 text-sm text-slate-400">
                                            BugWise currently uses Dark Mode as its
                                            default and only available appearance.
                                        </p>
                                    </div>

                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                                        <Palette size={22} />
                                    </div>
                                </div>

                                <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1.5 text-sm font-medium text-blue-400">
                                    <Check size={15} />
                                    Currently Active
                                </span>
                            </div>

                            <div className="rounded-xl border border-default bg-hover p-4">
                                <p className="font-medium text-primary">
                                    Interface Appearance
                                </p>

                                <p className="mt-2 text-sm leading-6 text-secondary">
                                    The BugWise interface uses a consistent dark
                                    color scheme across the dashboard, bug reports,
                                    AI analysis and workspace settings.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ==================================================
              4. AI & TRIAGE PREFERENCES
          ================================================== */}

                    {activeSection === "ai" && (
                        <div className="max-w-3xl space-y-7">

                            <div>
                                <div className="mb-4 flex items-center gap-2">
                                    <BrainCircuit
                                        size={19}
                                        className="text-violet-400"
                                    />

                                    <h3 className="font-semibold text-primary">
                                        AI Analysis Configuration
                                    </h3>
                                </div>

                                <div className="space-y-5">

                                    <ToggleOption
                                        title="Show Confidence Scores"
                                        description="Display model confidence information in AI analysis results."
                                        checked={aiPreferences.showConfidenceScores}
                                        onChange={() =>
                                            updateAiPreference(
                                                "showConfidenceScores",
                                                !aiPreferences.showConfidenceScores
                                            )
                                        }
                                    />

                                    <div className="rounded-xl border border-default p-4">
                                        <label
                                            htmlFor="confidence-threshold"
                                            className="block font-medium text-primary"
                                        >
                                            Confidence Threshold
                                        </label>

                                        <p className="mt-2 text-sm leading-6 text-secondary">
                                            Choose a threshold for flagging predictions
                                            for human review. The backend will enforce the
                                            selected value after integration.
                                        </p>

                                        <select
                                            id="confidence-threshold"
                                            value={aiPreferences.confidenceThreshold}
                                            onChange={(event) =>
                                                updateAiPreference(
                                                    "confidenceThreshold",
                                                    event.target.value
                                                )
                                            }
                                            className={`${inputClass} mt-4`}
                                        >
                                            <option value="default">
                                                Use Backend Default
                                            </option>
                                            <option value="50">50%</option>
                                            <option value="60">60%</option>
                                            <option value="70">70%</option>
                                            <option value="80">80%</option>
                                            <option value="90">90%</option>
                                        </select>

                                        <p className="mt-2 text-xs text-secondary">
                                            Using Backend Default preserves the existing
                                            model threshold.
                                        </p>
                                    </div>

                                    <ToggleOption
                                        title="Duplicate Detection"
                                        description="Enable suggestions for similar historical bug reports."
                                        checked={aiPreferences.duplicateDetection}
                                        onChange={() =>
                                            updateAiPreference(
                                                "duplicateDetection",
                                                !aiPreferences.duplicateDetection
                                            )
                                        }
                                    />

                                    <ToggleOption
                                        title="Require Human Review"
                                        description="Flag uncertain AI recommendations for manual validation."
                                        checked={aiPreferences.requireHumanReview}
                                        onChange={() =>
                                            updateAiPreference(
                                                "requireHumanReview",
                                                !aiPreferences.requireHumanReview
                                            )
                                        }
                                    />

                                    <ToggleOption
                                        title="Automatic Team Routing"
                                        description="Allow the configured team recommendation workflow to operate."
                                        checked={aiPreferences.automaticTeamRouting}
                                        onChange={() =>
                                            updateAiPreference(
                                                "automaticTeamRouting",
                                                !aiPreferences.automaticTeamRouting
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <div className="border-t border-default pt-6">
                                <div className="mb-4 flex items-center gap-2">
                                    <Sparkles
                                        size={19}
                                        className="text-violet-400"
                                    />

                                    <h3 className="font-semibold text-primary">
                                        AI Explanation Detail
                                    </h3>
                                </div>

                                <p className="mb-3 text-sm text-secondary">
                                    Choose how much explanatory information you
                                    prefer to see alongside AI recommendations.
                                </p>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <OptionCard
                                        title="Brief"
                                        description="Show concise explanations and key findings."
                                        selected={
                                            aiPreferences.explanationDetail === "brief"
                                        }
                                        onClick={() =>
                                            updateAiPreference(
                                                "explanationDetail",
                                                "brief"
                                            )
                                        }
                                    />

                                    <OptionCard
                                        title="Detailed"
                                        description="Show additional context and explanatory information."
                                        selected={
                                            aiPreferences.explanationDetail === "detailed"
                                        }
                                        onClick={() =>
                                            updateAiPreference(
                                                "explanationDetail",
                                                "detailed"
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <InfoBox>
                                These preferences are now saved in MongoDB. Their
                                effects on model execution, duplicate detection and
                                team routing will be implemented in the next
                                integration stage.
                            </InfoBox>
                        </div>
                    )}

                    {/* ==================================================
              5. WORKSPACE PREFERENCES
          ================================================== */}

                    {activeSection === "workspace" && (
                        <div className="max-w-2xl space-y-6">

                            <div>
                                <label
                                    htmlFor="default-page"
                                    className={labelClass}
                                >
                                    Default Landing Page
                                </label>

                                <p className="mb-3 text-sm text-secondary">
                                    Select the page you prefer to open when entering
                                    your BugWise workspace.
                                </p>

                                <select
                                    id="default-page"
                                    value={workspacePreferences.defaultPage}
                                    onChange={(event) =>
                                        updateWorkspacePreference(
                                            "defaultPage",
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="/">Dashboard</option>
                                    <option value="/bugs">Bug History</option>
                                    <option value="/ai-insights">AI Insights</option>
                                    <option value="/review">Human Review</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="report-sort"
                                    className={labelClass}
                                >
                                    Default Report Sorting
                                </label>

                                <p className="mb-3 text-sm text-secondary">
                                    Choose the preferred order for displaying bug reports.
                                </p>

                                <select
                                    id="report-sort"
                                    value={workspacePreferences.sortOrder}
                                    onChange={(event) =>
                                        updateWorkspacePreference(
                                            "sortOrder",
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="newest">Newest First</option>
                                    <option value="oldest">Oldest First</option>
                                    <option value="priority">Highest Priority First</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="page-size"
                                    className={labelClass}
                                >
                                    Reports Per Page
                                </label>

                                <p className="mb-3 text-sm text-secondary">
                                    Choose how many bug reports should be displayed
                                    on each page.
                                </p>

                                <select
                                    id="page-size"
                                    value={workspacePreferences.pageSize}
                                    onChange={(event) =>
                                        updateWorkspacePreference(
                                            "pageSize",
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="10">10 Reports</option>
                                    <option value="25">25 Reports</option>
                                    <option value="50">50 Reports</option>
                                </select>
                            </div>

                            <div className="border-t border-default pt-5">
                                <ToggleOption
                                    title="Compact Layout"
                                    description="Use reduced spacing for workspace content and report lists."
                                    checked={workspacePreferences.compact}
                                    onChange={() =>
                                        updateWorkspacePreference(
                                            "compact",
                                            !workspacePreferences.compact
                                        )
                                    }
                                />
                            </div>

                            <InfoBox>
                                These preferences are stored in MongoDB. They will
                                be connected to Dashboard, Bug History and application
                                navigation during the next integration stage.
                            </InfoBox>
                        </div>
                    )}

                    {/* ==================================================
              6. DATA & PRIVACY
          ================================================== */}

                    {activeSection === "data" && (
                        <div className="max-w-3xl space-y-6">

                            <div>
                                <h3 className="font-semibold text-primary">
                                    Export Your Data
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-secondary">
                                    Download information stored in your BugWise
                                    workspace. Export functionality will be enabled
                                    after the corresponding backend APIs are implemented.
                                </p>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">

                                <div className="rounded-xl border border-default bg-hover p-5">
                                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                                        <FileSpreadsheet size={22} />
                                    </div>

                                    <h4 className="font-semibold text-primary">
                                        Export Bug Reports
                                    </h4>

                                    <p className="mt-2 text-sm leading-6 text-secondary">
                                        Export submitted bug reports into a CSV file
                                        for further analysis.
                                    </p>

                                    <button
                                        type="button"
                                        disabled
                                        className="mt-5 inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-400 opacity-70"
                                    >
                                        <Download size={16} />
                                        Coming Soon
                                    </button>
                                </div>

                                <div className="rounded-xl border border-default bg-hover p-5">
                                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                                        <Database size={22} />
                                    </div>

                                    <h4 className="font-semibold text-primary">
                                        Export Analysis History
                                    </h4>

                                    <p className="mt-2 text-sm leading-6 text-secondary">
                                        Download available AI analysis information
                                        and historical results.
                                    </p>

                                    <button
                                        type="button"
                                        disabled
                                        className="mt-5 inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-400 opacity-70"
                                    >
                                        <Download size={16} />
                                        Coming Soon
                                    </button>
                                </div>
                            </div>

                            <div className="border-t border-default pt-6">
                                <div className="mb-4 flex items-center gap-2">
                                    <ShieldCheck
                                        size={20}
                                        className="text-emerald-400"
                                    />

                                    <h3 className="font-semibold text-primary">
                                        Data & Privacy Information
                                    </h3>
                                </div>

                                <div className="space-y-4">

                                    <div className="rounded-xl border border-default p-4">
                                        <p className="font-medium text-primary">
                                            Data Storage
                                        </p>

                                        <p className="mt-2 text-sm leading-6 text-secondary">
                                            BugWise stores submitted bug reports and
                                            available analysis records through its
                                            configured backend and MongoDB database.
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-default p-4">
                                        <p className="font-medium text-primary">
                                            Data Retention
                                        </p>

                                        <p className="mt-2 text-sm leading-6 text-secondary">
                                            A configurable retention policy has not yet
                                            been implemented. Retention rules will be
                                            defined and enforced through the backend.
                                        </p>
                                    </div>

                                    <InfoBox>
                                        Data export, retention management and account-level
                                        privacy controls require additional backend
                                        endpoints and appropriate permissions.
                                    </InfoBox>

                                </div>
                            </div>
                        </div>
                    )}

                    {/* SAVE CHANGES */}

                    {activeSection !== "data" && (
                        <div className="mt-8 border-t border-default pt-5">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving || isLoadingSettings}
                                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isSaving ? (
                                    <>
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                        Saving...
                                    </>
                                ) : saved ? (
                                    <>
                                        <Check size={18} />
                                        Saved Successfully
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} />
                                        Save Changes
                                    </>
                                )}
                            </button>

                            {saved && (
                                <p className="mt-3 text-sm text-emerald-500">
                                    Your preferences have been saved successfully to MongoDB.
                                </p>
                            )}
                        </div>
                    )}

                </div>
            )}

            {/* FOOTER INFORMATION */}

            <div className="rounded-xl border border-default bg-hover p-4">
                <div className="flex items-start gap-3">
                    <Info
                        size={19}
                        className="mt-0.5 shrink-0 text-blue-400"
                    />

                    <div>
                        <p className="text-sm font-medium text-primary">
                            Settings Storage
                        </p>

                        <p className="mt-1 text-sm leading-6 text-secondary">
                            Workspace settings are retrieved from the BugWise
                            FastAPI backend and stored in MongoDB. Changes are
                            saved when you click Save Changes.
                        </p>
                    </div>
                </div>
            </div>

        </div>
    );
}

/* --------------------------------------------------
   REUSABLE TOGGLE COMPONENT
-------------------------------------------------- */

function ToggleOption({
    title,
    description,
    checked,
    onChange,
}) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-default pb-4">
            <div className="min-w-0">
                <p className="font-medium text-primary">
                    {title}
                </p>

                <p className="mt-1 text-sm leading-6 text-secondary">
                    {description}
                </p>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={onChange}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-blue-600" : "bg-slate-500"
                    }`}
            >
                <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${checked ? "left-6" : "left-1"
                        }`}
                />
            </button>
        </div>
    );
}

/* --------------------------------------------------
   REUSABLE OPTION CARD
-------------------------------------------------- */

function OptionCard({
    title,
    description,
    selected,
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`rounded-xl border p-4 text-left transition ${selected
                    ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/20"
                    : "border-default bg-hover hover:border-blue-500/40"
                }`}
        >
            <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-primary">
                    {title}
                </p>

                {selected && (
                    <Check
                        size={18}
                        className="shrink-0 text-blue-400"
                    />
                )}
            </div>

            <p className="mt-2 text-sm leading-6 text-secondary">
                {description}
            </p>
        </button>
    );
}

/* --------------------------------------------------
   REUSABLE INFORMATION BOX
-------------------------------------------------- */

function InfoBox({ children }) {
    return (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
            <div className="flex items-start gap-3">
                <Info
                    size={19}
                    className="mt-0.5 shrink-0 text-blue-400"
                />

                <p className="text-sm leading-6 text-secondary">
                    {children}
                </p>
            </div>
        </div>
    );
}
