
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    BookOpen,
    MessageCircle,
    Bug,
    ShieldCheck,
    Search,
    ChevronDown,
    FileText,
    BrainCircuit,
    Copy,
    Clock,
    Settings,
    CircleHelp,
    AlertTriangle,
    Send,
    History,
    LayoutDashboard,
    ExternalLink,
} from "lucide-react";

const helpSections = [
    {
        id: "getting-started",
        title: "Getting Started",
        description: "Learn how to navigate and use BugWise.",
        icon: BookOpen,
        color: "text-blue-400",
        content: [
            {
                question: "What is BugWise?",
                answer:
                    "BugWise is an intelligent bug triage platform that helps analyze software bug reports. It uses machine learning, historical issue retrieval and AI-assisted recommendations to support the bug triage process.",
            },
            {
                question: "How do I start using BugWise?",
                answer:
                    "Start from the Dashboard to view report statistics. Use Submit Bug to create a report, Bug History to browse saved reports, and AI Insights to explore available analysis information.",
            },
            {
                question: "Where can I find my submitted reports?",
                answer:
                    "Open Bug History from the sidebar. It displays reports retrieved from the BugWise backend and MongoDB database.",
            },
        ],
    },
    {
        id: "bug-reporting",
        title: "Bug Reporting",
        description: "Understand how to submit detailed bug reports.",
        icon: Bug,
        color: "text-emerald-400",
        content: [
            {
                question: "How do I submit a bug?",
                answer:
                    "Open Submit Bug, enter a short summary and a detailed description, provide project and environment information if available, and submit the form.",
            },
            {
                question: "What should I include in a bug description?",
                answer:
                    "Describe the issue clearly, explain the steps that lead to it, mention the expected and actual behavior, and include relevant error messages or environment information.",
            },
            {
                question: "What happens after submitting a report?",
                answer:
                    "BugWise stores the report in MongoDB and initiates the configured analysis workflow. When analysis is available, you can inspect its results on the Analysis Results page.",
            },
        ],
    },
    {
        id: "ai-analysis",
        title: "AI Analysis",
        description: "Understand BugWise predictions and recommendations.",
        icon: BrainCircuit,
        color: "text-violet-400",
        content: [
            {
                question: "What is priority prediction?",
                answer:
                    "The priority prediction model analyzes bug report information and estimates a priority category such as Urgent, High, Normal or Low. Its prediction is a recommendation, not a guaranteed assessment.",
            },
            {
                question: "What is team recommendation?",
                answer:
                    "BugWise recommends a relevant developer team based on the available bug information and its routing logic. Some reports may be sent to Manual Triage when the evidence is insufficient.",
            },
            {
                question: "What is duplicate detection?",
                answer:
                    "Duplicate detection searches historical bug reports for similar issues. Similarity candidates are suggestions and should be checked by a human before being treated as confirmed duplicates.",
            },
            {
                question: "What are RAG insights?",
                answer:
                    "Retrieval-Augmented Generation retrieves relevant historical bug information and uses it as context for generating an explanation or debugging insight.",
            },
            {
                question: "Can I completely rely on AI predictions?",
                answer:
                    "No. AI outputs are decision-support suggestions. Human reviewers should validate important predictions and team recommendations before taking action.",
            },
        ],
    },
    {
        id: "troubleshooting",
        title: "Troubleshooting",
        description: "Find solutions to common application problems.",
        icon: AlertTriangle,
        color: "text-amber-400",
        content: [
            {
                question: "The dashboard is not loading data. What should I do?",
                answer:
                    "Check that the FastAPI backend is running, MongoDB Atlas is connected, and the frontend API base URL points to the correct backend address. Then refresh the dashboard.",
            },
            {
                question: "Why am I seeing an API error?",
                answer:
                    "The backend may be unavailable, an endpoint may have returned an error, or the request data may not meet the API validation requirements. Check the backend terminal and browser developer console for details.",
            },
            {
                question: "Why are some AI results unavailable?",
                answer:
                    "A report may not have a saved analysis record, or an individual analysis component may not have returned a result. Check the Analysis Results page for the available outputs.",
            },
            {
                question: "What should I do if a page is not found?",
                answer:
                    "Check the URL and use the BugWise sidebar to navigate to an available page. If the problem continues, check that the page route is registered in the frontend router.",
            },
        ],
    },
];

const quickLinks = [
    {
        title: "Dashboard",
        description: "View your workspace overview.",
        path: "/",
        icon: LayoutDashboard,
    },
    {
        title: "Submit Bug",
        description: "Create a new bug report.",
        path: "/submit-bug",
        icon: Send,
    },
    {
        title: "Bug History",
        description: "Browse previously submitted reports.",
        path: "/bugs",
        icon: History,
    },
    {
        title: "AI Insights",
        description: "Explore available AI analysis information.",
        path: "/ai-insights",
        icon: BrainCircuit,
    },
    {
        title: "Settings",
        description: "Manage workspace preferences.",
        path: "/settings",
        icon: Settings,
    },
];

