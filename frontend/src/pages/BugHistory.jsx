import { buildExportPath, getPriority } from "../utils/format";
import { getWorkspacePreferences } from "../services/auth";

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    Filter,
    Bug,
    Eye,
    Sparkles,
    RefreshCw,
    ClipboardList,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

function PriorityBadge({ priority }) {
    const styles = {
        Urgent: "bg-rose-500/15 text-rose-400 border-rose-500/20",
        High: "bg-orange-500/15 text-orange-400 border-orange-500/20",
        Normal: "bg-blue-500/15 text-blue-400 border-blue-500/20",
        Low: "bg-slate-500/15 text-slate-400 border-slate-500/20"
    };

    return (
        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${styles[priority] || styles.Low}`}>
            {priority || "Not analyzed"}
        </span>
    );
}

function StatusBadge({ status }) {
    const styles = {
        Submitted: "bg-blue-500/15 text-blue-400",
        "In Progress": "bg-amber-500/15 text-amber-400", Triaged: "bg-indigo-500/15 text-indigo-300", Duplicate: "bg-slate-500/15 text-slate-300",
        Resolved: "bg-emerald-500/15 text-emerald-400"
    };

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-500/15 text-slate-400"}`}>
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
        year: "numeric"
    });
}

export default function BugHistory() {
    const initialLimit = Number(getWorkspacePreferences().pageSize) || 25;
    const [reports, setReports] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(0);
    const [pageSize] = useState(initialLimit);
    const [searchTerm, setSearchTerm] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState("");

    const fetchReports = async (targetPage = page) => {
        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                skip: String(targetPage * pageSize),
                limit: String(pageSize),
            });
            if (statusFilter !== "All") params.set("status", statusFilter);
            if (priorityFilter !== "All") params.set("priority", priorityFilter);
            if (searchTerm.trim()) params.set("search", searchTerm.trim());

            const { data, total } = await api.getWithMeta(`/api/v1/bugs/?${params.toString()}`);

            const items = Array.isArray(data) ? data : [];
            setReports(items);
            setTotalCount(total ?? items.length);
        } catch (err) {
            setError(err.message || "Unable to load bug reports.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const params = new URLSearchParams({
                    skip: String(page * pageSize),
                    limit: String(pageSize),
                });
                if (statusFilter !== "All") params.set("status", statusFilter);
                if (priorityFilter !== "All") params.set("priority", priorityFilter);
                if (searchTerm.trim()) params.set("search", searchTerm.trim());

                const { data, total } = await api.getWithMeta(`/api/v1/bugs/?${params.toString()}`);
                const items = Array.isArray(data) ? data : [];
                if (!cancelled) {
                    setReports(items);
                    setTotalCount(total ?? items.length);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Unable to load bug reports.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 150);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [page, pageSize, priorityFilter, statusFilter, searchTerm]);

    const filteredReports = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        return reports.filter((report) => {
            const matchesSearch =
                (report.summary || "").toLowerCase().includes(search) ||
                (report.id || "").toLowerCase().includes(search) ||
                (report.project_name || "").toLowerCase().includes(search) ||
                (report.component || "").toLowerCase().includes(search);

            const matchesPriority =
                priorityFilter === "All" ||
                getPriority(report) === priorityFilter;

            const matchesStatus =
                statusFilter === "All" ||
                report.status === statusFilter;

            return matchesSearch && matchesPriority && matchesStatus;
        });
    }, [reports, searchTerm, priorityFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm("");
        setPriorityFilter("All");
        setStatusFilter("All");
    };

    const exportCsv = async () => {
        setExporting(true);
        setError("");

        try {
            const csv = await api.get(
                buildExportPath({
                    status: statusFilter,
                    priority: priorityFilter,
                    search: searchTerm,
                })
            );

            const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "bugwise_bugs.csv";
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.message || "Could not export bug reports.");
        } finally {
            setExporting(false);
        }
    };

    const underReviewCount = reports.filter(
        (report) => report.status === "In Progress"
    ).length;

    const resolvedCount = reports.filter(
        (report) => report.status === "Resolved"
    ).length;

    return (
        <div className="space-y-7">

            <PageHeader
                title="Bug History"
                description="Search, filter and explore submitted software bug reports."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={exportCsv}
                            disabled={exporting}
                            className="bw-button-secondary inline-flex items-center gap-2"
                        >
                            {exporting ? "Exporting..." : "Export CSV"}
                        </button>

                        <Link
                            to="/submit-bug"
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            <Bug size={18} />
                            Submit New Bug
                        </Link>
                    </div>
                }
            />

            {/* Live data information */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                <ClipboardList size={20} className="mt-0.5 shrink-0 text-blue-400" />

                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Live Bug Reports
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                        Reports are loaded directly from the BugWise FastAPI backend and MongoDB database.
                    </p>
                </div>
            </div>

            {/* Summary cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-700 bg-[#111c2e] p-5">
                    <p className="text-sm text-slate-400">Total Reports</p>
                    <h2 className="mt-2 text-3xl font-bold text-white">
                        {reports.length}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-700 bg-[#111c2e] p-5">
                    <p className="text-sm text-slate-400">In Progress</p>
                    <h2 className="mt-2 text-3xl font-bold text-amber-400">
                        {underReviewCount}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-700 bg-[#111c2e] p-5">
                    <p className="text-sm text-slate-400">Resolved</p>
                    <h2 className="mt-2 text-3xl font-bold text-emerald-400">
                        {resolvedCount}
                    </h2>
                </div>

            </section>

            {/* Search and filters */}
            <section className="rounded-2xl border border-slate-700 bg-[#111c2e] p-5">

                <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

                    <div className="relative min-w-0 flex-1">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search by bug title, ID, project or component..."
                            className="w-full rounded-xl border border-slate-700 bg-[#0b1423] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                        />
                    </div>

                    <div className="flex flex-wrap gap-3">

                        <select
                            value={priorityFilter}
                            onChange={(event) => setPriorityFilter(event.target.value)}
                            className="rounded-xl border border-slate-700 bg-[#0b1423] px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500"
                            aria-label="Filter by priority"
                        >
                            <option value="All">All Priorities</option>
                            <option value="Urgent">Urgent</option>
                            <option value="High">High</option>
                            <option value="Normal">Normal</option>
                            <option value="Low">Low</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            className="rounded-xl border border-slate-700 bg-[#0b1423] px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500"
                            aria-label="Filter by status"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Submitted">Submitted</option>
                            <option value="Triaged">Triaged</option><option value="In Progress">In Progress</option><option value="Duplicate">Duplicate</option>
                            <option value="Resolved">Resolved</option>
                        </select>

                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
                        >
                            <RefreshCw size={16} />
                            Reset
                        </button>

                        <button
                            type="button"
                            onClick={fetchReports}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                        >
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                            Refresh
                        </button>

                    </div>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                    <Filter size={15} />
                    Showing {filteredReports.length} of {reports.length} reports
                </div>

            </section>

            {/* Reports table */}
            <section className="overflow-hidden rounded-2xl border border-slate-700 bg-[#111c2e]">

                <div className="flex items-center justify-between border-b border-slate-700 p-5">
                    <div>
                        <h2 className="font-bold text-white">
                            All Bug Reports
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Browse reports saved in MongoDB
                        </p>
                    </div>

                    <ClipboardList size={21} className="text-slate-400" />
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
                        <LoaderCircle size={22} className="animate-spin text-blue-400" />
                        Loading bug reports...
                    </div>
                ) : error ? (
                    <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300">
                        <AlertCircle size={20} className="shrink-0" />
                        <div>
                            <p className="font-semibold">Failed to load reports</p>
                            <p className="mt-1 text-sm">{error}</p>
                            <button
                                onClick={fetchReports}
                                className="mt-3 text-sm font-semibold underline"
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">

                            <thead className="bg-[#0b1423] text-xs uppercase tracking-wide text-slate-400">
                                <tr>
                                    <th className="px-5 py-4">Bug Report</th>
                                    <th className="px-5 py-4">Project</th>
                                    <th className="px-5 py-4">Priority</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Created</th>
                                    <th className="px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-700">

                                {filteredReports.map((report) => (
                                    <tr
                                        key={report.id}
                                        className="transition hover:bg-slate-800/50"
                                    >
                                        <td className="max-w-xs px-5 py-4">
                                            <p className="font-semibold text-slate-200">
                                                {report.summary}
                                            </p>
                                            <p className="mt-1 break-all text-xs text-slate-500">
                                                {report.id}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {report.component}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-slate-300">
                                            {report.project_name || "—"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <PriorityBadge priority={getPriority(report)} />
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge status={report.status} />
                                        </td>

                                        <td className="px-5 py-4 text-xs text-slate-400">
                                            {formatDate(report.created_at)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">

                                                <Link
                                                    to={`/bugs/${report.id}`}
                                                    title="View bug details"
                                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-400"
                                                >
                                                    <Eye size={17} />
                                                </Link>

                                                <Link
                                                    to={`/analysis/${report.id}`}
                                                    title="View AI analysis"
                                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-violet-500 hover:bg-violet-500/10 hover:text-violet-400"
                                                >
                                                    <Sparkles size={17} />
                                                </Link>

                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {filteredReports.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-14 text-center">
                                            <div className="flex flex-col items-center">
                                                <Search size={30} className="mb-3 text-slate-500" />
                                                <p className="font-semibold text-slate-300">
                                                    No matching bug reports
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Try changing your search or filter criteria.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}

                            </tbody>
                        </table>
                    </div>
                )}

            </section>

            {/* Server-side pagination controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 text-xs text-slate-400">
                <span>
                    Showing page {page + 1} of {Math.max(1, Math.ceil(totalCount / pageSize))} ({totalCount} total reports, {pageSize} per page)
                </span>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={loading || page === 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        className="bw-button-secondary px-3 py-1.5 text-xs disabled:opacity-40"
                    >
                        Previous
                    </button>
                    <button
                        type="button"
                        disabled={loading || (page + 1) * pageSize >= totalCount}
                        onClick={() => setPage((p) => p + 1)}
                        className="bw-button-secondary px-3 py-1.5 text-xs disabled:opacity-40"
                    >
                        Next
                    </button>
                </div>
            </div>

        </div>
    );
}
