
import { useState } from "react";
import { Link } from "react-router-dom";

import {
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    RefreshCw,
    UserCheck,
    Bug,
    Sparkles,
    ArrowUpRight,
    MessageSquare,
    FileText,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

const sampleReview = {
    bugReportId: "6b09fba60bb7f2a38d46393d",
    analysisId: "6b0a028be6014a2230bd301f",
    summary: "Application crashes when submitting login form",
    priority: "Normal",
    recommendedTeam: "Manual Triage",
    primaryCandidate: "Security Team",
    secondaryCandidate: "Performance & Reliability Team",
    confidence: "Low",
    confidenceIndex: 25.58,
    reviewReason:
        "Insufficient technical keyword evidence to recommend a specific team.",
    humanApproval: true,
};

export default function HumanReview() {
    const [decision, setDecision] = useState("needs_revision");
    const [correctedPriority, setCorrectedPriority] = useState("High");
    const [correctedTeam, setCorrectedTeam] = useState("Security Team");

    const [comments, setComments] = useState(
        "Please review the recommendation and investigate the authentication-related issue."
    );

    const [notice, setNotice] = useState("");

    const handleSubmit = (event) => {
        event.preventDefault();

        setNotice(
            "Review form validated successfully. Backend feedback submission is not connected yet."
        );
    };

    const fieldClass =
        "w-full rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

    const labelClass =
        "mb-2 block text-sm font-semibold text-slate-300";

    return (
        <div className="space-y-7">
            <PageHeader
                title="Human Review"
                description="Review AI-generated recommendations, provide corrections and record human decisions."
                eyebrow="BUGWISE WORKSPACE"
            />

            {/* Preview notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
                <AlertTriangle
                    size={20}
                    className="mt-0.5 shrink-0 text-blue-400"
                />

                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Human review preview
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-300">
                        This screen uses the previously tested BugWise analysis.
                        Review decisions are currently in preview mode and are
                        not yet saved to the backend.
                    </p>
                </div>
            </div>

            {/* Overview cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <OverviewCard
                    title="Review Case"
                    value="1"
                    description="Preview case"
                    icon={Bug}
                    iconColor="text-blue-400"
                />

                <OverviewCard
                    title="Human Approval"
                    value="Required"
                    description="Before team assignment"
                    icon={UserCheck}
                    iconColor="text-amber-400"
                    valueColor="text-amber-400"
                />

                <OverviewCard
                    title="AI Confidence"
                    value="25.58"
                    description="Low heuristic confidence index"
                    icon={Sparkles}
                    iconColor="text-rose-400"
                    valueColor="text-rose-400"
                />
            </section>

            {/* Bug report and recommendation */}
            <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="border-b border-slate-700 p-5">
                    <div className="flex items-center gap-2">
                        <Bug size={20} className="text-blue-400" />

                        <h2 className="font-bold text-white">
                            Bug Report Under Review
                        </h2>
                    </div>
                </div>

                <div className="space-y-5 p-5">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Bug Summary
                        </p>

                        <h3 className="mt-2 text-lg font-bold text-white">
                            {sampleReview.summary}
                        </h3>

                        <p className="mt-2 break-all text-xs text-slate-500">
                            Report ID: {sampleReview.bugReportId}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
                            <p className="text-xs text-slate-400">
                                AI Predicted Priority
                            </p>

                            <p className="mt-2 font-semibold text-white">
                                {sampleReview.priority}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
                            <p className="text-xs text-slate-400">
                                AI Recommended Team
                            </p>

                            <p className="mt-2 font-semibold text-amber-300">
                                {sampleReview.recommendedTeam}
                            </p>
                        </div>
                    </div>

                    {/* Recommendation evidence */}
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <div className="flex items-center gap-2">
                            <AlertTriangle
                                size={19}
                                className="text-amber-400"
                            />

                            <p className="text-sm font-semibold text-amber-300">
                                Specialist Review Recommended
                            </p>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-300">
                            {sampleReview.reviewReason}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-amber-300">
                                    Primary Candidate
                                </p>

                                <p className="mt-1 text-sm font-semibold text-white">
                                    {sampleReview.primaryCandidate}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-amber-300">
                                    Secondary Candidate
                                </p>

                                <p className="mt-1 text-sm font-semibold text-white">
                                    {sampleReview.secondaryCandidate}
                                </p>
                            </div>
                        </div>
                    </div>

                    <Link
                        to={`/analysis/${sampleReview.bugReportId}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                    >
                        View complete AI analysis
                        <ArrowUpRight size={16} />
                    </Link>
                </div>
            </section>

            {/* Reviewer decision form */}
            <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="flex items-center gap-3 border-b border-slate-700 p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                        <ShieldCheck size={21} />
                    </div>

                    <div>
                        <h2 className="font-bold text-white">
                            Reviewer Decision
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Record your decision and provide corrections if required.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-5">
                    {/* Decision */}
                    <div>
                        <label className={`${labelClass} mb-3`}>
                            Review Decision
                        </label>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <DecisionButton
                                active={decision === "approved"}
                                onClick={() => setDecision("approved")}
                                activeClass="border-emerald-500 bg-emerald-500/10 text-emerald-300 ring-2 ring-emerald-500/20"
                                icon={CheckCircle2}
                            >
                                Approve
                            </DecisionButton>

                            <DecisionButton
                                active={decision === "rejected"}
                                onClick={() => setDecision("rejected")}
                                activeClass="border-rose-500 bg-rose-500/10 text-rose-300 ring-2 ring-rose-500/20"
                                icon={XCircle}
                            >
                                Reject
                            </DecisionButton>

                            <DecisionButton
                                active={decision === "needs_revision"}
                                onClick={() => setDecision("needs_revision")}
                                activeClass="border-amber-500 bg-amber-500/10 text-amber-300 ring-2 ring-amber-500/20"
                                icon={RefreshCw}
                            >
                                Needs Revision
                            </DecisionButton>
                        </div>
                    </div>

                    {/* Corrected values */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label
                                htmlFor="corrected_priority"
                                className={labelClass}
                            >
                                Corrected Priority
                            </label>

                            <select
                                id="corrected_priority"
                                value={correctedPriority}
                                onChange={(event) =>
                                    setCorrectedPriority(event.target.value)
                                }
                                className={fieldClass}
                            >
                                <option value="">No correction</option>
                                <option value="Urgent">Urgent</option>
                                <option value="High">High</option>
                                <option value="Normal">Normal</option>
                                <option value="Low">Low</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="corrected_team"
                                className={labelClass}
                            >
                                Corrected Team
                            </label>

                            <input
                                id="corrected_team"
                                type="text"
                                maxLength={120}
                                value={correctedTeam}
                                onChange={(event) =>
                                    setCorrectedTeam(event.target.value)
                                }
                                placeholder="Enter the recommended team"
                                className={fieldClass}
                            />
                        </div>
                    </div>

                    {/* Reviewer comments */}
                    <div>
                        <label
                            htmlFor="comments"
                            className={`${labelClass} flex items-center gap-2`}
                        >
                            <MessageSquare size={17} />
                            Reviewer Comments
                        </label>

                        <textarea
                            id="comments"
                            rows={5}
                            maxLength={2000}
                            value={comments}
                            onChange={(event) =>
                                setComments(event.target.value)
                            }
                            placeholder="Explain your decision or provide additional feedback..."
                            className={`${fieldClass} resize-y`}
                        />

                        <p className="mt-2 text-right text-xs text-slate-500">
                            {comments.length}/2000 characters
                        </p>
                    </div>

                    {/* Selected decision */}
                    <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Selected decision
                        </p>

                        <p className="mt-2 text-sm font-semibold text-white">
                            {decision === "approved"
                                ? "Approved"
                                : decision === "rejected"
                                    ? "Rejected"
                                    : "Needs Revision"}
                        </p>
                    </div>

                    {/* Notice */}
                    {notice && (
                        <div
                            role="status"
                            className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4"
                        >
                            <CheckCircle2
                                size={19}
                                className="mt-0.5 shrink-0 text-emerald-400"
                            />

                            <p className="text-sm leading-6 text-emerald-300">
                                {notice}
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-700 pt-5 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => {
                                setDecision("needs_revision");
                                setCorrectedPriority("High");
                                setCorrectedTeam("Security Team");
                                setComments("");
                                setNotice("");
                            }}
                            className="rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
                        >
                            Reset Review
                        </button>

                        <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            <CheckCircle2 size={18} />
                            Submit Review
                        </button>
                    </div>
                </form>
            </section>

            {/* Information */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-900 p-5">
                <FileText
                    size={20}
                    className="mt-0.5 shrink-0 text-slate-400"
                />

                <div>
                    <h3 className="text-sm font-semibold text-white">
                        Human oversight
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                        AI recommendations are decision-support suggestions.
                        Human reviewers retain responsibility for validating
                        recommendations before developer assignment.
                    </p>
                </div>
            </div>
        </div>
    );
}

function OverviewCard({
    title,
    value,
    description,
    icon: Icon,
    iconColor,
    valueColor = "text-white",
}) {
    return (
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{title}</p>
                <Icon size={20} className={iconColor} />
            </div>

            <h2 className={`mt-3 text-3xl font-bold ${valueColor}`}>
                {value}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
}

function DecisionButton({
    active,
    onClick,
    activeClass,
    icon: Icon,
    children,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${active
                    ? activeClass
                    : "border-slate-600 bg-slate-800/50 text-slate-300 hover:bg-slate-800"
                }`}
        >
            <Icon size={19} />
            {children}
        </button>
    );
}