export default function HelpSupport() {
    const [search, setSearch] = useState("");
    const [activeSection, setActiveSection] = useState("getting-started");
    const [expandedQuestions, setExpandedQuestions] = useState({});

    const filteredSections = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return helpSections;

        return helpSections
            .map((section) => ({
                ...section,
                content: section.content.filter(
                    (item) =>
                        item.question.toLowerCase().includes(query) ||
                        item.answer.toLowerCase().includes(query)
                ),
            }))
            .filter(
                (section) =>
                    section.title.toLowerCase().includes(query) ||
                    section.description.toLowerCase().includes(query) ||
                    section.content.length > 0
            );
    }, [search]);

    const toggleQuestion = (id) => {
        setExpandedQuestions((previous) => ({
            ...previous,
            [id]: !previous[id],
        }));
    };

    const selectSection = (id) => {
        setActiveSection(activeSection === id ? null : id);
    };

    return (
        <div className="space-y-7">
            {/* Page heading */}
            <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                    Workspace
                </p>

                <h1 className="mt-2 text-3xl font-bold text-white">
                    Help &amp; Support
                </h1>

                <p className="mt-2 text-slate-400">
                    Find answers, learn how to use BugWise and troubleshoot common issues.
                </p>
            </div>

            {/* Search */}
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
                <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <CircleHelp size={23} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-white">
                            How can we help?
                        </h2>
                        <p className="text-sm text-slate-400">
                            Search the BugWise help guide.
                        </p>
                    </div>
                </div>

                <div className="relative">
                    <Search
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search for bug reporting, AI analysis, errors..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                </div>

                {search && (
                    <p className="mt-3 text-xs text-slate-400">
                        {filteredSections.reduce(
                            (total, section) => total + section.content.length,
                            0
                        )}{" "}
                        matching help topics
                    </p>
                )}
            </section>

            {/* Help categories */}
            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold text-white">
                        Help Categories
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Select a category to explore its instructions and answers.
                    </p>
                </div>

                {filteredSections.length === 0 ? (
                    <div className="rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center">
                        <Search className="mx-auto mb-3 text-slate-500" size={28} />
                        <h3 className="font-semibold text-white">
                            No matching help topics
                        </h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Try another search term.
                        </p>
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
                        >
                            Clear search
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {filteredSections.map((section) => {
                            const Icon = section.icon;
                            const isActive = search
                                ? true
                                : activeSection === section.id;

                            return (
                                <div
                                    key={section.id}
                                    className={`overflow-hidden rounded-2xl border bg-slate-900 transition ${isActive
                                            ? "border-blue-500/50"
                                            : "border-slate-700"
                                        }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => selectSection(section.id)}
                                        aria-expanded={isActive}
                                        className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-slate-800/70"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="rounded-xl bg-slate-800 p-3">
                                                <Icon size={22} className={section.color} />
                                            </div>

                                            <div>
                                                <h3 className="font-semibold text-white">
                                                    {section.title}
                                                </h3>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    {section.description}
                                                </p>
                                            </div>
                                        </div>

                                        <ChevronDown
                                            size={19}
                                            className={`shrink-0 text-slate-400 transition ${isActive ? "rotate-180" : ""
                                                }`}
                                        />
                                    </button>

                                    {isActive && (
                                        <div className="space-y-3 border-t border-slate-700 p-4">
                                            {section.content.length === 0 ? (
                                                <p className="text-sm text-slate-500">
                                                    No matching questions in this category.
                                                </p>
                                            ) : (
                                                section.content.map((item, index) => {
                                                    const questionId = `${section.id}-${index}`;
                                                    const isExpanded =
                                                        !!expandedQuestions[questionId] || !!search;

                                                    return (
                                                        <div
                                                            key={questionId}
                                                            className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800/60"
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleQuestion(questionId)}
                                                                aria-expanded={isExpanded}
                                                                className="flex w-full items-center justify-between gap-3 p-4 text-left"
                                                            >
                                                                <span className="text-sm font-medium text-slate-200">
                                                                    {item.question}
                                                                </span>

                                                                <ChevronDown
                                                                    size={17}
                                                                    className={`shrink-0 text-slate-400 transition ${isExpanded ? "rotate-180" : ""
                                                                        }`}
                                                                />
                                                            </button>

                                                            {isExpanded && (
                                                                <p className="border-t border-slate-700 px-4 py-3 text-sm leading-6 text-slate-400">
                                                                    {item.answer}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Quick navigation */}
            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold text-white">
                        Quick Navigation
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Jump directly to the part of BugWise you need.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {quickLinks.map((item) => {
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4 transition hover:border-blue-500/50 hover:bg-slate-800"
                            >
                                <div className="rounded-lg bg-blue-500/10 p-2.5 text-blue-400">
                                    <Icon size={19} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-white">
                                        {item.title}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        {item.description}
                                    </p>
                                </div>

                                <ExternalLink
                                    size={15}
                                    className="shrink-0 text-slate-500"
                                />
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Support information */}
            <section className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
                <div className="flex items-start gap-3">
                    <MessageCircle
                        size={23}
                        className="mt-0.5 shrink-0 text-blue-400"
                    />

                    <div>
                        <h2 className="font-semibold text-white">
                            Still need help?
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-slate-300">
                            If you encounter an issue that is not covered here,
                            check the backend terminal and browser console for
                            error details. You can also use the Bug Reporting
                            page to document an application issue.
                        </p>

                        <Link
                            to="/submit-bug"
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            <FileText size={17} />
                            Report an Issue
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
