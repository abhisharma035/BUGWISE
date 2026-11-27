
import {
    Bug,
    Clock3,
    CheckCircle2,
    ShieldAlert,
    ArrowUpRight,
    ArrowRight,
    Sparkles,
    Activity,
    AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import StatCard from "../components/common/StatCard";
import PageHeader from "../components/common/PageHeader";

const recentBugs = [
    {
        id: "BUG-001",
        title: "Application crashes during login",
        priority: "High",
        status: "Under Review",
        team: "Manual Triage",
    },
    {
        id: "BUG-002",
        title: "Database connection timeout",
        priority: "Urgent",
        status: "Submitted",
        team: "Database Team",
    },
    {
        id: "BUG-003",
        title: "Unexpected UI rendering issue",
        priority: "Normal",
        status: "Resolved",
        team: "Frontend Team",
    },
    {
        id: "BUG-004",
        title: "API response validation failure",
        priority: "Low",
        status: "Submitted",
        team: "Backend Team",
    },
];

const priorityData = [
    { name: "Urgent", count: 12, width: "20%", color: "bg-rose-500" },
    { name: "High", count: 24, width: "40%", color: "bg-orange-500" },
    { name: "Normal", count: 36, width: "60%", color: "bg-blue-500" },
    { name: "Low", count: 18, width: "30%", color: "bg-emerald-500" },
];

function Dashboard() {
    return (
        <div className="space-y-8">

            {/* Page heading */}
            <PageHeader
                title="Dashboard"
                description="Monitor bug reports, AI-powered insights and triage activity from one place."
                action={
                    <Link
                        to="/submit-bug"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Bug size={18} />
                        Submit New Bug
                    </Link>
                }
            />

            {/* Demo data notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <AlertCircle size={20} className="mt-0.5 shrink-0 text-blue-600" />
                <div>
                    <p className="text-sm font-semibold text-blue-900">
                        Dashboard preview
                    </p>
                    <p className="mt-1 text-xs leading-5 text-blue-700">
                        These are sample display values. Live dashboard statistics
                        will be connected to MongoDB and FastAPI in Phase 8.
                    </p>
                </div>
            </div>

            {/* Statistics cards */}
            <section>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">
                        Overview
                    </h2>

                    <span className="text-xs text-slate-400">
                        Sample metrics
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                    <StatCard
                        title="Total Bug Reports"
                        value="90"
                        description="Sample reports"
                        icon={Bug}
                        accent="blue"
                    />

                    <StatCard
                        title="Pending Reviews"
                        value="18"
                        description="Awaiting review"
                        icon={Clock3}
                        accent="amber"
                    />

                    <StatCard
                        title="Resolved Bugs"
                        value="42"
                        description="Sample resolved reports"
                        icon={CheckCircle2}
                        accent="emerald"
                    />

                    <StatCard
                        title="High Priority"
                        value="12"
                        description="Require attention"
                        icon={ShieldAlert}
                        accent="rose"
                    />

                </div>
            </section>

            {/* Main dashboard content */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

                {/* Recent bug reports */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">

                    <div className="flex items-center justify-between border-b border-slate-100 p-5">

                        <div>
                            <h2 className="font-bold text-slate-900">
                                Recent Bug Reports
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                Latest sample submissions
                            </p>
                        </div>

                        <Link
                            to="/bugs"
                            className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                        >
                            View All
                            <ArrowRight size={15} />
                        </Link>

                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">

                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4">Bug Report</th>
                                    <th className="px-5 py-4">Priority</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Team</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">

                                {recentBugs.map((bug) => (
                                    <tr key={bug.id} className="transition hover:bg-slate-50">

                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-slate-800">
                                                {bug.title}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                {bug.id}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${bug.priority === "Urgent"
                                                ? "bg-rose-100 text-rose-700"
                                                : bug.priority === "High"
                                                    ? "bg-orange-100 text-orange-700"
                                                    : bug.priority === "Normal"
                                                        ? "bg-blue-100 text-blue-700"
                                                        : "bg-slate-100 text-slate-600"
                                                }`}>
                                                {bug.priority}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-xs text-slate-600">
                                            {bug.status}
                                        </td>

                                        <td className="px-5 py-4 text-xs text-slate-600">
                                            {bug.team}
                                        </td>

                                    </tr>
                                ))}

                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Priority distribution */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5">

                    <div className="mb-6">
                        <h2 className="font-bold text-slate-900">
                            Priority Distribution
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Sample breakdown by priority
                        </p>
                    </div>

                    <div className="space-y-6">

                        {priorityData.map((item) => (
                            <div key={item.name}>

                                <div className="mb-2 flex justify-between text-sm">
                                    <span className="font-medium text-slate-600">
                                        {item.name}
                                    </span>

                                    <span className="font-semibold text-slate-800">
                                        {item.count}
                                    </span>
                                </div>

                                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className={`h-full rounded-full ${item.color}`}
                                        style={{ width: item.width }}
                                    />
                                </div>

                            </div>
                        ))}

                    </div>

                </div>

            </section>

            {/* AI capability section */}
            <section className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-6">

                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

                    <div className="flex items-start gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <Sparkles size={24} />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Intelligent Bug Triage
                            </h2>

                            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                                Analyze submitted bug reports using priority prediction,
                                developer team recommendations, duplicate detection,
                                resolution estimates and historical debugging insights.
                            </p>
                        </div>

                    </div>

                    <Link
                        to="/submit-bug"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        Start Analysis
                        <ArrowUpRight size={17} />
                    </Link>

                </div>

            </section>

            {/* AI modules */}
            <section className="pb-4">

                <div className="mb-4 flex items-center gap-2">
                    <Activity size={19} className="text-blue-600" />

                    <h2 className="font-bold text-slate-900">
                        BugWise AI Capabilities
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                    {[
                        "Priority Prediction",
                        "Team Recommendation",
                        "Duplicate Detection",
                        "Resolution Estimation",
                        "RAG Insights"
                    ].map((module) => (
                        <div
                            key={module}
                            className="rounded-xl border border-slate-200 bg-white p-4 text-center"
                        >
                            <Sparkles
                                size={19}
                                className="mx-auto mb-2 text-blue-600"
                            />

                            <p className="text-sm font-medium text-slate-700">
                                {module}
                            </p>
                        </div>
                    ))}

                </div>

            </section>

        </div>
    );
}

export default Dashboard;
