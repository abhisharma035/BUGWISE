
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    RefreshCw,
    UserCheck,
    Bug,
    ArrowUpRight,
    MessageSquare,
    Clock3,
    LoaderCircle,
    ClipboardCheck,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";
import { formatDecision, needsHumanReview } from "../utils/format";

const PRIORITIES = ["Urgent", "High", "Normal", "Low"];

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Date unavailable"
        : date.toLocaleString();
}

function getConfidence(team) {
    if (!team) return "Not available";

    const level = team.confidence_level;
    const score = team.heuristic_confidence_index;

    if (level) {
        return `${level}${typeof score === "number" ? ` · ${score.toFixed(1)}` : ""}`;
    }

    return typeof score === "number" ? score.toFixed(1) : "Not available";
}

function getReportId(report) {
    return report?.id || report?._id || "";
}

export default function HumanReview() {
    const [searchParams] = useSearchParams();
    const requestedBugId = searchParams.get("bug") || "";
    const [reports, setReports] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [feedbackHistory, setFeedbackHistory] = useState([]);

    const [decision, setDecision] = useState("needs_revision");
    const [correctedPriority, setCorrectedPriority] = useState("");
    const [correctedTeam, setCorrectedTeam] = useState("");
    const [comments, setComments] = useState("");

    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState(null);

    const loadReports = useCallback(async (preferredId = "") => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/api/v1/bugs/?skip=0&limit=100");
            const allReports = Array.isArray(response)
                ? response
                : response?.items || response?.reports || [];

            const reviewReports = allReports.filter(needsHumanReview);

            setReports(reviewReports);

            const nextId =
                reviewReports.some((item) => getReportId(item) === preferredId)
                    ? preferredId
                    : reviewReports.some((item) => getReportId(item) === selectedId)
                        ? selectedId
                        : getReportId(reviewReports[0]);

            setSelectedId(nextId || "");
        } catch (err) {
            setError(err.message || "Unable to load bug reports.");
            setReports([]);
        } finally {
            setLoading(false);
        }
    }, [selectedId]);

    const selectedReport = useMemo(
        () => reports.find((item) => getReportId(item) === selectedId) || null,
        [reports, selectedId]
    );

    const priority = selectedReport?.priority_prediction;
    const team = selectedReport?.team_recommendation;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const response = await api.get("/api/v1/bugs/?skip=0&limit=100");
                const allReports = Array.isArray(response)
                    ? response
                    : response?.items || response?.reports || [];
                const reviewReports = allReports.filter(needsHumanReview);
                if (!cancelled) {
                    setReports(reviewReports);
                    const nextId = reviewReports.some((item) => getReportId(item) === requestedBugId)
                        ? requestedBugId
                        : getReportId(reviewReports[0]);
                    setSelectedId(nextId || "");
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Unable to load bug reports.");
                    setReports([]);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [requestedBugId]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            if (!selectedId) {
                if (!cancelled) setFeedbackHistory([]);
                return;
            }
            try {
                const response = await api.get(`/api/v1/bugs/${selectedId}/feedback?limit=20`);
                if (!cancelled) {
                    setFeedbackHistory(Array.isArray(response) ? response : []);
                }
            } catch (err) {
                if (!cancelled) {
                    setFeedbackHistory([]);
                    setNotice({
                        type: "error",
                        message: `Could not load feedback history: ${err.message}`,
                    });
                }
            } finally {
                if (!cancelled) setHistoryLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [selectedId]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!selectedReport || submitting) return;

        setSubmitting(true);
        setNotice(null);

        const payload = {
            decision,
            ...(selectedReport.latest_analysis_id
                ? { analysis_id: selectedReport.latest_analysis_id }
                : {}),
            ...(correctedPriority
                ? { corrected_priority: correctedPriority }
                : {}),
            ...(correctedTeam.trim()
                ? { corrected_team: correctedTeam.trim() }
                : {}),
            ...(comments.trim()
                ? { comments: comments.trim() }
                : {}),
        };

        try {
            await api.post(
                `/api/v1/bugs/${selectedId}/feedback`,
                payload
            );

            setNotice({
                type: "success",
                message: "Human review successfully saved to MongoDB.",
            });

            setCorrectedPriority("");
            setCorrectedTeam("");
            setComments("");

            await loadReports();
            setTimeout(() => setNotice({ type: "success", message: "Human review saved. Reviewed items leave the queue; items marked needs revision stay." }), 0);
        } catch (err) {
            setNotice({
                type: "error",
                message: err.message || "Unable to save the review.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-7 animate-fade-up">
            <PageHeader
                title="Human Review"
                description="Review AI-generated recommendations, provide corrections and record human decisions."
                eyebrow="BUGWISE WORKSPACE"
            />

            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
                <ShieldCheck className="mt-0.5 shrink-0 text-blue-400" size={20} />
                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Human-in-the-loop review
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-300">
                        AI recommendations are suggestions. Reviewers can approve,
                        reject or request revisions and save their feedback.
                    </p>
                </div>
            </div>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="bw-card p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">Review Cases</p>
                        <Bug className="text-blue-400" size={20} />
                    </div>
                    <h2 className="mt-3 text-3xl font-bold text-white">
                        {reports.length}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Reports requiring human review
                    </p>
                </div>

                <div className="bw-card p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">Selected Decision</p>
                        <UserCheck className="text-amber-400" size={20} />
                    </div>
                    <h2 className="mt-3 text-xl font-bold text-white">
                        {decision === "approved"
                            ? "Approved"
                            : decision === "rejected"
                                ? "Rejected"
                                : "Needs Revision"}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Current review selection
                    </p>
                </div>

                <div className="bw-card p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">Saved Feedback</p>
                        <ClipboardCheck className="text-emerald-400" size={20} />
                    </div>
                    <h2 className="mt-3 text-3xl font-bold text-white">
                        {feedbackHistory.length}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Entries for selected report
                    </p>
                </div>
            </section>

            {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                    {error}
                </div>
            )}

            <section className="bw-card p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-bold text-white">Review Queue</h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Select an analyzed report that requires human review.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadReports(selectedId)}
                        disabled={loading}
                        className="bw-button-secondary"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 py-12 text-slate-400">
                        <LoaderCircle className="animate-spin" size={20} />
                        Loading review queue...
                    </div>
                ) : reports.length === 0 ? (
                    <div className="py-12 text-center">
                        <ShieldCheck size={34} className="mx-auto mb-3 text-slate-600" />
                        <p className="font-semibold text-slate-200">
                            No reports currently require review
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            Submit and analyze a bug report with a review-required
                            recommendation to see it here.
                        </p>
                    </div>
                ) : (
                    <div className="mt-5 space-y-2">
                        {reports.map((report) => {
                            const id = getReportId(report);
                            const active = id === selectedId;

                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setSelectedId(id)}
                                    className={`w-full rounded-xl border p-4 text-left transition ${active
                                            ? "border-blue-500/50 bg-blue-500/10"
                                            : "border-slate-700 bg-slate-900/50 hover:border-slate-600"
                                        }`}
                                >
                                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-100">
                                                {report.summary}
                                            </p>
                                            <p className="mt-1 break-all text-xs text-slate-500">
                                                {id}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                                            Review required
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {selectedReport && (
                <>
                    <section className="bw-card overflow-hidden">
                        <div className="border-b border-slate-700/70 p-5">
                            <div className="flex items-center gap-2">
                                <Bug className="text-blue-400" size={20} />
                                <h2 className="font-bold text-white">
                                    Bug Report Under Review
                                </h2>
                            </div>
                        </div>

                        <div className="space-y-5 p-5">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Bug Summary
                                </p>
                                <h3 className="mt-2 text-lg font-bold text-white">
                                    {selectedReport.summary}
                                </h3>
                                <p className="mt-2 break-all text-xs text-slate-500">
                                    Report ID: {selectedId}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Submitted: {formatDate(selectedReport.created_at)}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
                                    <p className="text-xs text-slate-400">
                                        AI Predicted Priority
                                    </p>
                                    <p className="mt-2 font-semibold text-white">
                                        {priority?.predicted_priority || "Not available"}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Model score: {typeof priority?.predicted_class_score === "number"
                                            ? `${(priority.predicted_class_score * 100).toFixed(2)}%`
                                            : "Not available"}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
                                    <p className="text-xs text-slate-400">
                                        AI Recommended Team
                                    </p>
                                    <p className="mt-2 font-semibold text-amber-300">
                                        {team?.recommended_team || "Not available"}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Heuristic confidence: {getConfidence(team)}
                                    </p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                                <div className="flex items-center gap-2">
                                    <AlertTriangle className="text-amber-400" size={19} />
                                    <p className="text-sm font-semibold text-amber-200">
                                        Review Recommendation
                                    </p>
                                </div>

                                <p className="mt-2 text-sm leading-6 text-slate-300">
                                    {team?.review_reason ||
                                        team?.recommended_action ||
                                        "The AI recommendation has been flagged for human review."}
                                </p>

                                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Primary Candidate
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-slate-200">
                                            {team?.primary_candidate || "Not available"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Secondary Candidate
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-slate-200">
                                            {team?.secondary_candidate || "Not available"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Link
                                to={`/analysis/${selectedId}`}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                            >
                                View complete AI analysis
                                <ArrowUpRight size={16} />
                            </Link>
                        </div>
                    </section>

                    <section className="bw-card overflow-hidden">
                        <div className="flex items-center gap-3 border-b border-slate-700/70 p-5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                                <ShieldCheck size={21} />
                            </div>
                            <div>
                                <h2 className="font-bold text-white">
                                    Reviewer Decision
                                </h2>
                                <p className="mt-1 text-xs text-slate-400">
                                    Submit your decision and optional corrections.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6 p-5">
                            <div>
                                <label className="mb-3 block text-sm font-semibold text-slate-200">
                                    Review Decision
                                </label>

                                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                    <button
                                        type="button"
                                        onClick={() => setDecision("approved")}
                                        className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold ${decision === "approved"
                                                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                                                : "border-slate-700 text-slate-400 hover:bg-slate-800"
                                            }`}
                                    >
                                        <CheckCircle2 size={19} />
                                        Approve
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setDecision("rejected")}
                                        className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold ${decision === "rejected"
                                                ? "border-rose-500/50 bg-rose-500/10 text-rose-300"
                                                : "border-slate-700 text-slate-400 hover:bg-slate-800"
                                            }`}
                                    >
                                        <XCircle size={19} />
                                        Reject
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setDecision("needs_revision")}
                                        className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold ${decision === "needs_revision"
                                                ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                                                : "border-slate-700 text-slate-400 hover:bg-slate-800"
                                            }`}
                                    >
                                        <RefreshCw size={19} />
                                        Needs Revision
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="corrected_priority"
                                        className="mb-2 block text-sm font-semibold text-slate-200"
                                    >
                                        Corrected Priority
                                    </label>
                                    <select
                                        id="corrected_priority"
                                        value={correctedPriority}
                                        onChange={(event) => setCorrectedPriority(event.target.value)}
                                        className="bw-input"
                                    >
                                        <option value="">No correction</option>
                                        {PRIORITIES.map((item) => (
                                            <option key={item} value={item}>
                                                {item}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="corrected_team"
                                        className="mb-2 block text-sm font-semibold text-slate-200"
                                    >
                                        Corrected Team
                                    </label>
                                    <input
                                        id="corrected_team"
                                        type="text"
                                        maxLength={120}
                                        value={correctedTeam}
                                        onChange={(event) => setCorrectedTeam(event.target.value)}
                                        placeholder="Optional corrected team"
                                        className="bw-input"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="comments"
                                    className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200"
                                >
                                    <MessageSquare size={17} />
                                    Reviewer Comments
                                </label>
                                <textarea
                                    id="comments"
                                    rows={5}
                                    maxLength={2000}
                                    value={comments}
                                    onChange={(event) => setComments(event.target.value)}
                                    placeholder="Explain your decision or provide additional feedback..."
                                    className="bw-input resize-y"
                                />
                                <p className="mt-2 text-right text-xs text-slate-500">
                                    {comments.length}/2000 characters
                                </p>
                            </div>

                            {notice && (
                                <div
                                    role={notice.type === "error" ? "alert" : "status"}
                                    className={`rounded-xl border p-4 text-sm ${notice.type === "success"
                                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                            : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                                        }`}
                                >
                                    {notice.message}
                                </div>
                            )}

                            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-700/70 pt-5 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDecision("needs_revision");
                                        setCorrectedPriority("");
                                        setCorrectedTeam("");
                                        setComments("");
                                        setNotice(null);
                                    }}
                                    disabled={submitting}
                                    className="bw-button-secondary"
                                >
                                    Reset Review
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="bw-button-primary"
                                >
                                    {submitting ? (
                                        <>
                                            <LoaderCircle size={17} className="animate-spin" />
                                            Saving Review...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={18} />
                                            Submit Review
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="bw-card p-5">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="font-bold text-white">
                                    Feedback History
                                </h2>
                                <p className="mt-1 text-xs text-slate-400">
                                    Previously saved decisions for this report.
                                </p>
                            </div>
                            <Clock3 className="text-slate-500" size={20} />
                        </div>

                        {historyLoading ? (
                            <p className="py-6 text-sm text-slate-400">
                                Loading feedback history...
                            </p>
                        ) : feedbackHistory.length === 0 ? (
                            <p className="py-6 text-sm text-slate-500">
                                No feedback has been recorded for this report yet.
                            </p>
                        ) : (
                            <div className="mt-4 space-y-3">
                                {feedbackHistory.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-slate-700 bg-slate-900/50 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-sm font-semibold capitalize text-slate-200">
                                                {formatDecision(item.decision)}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                {formatDate(item.created_at)}
                                            </span>
                                        </div>

                                        {(item.corrected_priority || item.corrected_team) && (
                                            <p className="mt-2 text-xs text-slate-400">
                                                Corrections: {item.corrected_priority || "No priority change"}
                                                {" · "}
                                                {item.corrected_team || "No team change"}
                                            </p>
                                        )}

                                        {item.comments && (
                                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-400">
                                                {item.comments}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
