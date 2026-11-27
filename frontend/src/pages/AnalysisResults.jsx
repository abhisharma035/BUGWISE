
import { useParams, Link } from "react-router-dom";

import {
    ArrowLeft,
    Sparkles,
    ShieldAlert,
    Users,
    Clock3,
    Copy,
    FileSearch,
    CheckCircle2,
    AlertTriangle,
    ArrowUpRight,
    FileText
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

// Preview data based on the previously tested unified API response.
// This will be replaced by live API data during Phase 8.

const preview = {
    priority: {
        predicted: "Normal",
        score: 0.3316,
        scores: {
            High: 0.1773,
            Low: 0.2479,
            Normal: 0.3316,
            Urgent: 0.2432
        }
    },

    team: {
        recommended: "Manual Triage",
        primary: "Security Team",
        secondary: "Performance & Reliability Team",
        confidence: "Low",
        confidenceIndex: 25.58,
        humanApproval: true,
        reason: "Insufficient technical keyword evidence to recommend a specific team."
    },

    resolution: {
        days: 12.38,
        hours: 297.05,
        personalized: false
    },

    duplicates: [
        {
            id: "13385169",
            summary: "Spring boot application and AWS Cassandra DB connectivity issue",
            score: 0.1523
        },
        {
            id: "13526116",
            summary: "Create 2023 Google Season of Documentation proposal",
            score: 0.1500
        },
        {
            id: "13537333",
            summary: "Make cassandra-stress able to read all credentials from a file",
            score: 0.1413
        },
        {
            id: "13475271",
            summary: "Cassandra 3.11.13 has CVE issues",
            score: 0.1341
        },
        {
            id: "13420672",
            summary: "Pathological interaction between Cassandra and readahead",
            score: 0.1311
        }
    ],

    rag: {
        model: "llama3.2:3b",
        retrieved: 5,
        citations: [
            "13531269",
            "13477354",
            "13588171"
        ],
        citationStatus: "PASS",
        findings:
            "Historical reports discuss authentication logging, SSL validation and password authentication behavior. They offer possible investigation directions, but do not establish the root cause of the submitted login crash.",
        limitations:
            "Citation validation confirms that cited issue IDs belong to the retrieved sources. It does not independently verify every factual claim."
    }
};

function SectionCard({ icon: Icon, title, children, action }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon size={20} />
                    </div>

                    <h2 className="font-bold text-slate-900">
                        {title}
                    </h2>
                </div>

                {action}
            </div>

            <div className="p-5">
                {children}
            </div>

        </section>
    );
}

