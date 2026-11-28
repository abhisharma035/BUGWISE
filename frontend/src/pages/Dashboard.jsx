
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Bug,
    ClipboardList,
    Clock3,
    CheckCircle2,
    ArrowRight,
    ArrowUpRight,
    Sparkles,
    Activity,
    AlertCircle,
    RefreshCw,
    LoaderCircle,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

function MetricCard({ title, value, description, icon: Icon, accent }) {
    const accents = {
        blue: "bg-blue-500/10 text-blue-400",
        amber: "bg-amber-500/10 text-amber-400",
        emerald: "bg-emerald-500/10 text-emerald-400",
        rose: "bg-rose-500/10 text-rose-400",
    };

    return (
        <div className="rounded-2xl border border-slate-700/80 bg-[#111c2e] p-5 transition hover:border-blue-500/40">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-400">
                        {title}
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-white">
                        {value}
                    </h3>
                </div>

                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accents[accent]}`}>
                    <Icon size={22} />
                </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        Submitted: "bg-blue-500/10 text-blue-300",
        "Under Review": "bg-amber-500/10 text-amber-300",
        Resolved: "bg-emerald-500/10 text-emerald-300",
    };

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-700 text-slate-300"}`}>
            {status || "Unknown"}
        </span>
    );
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export default function Dashboard() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboard = async () => {
        setLoading(true);
        setError("");

        try {
            const data = await api.get(
                "/api/v1/bugs/?skip=0&limit=100"
            );

            setReports(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(
                err.message || "Unable to load dashboard information."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await api.get("/api/v1/bugs/?skip=0&limit=100");
                if (!cancelled) {
                    setReports(Array.isArray(data) ? data : []);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Unable to load dashboard information.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const statistics = useMemo(() => {
        return {
            total: reports.length,
            submitted: reports.filter(
                (report) => report.status === "Submitted"
            ).length,
            underReview: reports.filter(
                (report) => report.status === "In Progress" || report.status === "Triaged"
            ).length,
            resolved: reports.filter(
                (report) => report.status === "Resolved"
            ).length,
        };
    }, [reports]);

    const recentReports = reports.slice(0, 5);

    const statusDistribution = [
        {
            name: "Submitted",
            count: statistics.submitted,
            color: "bg-blue-500",
        },
        {
            name: "Under Review",
            count: statistics.underReview,
            color: "bg-amber-500",
        },
        {
            name: "Resolved",
            count: statistics.resolved,
            color: "bg-emerald-500",
        },
    ];

    const maximumStatusCount = Math.max(
        1,
        ...statusDistribution.map((item) => item.count)
    );

    return (
        <div className="space-y-7 animate-fade-up">

            <PageHeader
                title="Dashboard"
                description="Monitor bug reports and AI-powered triage activity from one place."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={fetchDashboard}
                            disabled={loading}
                            className="bw-button-secondary"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>

                        <Link
                            to="/submit-bug"
                            className="bw-button-primary"
                        >
                            <Bug size={18} />
                            Submit New Bug
                        </Link>
                    </div>
                }
            />

            {/* Data status */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                <Activity
                    size={20}
                    className="mt-0.5 shrink-0 text-blue-400"
                />

                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Live Database Connection
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                        Dashboard information is retrieved from the BugWise
                        FastAPI backend and MongoDB database.
                    </p>
                </div>
            </div>

            {/* Error state */}
            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                    <AlertCircle
                        size={20}
                        className="shrink-0 text-rose-400"
                    />

                    <div>
                        <p className="text-sm font-semibold text-rose-300">
                            Dashboard data could not be loaded
                        </p>

                        <p className="mt-1 text-sm text-slate-400">
                            {error}
                        </p>

                        <button
                            onClick={fetchDashboard}
                            className="mt-3 text-sm font-semibold text-blue-400 hover:text-blue-300"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            )}

            {/* Statistics */}
            <section>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">
                        Overview
                    </h2>

                    <span className="text-xs text-slate-500">
                        Database statistics
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                    <MetricCard
                        title="Total Bug Reports"
                        value={loading ? "—" : statistics.total}
                        description="Reports retrieved from MongoDB"
                        icon={Bug}
                        accent="blue"
                    />

                    <MetricCard
                        title="Submitted"
                        value={loading ? "—" : statistics.submitted}
                        description="Reports awaiting further processing"
                        icon={ClipboardList}
                        accent="amber"
                    />

                    <MetricCard
                        title="Under Review"
                        value={loading ? "—" : statistics.underReview}
                        description="Reports currently under review"
                        icon={Clock3}
                        accent="rose"
                    />

                    <MetricCard
                        title="Resolved Bugs"
                        value={loading ? "—" : statistics.resolved}
                        description="Reports marked as resolved"
                        icon={CheckCircle2}
                        accent="emerald"
                    />

                </div>
            </section>

            {/* Recent reports and status distribution */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

                {/* Recent reports */}
                <div className="overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111c2e] xl:col-span-2">

                    <div className="flex items-center justify-between border-b border-slate-700 p-5">
                        <div>
                            <h2 className="font-bold text-white">
                                Recent Bug Reports
                            </h2>

                            <p className="mt-1 text-xs text-slate-400">
                                Latest reports from MongoDB
                            </p>
                        </div>

                        <Link
                            to="/bugs"
                            className="flex items-center gap-1 text-sm font-semibold text-blue-400 hover:text-blue-300"
                        >
                            View All
                            <ArrowRight size={15} />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center gap-3 py-14 text-sm text-slate-400">
                            <LoaderCircle
                                size={21}
                                className="animate-spin text-blue-400"
                            />
                            Loading recent reports...
                        </div>
                    ) : recentReports.length === 0 ? (
                        <div className="flex flex-col items-center py-14 text-center">
                            <Bug
                                size={32}
                                className="mb-3 text-slate-500"
                            />

                            <p className="font-semibold text-slate-300">
                                No bug reports yet
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                                Submit your first bug report to get started.
                            </p>

                            <Link
                                to="/submit-bug"
                                className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
                            >
                                Submit Bug Report →
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[650px] text-left text-sm">

                                <thead className="bg-[#0b1423] text-xs uppercase tracking-wide text-slate-400">
                                    <tr>
                                        <th className="px-5 py-4">
                                            Bug Report
                                        </th>

                                        <th className="px-5 py-4">
                                            Status
                                        </th>

                                        <th className="px-5 py-4">
                                            Project
                                        </th>

                                        <th className="px-5 py-4">
                                            Created
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-700">
                                    {recentReports.map((report) => (
                                        <tr
                                            key={report.id}
                                            className="transition hover:bg-slate-800/50"
                                        >
                                            <td className="max-w-xs px-5 py-4">
                                                <Link
                                                    to={`/bugs/${report.id}`}
                                                    className="font-semibold text-slate-200 hover:text-blue-400"
                                                >
                                                    {report.summary}
                                                </Link>

                                                <p className="mt-1 break-all text-xs text-slate-500">
                                                    {report.id}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <StatusBadge status={report.status} />
                                            </td>

                                            <td className="px-5 py-4 text-slate-400">
                                                {report.project_name || "—"}
                                            </td>

                                            <td className="px-5 py-4 text-xs text-slate-400">
                                                {formatDate(report.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    )}
                </div>

                {/* Status distribution */}
                <div className="rounded-2xl border border-slate-700/80 bg-[#111c2e] p-5">

                    <div className="mb-6">
                        <h2 className="font-bold text-white">
                            Report Status Distribution
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Breakdown of actual report statuses
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-10">
                            <LoaderCircle
                                size={24}
                                className="animate-spin text-blue-400"
                            />
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {statusDistribution.map((item) => (
                                <div key={item.name}>
                                    <div className="mb-2 flex justify-between text-sm">
                                        <span className="font-medium text-slate-300">
                                            {item.name}
                                        </span>

                                        <span className="font-semibold text-white">
                                            {item.count}
                                        </span>
                                    </div>

                                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                                            style={{
                                                width: `${(item.count / maximumStatusCount) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mt-7 border-t border-slate-700 pt-4">
                        <p className="text-xs leading-5 text-slate-500">
                            Status counts reflect the report status currently
                            stored in MongoDB. Priority statistics are not
                            included because priority predictions are stored
                            separately in the analysis collection.
                        </p>
                    </div>
                </div>

            </section>

            {/* AI capability section */}
            <section className="rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-950/70 to-[#142b4a] p-6">

                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-cyan-300">
                            <Sparkles size={24} />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-white">
                                Intelligent Bug Triage
                            </h2>

                            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                                Analyze submitted bug reports using priority
                                prediction, developer team recommendations,
                                duplicate detection, resolution estimates and
                                historical debugging insights.
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/submit-bug"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                    >
                        Start Analysis
                        <ArrowUpRight size={17} />
                    </Link>

                </div>
            </section>

            {/* AI modules */}
            <section className="pb-4">

                <div className="mb-4 flex items-center gap-2">
                    <Activity size={19} className="text-blue-400" />

                    <h2 className="font-bold text-white">
                        BugWise AI Capabilities
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                        "Priority Prediction",
                        "Team Recommendation",
                        "Duplicate Detection",
                        "Resolution Estimation",
                        "RAG Insights",
                    ].map((module) => (
                        <div
                            key={module}
                            className="rounded-xl border border-slate-700 bg-[#111c2e] p-4 text-center transition hover:border-blue-500/40"
                        >
                            <Sparkles
                                size={19}
                                className="mx-auto mb-2 text-blue-400"
                            />

                            <p className="text-sm font-medium text-slate-300">
                                {module}
                            </p>
                        </div>
                    ))}
                </div>

            </section>

        </div>
    );
}
