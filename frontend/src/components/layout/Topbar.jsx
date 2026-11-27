
import { useLocation, Link } from "react-router-dom";
import {
    Menu,
    Search,
    Bell,
    ChevronRight,
    Sparkles,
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
        description: "Explore the platform's AI capabilities.",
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
];

export default function Topbar({ onMenuClick }) {
    const location = useLocation();

    const currentPage = pageDetails.find((item) =>
        item.match(location.pathname)
    );

    const title = currentPage?.title || "Page Not Found";
    const description =
        currentPage?.description || "The requested page could not be found.";

    return (
        <header className="z-30 flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#0b1220]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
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
                            BugWise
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

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-500 md:flex">
                    <Search size={15} />
                    <span>Search workspace</span>
                    <kbd className="ml-3 rounded border border-slate-700 px-1.5 py-0.5 text-[10px]">
                        Ctrl K
                    </kbd>
                </div>

                <button
                    type="button"
                    aria-label="Notifications"
                    title="Notifications"
                    className="relative rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-slate-400 transition hover:border-slate-700 hover:text-white"
                >
                    <Bell size={18} />
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                </button>

                <Link
                    to="/ai-insights"
                    title="Open BugWise AI"
                    className="hidden items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/20 sm:flex"
                >
                    <Sparkles size={15} />
                    AI Insights
                </Link>

                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-sm font-bold text-blue-300">
                    BW
                </div>
            </div>
        </header>
    );
}
