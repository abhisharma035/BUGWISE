
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    FilePlus2,
    ArrowLeft,
    Send,
    RotateCcw,
    Info,
    CheckCircle2,
    FileText,
    AlertCircle,
    LoaderCircle,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

const initialForm = {
    summary: "",
    description: "",
    project_name: "",
    component: "",
    environment: "",
};

export default function SubmitBug() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(initialForm);
    const [notice, setNotice] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setNotice(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        const trimmedSummary = formData.summary.trim();
        const trimmedDescription = formData.description.trim();

        if (trimmedSummary.length < 5) {
            setNotice({
                type: "error",
                message: "Bug summary must be at least 5 characters (excluding spaces).",
            });
            return;
        }

        if (trimmedDescription.length < 10) {
            setNotice({
                type: "error",
                message: "Bug description must be at least 10 characters (excluding spaces).",
            });
            return;
        }

        setIsSubmitting(true);
        setNotice(null);

        let savedReportId = null;

        try {
            const payload = {
                summary: trimmedSummary,
                description: trimmedDescription,
                project_name: formData.project_name.trim() || null,
                component: formData.component.trim() || null,
                environment: formData.environment.trim() || null,
            };

            // STEP 1: Save the bug report in MongoDB.
            const report = await api.post(
                "/api/v1/bugs/",
                payload
            );

            savedReportId = report.id;

            setNotice({
                type: "success",
                message: "Bug report saved successfully. Starting AI analysis...",
                id: report.id,
            });

            // STEP 2: Run fast ML triage immediately and queue RAG in the background.
            const analysis = await api.post(
                `/api/v1/bugs/${report.id}/analyze?top_k=5&async_rag=true`
            );

            setFormData(initialForm);

            // STEP 3: Navigate to the analysis results page.
            navigate(`/analysis/${report.id}`, {
                state: {
                    analysis,
                },
            });

        } catch (error) {
            setNotice({
                type: "error",
                message: savedReportId
                    ? `Bug report was saved, but AI analysis failed: ${error.message}. You can retry the analysis later.`
                    : error.message || "Unable to submit the bug report. Please try again.",
                id: savedReportId,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        if (isSubmitting) return;

        setFormData(initialForm);
        setNotice(null);
    };

    return (
        <div className="space-y-7 animate-fade-up">

            <PageHeader
                title="Submit Bug Report"
                description="Provide details about the software issue. BugWise will use this information for intelligent bug analysis."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <Link
                        to="/bugs"
                        className="bw-button-secondary"
                    >
                        <ArrowLeft size={17} />
                        Back to Bug History
                    </Link>
                }
            />

            {/* Information banner */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">

                <Info
                    className="mt-0.5 shrink-0 text-blue-400"
                    size={20}
                />

                <div>
                    <p className="text-sm font-semibold text-blue-300">
                        Before submitting
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-300">
                        Provide a clear summary and detailed description.
                        Accurate information helps BugWise generate useful
                        analysis results.
                    </p>
                </div>

            </div>

            {/* Main form */}
            <div className="bw-card overflow-hidden">

                <div className="flex items-center gap-3 border-b border-slate-700/70 p-6">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                        <FilePlus2 size={22} />
                    </div>

                    <div>
                        <h2 className="font-bold text-slate-100">
                            Bug Information
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Fields marked with * are required.
                        </p>
                    </div>

                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-7 p-6"
                >

                    {/* Bug Summary */}
                    <div>
                        <label
                            htmlFor="summary"
                            className="mb-2 block text-sm font-semibold text-slate-200"
                        >
                            Bug Summary <span className="text-rose-400">*</span>
                        </label>

                        <input
                            id="summary"
                            name="summary"
                            type="text"
                            required
                            minLength={5}
                            maxLength={500}
                            value={formData.summary}
                            onChange={handleChange}
                            placeholder="Example: Application crashes during login"
                            className="bw-input"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                            {formData.summary.length}/500 characters
                        </p>
                    </div>

                    {/* Bug Description */}
                    <div>
                        <label
                            htmlFor="description"
                            className="mb-2 block text-sm font-semibold text-slate-200"
                        >
                            Bug Description <span className="text-rose-400">*</span>
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            required
                            minLength={10}
                            maxLength={20000}
                            rows={6}
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Describe the issue, steps to reproduce it, expected behavior and actual behavior..."
                            className="bw-input resize-y"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                            {formData.description.length}/20000 characters
                        </p>
                    </div>

                    {/* Project and component */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

                        <div>
                            <label
                                htmlFor="project_name"
                                className="mb-2 block text-sm font-semibold text-slate-200"
                            >
                                Project Name
                            </label>

                            <input
                                id="project_name"
                                name="project_name"
                                type="text"
                                maxLength={100}
                                value={formData.project_name}
                                onChange={handleChange}
                                placeholder="Example: BugWise"
                                className="bw-input"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="component"
                                className="mb-2 block text-sm font-semibold text-slate-200"
                            >
                                Affected Component
                            </label>

                            <input
                                id="component"
                                name="component"
                                type="text"
                                maxLength={100}
                                value={formData.component}
                                onChange={handleChange}
                                placeholder="Example: Authentication"
                                className="bw-input"
                            />
                        </div>

                    </div>

                    {/* Environment */}
                    <div>
                        <label
                            htmlFor="environment"
                            className="mb-2 block text-sm font-semibold text-slate-200"
                        >
                            Environment
                        </label>

                        <input
                            id="environment"
                            name="environment"
                            type="text"
                            maxLength={500}
                            value={formData.environment}
                            onChange={handleChange}
                            placeholder="Example: Windows 11, Chrome browser, React 19"
                            className="bw-input"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                            Specify the operating system, browser, software version
                            or other relevant environment details.
                        </p>
                    </div>

                    {/* Success and error messages */}
                    {notice && (
                        <div
                            role={notice.type === "error" ? "alert" : "status"}
                            className={`flex items-start gap-3 rounded-xl border p-4 ${notice.type === "success"
                                    ? "border-emerald-500/30 bg-emerald-500/10"
                                    : "border-rose-500/30 bg-rose-500/10"
                                }`}
                        >

                            {notice.type === "success" ? (
                                <CheckCircle2
                                    size={20}
                                    className="mt-0.5 shrink-0 text-emerald-400"
                                />
                            ) : (
                                <AlertCircle
                                    size={20}
                                    className="mt-0.5 shrink-0 text-rose-400"
                                />
                            )}

                            <div className="text-sm leading-6">

                                <p className={
                                    notice.type === "success"
                                        ? "text-emerald-300"
                                        : "text-rose-300"
                                }>
                                    {notice.message}
                                </p>

                                {notice.id && (
                                    <p className="mt-2 break-all text-xs text-slate-300">
                                        Report ID: {notice.id}
                                    </p>
                                )}

                                {notice.id && (
                                    <Link
                                        to={`/bugs/${notice.id}`}
                                        className="mt-2 inline-block font-semibold text-blue-400 hover:text-blue-300"
                                    >
                                        View submitted report →
                                    </Link>
                                )}

                            </div>
                        </div>
                    )}

                    {/* Form actions */}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-700/70 pt-6 sm:flex-row">

                        <button
                            type="button"
                            onClick={handleReset}
                            disabled={isSubmitting}
                            className="bw-button-secondary"
                        >
                            <RotateCcw size={17} />
                            Clear Form
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bw-button-primary"
                        >

                            {isSubmitting ? (
                                <>
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                    Saving and analyzing...
                                </>
                            ) : (
                                <>
                                    <Send size={17} />
                                    Submit Bug Report
                                </>
                            )}

                        </button>

                    </div>

                </form>
            </div>

            {/* Workflow information */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-800/40 p-5">

                <FileText
                    size={21}
                    className="mt-0.5 shrink-0 text-slate-400"
                />

                <div>
                    <h3 className="text-sm font-semibold text-slate-200">
                        What happens next?
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                        BugWise first saves your report in MongoDB and then
                        automatically runs priority prediction, team
                        recommendation, duplicate detection, resolution-time
                        estimation and RAG analysis.
                    </p>
                </div>

            </div>

        </div>
    );
}
