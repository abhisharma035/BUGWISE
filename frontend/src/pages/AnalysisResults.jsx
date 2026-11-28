
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Sparkles,
    ShieldAlert,
    Users,
    Clock3,
    Copy,
    FileSearch,
    AlertTriangle,
    CheckCircle2,
    LoaderCircle,
    RefreshCw,
    FileText,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";
import { getAIPreferences } from "../services/auth";
import { formatNumber, formatPercent } from "../utils/format";

function SectionCard({ icon: Icon, title, action, children }) {
    return (
        <section className="bw-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                        <Icon size={20} />
                    </div>

                    <h2 className="font-bold text-slate-100">
                        {title}
                    </h2>
                </div>

                {action}
            </div>

            <div className="space-y-5 p-5">
                {children}
            </div>
        </section>
    );
}

function MetricCard({ icon: Icon, title, value, subtitle }) {
    return (
        <div className="bw-card p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-400">
                    {title}
                </p>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                    <Icon size={20} />
                </div>
            </div>

            <h3 className="mt-4 break-words text-2xl font-bold text-slate-100">
                {value}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
                {subtitle}
            </p>
        </div>
    );
}

function PriorityBadge({ priority }) {
    const styles = {
        Urgent: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        High: "border-orange-500/30 bg-orange-500/10 text-orange-300",
        Normal: "border-blue-500/30 bg-blue-500/10 text-blue-300",
        Low: "border-slate-500/30 bg-slate-500/10 text-slate-300",
    };

    return (
        <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${styles[priority] || styles.Normal
                }`}
        >
            {priority || "Unavailable"}
        </span>
    );
}

function formatDate(value) {
    if (!value) return "N/A";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? String(value)
        : date.toLocaleString();
}

function getAnalysisRecord(response) {
    if (Array.isArray(response)) {
        return response[0] || null;
    }

    if (Array.isArray(response?.analyses)) {
        return response.analyses[0] || null;
    }

    return response || null;
}

function TermList({ title, terms, tone }) {
    return (
        <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {title}
            </h4>

            {terms.length === 0 ? (
                <p className="text-xs text-slate-500">None found.</p>
            ) : (
                <ul className="space-y-1.5">
                    {terms.map((item) => (
                        <li
                            key={item.term}
                            className="flex items-center justify-between rounded-lg border border-slate-700/60 px-3 py-1.5 text-sm"
                        >
                            <span className="text-slate-200">{item.term}</span>
                            <span className={tone}>{formatNumber(item.contribution, 3)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function ExplanationPanel({ bugReportId }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const explain = async () => {
        setLoading(true);
        setError("");

        try {
            setData(await api.get(`/api/v1/bugs/${bugReportId}/explanation`));
        } catch (err) {
            setError(err.message || "Could not explain this prediction.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SectionCard
            icon={FileSearch}
            title="Why this priority?"
            action={
                <button
                    type="button"
                    onClick={explain}
                    disabled={loading}
                    className="bw-button-secondary"
                >
                    {loading ? "Explaining..." : data ? "Refresh" : "Explain prediction"}
                </button>
            }
        >
            {error && <p className="text-sm text-rose-300">{error}</p>}

            {!data && !error && (
                <p className="text-sm text-slate-400">
                    See which words in the report pushed the model toward its predicted priority.
                </p>
            )}

            {data && (
                <div className="grid gap-5 md:grid-cols-2">
                    <TermList title="Supports prediction" terms={data.supporting_terms || []} tone="text-emerald-300" />
                    <TermList title="Argues against" terms={data.opposing_terms || []} tone="text-rose-300" />
                    <p className="text-xs text-slate-500 md:col-span-2">{data.note}</p>
                </div>
            )}
        </SectionCard>
    );
}

export default function AnalysisResults() {
    const { bugReportId } = useParams();

    const [report, setReport] = useState(null);
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadResults = async () => {
        setLoading(true);
        setError("");

        try {
            const [reportResponse, analysisResponse] = await Promise.all([
                api.get(`/api/v1/bugs/${bugReportId}`),
                api.get(`/api/v1/bugs/${bugReportId}/analyses`),
            ]);

            const savedAnalysis = getAnalysisRecord(analysisResponse);

            if (!savedAnalysis) {
                throw new Error(
                    "No saved AI analysis was found for this bug report."
                );
            }

            setReport(reportResponse);
            setAnalysis(savedAnalysis);
        } catch (err) {
            setError(
                err.message || "Unable to load the AI analysis results."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [reportResponse, analysisResponse] = await Promise.all([
                    api.get(`/api/v1/bugs/${bugReportId}`),
                    api.get(`/api/v1/bugs/${bugReportId}/analyses`),
                ]);

                const savedAnalysis = getAnalysisRecord(analysisResponse);
                if (!savedAnalysis) {
                    throw new Error("No saved AI analysis was found for this bug report.");
                }

                if (!cancelled) {
                    setReport(reportResponse);
                    setAnalysis(savedAnalysis);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Unable to load the AI analysis results.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [bugReportId]);

    // Auto-poll while async background RAG generation is pending/running.
    const ragStatus = analysis?.rag_analysis?.status;
    useEffect(() => {
        if (ragStatus !== "pending" && ragStatus !== "running") return undefined;

        const timer = setInterval(async () => {
            try {
                const refreshed = await api.get(`/api/v1/bugs/${bugReportId}/analyses`);
                const latest = getAnalysisRecord(refreshed);
                if (latest) {
                    setAnalysis(latest);
                }
            } catch {
                // Keep polling quietly until next tick
            }
        }, 2500);

        return () => clearInterval(timer);
    }, [bugReportId, ragStatus]);

    const aiPrefs = getAIPreferences();

    if (loading) {
        return (
            <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4">
                <LoaderCircle
                    size={38}
                    className="animate-spin text-blue-400"
                />

                <p className="text-sm text-slate-400">
                    Loading saved AI analysis results...
                </p>
            </div>
        );
    }

    if (error || !analysis) {
        return (
            <div className="space-y-6 animate-fade-up">
                <PageHeader
                    title="AI Analysis Results"
                    description="Retrieve the saved analysis for your bug report."
                    eyebrow="INTELLIGENT BUG ANALYSIS"
                />

                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5">
                    <div className="flex items-start gap-3">
                        <AlertTriangle
                            size={22}
                            className="shrink-0 text-rose-400"
                        />

                        <div>
                            <h2 className="font-semibold text-rose-300">
                                Unable to load analysis
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-rose-200">
                                {error || "Analysis data is unavailable."}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={loadResults}
                        className="bw-button-secondary mt-5"
                    >
                        <RefreshCw size={16} />
                        Retry
                    </button>
                </div>

                <Link
                    to={`/bugs/${bugReportId}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                >
                    <ArrowLeft size={17} />
                    Back to Bug Details
                </Link>
            </div>
        );
    }

    // Extract the actual saved API response.
    const priority = analysis.priority_prediction || {};
    const team = analysis.team_recommendation || {};
    const resolution = analysis.resolution_time_estimate || {};
    const duplicates = analysis.duplicate_detection || {};
    const rag = analysis.rag_analysis || {};

    const classScores = priority.class_scores || {};
    const candidates = duplicates.candidates || [];
    const ragSources = rag.sources || [];

    const predictedPriority =
        priority.predicted_priority || "Unavailable";

    const recommendedTeam =
        team.recommended_team || "Unavailable";

    const estimatedDays = resolution.estimated_days;
    const estimatedHours = resolution.estimated_hours;

    return (
        <div className="space-y-7 animate-fade-up">

            <PageHeader
                title="AI Analysis Results"
                description="Explore real predictions, developer recommendations and historical debugging insights."
                eyebrow="INTELLIGENT BUG ANALYSIS"
                action={
                    <Link
                        to={`/bugs/${bugReportId}`}
                        className="bw-button-secondary"
                    >
                        <ArrowLeft size={17} />
                        Bug Details
                    </Link>
                }
            />

            {/* Analysis status */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-3">
                    <CheckCircle2
                        size={21}
                        className="text-emerald-400"
                    />

                    <div>
                        <p className="text-sm font-semibold text-emerald-300">
                            Saved AI analysis loaded successfully
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Analysis ID: {analysis.id || "N/A"}
                        </p>
                    </div>
                </div>

                <button
                    onClick={loadResults}
                    className="bw-button-secondary"
                >
                    <RefreshCw size={15} />
                    Refresh
                </button>
            </div>

            {/* Bug report information */}
            <div className="bw-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Analyzed bug report
                        </p>

                        <h2 className="mt-2 text-lg font-bold text-slate-100">
                            {report?.summary || "Bug report"}
                        </h2>

                        <p className="mt-2 break-all text-xs text-slate-400">
                            Report ID: {bugReportId}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Project: {report?.project_name || "Not specified"}
                            {" · "}
                            Component: {report?.component || "Not specified"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Submitted: {formatDate(report?.created_at)}
                        </p>
                    </div>

                    <PriorityBadge priority={predictedPriority} />
                </div>

                {report?.description && (
                    <div className="mt-5 border-t border-slate-700/70 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Description
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                            {report.description}
                        </p>
                    </div>
                )}
            </div>

            {/* Main metrics */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    icon={ShieldAlert}
                    title="Predicted Priority"
                    value={predictedPriority}
                    subtitle="ML model prediction"
                />

                <MetricCard
                    icon={Users}
                    title="Recommended Team"
                    value={recommendedTeam}
                    subtitle={
                        team.review_required
                            ? "Human review required"
                            : "Review recommendation"
                    }
                />

                <MetricCard
                    icon={Clock3}
                    title="Resolution Estimate"
                    value={
                        estimatedDays !== undefined
                            ? `${formatNumber(estimatedDays)} days`
                            : "N/A"
                    }
                    subtitle="Experimental estimate"
                />

                <MetricCard
                    icon={Copy}
                    title="Similar Reports"
                    value={duplicates.returned_candidates ?? candidates.length}
                    subtitle="Historical candidates retrieved"
                />
            </section>

            {/* Priority prediction */}
            <SectionCard
                icon={ShieldAlert}
                title="Priority Prediction"
            >
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm text-slate-400">
                            Predicted classification
                        </p>

                        <div className="mt-3">
                            <PriorityBadge priority={predictedPriority} />
                        </div>
                    </div>

                    {aiPrefs.showConfidenceScores && (
                        <div className="text-right">
                            <p className="text-2xl font-bold text-slate-100">
                                {formatPercent(priority.predicted_class_score, 1)}
                            </p>

                            <p className="text-xs text-slate-500">
                                Predicted class score
                            </p>
                        </div>
                    )}
                </div>

                <div className="space-y-5">
                    {Object.entries(classScores).map(([name, score]) => (
                        <div key={name}>
                            <div className="mb-2 flex justify-between text-sm">
                                <span className="font-medium text-slate-300">
                                    {name}
                                </span>

                                <span className="font-semibold text-slate-200">
                                    {formatPercent(score)}
                                </span>
                            </div>

                            <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                                <div
                                    className="h-full rounded-full bg-blue-500"
                                    style={{
                                        width: `${Math.max(
                                            0,
                                            Math.min(100, Number(score) * 100)
                                        )}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                <p className="rounded-xl bg-slate-800/70 p-3 text-xs leading-5 text-slate-400">
                    These are model probability estimates, not independently
                    calibrated confidence scores.
                </p>
            </SectionCard>

            {/* Team recommendation */}
            <SectionCard
                icon={Users}
                title="Developer Team Recommendation"
            >
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                        Recommended action
                    </p>

                    <h3 className="mt-2 text-xl font-bold text-amber-200">
                        {recommendedTeam}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-300">
                        {team.recommended_action ||
                            team.review_reason ||
                            team.recommendation_signal ||
                            "No recommendation explanation provided."}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-800/70 p-4">
                        <p className="text-xs text-slate-400">
                            Primary candidate
                        </p>

                        <p className="mt-2 text-sm font-semibold text-slate-100">
                            {team.primary_candidate || "N/A"}
                        </p>
                    </div>

                    <div className="rounded-xl bg-slate-800/70 p-4">
                        <p className="text-xs text-slate-400">
                            Secondary candidate
                        </p>

                        <p className="mt-2 text-sm font-semibold text-slate-100">
                            {team.secondary_candidate || "N/A"}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 p-4">
                    <div>
                        <p className="text-sm font-semibold text-slate-200">
                            Heuristic confidence
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Rule-based evidence score, not a calibrated probability
                        </p>
                    </div>

                    <div className="text-right">
                        <p className="text-2xl font-bold text-amber-400">
                            {formatNumber(team.heuristic_confidence_index)}
                        </p>

                        <p className="text-xs font-semibold text-amber-300">
                            {team.confidence_level || "N/A"}
                        </p>
                    </div>
                </div>

                {team.human_approval_before_assignment && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                        <AlertTriangle size={18} className="shrink-0" />
                        Human approval is required before team assignment.
                    </div>
                )}

                {team.review_reason && (
                    <p className="text-xs leading-5 text-slate-400">
                        Review reason: {team.review_reason}
                    </p>
                )}
            </SectionCard>

            {/* Resolution estimate */}
            <SectionCard
                icon={Clock3}
                title="Resolution-Time Estimation"
                action={
                    resolution.sla_bucket ? (
                        <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
                            SLA Bucket: {resolution.sla_bucket}
                        </span>
                    ) : null
                }
            >
                {resolution.sla_bucket_probabilities && (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {Object.entries(resolution.sla_bucket_probabilities).map(([bucket, prob]) => (
                            <div key={bucket} className="rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-2">
                                <p className="text-xs text-slate-400">{bucket}</p>
                                <p className="mt-1 text-sm font-semibold text-slate-100">{formatPercent(prob, 1)}</p>
                            </div>
                        ))}
                    </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl bg-blue-500/10 p-5">
                        <p className="text-sm text-blue-300">
                            Estimated days
                        </p>

                        <h3 className="mt-2 text-3xl font-bold text-slate-100">
                            {formatNumber(estimatedDays)}
                        </h3>
                    </div>

                    <div className="rounded-xl bg-slate-800/70 p-5">
                        <p className="text-sm text-slate-400">
                            Estimated hours
                        </p>

                        <h3 className="mt-2 text-3xl font-bold text-slate-100">
                            {formatNumber(estimatedHours)}
                        </h3>
                    </div>

                    <div className="rounded-xl bg-amber-500/10 p-5">
                        <p className="text-sm text-amber-300">
                            Model
                        </p>

                        <h3 className="mt-2 text-lg font-bold text-slate-100">
                            {resolution.selected_model || "N/A"}
                        </h3>
                    </div>
                </div>

                <p className="text-xs leading-6 text-slate-400">
                    {resolution.estimate_note ||
                        "This estimate should be treated as an experimental historical baseline, not a guaranteed resolution time."}
                </p>
            </SectionCard>

            {/* Duplicate detection */}
            <SectionCard
                icon={Copy}
                title="Similar Historical Bug Reports"
                action={
                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
                        {duplicates.returned_candidates ?? candidates.length} candidates
                    </span>
                }
            >
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <div className="flex items-start gap-3">
                        <AlertTriangle
                            size={19}
                            className="mt-0.5 shrink-0 text-amber-400"
                        />

                        <p className="text-sm leading-6 text-slate-300">
                            {duplicates.similarity_note ||
                                "Similarity results are candidates for investigation, not confirmed duplicates. Human verification is required."}
                        </p>
                    </div>
                </div>

                {candidates.length === 0 ? (
                    <p className="text-sm text-slate-400">
                        No similar historical reports were returned.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {candidates.map((item, index) => (
                            <div
                                key={`${item.issue_id || "candidate"}-${index}`}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-700 p-4 sm:flex-row sm:items-center"
                            >
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-blue-400">
                                        Historical Issue #{item.issue_id || "N/A"}
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-slate-200">
                                        {item.summary || "No summary available"}
                                    </p>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Status: {item.status || "N/A"}
                                        {" · "}
                                        Resolution: {item.resolution || "N/A"}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-3">
                                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
                                        {item.similarity_band || "Unknown"}
                                    </span>

                                    <span className="text-sm font-bold text-slate-200">
                                        {formatPercent(item.similarity_score)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* RAG insights */}
            <SectionCard
                icon={Sparkles}
                title="RAG Historical Insights"
                action={
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        Citations: {rag.citation_status || "N/A"}
                    </span>
                }
            >
                <div className="flex flex-wrap gap-3">
                    <span className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300">
                        LLM: {rag.llm_model || "N/A"}
                    </span>

                    <span className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300">
                        Sources retrieved: {rag.retrieved_source_count ?? 0}
                    </span>

                    <span className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300">
                        Index chunks: {rag.total_index_chunks ?? "N/A"}
                    </span>
                </div>

                <div className="rounded-xl bg-slate-800/70 p-5">
                    <div className="flex items-center gap-2">
                        <FileSearch size={19} className="text-blue-400" />

                        <h3 className="font-semibold text-slate-100">
                            Historical Findings
                        </h3>
                    </div>

                    <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                        {rag.status === "pending" || rag.status === "running" ? (
                            <span className="inline-flex items-center gap-2 text-blue-300">
                                <LoaderCircle size={16} className="animate-spin" />
                                Generating historical RAG insights in the background... this panel will update automatically.
                            </span>
                        ) : rag.status === "failed" ? (
                            <span className="text-rose-300">
                                Background RAG generation failed: {rag.error || "Check Ollama service."}
                            </span>
                        ) : (
                            rag.answer || "No RAG answer was returned."
                        )}
                    </div>
                </div>

                <div>
                    <h3 className="mb-3 text-sm font-semibold text-slate-200">
                        Cited Historical Issues
                    </h3>

                    <div className="flex flex-wrap gap-2">
                        {(rag.cited_issue_ids || []).map((id) => (
                            <span
                                key={id}
                                className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300"
                            >
                                Issue #{id}
                            </span>
                        ))}

                        {(!rag.cited_issue_ids ||
                            rag.cited_issue_ids.length === 0) && (
                                <span className="text-xs text-slate-500">
                                    No cited issue IDs available.
                                </span>
                            )}
                    </div>
                </div>

                {rag.unsupported_issue_ids?.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <p className="text-sm font-semibold text-amber-300">
                            Unsupported issue references
                        </p>

                        <p className="mt-2 text-xs text-slate-300">
                            {rag.unsupported_issue_ids.join(", ")}
                        </p>
                    </div>
                )}

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <div className="flex items-start gap-3">
                        <AlertTriangle
                            size={19}
                            className="mt-0.5 shrink-0 text-amber-400"
                        />

                        <div>
                            <p className="text-sm font-semibold text-amber-300">
                                Grounding limitation
                            </p>

                            <p className="mt-1 text-xs leading-6 text-slate-300">
                                Citation validation confirms that cited issue IDs
                                belong to retrieved sources. It does not independently
                                verify every factual claim generated by the LLM.
                            </p>
                        </div>
                    </div>
                </div>

                {ragSources.length > 0 && (
                    <div>
                        <h3 className="mb-3 text-sm font-semibold text-slate-200">
                            Retrieved Source Evidence
                        </h3>

                        <div className="space-y-3">
                            {ragSources.map((source, index) => (
                                <div
                                    key={`${source.issue_id || "source"}-${index}`}
                                    className="rounded-xl border border-slate-700 p-4"
                                >
                                    <p className="text-xs font-semibold text-blue-400">
                                        Issue #{source.issue_id || "N/A"}
                                    </p>

                                    <p className="mt-2 text-sm font-medium text-slate-200">
                                        {source.summary || "No summary available"}
                                    </p>

                                    <p className="mt-2 text-xs leading-6 text-slate-400">
                                        {source.retrieved_evidence || "No evidence text available."}
                                    </p>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Similarity: {formatNumber(source.similarity_score, 4)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </SectionCard>

            {/* Analysis metadata */}
            <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-5">
                <div className="flex items-center gap-2">
                    <FileText size={19} className="text-slate-400" />

                    <h3 className="text-sm font-semibold text-slate-200">
                        Analysis Information
                    </h3>
                </div>

                <p className="mt-3 break-all text-xs leading-6 text-slate-400">
                    Analysis ID: {analysis.id || "N/A"}
                </p>

                <p className="break-all text-xs leading-6 text-slate-400">
                    Bug Report ID: {analysis.bug_report_id || bugReportId}
                </p>

                <p className="text-xs leading-6 text-slate-400">
                    Analyzed at: {formatDate(analysis.analyzed_at)}
                </p>
            </div>

            <ExplanationPanel bugReportId={bugReportId} />

            {/* Bottom actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <Link
                    to="/bugs"
                    className="bw-button-secondary"
                >
                    <ArrowLeft size={17} />
                    Back to Bug History
                </Link>

                <Link
                    to={`/review?bug=${bugReportId}`}
                    className="bw-button-primary"
                >
                    Go to Human Review
                    <Users size={17} />
                </Link>
            </div>

        </div>
    );
}
