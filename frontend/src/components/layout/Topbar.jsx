import { getInitials } from "../../utils/format";
import { clearAuthSession, getAuthUser } from "../../services/auth";
import api from "../../services/api";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    useLocation,
    Link,
    useNavigate,
} from "react-router-dom";

import {
    Menu,
    Search,
    Bell,
    ChevronRight,
    Sparkles,
    X,
    Check,
    CheckCheck,
    Bug,
    BrainCircuit,
    LayoutDashboard,
    FilePlus,
    History,
    ShieldCheck,
    Settings,
    CircleHelp,
    Clock3,
    ArrowRight,
} from "lucide-react";

const pageDetails = [
    {
        match: (path) => path === "/",
        title: "Dashboard",
        description: "Your intelligent bug triage overview.",
    },
    {
        match: (path) => path === "/submit-bug",
        title: "Submit Bug",
        description: "Create a new software bug report.",
    },
    {
        match: (path) => path === "/bugs",
        title: "Bug History",
        description: "Explore and manage reported bugs.",
    },
    {
        match: (path) => path.startsWith("/bugs/"),
        title: "Bug Details",
        description: "Review bug information and analysis.",
    },
    {
        match: (path) => path === "/review",
        title: "Human Review",
        description: "Verify AI-generated recommendations.",
    },
    {
        match: (path) => path.startsWith("/analysis/"),
        title: "AI Analysis",
        description: "Intelligent analysis of your bug report.",
    },
    {
        match: (path) => path === "/ai-insights",
        title: "BugWise AI",
        description:
            "Explore bug analysis, team recommendations, and historical insights.",
    },
    {
        match: (path) => path === "/settings",
        title: "Settings",
        description: "Manage your workspace preferences.",
    },
    {
        match: (path) => path === "/help",
        title: "Help & Support",
        description: "Guidance for using BugWise.",
    },
    {
        match: (path) => path === "/login",
        title: "Sign In",
        description: "Authenticate to access your BugWise workspace and role.",
    },
];

const pageSearchItems = [
    {
        title: "Dashboard",
        description: "Workspace overview and statistics",
        path: "/",
        keywords: "home overview statistics",
        icon: LayoutDashboard,
    },
    {
        title: "Submit Bug",
        description: "Create a new bug report",
        path: "/submit-bug",
        keywords: "create report new bug",
        icon: FilePlus,
    },
    {
        title: "Bug History",
        description: "Search and browse bug reports",
        path: "/bugs",
        keywords: "reports history submitted",
        icon: History,
    },
    {
        title: "Human Review",
        description: "Review AI recommendations",
        path: "/review",
        keywords: "approval feedback reviewer",
        icon: ShieldCheck,
    },
    {
        title: "AI Insights",
        description: "Explore AI analytics and historical insights",
        path: "/ai-insights",
        keywords: "bugwise ai analytics rag duplicate",
        icon: BrainCircuit,
    },
    {
        title: "Settings",
        description: "Manage workspace preferences",
        path: "/settings",
        keywords: "profile appearance notifications preferences",
        icon: Settings,
    },
    {
        title: "Help & Support",
        description: "Guides and troubleshooting",
        path: "/help",
        keywords: "help guide faq support",
        icon: CircleHelp,
    },
    {
        title: "Sign In / Register",
        description: "Authenticate with your BugWise account",
        path: "/login",
        keywords: "login signin register auth account",
        icon: ShieldCheck,
    },
];

function formatTime(value) {
    if (!value) return "Time unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Time unavailable";

    return date.toLocaleString();
}

