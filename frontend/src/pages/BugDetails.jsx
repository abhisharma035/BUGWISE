
import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import {
    ArrowLeft,
    Bug,
    CalendarDays,
    FolderKanban,
    Monitor,
    Layers,
    FileText,
    Sparkles,
    AlertCircle,
    Clock3,
    RefreshCw,
    LoaderCircle,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import { api } from "../services/api";
import { BUG_STATUSES } from "../utils/format";

export default function BugDetails() {
    const { bugReportId } = useParams();

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadReport = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/api/v1/bugs/${bugReportId}`);
            const data = response?.data ?? response;

            setReport(data?.report ?? data);
        } catch (err) {
            console.error("Failed to load bug report:", err);

            setError(
                err.message ||
                "Unable to retrieve this bug report. Please try again."
            );
            setReport(null);
        } finally {
            setLoading(false);
        }
    }, [bugReportId]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const response = await api.get(`/api/v1/bugs/${bugReportId}`);
                const data = response?.data ?? response;
                if (!cancelled) {
                    setReport(data?.report ?? data);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message ||
                        "Unable to retrieve this bug report. Please try again."
                    );
                    setReport(null);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [bugReportId]);

    const [actionState, setActionState] = useState({ busy: false, message: "", error: "" });

    const updateStatus = async (nextStatus) => {
        setActionState({ busy: true, message: "", error: "" });

        try {
            const updated = await api.patch(`/api/v1/bugs/${bugReportId}`, {
                status: nextStatus,
            });

            setReport(updated);
            setActionState({ busy: false, message: `Status changed to ${nextStatus}.`, error: "" });
        } catch (err) {
            setActionState({ busy: false, message: "", error: err.message });
        }
    };

    const analyzeNow = async () => {
        setActionState({ busy: true, message: "", error: "" });

        try {
            await api.post(`/api/v1/bugs/${bugReportId}/analyze?top_k=5`);
            await loadReport();
            setActionState({ busy: false, message: "AI analysis completed.", error: "" });
        } catch (err) {
            setActionState({ busy: false, message: "", error: err.message });
        }
    };

    const formatDate = (value) => {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "Not available";

        return date.toLocaleString();
    };

    const statusStyles = {
        Submitted: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        Triaged: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
        "In Progress": "bg-amber-500/10 text-amber-400 border-amber-500/20",
        Resolved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        Duplicate: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Bug Details"
                    description="Retrieving the selected bug report."
                    eyebrow="BUGWISE WORKSPACE"
                />

                <div className="bw-card flex flex-col items-center justify-center gap-3 py-16">
                    <LoaderCircle className="animate-spin text-blue-400" size={32} />
                    <p className="text-sm text-slate-400">Loading bug report...</p>
                </div>
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Bug Details"
                    description="View information about a submitted software issue."
                    eyebrow="BUGWISE WORKSPACE"
                />

                <div className="bw-card p-8 text-center">
                    <AlertCircle
                        size={40}
                        className="mx-auto mb-4 text-red-400"
                    />

                    <h2 className="text-lg font-bold text-white">
                        Unable to load bug report
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                        {error || "The requested bug report could not be found."}
                    </p>

                    <div className="mt-6 flex justify-center gap-3">
                        <button
                            onClick={loadReport}
                            className="bw-button-primary inline-flex items-center gap-2"
                        >
                            <RefreshCw size={16} />
                            Retry
                        </button>

                        <Link
                            to="/bugs"
                            className="bw-button-secondary inline-flex items-center gap-2"
                        >
                            <ArrowLeft size={16} />
                            Bug History
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const summary = report.summary || "Untitled bug report";
    const description = report.description || "No description provided.";
    const project = report.project_name || "Not specified";
    const component = report.component || "Not specified";
    const environment = report.environment || "Not specified";
    const status = report.status || "Unknown";

    return (
        <div className="space-y-7">
            <PageHeader
                title="Bug Details"
                description="Review the submitted bug report and its technical information."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <Link
                        to="/bugs"
                        className="bw-button-secondary inline-flex items-center gap-2"
                    >
                        <ArrowLeft size={16} />
                        Back to History
                    </Link>
                }
            />

            {/* Main report */}
            <section className="bw-card overflow-hidden">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-700/60 p-6 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <Bug size={24} />
                        </div>

                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Bug Report
                            </p>

                            <h2 className="mt-2 text-xl font-bold text-white">
                                {summary}
                            </h2>

                            <p className="mt-2 break-all text-xs text-slate-500">
                                Report ID: {report.id || bugReportId}
                            </p>
                        </div>
                    </div>

                    <span
                        className={`w-fit rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyles[status] ||
                            "border-slate-600 bg-slate-700/30 text-slate-300"
                            }`}
                    >
                        {status}
                    </span>
                </div>

                {/* Report information */}
                <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2">
                    <InfoItem
                        icon={FolderKanban}
                        label="Project"
                        value={project}
                    />

                    <InfoItem
                        icon={Layers}
                        label="Affected Component"
                        value={component}
                    />

                    <InfoItem
                        icon={Monitor}
                        label="Environment"
                        value={environment}
                    />

                    <InfoItem
                        icon={CalendarDays}
                        label="Created Date"
                        value={formatDate(report.created_at)}
                    />
                </div>
            </section>

            {/* Description */}
            <section className="bw-card p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                        <FileText size={20} />
                    </div>

                    <h2 className="font-bold text-white">Bug Description</h2>
                </div>

                <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                    {description}
                </p>
            </section>

            {/* Status */}
            <section className="bw-card p-6">
                <div className="flex items-center gap-3">
                    <Clock3 size={21} className="text-amber-400" />
                    <h2 className="font-bold text-white">Current Report Status</h2>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/50 p-4">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />

                    <div>
                        <p className="text-sm font-semibold text-white">{status}</p>
                        <p className="mt-1 text-xs text-slate-400">
                            Current status retrieved from the bug report record.
                        </p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <label htmlFor="bug-status" className="text-sm text-slate-400">
                        Change status
                    </label>

                    <select
                        id="bug-status"
                        value={status}
                        disabled={actionState.busy}
                        onChange={(event) => updateStatus(event.target.value)}
                        className="bw-input w-auto"
                    >
                        {BUG_STATUSES.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>

                    {report.assigned_team && (
                        <span className="text-xs text-slate-400">
                            Assigned team: <strong className="text-slate-200">{report.assigned_team}</strong>
                        </span>
                    )}

                    {report.review_status && (
                        <span className="text-xs text-slate-400">
                            Review: <strong className="text-slate-200">{report.review_status}</strong>
                        </span>
                    )}
                </div>

                {actionState.message && (
                    <p role="status" className="mt-3 text-sm text-emerald-300">{actionState.message}</p>
                )}
                {actionState.error && (
                    <p role="alert" className="mt-3 text-sm text-rose-300">{actionState.error}</p>
                )}
            </section>

            {/* AI Analysis */}
            <section className="rounded-2xl border border-blue-500/30 bg-gradient-to-r from-blue-950/50 to-indigo-950/40 p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2">
                            <Sparkles size={20} className="text-blue-400" />

                            <h2 className="font-bold text-white">
                                Intelligent Bug Analysis
                            </h2>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-400">
                            View priority prediction, team recommendation, duplicate
                            detection, resolution estimates and historical debugging
                            insights for this report.
                        </p>
                    </div>

                    {report.has_analysis ? (
                        <Link
                            to={`/analysis/${bugReportId}`}
                            className="bw-button-primary inline-flex shrink-0 items-center justify-center gap-2"
                        >
                            View AI Analysis
                            <Sparkles size={17} />
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={analyzeNow}
                            disabled={actionState.busy}
                            className="bw-button-primary inline-flex shrink-0 items-center justify-center gap-2"
                        >
                            {actionState.busy ? "Analyzing..." : "Analyze now"}
                            <Sparkles size={17} />
                        </button>
                    )}
                </div>
            </section>

            <CommentsSection bugReportId={bugReportId} />
        </div>
    );
}

function CommentsSection({ bugReportId }) {
    const [comments, setComments] = useState([]);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await api.get(`/api/v1/bugs/${bugReportId}/comments`);
                if (!cancelled) setComments(Array.isArray(data) ? data : []);
            } catch (err) {
                if (!cancelled) setError(err.message || "Could not load comments.");
            }
        })();
        return () => { cancelled = true; };
    }, [bugReportId]);

    const submit = async (event) => {
        event.preventDefault();
        const body = draft.trim();
        if (!body || busy) return;

        setBusy(true);
        setError("");

        try {
            const created = await api.post(`/api/v1/bugs/${bugReportId}/comments`, { body });
            setComments((previous) => [...previous, created]);
            setDraft("");
        } catch (err) {
            setError(err.message || "Could not post comment.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="bw-card p-6">
            <h2 className="font-bold text-white">Discussion ({comments.length})</h2>

            <ul className="mt-4 space-y-3">
                {comments.length === 0 && (
                    <li className="text-sm text-slate-500">No comments yet. Start the discussion below.</li>
                )}
                {comments.map((comment) => (
                    <li key={comment.id} className="rounded-xl border border-slate-700/70 bg-slate-800/50 p-3">
                        <p className="text-xs text-slate-400">
                            <strong className="text-slate-200">{comment.author}</strong>
                            {comment.author_role ? ` (${comment.author_role})` : ""} ·{" "}
                            {new Date(comment.created_at).toLocaleString()}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{comment.body}</p>
                    </li>
                ))}
            </ul>

            <form onSubmit={submit} className="mt-4 space-y-2">
                <label htmlFor="new-comment" className="sr-only">Add a comment</label>
                <textarea
                    id="new-comment"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="Add a comment..."
                    className="bw-input w-full"
                />
                {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
                <button type="submit" disabled={busy || !draft.trim()} className="bw-button-primary">
                    {busy ? "Posting..." : "Post comment"}
                </button>
            </form>
        </section>
    );
}

function InfoItem({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3">
            <Icon size={19} className="mt-0.5 shrink-0 text-slate-400" />

            <div className="min-w-0">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 break-words text-sm font-semibold text-slate-200">
                    {value}
                </p>
            </div>
        </div>
    );
}