function MetricCard({ icon: Icon, title, value, subtitle, color }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                    <Icon size={20} />
                </div>
            </div>

            <h3 className="mt-4 text-2xl font-bold text-slate-900">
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

export default function AnalysisResults() {
    const { bugReportId } = useParams();

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <PageHeader
                title="AI Analysis Results"
                description="Explore BugWise predictions, developer recommendations and historical debugging insights."
                eyebrow="INTELLIGENT BUG ANALYSIS"
                action={
                    <Link
                        to={`/bugs/${bugReportId}`}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        <ArrowLeft size={17} />
                        Bug Details
                    </Link>
                }
            />

            {/* Preview notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <AlertTriangle size={20} className="mt-0.5 shrink-0 text-blue-600" />

                <div>
                    <p className="text-sm font-semibold text-blue-900">
                        Analysis preview
                    </p>

                    <p className="mt-1 text-xs leading-5 text-blue-700">
                        Displaying sample results from a previously tested unified
                        analysis. Live analysis records will be loaded from FastAPI
                        during Phase 8.
                    </p>
                </div>

            </div>

            {/* Bug report information */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Analyzed bug report
                        </p>

                        <h2 className="mt-2 text-lg font-bold text-slate-900">
                            Application crashes when submitting login form
                        </h2>

                        <p className="mt-2 break-all text-xs text-slate-500">
                            Report ID: {bugReportId}
                        </p>
                    </div>

                    <PriorityBadge priority={preview.priority.predicted} />

                </div>

            </div>

            {/* Four main result cards */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                <MetricCard
                    icon={ShieldAlert}
                    title="Predicted Priority"
                    value={preview.priority.predicted}
                    subtitle="Model prediction"
                    color="bg-blue-50 text-blue-600"
                />

                <MetricCard
                    icon={Users}
                    title="Recommended Team"
                    value="Manual Triage"
                    subtitle="Human review required"
                    color="bg-amber-50 text-amber-600"
                />

                <MetricCard
                    icon={Clock3}
                    title="Resolution Estimate"
                    value="12.38 days"
                    subtitle="Experimental baseline"
                    color="bg-emerald-50 text-emerald-600"
                />

                <MetricCard
                    icon={Copy}
                    title="Similar Reports"
                    value="5"
                    subtitle="All matches are weak"
                    color="bg-violet-50 text-violet-600"
                />

            </section>

            {/* Priority and team analysis */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                <SectionCard
                    icon={ShieldAlert}
                    title="Priority Prediction"
                >

                    <div className="flex items-center justify-between gap-3">

                        <div>
                            <p className="text-sm text-slate-500">
                                Predicted classification
                            </p>

                            <div className="mt-3">
                                <PriorityBadge priority={preview.priority.predicted} />
                            </div>
                        </div>

                        <div className="text-right">
                            <p className="text-2xl font-bold text-slate-900">
                                {(preview.priority.score * 100).toFixed(2)}%
                            </p>

                            <p className="text-xs text-slate-500">
                                Predicted class score
                            </p>
                        </div>

                    </div>

                    <div className="mt-7 space-y-5">

                        {Object.entries(preview.priority.scores).map(
                            ([name, score]) => (
                                <div key={name}>

                                    <div className="mb-2 flex justify-between text-sm">
                                        <span className="font-medium text-slate-600">
                                            {name}
                                        </span>

                                        <span className="font-semibold text-slate-800">
                                            {(score * 100).toFixed(2)}%
                                        </span>
                                    </div>

                                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`h-full rounded-full ${name === "Urgent"
                                                    ? "bg-rose-500"
                                                    : name === "High"
                                                        ? "bg-orange-500"
                                                        : name === "Normal"
                                                            ? "bg-blue-500"
                                                            : "bg-emerald-500"
                                                }`}
                                            style={{ width: `${score * 100}%` }}
                                        />
                                    </div>

                                </div>
                            )
                        )}

                    </div>

                    <p className="mt-6 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
                        Model scores are probability estimates and are not
                        independently calibrated confidence scores.
                    </p>

                </SectionCard>

                <SectionCard
                    icon={Users}
                    title="Developer Team Recommendation"
                >

                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                            Recommended action
                        </p>

                        <h3 className="mt-2 text-xl font-bold text-amber-900">
                            {preview.team.recommended}
                        </h3>

                        <p className="mt-2 text-sm text-amber-800">
                            {preview.team.reason}
                        </p>

                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs text-slate-500">
                                Primary candidate
                            </p>

                            <p className="mt-2 text-sm font-semibold text-slate-800">
                                {preview.team.primary}
                            </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs text-slate-500">
                                Secondary candidate
                            </p>

                            <p className="mt-2 text-sm font-semibold text-slate-800">
                                {preview.team.secondary}
                            </p>
                        </div>

                    </div>

                    <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 p-4">

                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                Heuristic confidence
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                                Rule-based evidence score
                            </p>
                        </div>

                        <div className="text-right">
                            <p className="text-2xl font-bold text-amber-600">
                                {preview.team.confidenceIndex}
                            </p>

                            <span className="text-xs font-semibold text-amber-700">
                                {preview.team.confidence}
                            </span>
                        </div>

                    </div>

                    {preview.team.humanApproval && (
                        <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700">
                            <ShieldAlert size={18} />
                            Human approval required before assignment.
                        </div>
                    )}

                </SectionCard>

            </section>

            {/* Resolution time */}
            <SectionCard
                icon={Clock3}
                title="Resolution-Time Estimation"
            >

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

                    <div className="rounded-xl bg-blue-50 p-5">
                        <p className="text-sm text-blue-700">
                            Estimated days
                        </p>

                        <h3 className="mt-2 text-3xl font-bold text-blue-900">
                            {preview.resolution.days}
                        </h3>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-5">
                        <p className="text-sm text-slate-500">
                            Estimated hours
                        </p>

                        <h3 className="mt-2 text-3xl font-bold text-slate-900">
                            {preview.resolution.hours}
                        </h3>
                    </div>

                    <div className="rounded-xl bg-amber-50 p-5">
                        <p className="text-sm text-amber-700">
                            Estimate type
                        </p>

                        <h3 className="mt-2 text-lg font-bold text-amber-900">
                            Historical baseline
                        </h3>
                    </div>

                </div>

                <p className="mt-5 text-xs leading-5 text-slate-500">
                    This is an experimental median baseline. It is not personalized
                    and does not use bug-specific features.
                </p>

            </SectionCard>

            {/* Duplicate detection */}
            <SectionCard
                icon={Copy}
                title="Similar Historical Bug Reports"
            >

                <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                    <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-600" />

                    <p className="text-sm leading-6 text-amber-800">
                        All five retrieved candidates have weak textual similarity.
                        None is a confirmed duplicate. Human verification is required.
                    </p>

                </div>

                <div className="space-y-3">

                    {preview.duplicates.map((item) => (
                        <div
                            key={item.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                        >

                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-blue-600">
                                    Historical Issue #{item.id}
                                </p>

                                <p className="mt-1 text-sm font-medium text-slate-800">
                                    {item.summary}
                                </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">

                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                    Weak match
                                </span>

                                <span className="text-sm font-bold text-slate-800">
                                    {(item.score * 100).toFixed(2)}%
                                </span>

                            </div>

                        </div>
                    ))}

                </div>

            </SectionCard>

            {/* RAG historical insights */}
            <SectionCard
                icon={Sparkles}
                title="RAG Historical Insights"
                action={
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        Citation IDs {preview.rag.citationStatus}
                    </span>
                }
            >

                <div className="mb-5 flex flex-wrap gap-3">

                    <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                        LLM: {preview.rag.model}
                    </span>

                    <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                        Sources retrieved: {preview.rag.retrieved}
                    </span>

                </div>

                <div className="rounded-xl bg-slate-50 p-5">

                    <div className="flex items-center gap-2">
                        <FileSearch size={19} className="text-blue-600" />

                        <h3 className="font-semibold text-slate-900">
                            Historical Findings
                        </h3>
                    </div>

                    <p className="mt-3 text-sm leading-7 text-slate-600">
                        {preview.rag.findings}
                    </p>

                </div>

                <div className="mt-5">
                    <h3 className="mb-3 text-sm font-semibold text-slate-800">
                        Cited Historical Issues
                    </h3>

                    <div className="flex flex-wrap gap-2">

                        {preview.rag.citations.map((id) => (
                            <span
                                key={id}
                                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                            >
                                Issue #{id}
                            </span>
                        ))}

                    </div>
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                    <AlertTriangle size={19} className="mt-0.5 shrink-0 text-amber-600" />

                    <div>
                        <p className="text-sm font-semibold text-amber-900">
                            Grounding limitation
                        </p>

                        <p className="mt-1 text-xs leading-5 text-amber-800">
                            {preview.rag.limitations}
                        </p>
                    </div>

                </div>

            </SectionCard>

            {/* Bottom action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">

                <Link
                    to="/bugs"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    <ArrowLeft size={17} />
                    Back to Bug History
                </Link>

                <Link
                    to="/review"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                    Go to Human Review
                    <ArrowUpRight size={17} />
                </Link>

            </div>

        </div>
    );
}
