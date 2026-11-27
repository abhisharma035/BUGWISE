
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Search,
    Filter,
    Bug,
    Eye,
    Sparkles,
    ArrowUpRight,
    RefreshCw,
    ClipboardList
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

// Preview records. Live records will be loaded from FastAPI in Phase 8.
const sampleReports = [
    {
        id: "6b09fba60bb7f2a38d46393d",
        summary: "Application crashes when submitting login form",
        project: "BugWise",
        component: "Authentication",
        priority: "Normal",
        status: "Submitted",
        createdAt: "28 Nov 2026"
    },
    {
        id: "DEMO-BUG-002",
        summary: "Database connection timeout",
        project: "Backend Platform",
        component: "Database",
        priority: "Urgent",
        status: "Under Review",
        createdAt: "27 Nov 2026"
    },
    {
        id: "DEMO-BUG-003",
        summary: "Unexpected UI rendering issue",
        project: "Web Application",
        component: "Frontend",
        priority: "Normal",
        status: "Resolved",
        createdAt: "26 Nov 2026"
    },
    {
        id: "DEMO-BUG-004",
        summary: "API response validation failure",
        project: "BugWise",
        component: "API",
        priority: "Low",
        status: "Submitted",
        createdAt: "25 Nov 2026"
    }
];

function PriorityBadge({ priority }) {
    const styles = {
        Urgent: "bg-rose-100 text-rose-700",
        High: "bg-orange-100 text-orange-700",
        Normal: "bg-blue-100 text-blue-700",
        Low: "bg-slate-100 text-slate-600"
    };

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[priority] || styles.Normal}`}>
            {priority}
        </span>
    );
}

function StatusBadge({ status }) {
    const styles = {
        Submitted: "bg-blue-50 text-blue-700",
        "Under Review": "bg-amber-50 text-amber-700",
        Resolved: "bg-emerald-50 text-emerald-700"
    };

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-100 text-slate-600"}`}>
            {status}
        </span>
    );
}

export default function BugHistory() {
    const [searchTerm, setSearchTerm] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");

    const filteredReports = useMemo(() => {
        return sampleReports.filter((report) => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                report.summary.toLowerCase().includes(search) ||
                report.id.toLowerCase().includes(search) ||
                report.project.toLowerCase().includes(search) ||
                report.component.toLowerCase().includes(search);

            const matchesPriority =
                priorityFilter === "All" ||
                report.priority === priorityFilter;

            const matchesStatus =
                statusFilter === "All" ||
                report.status === statusFilter;

            return matchesSearch && matchesPriority && matchesStatus;
        });
    }, [searchTerm, priorityFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm("");
        setPriorityFilter("All");
        setStatusFilter("All");
    };

    return (
        <div className="space-y-7">

            <PageHeader
                title="Bug History"
                description="Search, filter and explore submitted software bug reports."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <Link
                        to="/submit-bug"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <Bug size={18} />
                        Submit New Bug
                    </Link>
                }
            />

            {/* Preview notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <ClipboardList size={20} className="mt-0.5 shrink-0 text-blue-600" />

                <div>
                    <p className="text-sm font-semibold text-blue-900">
                        Bug history preview
                    </p>

                    <p className="mt-1 text-xs leading-5 text-blue-700">
                        This table contains one previously submitted BugWise report
                        and illustrative sample records. Live records will be loaded
                        from MongoDB through FastAPI in Phase 8.
                    </p>
                </div>
            </div>

            {/* Summary cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Preview Reports</p>
                    <h2 className="mt-2 text-3xl font-bold text-slate-900">
                        {sampleReports.length}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Under Review</p>
                    <h2 className="mt-2 text-3xl font-bold text-amber-600">
                        {sampleReports.filter(
                            (item) => item.status === "Under Review"
                        ).length}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Resolved</p>
                    <h2 className="mt-2 text-3xl font-bold text-emerald-600">
                        {sampleReports.filter(
                            (item) => item.status === "Resolved"
                        ).length}
                    </h2>
                </div>

            </section>

            {/* Search and filters */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

                    <div className="relative min-w-0 flex-1">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search by bug title, ID, project or component..."
                            className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        />
                    </div>

                    <div className="flex flex-wrap gap-3">

                        <select
                            value={priorityFilter}
                            onChange={(event) => setPriorityFilter(event.target.value)}
                            className="min-w-32 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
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
                            className="min-w-32 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                            aria-label="Filter by status"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Submitted">Submitted</option>
                            <option value="Under Review">Under Review</option>
                            <option value="Resolved">Resolved</option>
                        </select>

                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            <RefreshCw size={16} />
                            Reset
                        </button>

                    </div>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                    <Filter size={15} />
                    Showing {filteredReports.length} of {sampleReports.length} preview reports
                </div>

            </section>

            {/* Bug report table */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="flex items-center justify-between border-b border-slate-100 p-5">
                    <div>
                        <h2 className="font-bold text-slate-900">
                            All Bug Reports
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Browse previously submitted reports
                        </p>
                    </div>

                    <ClipboardList size={21} className="text-slate-400" />
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">

                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-4">Bug Report</th>
                                <th className="px-5 py-4">Project</th>
                                <th className="px-5 py-4">Priority</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Created</th>
                                <th className="px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {filteredReports.map((report) => (
                                <tr
                                    key={report.id}
                                    className="transition hover:bg-slate-50"
                                >

                                    <td className="max-w-xs px-5 py-4">
                                        <p className="font-semibold text-slate-800">
                                            {report.summary}
                                        </p>

                                        <p className="mt-1 break-all text-xs text-slate-400">
                                            {report.id}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {report.component}
                                        </p>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {report.project}
                                    </td>

                                    <td className="px-5 py-4">
                                        <PriorityBadge priority={report.priority} />
                                    </td>

                                    <td className="px-5 py-4">
                                        <StatusBadge status={report.status} />
                                    </td>

                                    <td className="px-5 py-4 text-xs text-slate-500">
                                        {report.createdAt}
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">

                                            <Link
                                                to={`/bugs/${report.id}`}
                                                title="View bug details"
                                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                            >
                                                <Eye size={17} />
                                            </Link>

                                            <Link
                                                to={`/analysis/${report.id}`}
                                                title="View AI analysis"
                                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600"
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
                                            <Search size={30} className="mb-3 text-slate-300" />

                                            <p className="font-semibold text-slate-700">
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

            </section>

            <div className="pb-4 text-xs leading-5 text-slate-500">
                Preview mode: the additional DEMO records are illustrative and
                do not represent saved MongoDB records.
            </div>

        </div>
    );
}