export default function Topbar({ onMenuClick }) {
    const location = useLocation();
    const navigate = useNavigate();

    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [reports, setReports] = useState([]);
    const [reportsError, setReportsError] = useState("");

    const [notificationsOpen, setNotificationsOpen] = useState(false);

    // Restore read notifications after a page refresh.
    const [readNotifications, setReadNotifications] = useState(() => {
        try {
            const stored = localStorage.getItem(
                "bugwise_read_notifications"
            );

            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });

    const searchInputRef = useRef(null);
    const searchPanelRef = useRef(null);
    const notificationPanelRef = useRef(null);

    const currentPage = pageDetails.find((item) =>
        item.match(location.pathname)
    );

    const title = currentPage?.title || "Page Not Found";
    const description =
        currentPage?.description || "The requested page could not be found.";

    // Save read notification IDs whenever the state changes (capped at 200).
    useEffect(() => {
        try {
            localStorage.setItem(
                "bugwise_read_notifications",
                JSON.stringify(readNotifications.slice(-200))
            );
        } catch (error) {
            console.error("Could not save notification read state:", error);
        }
    }, [readNotifications]);

    // Load real report data for search and notifications.
    const loadReports = async () => {
        try {
            setReportsError("");
            const data = await api.get("/api/v1/bugs/?skip=0&limit=100");
            if (!Array.isArray(data)) {
                throw new Error("Unexpected response from the backend.");
            }
            setReports(data);
        } catch (error) {
            setReportsError(
                error.message || "Could not load bug reports."
            );
        }
    };

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await api.get("/api/v1/bugs/?skip=0&limit=100");
                if (!cancelled && Array.isArray(data)) {
                    setReports(data);
                    setReportsError("");
                }
            } catch (error) {
                if (!cancelled) {
                    setReportsError(error.message || "Could not load bug reports.");
                }
            }
        })();
        return () => { cancelled = true; };
    }, [location.pathname]);

    // Global keyboard shortcut: Ctrl + K / Cmd + K.
    useEffect(() => {
        const handleShortcut = (event) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                setNotificationsOpen(false);
                setSearchOpen(true);
            }

            if (event.key === "Escape") {
                setSearchOpen(false);
                setNotificationsOpen(false);
            }
        };

        window.addEventListener("keydown", handleShortcut);

        return () => {
            window.removeEventListener("keydown", handleShortcut);
        };
    }, []);

    useEffect(() => {
        if (searchOpen) {
            searchInputRef.current?.focus();
        }
    }, [searchOpen]);

    // Close a panel when clicking outside it.
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                searchOpen &&
                searchPanelRef.current &&
                !searchPanelRef.current.contains(event.target)
            ) {
                setSearchOpen(false);
            }

            if (
                notificationsOpen &&
                notificationPanelRef.current &&
                !notificationPanelRef.current.contains(event.target)
            ) {
                setNotificationsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, [searchOpen, notificationsOpen]);

    const searchResults = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) {
            return {
                pages: pageSearchItems.slice(0, 5),
                bugs: [],
            };
        }

        const pages = pageSearchItems.filter((item) => {
            const searchable =
                `${item.title} ${item.description} ${item.keywords}`.toLowerCase();

            return searchable.includes(query);
        });

        const bugs = reports
            .filter((report) => {
                const searchable = [
                    report.summary,
                    report.id,
                    report.project_name,
                    report.component,
                    report.status,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                return searchable.includes(query);
            })
            .slice(0, 8);

        return { pages, bugs };
    }, [searchQuery, reports]);

    // Generate notifications from actual saved reports.
    const notifications = useMemo(() => {
        return reports
            .map((report) => {
                if (report.has_analysis) {
                    return {
                        id: `analysis-${report.id}`,
                        title: "AI analysis completed",
                        description: report.summary,
                        detail: `Priority: ${report.priority_prediction?.predicted_priority ||
                            "Not available"
                            }`,
                        time: report.analyzed_at || report.created_at,
                        icon: BrainCircuit,
                        color: "text-violet-400",
                        path: `/analysis/${report.id}`,
                    };
                }

                return {
                    id: `submitted-${report.id}`,
                    title: "Bug report submitted",
                    description: report.summary,
                    detail: `Status: ${report.status || "Submitted"}`,
                    time: report.created_at,
                    icon: Bug,
                    color: "text-blue-400",
                    path: `/bugs/${report.id}`,
                };
            })
            .sort(
                (a, b) =>
                    new Date(b.time || 0).getTime() -
                    new Date(a.time || 0).getTime()
            )
            .slice(0, 15);
    }, [reports]);

    const unreadCount = notifications.filter(
        (item) => !readNotifications.includes(item.id)
    ).length;

    const openSearchResult = (path) => {
        setSearchOpen(false);
        setSearchQuery("");
        navigate(path);
    };

    const markAsRead = (id) => {
        setReadNotifications((previous) =>
            previous.includes(id) ? previous : [...previous, id]
        );
    };

    const markAllAsRead = () => {
        setReadNotifications((previous) => {
            const updated = [
                ...new Set([
                    ...previous,
                    ...notifications.map((item) => item.id),
                ]),
            ];

            return updated;
        });
    };

    const openNotification = (item) => {
        markAsRead(item.id);
        setNotificationsOpen(false);
        navigate(item.path);
    };

    return (
        <header className="relative z-30 flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#0b1220]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

            {/* Page heading */}
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                    className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-slate-300 transition hover:border-blue-500/40 hover:text-white lg:hidden"
                >
                    <Menu size={20} />
                </button>

                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="hidden text-xs text-slate-600 sm:inline">
                            Workspace
                        </span>

                        <ChevronRight
                            size={13}
                            className="hidden text-slate-700 sm:block"
                        />

                        <h2 className="truncate text-base font-bold text-white sm:text-lg">
                            {title}
                        </h2>
                    </div>

                    <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
                        {description}
                    </p>
                </div>
            </div>

            {/* Header actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">

                {/* Global Search */}
                <button
                    type="button"
                    onClick={() => {
                        setNotificationsOpen(false);
                        setSearchOpen(true);
                    }}
                    aria-label="Search workspace"
                    className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-400 transition hover:border-blue-500/40 hover:text-white md:flex"
                >
                    <Search size={15} />
                    <span>Search workspace</span>
                    <kbd className="ml-3 rounded border border-slate-700 px-1.5 py-0.5 text-[10px]">
                        Ctrl K
                    </kbd>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setSearchOpen(false);
                        setNotificationsOpen((previous) => !previous);
                    }}
                    aria-label="Notifications"
                    aria-expanded={notificationsOpen}
                    title="Notifications"
                    className="relative rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-slate-400 transition hover:border-slate-700 hover:text-white"
                >
                    <Bell size={18} />

                    {unreadCount > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 text-[9px] font-bold text-white">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                </button>

                <Link
                    to="/ai-insights"
                    title="Open BugWise AI"
                    className="hidden items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/20 sm:flex"
                >
                    <Sparkles size={15} />
                    AI Insights
                </Link>

                <ProfileBadge />
            </div>

            {/* Search dialog */}
            {searchOpen && (
                <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/65 px-4 pt-[12vh] backdrop-blur-sm">
                    <div
                        ref={searchPanelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Search BugWise workspace"
                        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
                    >
                        <div className="flex items-center gap-3 border-b border-slate-800 px-4">
                            <Search size={20} className="shrink-0 text-blue-400" />

                            <input
                                ref={searchInputRef}
                                type="search"
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        const firstPage = searchResults.pages[0];
                                        const firstBug = searchResults.bugs[0];

                                        if (searchQuery.trim() && firstBug) {
                                            openSearchResult(`/bugs/${firstBug.id}`);
                                        } else if (firstPage) {
                                            openSearchResult(firstPage.path);
                                        } else if (firstBug) {
                                            openSearchResult(`/bugs/${firstBug.id}`);
                                        }
                                    }
                                }}
                                placeholder="Search pages, bug titles, IDs, projects..."
                                className="min-w-0 flex-1 bg-transparent py-5 text-sm text-white outline-none placeholder:text-slate-500"
                            />

                            <kbd className="hidden rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-500 sm:block">
                                ESC
                            </kbd>

                            <button
                                type="button"
                                onClick={() => setSearchOpen(false)}
                                aria-label="Close search"
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="max-h-[65vh] overflow-y-auto p-3">
                            {!searchQuery.trim() && (
                                <p className="px-3 py-2 text-xs text-slate-500">
                                    QUICK NAVIGATION
                                </p>
                            )}

                            {searchResults.pages.length > 0 && (
                                <div className="mb-3">
                                    {searchQuery.trim() && (
                                        <p className="px-3 py-2 text-xs font-semibold text-slate-500">
                                            PAGES
                                        </p>
                                    )}

                                    {searchResults.pages.map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <button
                                                type="button"
                                                key={item.path}
                                                onClick={() => openSearchResult(item.path)}
                                                className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-800"
                                            >
                                                <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
                                                    <Icon size={18} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-semibold text-slate-200">
                                                        {item.title}
                                                    </p>

                                                    <p className="mt-0.5 text-xs text-slate-500">
                                                        {item.description}
                                                    </p>
                                                </div>

                                                <ArrowRight
                                                    size={16}
                                                    className="text-slate-500"
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {searchQuery.trim() && searchResults.bugs.length > 0 && (
                                <div>
                                    <p className="px-3 py-2 text-xs font-semibold text-slate-500">
                                        BUG REPORTS
                                    </p>

                                    {searchResults.bugs.map((report) => (
                                        <button
                                            type="button"
                                            key={report.id}
                                            onClick={() =>
                                                openSearchResult(`/bugs/${report.id}`)
                                            }
                                            className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-800"
                                        >
                                            <div className="rounded-lg bg-violet-500/10 p-2 text-violet-400">
                                                <Bug size={18} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-slate-200">
                                                    {report.summary}
                                                </p>

                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {report.id} · {report.project_name || "BugWise"}
                                                </p>
                                            </div>

                                            <span className="shrink-0 rounded-full bg-slate-800 px-2 py-1 text-[10px] text-slate-400">
                                                {report.status}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {searchQuery.trim() &&
                                searchResults.pages.length === 0 &&
                                searchResults.bugs.length === 0 && (
                                    <div className="px-4 py-10 text-center">
                                        <Search
                                            size={28}
                                            className="mx-auto mb-3 text-slate-600"
                                        />

                                        <p className="font-semibold text-slate-200">
                                            No results found
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Try another page name, bug title or report ID.
                                        </p>

                                        {reportsError && (
                                            <p className="mt-3 text-xs text-amber-400">
                                                Bug search unavailable: {reportsError}
                                            </p>
                                        )}
                                    </div>
                                )}

                            {searchQuery.trim() &&
                                searchResults.pages.length === 0 &&
                                searchResults.bugs.length > 0 && (
                                    <p className="px-3 py-2 text-xs text-slate-500">
                                        Matching bug reports
                                    </p>
                                )}

                            {!searchQuery.trim() && (
                                <p className="px-3 pb-2 text-[11px] text-slate-600">
                                    Tip: Press Ctrl + K anytime to open workspace search.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Notifications dropdown */}
            {notificationsOpen && (
                <div
                    ref={notificationPanelRef}
                    className="absolute right-4 top-[68px] z-[60] w-[min(420px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl sm:right-6"
                >
                    <div className="flex items-center justify-between border-b border-slate-800 p-4">
                        <div>
                            <h3 className="font-semibold text-white">
                                Notifications
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                {unreadCount} unread
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={loadReports}
                                title="Refresh notifications"
                                aria-label="Refresh notifications"
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <Clock3 size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={markAllAsRead}
                                disabled={unreadCount === 0}
                                className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <CheckCheck size={15} />
                                Read all
                            </button>
                        </div>
                    </div>

                    <div className="max-h-[430px] overflow-y-auto">
                        {reportsError && (
                            <div className="p-4 text-sm text-amber-400">
                                Could not load notifications: {reportsError}
                            </div>
                        )}

                        {!reportsError && notifications.length === 0 && (
                            <div className="p-8 text-center">
                                <Bell
                                    size={28}
                                    className="mx-auto mb-3 text-slate-600"
                                />

                                <p className="font-semibold text-slate-200">
                                    No notifications yet
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    Notifications will appear when BugWise reports are available.
                                </p>
                            </div>
                        )}

                        {notifications.map((item) => {
                            const Icon = item.icon;
                            const isRead = readNotifications.includes(item.id);

                            return (
                                <div
                                    key={item.id}
                                    className={`flex items-start gap-3 border-b border-slate-800 p-4 transition hover:bg-slate-900 ${isRead ? "opacity-65" : "bg-blue-500/[0.04]"
                                        }`}
                                >
                                    <div
                                        className={`mt-0.5 rounded-lg bg-slate-800 p-2 ${item.color}`}
                                    >
                                        <Icon size={18} />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => openNotification(item)}
                                        className="min-w-0 flex-1 text-left"
                                    >
                                        <p className="text-sm font-semibold text-slate-200">
                                            {item.title}
                                        </p>

                                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                                            {item.description}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {item.detail}
                                        </p>

                                        <p className="mt-2 text-[10px] text-slate-600">
                                            {formatTime(item.time)}
                                        </p>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-1">
                                        {!isRead && (
                                            <span className="h-2 w-2 rounded-full bg-blue-400" />
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => markAsRead(item.id)}
                                            disabled={isRead}
                                            title="Mark as read"
                                            aria-label="Mark notification as read"
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:opacity-30"
                                        >
                                            <Check size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="border-t border-slate-800 p-3">
                        <Link
                            to="/bugs"
                            onClick={() => setNotificationsOpen(false)}
                            className="flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/10"
                        >
                            View all bug reports
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}

function ProfileBadge() {
    const [user, setUser] = useState(() => getAuthUser());

    useEffect(() => {
        const sync = () => setUser(getAuthUser());
        window.addEventListener("bugwise-auth-change", sync);
        return () => window.removeEventListener("bugwise-auth-change", sync);
    }, []);

    let fallbackName = "";
    try {
        fallbackName = JSON.parse(localStorage.getItem("bugwise_profile") || "{}")?.name || "";
    } catch {
        fallbackName = "";
    }

    const displayName = user?.name || fallbackName || "BugWise user";

    if (!user) {
        return (
            <Link
                to="/login"
                title={`Sign in (${displayName})`}
                className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/15 px-3 py-2 text-xs font-bold text-blue-300 transition hover:bg-blue-500/25"
            >
                <span>{getInitials(displayName)}</span>
                <span className="hidden sm:inline">Sign In</span>
            </Link>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <div
                title={`${user.name} (${user.role})`}
                className="flex h-9 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-300"
            >
                <span className="font-bold">{getInitials(user.name)}</span>
                <span className="hidden uppercase tracking-wide sm:inline">{user.role}</span>
            </div>
            <button
                type="button"
                onClick={() => clearAuthSession()}
                className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
            >
                Sign Out
            </button>
        </div>
    );
}
