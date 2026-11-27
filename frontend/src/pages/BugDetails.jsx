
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
    Clock3
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

const SAMPLE_BUG_ID = "6b09fba60bb7f2a38d46393d";

// Details from the previously submitted BugWise report.
const sampleBug = {
    summary: "Application crashes when submitting login form",

    description:
        "The application crashes after entering valid login credentials and clicking the submit button. The issue occurs consistently.",

    project: "BugWise",
    component: "Authentication",
    environment: "Windows 11, Chrome browser",

    status: "Submitted",
    createdAt: "27 November 2026"
};

export default function BugDetails() {
    const { bugReportId } = useParams();

    const report =
        bugReportId === SAMPLE_BUG_ID ? sampleBug : null;

    if (!report) {
        return (
            <div className="space-y-6">

                <PageHeader
                    title="Bug Details"
                    description="View information about a submitted software issue."
                    eyebrow="BUGWISE WORKSPACE"
                />

                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">

                    <AlertCircle
                        size={40}
                        className="mx-auto mb-4 text-slate-400"
                    />

                    <h2 className="text-lg font-bold text-slate-800">
                        Preview record details unavailable
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                        This is an illustrative record from the Bug History
                        preview. Its full details will be retrieved from
                        MongoDB through FastAPI in Phase 8.
                    </p>

                    <Link
                        to="/bugs"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        <ArrowLeft size={17} />
                        Back to Bug History
                    </Link>

                </div>
            </div>
        );
    }

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <PageHeader
                title="Bug Details"
                description="Review the submitted bug report and its technical information."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <Link
                        to="/bugs"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        <ArrowLeft size={17} />
                        Back to History
                    </Link>
                }
            />

            {/* Preview notice */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <AlertCircle
                    size={20}
                    className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="text-sm leading-6 text-blue-700">
                    Displaying the previously submitted BugWise report.
                    Dynamic report retrieval will be implemented in Phase 8.
                </p>

            </div>

            {/* Main report card */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-start">

                    <div className="flex items-start gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Bug size={24} />
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Bug Report
                            </p>

                            <h2 className="mt-2 text-xl font-bold text-slate-900">
                                {report.summary}
                            </h2>

                            <p className="mt-2 break-all text-xs text-slate-500">
                                ID: {bugReportId}
                            </p>
                        </div>

                    </div>

                    <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                        {report.status}
                    </span>

                </div>

                {/* Report information */}
                <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">

                    <div className="flex items-start gap-3">
                        <FolderKanban size={19} className="mt-0.5 text-slate-400" />

                        <div>
                            <p className="text-xs text-slate-500">Project</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                                {report.project}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <Layers size={19} className="mt-0.5 text-slate-400" />

                        <div>
                            <p className="text-xs text-slate-500">Affected Component</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                                {report.component}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <Monitor size={19} className="mt-0.5 text-slate-400" />

                        <div>
                            <p className="text-xs text-slate-500">Environment</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                                {report.environment}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <CalendarDays size={19} className="mt-0.5 text-slate-400" />

                        <div>
                            <p className="text-xs text-slate-500">Created Date</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                                {report.createdAt}
                            </p>
                        </div>
                    </div>

                </div>

            </section>

            {/* Bug description */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <FileText size={20} />
                    </div>

                    <h2 className="font-bold text-slate-900">
                        Bug Description
                    </h2>

                </div>

                <p className="mt-5 text-sm leading-7 text-slate-600">
                    {report.description}
                </p>

            </section>

            {/* Current status */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <div className="flex items-center gap-3">
                    <Clock3 size={21} className="text-amber-600" />

                    <h2 className="font-bold text-slate-900">
                        Current Report Status
                    </h2>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl bg-blue-50 p-4">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />

                    <div>
                        <p className="text-sm font-semibold text-blue-900">
                            {report.status}
                        </p>

                        <p className="mt-1 text-xs text-blue-700">
                            This report has been submitted and is available for analysis.
                        </p>
                    </div>
                </div>

            </section>

            {/* AI analysis action */}
            <section className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-6">

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div>
                        <div className="flex items-center gap-2">
                            <Sparkles size={20} className="text-blue-600" />

                            <h2 className="font-bold text-slate-900">
                                Intelligent Bug Analysis
                            </h2>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            View priority prediction, team recommendation,
                            duplicate detection and historical debugging insights.
                        </p>
                    </div>

                    <Link
                        to={`/analysis/${bugReportId}`}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        View AI Analysis
                        <Sparkles size={17} />
                    </Link>

                </div>

            </section>

        </div>
    );
}
