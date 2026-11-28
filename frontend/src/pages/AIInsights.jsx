
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Activity,
    AlertTriangle,
    BrainCircuit,
    Bug,
    Clock3,
    Copy,
    FileSearch,
    RefreshCw,
    ShieldAlert,
    Sparkles,
    Users,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

function MetricCard({ title, value, subtitle, icon: Icon, accent }) {
    return (
        <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-400">{title}</p>
                <div className={`rounded-xl p-3 ${accent}`}>
                    <Icon size={20} />
                </div>
            </div>

            <p className="mt-4 text-3xl font-bold text-white">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
    );
}

function Panel({ title, icon: Icon, children }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/80">
            <div className="flex items-center gap-3 border-b border-slate-700 px-5 py-4">
                <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
                    <Icon size={19} />
                </div>
                <h2 className="font-semibold text-white">{title}</h2>
            </div>
            <div className="p-5">{children}</div>
        </section>
    );
}

function PriorityBadge({ priority }) {
    const styles = {
        Urgent: "bg-rose-500/15 text-rose-300",
        High: "bg-orange-500/15 text-orange-300",
        Normal: "bg-blue-500/15 text-blue-300",
        Low: "bg-emerald-500/15 text-emerald-300",
    };

    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[priority] || "bg-slate-700 text-slate-300"
                }`}
        >
            {priority || "Not analyzed"}
        </span>
    );
}

export default function AIInsights() {
    const [reports, setReports] = useState([]);
    const [drift, setDrift] = useState(null);
    const [integrations, setIntegrations] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    const loadReports = async () => {
        setLoading(true);
        setError("");

        try {
            const [bugsData, driftData, integrationsData] = await Promise.all([
                api.get("/api/v1/bugs/?skip=0&limit=100"),
                api.get("/api/v1/monitoring/drift").catch(() => null),
                api.get("/api/v1/integrations/status").catch(() => null),
            ]);

            if (!Array.isArray(bugsData)) {
                throw new Error("Unexpected response received from the backend.");
            }

            setReports(bugsData);
            setDrift(driftData);
            setIntegrations(integrationsData);
            setLastUpdated(new Date());
        } catch (err) {
            setError(
                err.message ||
                "Unable to load AI insights. Check that the backend is running."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [bugsData, driftData, integrationsData] = await Promise.all([
                    api.get("/api/v1/bugs/?skip=0&limit=100"),
                    api.get("/api/v1/monitoring/drift").catch(() => null),
                    api.get("/api/v1/integrations/status").catch(() => null),
                ]);

                if (!Array.isArray(bugsData)) {
                    throw new Error("Unexpected response received from the backend.");
                }

                if (!cancelled) {
                    setReports(bugsData);
                    setDrift(driftData);
                    setIntegrations(integrationsData);
                    setLastUpdated(new Date());
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message ||
                        "Unable to load AI insights. Check that the backend is running."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const analyzedReports = useMemo(
        () => reports.filter((report) => report.has_analysis),
        [reports]
    );

    const priorityCounts = useMemo(() => {
        const counts = {
            Urgent: 0,
            High: 0,
            Normal: 0,
            Low: 0,
        };

        analyzedReports.forEach((report) => {
            const priority =
                report.priority_prediction?.predicted_priority;

            if (priority in counts) {
                counts[priority] += 1;
            }
        });

        return counts;
    }, [analyzedReports]);

    const teamCounts = useMemo(() => {
        const counts = {};

        analyzedReports.forEach((report) => {
            const team =
                report.team_recommendation?.recommended_team;

            if (team) {
                counts[team] = (counts[team] || 0) + 1;
            }
        });

        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }, [analyzedReports]);

    const duplicateCandidateCount = useMemo(
        () =>
            analyzedReports.reduce(
                (total, report) =>
                    total +
                    (report.duplicate_detection?.candidates?.length || 0),
                0
            ),
        [analyzedReports]
    );

    const ragReports = useMemo(
        () =>
            analyzedReports.filter(
                (report) => report.rag_analysis?.answer
            ),
        [analyzedReports]
    );

    return (
        <div className="space-y-7">
            <PageHeader
                title="AI Insights"
                description="Explore BugWise AI predictions, team recommendations, duplicate candidates and historical debugging insights."
                eyebrow="INTELLIGENT ANALYTICS"
                action={
                    <button
                        type="button"
                        onClick={loadReports}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                }
            />

            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
                <BrainCircuit className="mt-0.5 shrink-0 text-blue-400" size={21} />
                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Live AI analysis data
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                        Insights on this page are calculated from bug reports and their
                        latest saved AI analyses in MongoDB. Only available analysis
                        records are included.
                    </p>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                    <AlertTriangle className="mt-0.5 shrink-0 text-rose-400" size={20} />
                    <div>
                        <p className="text-sm font-semibold text-rose-300">
                            Could not load AI insights
                        </p>
                        <p className="mt-1 text-sm text-slate-400">{error}</p>
                    </div>
                </div>
            )}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    title="Total Bug Reports"
                    value={loading ? "—" : reports.length}
                    subtitle="Reports retrieved from MongoDB"
                    icon={Bug}
                    accent="bg-blue-500/10 text-blue-400"
                />

                <MetricCard
                    title="Analyzed Reports"
                    value={loading ? "—" : analyzedReports.length}
                    subtitle="Reports with saved AI analysis"
                    icon={Sparkles}
                    accent="bg-violet-500/10 text-violet-400"
                />

                <MetricCard
                    title="Duplicate Candidates"
                    value={loading ? "—" : duplicateCandidateCount}
                    subtitle="Similarity candidates, not confirmed duplicates"
                    icon={Copy}
                    accent="bg-amber-500/10 text-amber-400"
                />

                <MetricCard
                    title="RAG Reports"
                    value={loading ? "—" : ragReports.length}
                    subtitle="Reports with generated historical insights"
                    icon={FileSearch}
                    accent="bg-emerald-500/10 text-emerald-400"
                />
            </section>

            {/* Live Model Health, Drift Monitoring & Integrations */}
            {drift && (
                <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <Panel title="Model Health & Live Drift Monitoring" icon={Activity}>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <div className="rounded-xl border border-slate-700/70 bg-slate-800/60 p-3">
                                <p className="text-xs text-slate-400">Priority PSI</p>
                                <p className="mt-1 text-xl font-bold text-white">
                                    {drift.priority_drift?.psi ?? 0}
                                </p>
                                <p className="mt-0.5 text-xs text-blue-300">
                                    Drift: {drift.priority_drift?.drift_level || "Low"}
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-700/70 bg-slate-800/60 p-3">
                                <p className="text-xs text-slate-400">Human Override Rate</p>
                                <p className="mt-1 text-xl font-bold text-white">
                                    {Math.round((drift.human_feedback?.priority_override_rate || 0) * 100)}%
                                </p>
                                <p className="mt-0.5 text-xs text-slate-400">
                                    {drift.summary?.feedback_records ?? 0} reviews logged
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-700/70 bg-slate-800/60 p-3">
                                <p className="text-xs text-slate-400">Vocab OOV Rate</p>
                                <p className="mt-1 text-xl font-bold text-white">
                                    {drift.summary?.vocabulary_oov_rate != null
                                        ? `${Math.round(drift.summary.vocabulary_oov_rate * 100)}%`
                                        : "N/A"}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-400">vs TF-IDF vocab</p>
                            </div>
                        </div>

                        <div
                            className={`mt-4 rounded-xl border p-3 text-xs leading-5 ${
                                drift.retraining?.recommended
                                    ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                            }`}
                        >
                            <p className="font-semibold">
                                {drift.retraining?.recommended
                                    ? "Retraining Recommended"
                                    : "Models Healthy"}
                            </p>
                            <p className="mt-1">
                                {(drift.retraining?.reasons || []).join(" ")}
                            </p>
                        </div>
                    </Panel>

                    {integrations && (
                        <Panel title="Issue-Tracker Webhooks" icon={BrainCircuit}>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-800/60 p-4">
                                    <div>
                                        <p className="text-sm font-semibold text-white">GitHub Issues Webhook</p>
                                        <p className="mt-0.5 text-xs text-slate-400">
                                            POST /api/v1/integrations/github/webhook
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-blue-300">
                                            {integrations.github?.ingested_bugs ?? 0} ingested
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {integrations.github?.reply_token_configured
                                                ? "Auto-comment ON"
                                                : "Auto-comment OFF"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-800/60 p-4">
                                    <div>
                                        <p className="text-sm font-semibold text-white">Jira Webhook</p>
                                        <p className="mt-0.5 text-xs text-slate-400">
                                            POST /api/v1/integrations/jira/webhook
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-blue-300">
                                            {integrations.jira?.ingested_bugs ?? 0} ingested
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {integrations.jira?.reply_credentials_configured
                                                ? "Auto-comment ON"
                                                : "Auto-comment OFF"}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </Panel>
                    )}
                </section>
            )}

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Panel title="Priority Distribution" icon={ShieldAlert}>
                    {loading ? (
                        <p className="text-sm text-slate-400">Loading priority data...</p>
                    ) : analyzedReports.length === 0 ? (
                        <p className="text-sm text-slate-400">
                            No saved priority predictions are available yet.
                        </p>
                    ) : (
                        <div className="space-y-5">
                            {Object.entries(priorityCounts).map(([priority, count]) => {
                                const percentage =
                                    analyzedReports.length > 0
                                        ? (count / analyzedReports.length) * 100
                                        : 0;

                                const barColors = {
                                    Urgent: "bg-rose-500",
                                    High: "bg-orange-500",
                                    Normal: "bg-blue-500",
                                    Low: "bg-emerald-500",
                                };

                                return (
                                    <div key={priority}>
                                        <div className="mb-2 flex items-center justify-between">
                                            <PriorityBadge priority={priority} />
                                            <span className="text-sm font-semibold text-slate-300">
                                                {count} ({percentage.toFixed(1)}%)
                                            </span>
                                        </div>
                                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                                            <div
                                                className={`h-full rounded-full ${barColors[priority]}`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    <p className="mt-5 text-xs text-slate-500">
                        Counts use each report's latest saved priority prediction.
                    </p>
                </Panel>

                <Panel title="Developer Team Recommendations" icon={Users}>
                    {loading ? (
                        <p className="text-sm text-slate-400">Loading team data...</p>
                    ) : teamCounts.length === 0 ? (
                        <p className="text-sm text-slate-400">
                            No team recommendations are available yet.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {teamCounts.map(([team, count]) => (
                                <div
                                    key={team}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-800/50 p-4"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <Users size={17} className="shrink-0 text-blue-400" />
                                        <span className="truncate text-sm font-medium text-slate-200">
                                            {team}
                                        </span>
                                    </div>
                                    <span className="rounded-lg bg-blue-500/10 px-3 py-1 text-sm font-bold text-blue-300">
                                        {count}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    <p className="mt-5 text-xs text-slate-500">
                        Team recommendations are decision-support suggestions. Manual
                        triage and human approval may still be required.
                    </p>
                </Panel>
            </section>

            <Panel title="Historical RAG Insights" icon={Activity}>
                {loading ? (
                    <p className="text-sm text-slate-400">Loading historical insights...</p>
                ) : ragReports.length === 0 ? (
                    <p className="text-sm text-slate-400">
                        No generated RAG insights are available yet.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {ragReports.map((report) => {
                            const rag = report.rag_analysis;
                            const citations = rag.cited_issue_ids || [];

                            return (
                                <article
                                    key={report.id}
                                    className="rounded-xl border border-slate-700 bg-slate-800/40 p-5"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-white">
                                                {report.summary}
                                            </h3>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {report.id}
                                            </p>
                                        </div>

                                        <Link
                                            to={`/analysis/${report.id}`}
                                            className="shrink-0 text-sm font-semibold text-blue-400 hover:text-blue-300"
                                        >
                                            View analysis →
                                        </Link>
                                    </div>

                                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-300">
                                        {rag.answer.length > 650
                                            ? `${rag.answer.slice(0, 650)}...`
                                            : rag.answer}
                                    </p>

                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300">
                                            Model: {rag.llm_model || "Not specified"}
                                        </span>
                                        <span className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300">
                                            Sources retrieved: {rag.retrieved_source_count ?? 0}
                                        </span>
                                        <span className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
                                            {rag.citation_status || "Citation status unavailable"}
                                        </span>
                                    </div>

                                    {citations.length > 0 && (
                                        <div className="mt-4">
                                            <p className="mb-2 text-xs font-semibold text-slate-400">
                                                Cited historical issue IDs
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {citations.map((id) => (
                                                    <span
                                                        key={id}
                                                        className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-300"
                                                    >
                                                        #{id}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </Panel>

            <Panel title="Analyzed Bug Reports" icon={Clock3}>
                {loading ? (
                    <p className="text-sm text-slate-400">Loading reports...</p>
                ) : analyzedReports.length === 0 ? (
                    <p className="text-sm text-slate-400">
                        No analyzed bug reports are available yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-3 py-3">Bug report</th>
                                    <th className="px-3 py-3">Priority</th>
                                    <th className="px-3 py-3">Team</th>
                                    <th className="px-3 py-3">Analysis</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {analyzedReports.map((report) => (
                                    <tr key={report.id}>
                                        <td className="max-w-xs px-3 py-4">
                                            <p className="truncate font-medium text-slate-200">
                                                {report.summary}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {report.id}
                                            </p>
                                        </td>
                                        <td className="px-3 py-4">
                                            <PriorityBadge
                                                priority={
                                                    report.priority_prediction?.predicted_priority
                                                }
                                            />
                                        </td>
                                        <td className="px-3 py-4 text-slate-300">
                                            {report.team_recommendation?.recommended_team ||
                                                "Not available"}
                                        </td>
                                        <td className="px-3 py-4">
                                            <Link
                                                to={`/analysis/${report.id}`}
                                                className="font-semibold text-blue-400 hover:text-blue-300"
                                            >
                                                View results →
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>

            {lastUpdated && (
                <p className="pb-3 text-right text-xs text-slate-500">
                    Last updated: {lastUpdated.toLocaleString()}
                </p>
            )}
        </div>
    );
}
