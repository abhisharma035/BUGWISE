
import { NavLink, Link } from "react-router-dom";

import {
    LayoutDashboard,
    FilePlus2,
    ClipboardList,
    ShieldCheck,
    BrainCircuit,
    Settings,
    LifeBuoy,
    Bug,
    X,
    ChevronRight,
    Activity,
} from "lucide-react";

const mainNavigation = [
    {
        name: "Dashboard",
        path: "/",
        icon: LayoutDashboard,
        end: true,
    },
    {
        name: "Submit Bug",
        path: "/submit-bug",
        icon: FilePlus2,
    },
    {
        name: "Bug History",
        path: "/bugs",
        icon: ClipboardList,
    },
    {
        name: "Human Review",
        path: "/review",
        icon: ShieldCheck,
    },
];

export default function Sidebar({
    isOpen = false,
    onClose = () => { },
}) {
    const linkClass = ({ isActive }) =>
        `group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${isActive
            ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
            : "border-transparent text-secondary hover:bg-hover hover:text-primary"
        }`;

    return (
        <>
            {/* Mobile overlay */}
            {isOpen && (
                <button
                    type="button"
                    aria-label="Close navigation overlay"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 shrink-0 flex-col border-r border-default bg-sidebar transition-transform duration-300 lg:static lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {/* Brand */}
                <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-default px-5">
                    <Link
                        to="/"
                        onClick={onClose}
                        className="flex items-center gap-3"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
                            <Bug size={23} className="text-white" />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-primary">
                                BugWise
                            </h1>

                            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
                                Intelligent Bug Triage
                            </p>
                        </div>
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-secondary transition hover:bg-hover lg:hidden"
                        aria-label="Close sidebar"
                    >
                        <X size={19} />
                    </button>
                </div>

                {/* Main Navigation */}
                <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">

                    {/* Workspace */}
                    <div>
                        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                            Workspace
                        </p>

                        <nav className="space-y-1.5">
                            {mainNavigation.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end={item.end}
                                        onClick={onClose}
                                        className={linkClass}
                                    >
                                        <Icon size={19} />
                                        <span>{item.name}</span>
                                    </NavLink>
                                );
                            })}
                        </nav>
                    </div>

                    {/* AI Intelligence */}
                    <div>
                        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                            Intelligence
                        </p>

                        <Link
                            to="/ai-insights"
                            onClick={onClose}
                            className="group relative block overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/90 via-[#142b4a] to-[#10223b] p-4 transition hover:border-cyan-400/50"
                        >
                            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl" />

                            <div className="relative">
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 text-cyan-300">
                                        <BrainCircuit size={20} />
                                    </div>

                                    <ChevronRight
                                        size={17}
                                        className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-300"
                                    />
                                </div>

                                <h3 className="font-semibold text-white">
                                    BugWise AI
                                </h3>

                                <p className="mt-1 text-xs leading-5 text-slate-300">
                                    Explore intelligent bug analysis and historical insights.
                                </p>

                                <div className="mt-3 flex items-center gap-2">
                                    <Activity
                                        size={13}
                                        className="text-emerald-400"
                                    />

                                    <span className="text-[10px] font-medium text-emerald-300">
                                        AI workspace
                                    </span>
                                </div>
                            </div>
                        </Link>
                    </div>
                </div>

                {/* Bottom Navigation */}
                <div className="shrink-0 space-y-0.5 border-t border-default bg-sidebar px-3 py-2">
                    <NavLink
                        to="/settings"
                        onClick={onClose}
                        className={linkClass}
                    >
                        <Settings size={18} />
                        <span>Settings</span>
                    </NavLink>

                    <NavLink
                        to="/help"
                        onClick={onClose}
                        className={linkClass}
                    >
                        <LifeBuoy size={18} />
                        <span>Help & Support</span>
                    </NavLink>

                    {/* Workspace Status */}
                    <div className="mt-2 rounded-lg border border-default bg-surface px-3 py-2">
                        <div className="flex items-center gap-2">
                            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                            <span className="text-[11px] font-medium text-primary">
                                Local Workspace
                            </span>
                        </div>

                        <p className="mt-0.5 text-[9px] text-secondary">
                            BugWise development environment
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}
