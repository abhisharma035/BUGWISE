
import { useState } from "react";
import { Link } from "react-router-dom";

import {
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    RefreshCw,
    UserCheck,
    Clock3,
    Bug,
    Sparkles,
    ArrowUpRight,
    MessageSquare,
    FileText
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

// Preview data based on the previously tested BugWise analysis.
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
    humanApproval: true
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

        // Local frontend preview only.
        // Actual feedback submission will be implemented in Phase 8.
        setNotice(
            "Review form validated successfully. Backend feedback submission will be connected in Phase 8."
        );
    };

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <PageHeader
                title="Human Review"
                description="Review AI-generated recommendations, provide corrections and record human decisions."
                eyebrow="BUGWISE WORKSPACE"
            />

            {/* Preview notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <AlertTriangle
                    size={20}
                    className="mt-0.5 shrink-0 text-blue-600"
                />

                <div>
                    <p className="text-sm font-semibold text-blue-900">
                        Human review preview
                    </p>

                    <p className="mt-1 text-xs leading-5 text-blue-700">
                        This screen uses the previously tested BugWise analysis.
                        Review decisions will be saved through the FastAPI feedback
                        endpoint during Phase 8.
                    </p>
                </div>

            </div>

            {/* Overview cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Review Case
                        </p>

                        <Bug size={20} className="text-blue-600" />
                    </div>

                    <h2 className="mt-3 text-3xl font-bold text-slate-900">
                        1
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Preview case
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Human Approval
                        </p>

                        <UserCheck size={20} className="text-amber-600" />
                    </div>

                    <h2 className="mt-3 text-3xl font-bold text-amber-600">
                        Required
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Before team assignment
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            AI Confidence
                        </p>

                        <Sparkles size={20} className="text-rose-600" />
                    </div>

                    <h2 className="mt-3 text-3xl font-bold text-rose-600">
                        25.58
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Low heuristic confidence index
                    </p>
                </div>

            </section>

            {/* Bug report and AI recommendation */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-100 p-5">

                    <div className="flex items-center gap-2">
                        <Bug size={20} className="text-blue-600" />

                        <h2 className="font-bold text-slate-900">
                            Bug Report Under Review
                        </h2>
                    </div>

                </div>

                <div className="space-y-5 p-5">

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Bug Summary
                        </p>

                        <h3 className="mt-2 text-lg font-bold text-slate-900">
                            {sampleReview.summary}
                        </h3>

                        <p className="mt-2 break-all text-xs text-slate-500">
                            Report ID: {sampleReview.bugReportId}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs text-slate-500">
                                AI Predicted Priority
                            </p>

                            <p className="mt-2 font-semibold text-slate-900">
                                {sampleReview.priority}
                            </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs text-slate-500">
                                AI Recommended Team
                            </p>

                            <p className="mt-2 font-semibold text-amber-700">
                                {sampleReview.recommendedTeam}
                            </p>
                        </div>

                    </div>

                    {/* Recommendation evidence */}
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

                        <div className="flex items-center gap-2">
                            <AlertTriangle
                                size={19}
                                className="text-amber-600"
                            />

                            <p className="text-sm font-semibold text-amber-900">
                                Specialist Review Recommended
                            </p>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-amber-800">
                            {sampleReview.reviewReason}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

                            <div>
                                <p className="text-xs text-amber-700">
                                    Primary Candidate
                                </p>

                                <p className="mt-1 text-sm font-semibold text-amber-900">
                                    {sampleReview.primaryCandidate}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-amber-700">
                                    Secondary Candidate
                                </p>

                                <p className="mt-1 text-sm font-semibold text-amber-900">
                                    {sampleReview.secondaryCandidate}
                                </p>
                            </div>

                        </div>

                    </div>

                    <Link
                        to={`/analysis/${sampleReview.bugReportId}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                        View complete AI analysis
                        <ArrowUpRight size={16} />
                    </Link>

                </div>

            </section>

            {/* Reviewer decision form */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="flex items-center gap-3 border-b border-slate-100 p-5">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <ShieldCheck size={21} />
                    </div>

                    <div>
                        <h2 className="font-bold text-slate-900">
                            Reviewer Decision
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Record your decision and provide corrections if required.
                        </p>
                    </div>

                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-5">

                    {/* Decision */}
                    <div>
                        <label
                            htmlFor="decision"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Review Decision
                        </label>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

                            <button
                                type="button"
                                onClick={() => setDecision("approved")}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${decision === "approved"
                                    ? "border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                    }`}
                            >
                                <CheckCircle2 size={19} />
                                Approve
                            </button>

                            <button
                                type="button"
                                onClick={() => setDecision("rejected")}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${decision === "rejected"
                                    ? "border-rose-400 bg-rose-50 text-rose-800 ring-2 ring-rose-100"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                    }`}
                            >
                                <XCircle size={19} />
                                Reject
                            </button>

                            <button
                                type="button"
                                onClick={() => setDecision("needs_revision")}
                                className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${decision === "needs_revision"
                                    ? "border-amber-400 bg-amber-50 text-amber-800 ring-2 ring-amber-100"
                                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                    }`}
                            >
                                <RefreshCw size={19} />
                                Needs Revision
                            </button>

                        </div>
                    </div>

                    {/* Corrected values */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                        <div>
                            <label
                                htmlFor="corrected_priority"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Corrected Priority
                            </label>

                            <select
                                id="corrected_priority"
                                value={correctedPriority}
                                onChange={(event) =>
                                    setCorrectedPriority(event.target.value)
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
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
                                className="mb-2 block text-sm font-semibold text-slate-700"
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
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                            />
                        </div>

                    </div>

                    {/* Reviewer comments */}
                    <div>

                        <label
                            htmlFor="comments"
                            className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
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
                            className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        />

                        <p className="mt-2 text-right text-xs text-slate-400">
                            {comments.length}/2000 characters
                        </p>

                    </div>

                    {/* Selected decision */}
                    <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Selected decision
                        </p>

                        <p className="mt-2 text-sm font-semibold text-slate-900">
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
                            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
                        >
                            <CheckCircle2
                                size={19}
                                className="mt-0.5 shrink-0 text-emerald-600"
                            />

                            <p className="text-sm leading-6 text-emerald-800">
                                {notice}
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">

                        <button
                            type="button"
                            onClick={() => {
                                setDecision("needs_revision");
                                setCorrectedPriority("High");
                                setCorrectedTeam("Security Team");
                                setComments("");
                                setNotice("");
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            Reset Review
                        </button>

                        <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                            <CheckCircle2 size={18} />
                            Submit Review
                        </button>

                    </div>

                </form>

            </section>

            {/* Information */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">

                <FileText size={20} className="mt-0.5 shrink-0 text-slate-500" />

                <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                        Human oversight
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                        AI recommendations are decision-support suggestions.
                        Human reviewers retain responsibility for validating
                        recommendations before developer assignment.
                    </p>
                </div>

            </div>

        </div>
    );
}
