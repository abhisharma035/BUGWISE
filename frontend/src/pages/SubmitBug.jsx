
import { useState } from "react";
import { Link } from "react-router-dom";

import {
    FilePlus2,
    ArrowLeft,
    Send,
    RotateCcw,
    Info,
    CheckCircle2,
    FileText,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

const initialForm = {
    summary: "",
    description: "",
    project_name: "",
    component: "",
    environment: "",
};

export default function SubmitBug() {
    const [formData, setFormData] = useState(initialForm);
    const [notice, setNotice] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setNotice("");
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        // Frontend validation only.
        // Actual FastAPI submission will be connected in Phase 8.
        setNotice(
            "Your form is valid. Backend submission will be connected in Phase 8."
        );
    };

    const handleReset = () => {
        setFormData(initialForm);
        setNotice("");
    };

    return (
        <div className="space-y-7">

            {/* Page heading */}
            <PageHeader
                title="Submit Bug Report"
                description="Provide details about the software issue. BugWise will use this information for intelligent bug analysis."
                eyebrow="BUGWISE WORKSPACE"
                action={
                    <Link
                        to="/bugs"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                        <ArrowLeft size={17} />
                        Back to Bug History
                    </Link>
                }
            />

            {/* Information banner */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <Info className="mt-0.5 shrink-0 text-blue-600" size={20} />

                <div>
                    <p className="text-sm font-semibold text-blue-900">
                        Before submitting
                    </p>

                    <p className="mt-1 text-sm leading-6 text-blue-700">
                        Provide a clear summary and detailed description of the
                        problem. Accurate information helps BugWise generate
                        more useful analysis results.
                    </p>
                </div>

            </div>

            {/* Main form */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* Form header */}
                <div className="flex items-center gap-3 border-b border-slate-100 p-6">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <FilePlus2 size={22} />
                    </div>

                    <div>
                        <h2 className="font-bold text-slate-900">
                            Bug Information
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Fields marked with * are required.
                        </p>
                    </div>

                </div>

                <form onSubmit={handleSubmit} className="space-y-7 p-6">

                    {/* Summary */}
                    <div>
                        <label
                            htmlFor="summary"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Bug Summary <span className="text-rose-500">*</span>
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
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            {formData.summary.length}/500 characters
                        </p>
                    </div>

                    {/* Description */}
                    <div>
                        <label
                            htmlFor="description"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Bug Description <span className="text-rose-500">*</span>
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
                            className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            {formData.description.length}/20000 characters
                        </p>
                    </div>

                    {/* Project and component */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

                        <div>
                            <label
                                htmlFor="project_name"
                                className="mb-2 block text-sm font-semibold text-slate-700"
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
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="component"
                                className="mb-2 block text-sm font-semibold text-slate-700"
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
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                            />
                        </div>

                    </div>

                    {/* Environment */}
                    <div>
                        <label
                            htmlFor="environment"
                            className="mb-2 block text-sm font-semibold text-slate-700"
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
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            Specify the operating system, browser, software version
                            or other relevant environment details.
                        </p>
                    </div>

                    {/* Success/validation notice */}
                    {notice && (
                        <div
                            role="status"
                            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
                        >
                            <CheckCircle2
                                size={20}
                                className="mt-0.5 shrink-0 text-emerald-600"
                            />

                            <p className="text-sm leading-6 text-emerald-800">
                                {notice}
                            </p>
                        </div>
                    )}

                    {/* Form actions */}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-6 sm:flex-row">

                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            <RotateCcw size={17} />
                            Clear Form
                        </button>

                        <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                        >
                            <Send size={17} />
                            Submit Bug Report
                        </button>

                    </div>

                </form>
            </div>

            {/* Submission guidance */}
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5">

                <FileText size={21} className="mt-0.5 shrink-0 text-slate-500" />

                <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                        What happens next?
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                        Once backend integration is completed, your report will
                        be stored in MongoDB and can be analyzed by BugWise's
                        priority prediction, team recommendation, duplicate
                        detection, resolution estimation and RAG services.
                    </p>
                </div>

            </div>

        </div>
    );
}
