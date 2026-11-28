
import { useState } from "react";

import {
    Settings as SettingsIcon,
    User,
    Bell,
    Palette,
    Check,
    ChevronDown,
    Save,
    X,
} from "lucide-react";

const settingItems = [
    {
        id: "profile",
        title: "Profile",
        description: "Manage your workspace profile information.",
        icon: User,
    },
    {
        id: "notifications",
        title: "Notifications",
        description: "Manage your notification preferences.",
        icon: Bell,
    },
    {
        id: "appearance",
        title: "Appearance",
        description: "Customize your workspace appearance.",
        icon: Palette,
    },
    {
        id: "application",
        title: "Application",
        description: "Configure general application preferences.",
        icon: SettingsIcon,
    },
];

export default function Settings() {
    const [activeSection, setActiveSection] = useState(null);

    const [profile, setProfile] = useState({
        name: "BugWise User",
        email: "",
    });

    const [notifications, setNotifications] = useState({
        analysis: true,
        review: true,
        updates: false,
    });

    const [theme, setTheme] = useState("Dark");

    const [preferences, setPreferences] = useState({
        confidence: true,
        compact: false,
    });

    const [saved, setSaved] = useState(false);

    const toggleSection = (id) => {
        setActiveSection(activeSection === id ? null : id);
        setSaved(false);
    };

    const updateNotification = (key) => {
        setNotifications((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
        setSaved(false);
    };

    const updatePreference = (key) => {
        setPreferences((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
        setSaved(false);
    };

    const handleSave = () => {
        setSaved(true);
    };

    const inputClass =
        "w-full rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

    const labelClass =
        "mb-2 block text-sm font-medium text-slate-300";

    return (
        <div className="space-y-6">
            <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                    Workspace
                </p>

                <h1 className="mt-2 text-3xl font-bold text-white">
                    Settings
                </h1>

                <p className="mt-2 text-slate-400">
                    Manage your BugWise workspace preferences.
                </p>
            </div>

            {/* Settings Cards */}
            <div className="grid gap-5 md:grid-cols-2">
                {settingItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleSection(item.id)}
                            aria-expanded={isActive}
                            className={`rounded-2xl border bg-slate-900 p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-500/50 hover:bg-slate-800 ${isActive
                                    ? "border-blue-500 ring-2 ring-blue-500/20"
                                    : "border-slate-700"
                                }`}
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                                    <Icon size={22} />
                                </div>

                                <ChevronDown
                                    size={20}
                                    className={`text-slate-400 transition ${isActive ? "rotate-180" : ""
                                        }`}
                                />
                            </div>

                            <h2 className="font-semibold text-white">
                                {item.title}
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                {item.description}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* Selected Settings Panel */}
            {activeSection && (
                <div className="rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-sm">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-white">
                                {
                                    settingItems.find(
                                        (item) => item.id === activeSection
                                    )?.title
                                }
                            </h2>

                            <p className="mt-1 text-sm text-slate-400">
                                Update your workspace settings below.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setActiveSection(null)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            aria-label="Close settings panel"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Profile */}
                    {activeSection === "profile" && (
                        <div className="max-w-xl space-y-5">
                            <div>
                                <label className={labelClass} htmlFor="display-name">
                                    Display Name
                                </label>

                                <input
                                    id="display-name"
                                    type="text"
                                    value={profile.name}
                                    onChange={(e) => {
                                        setProfile({
                                            ...profile,
                                            name: e.target.value,
                                        });
                                        setSaved(false);
                                    }}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass} htmlFor="email-address">
                                    Email Address
                                </label>

                                <input
                                    id="email-address"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={profile.email}
                                    onChange={(e) => {
                                        setProfile({
                                            ...profile,
                                            email: e.target.value,
                                        });
                                        setSaved(false);
                                    }}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    )}

                    {/* Notifications */}
                    {activeSection === "notifications" && (
                        <div className="max-w-xl space-y-5">
                            {[
                                {
                                    key: "analysis",
                                    title: "Analysis Completed",
                                    description:
                                        "Receive updates when bug analysis is completed.",
                                },
                                {
                                    key: "review",
                                    title: "Human Review",
                                    description:
                                        "Receive updates about pending review activities.",
                                },
                                {
                                    key: "updates",
                                    title: "Application Updates",
                                    description:
                                        "Receive general application update notifications.",
                                },
                            ].map((item) => (
                                <ToggleOption
                                    key={item.key}
                                    title={item.title}
                                    description={item.description}
                                    checked={notifications[item.key]}
                                    onChange={() => updateNotification(item.key)}
                                />
                            ))}
                        </div>
                    )}

                    {/* Appearance */}
                    {activeSection === "appearance" && (
                        <div className="max-w-xl space-y-4">
                            <label className={labelClass} htmlFor="workspace-theme">
                                Workspace Theme
                            </label>

                            <select
                                id="workspace-theme"
                                value={theme}
                                onChange={(e) => {
                                    setTheme(e.target.value);
                                    setSaved(false);
                                }}
                                className={inputClass}
                            >
                                <option value="Light">Light</option>
                                <option value="Dark">Dark</option>
                            </select>

                            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
                                <p className="text-sm font-semibold text-slate-200">
                                    Theme Preview
                                </p>

                                <div
                                    className={`mt-3 rounded-lg p-5 ${theme === "Dark"
                                            ? "bg-slate-950 text-white"
                                            : "bg-slate-200 text-slate-900"
                                        }`}
                                >
                                    <p className="font-semibold">BugWise Workspace</p>
                                    <p className="mt-1 text-sm opacity-75">
                                        {theme} theme selected
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Application */}
                    {activeSection === "application" && (
                        <div className="max-w-xl space-y-5">
                            <ToggleOption
                                title="Show Confidence Scores"
                                description="Display model confidence information in analysis results."
                                checked={preferences.confidence}
                                onChange={() => updatePreference("confidence")}
                            />

                            <ToggleOption
                                title="Compact Layout"
                                description="Use a more compact layout for workspace content."
                                checked={preferences.compact}
                                onChange={() => updatePreference("compact")}
                            />
                        </div>
                    )}

                    <div className="mt-7 border-t border-slate-700 pt-5">
                        <button
                            type="button"
                            onClick={handleSave}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            {saved ? <Check size={18} /> : <Save size={18} />}
                            {saved ? "Saved in Preview" : "Save Changes"}
                        </button>

                        {saved && (
                            <p className="mt-3 text-sm text-emerald-400">
                                Your changes are reflected in this page's current session.
                            </p>
                        )}
                    </div>
                </div>
            )}

            <p className="text-sm text-slate-500">
                Settings are currently stored in frontend session state.
                Permanent storage and account integration will be added later.
            </p>
        </div>
    );
}

function ToggleOption({ title, description, checked, onChange }) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-slate-700 pb-4">
            <div>
                <p className="font-medium text-slate-200">{title}</p>
                <p className="mt-1 text-sm text-slate-400">
                    {description}
                </p>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={onChange}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-blue-600" : "bg-slate-600"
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
