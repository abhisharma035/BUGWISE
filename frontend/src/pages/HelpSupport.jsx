
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    BookOpen,
    MessageCircle,
    Bug,
    FileText,
    Search,
    ChevronDown,
    BrainCircuit,
    Settings,
    CircleHelp,
    AlertTriangle,
    Send,
    History,
    LayoutDashboard,
    ExternalLink,
    X,
    CheckCircle2,
    ShieldCheck,
    Lightbulb,
    ArrowRight,
    Database,
    Workflow,
} from "lucide-react";

/* --------------------------------------------------
   HELP CONTENT
-------------------------------------------------- */

const helpSections = [
    {
        id: "getting-started",
        title: "Getting Started",
        description: "Learn the basics and understand the BugWise workflow.",
        icon: BookOpen,
        color: "text-blue-400",
        keywords: "start beginner first steps workflow platform",
        content: [
            {
                question: "What is BugWise?",
                answer:
                    "BugWise is an intelligent software bug triage platform. It uses machine learning, historical issue retrieval and AI-assisted recommendations to help analyze software bug reports and support the triage process.",
                keywords: "platform purpose overview introduction",
            },
            {
                question: "How do I start using BugWise?",
                answer:
                    "Start by opening Submit Bug and entering the issue details. After submission, BugWise saves the report and starts its configured AI analysis workflow. You can then inspect the analysis results, browse reports in Bug History and review pending cases in Human Review.",
                keywords: "start first use begin workflow how to use",
            },
            {
                question: "What is the main workflow?",
                answer:
                    "The typical workflow is: Submit a bug report → AI analysis → Review the analysis results → Track the report in Bug History → Perform human review when required.",
                keywords: "steps process workflow stages",
            },
            {
                question: "Where can I find my submitted reports?",
                answer:
                    "Open Bug History from the sidebar. It displays reports retrieved from the BugWise backend and database. Select an individual report to inspect its details.",
                keywords: "history saved previous reports find",
            },
        ],
    },

    {
        id: "bug-reporting",
        title: "Bug Reporting",
        description: "Learn how to create clear and useful bug reports.",
        icon: Bug,
        color: "text-emerald-400",
        keywords: "submit create report issue defect",
        content: [
            {
                question: "How do I submit a bug?",
                answer:
                    "Open Submit Bug. Enter a short issue summary and a detailed description. You can also provide the project name, component and environment. Then click Submit Bug Report.",
                keywords: "submit create new bug report",
            },
            {
                question: "Which fields are required?",
                answer:
                    "The bug summary and description are required. Project name, component and environment provide additional context and can be supplied when available.",
                keywords: "required mandatory fields summary description",
            },
            {
                question: "What should I include in the description?",
                answer:
                    "Explain what happened, the steps that lead to the issue, what you expected to happen and what actually happened. Include relevant error messages and environment details when available.",
                keywords: "write detailed description expected actual steps error",
            },
            {
                question: "What happens after submitting a report?",
                answer:
                    "BugWise saves the report and starts the configured AI analysis workflow. When the analysis completes, the application takes you to the Analysis Results page.",
                keywords: "after submission saved database analysis",
            },
            {
                question: "Can I submit reports for different projects?",
                answer:
                    "Yes. Enter the relevant project name, component and environment when creating each report. This helps provide context for the submitted issue.",
                keywords: "projects component environment",
            },
        ],
    },

    {
        id: "ai-analysis",
        title: "AI Analysis",
        description: "Understand predictions, duplicate detection and AI insights.",
        icon: BrainCircuit,
        color: "text-violet-400",
        keywords: "AI machine learning prediction priority confidence rag",
        content: [
            {
                question: "What is priority prediction?",
                answer:
                    "The priority prediction model estimates a priority category such as Urgent, High, Normal or Low using the available bug report information. Its prediction is a recommendation, not a guaranteed assessment.",
                keywords: "priority severity urgent high normal low",
            },
            {
                question: "What is a confidence score?",
                answer:
                    "A confidence score indicates how strongly the model supports its prediction. It should be interpreted as model output, not as a guarantee that the prediction is correct.",
                keywords: "confidence score probability model accuracy",
            },
            {
                question: "What is team recommendation?",
                answer:
                    "BugWise recommends a relevant developer team based on available bug information and routing logic. When the evidence is insufficient, a report may be sent to Manual Triage.",
                keywords: "team routing developer assignment manual triage",
            },
            {
                question: "What is duplicate detection?",
                answer:
                    "Duplicate detection compares a submitted bug with historical reports and identifies similar issues. These are candidate matches, not automatically confirmed duplicates. A human should validate them.",
                keywords: "duplicate similar reports matching issues",
            },
            {
                question: "What are RAG insights?",
                answer:
                    "Retrieval-Augmented Generation (RAG) retrieves relevant historical bug information and uses it as context for generating explanations or debugging insights.",
                keywords: "rag retrieval augmented generation historical context",
            },
            {
                question: "Can I completely rely on AI predictions?",
                answer:
                    "No. AI outputs are decision-support suggestions. Human reviewers should validate important priority predictions, duplicate candidates and team recommendations before taking action.",
                keywords: "accuracy reliability limitations human validation",
            },
        ],
    },

    {
        id: "human-review",
        title: "Human Review",
        description: "Understand manual triage and feedback.",
        icon: ShieldCheck,
        color: "text-amber-400",
        keywords: "review feedback human manual triage validation",
        content: [
            {
                question: "What is Human Review?",
                answer:
                    "Human Review allows reviewers to inspect bug reports and evaluate AI-generated recommendations instead of relying entirely on automated predictions.",
                keywords: "human manual reviewer",
            },
            {
                question: "Why does a report require manual triage?",
                answer:
                    "Some reports may have insufficient information or uncertain routing recommendations. Manual Triage allows a human reviewer to examine these cases.",
                keywords: "manual triage insufficient uncertain routing",
            },
            {
                question: "How do I review a recommendation?",
                answer:
                    "Open Human Review from the sidebar, select an available case, examine the bug information and AI recommendation, then provide the appropriate review feedback.",
                keywords: "review inspect recommendation case",
            },
            {
                question: "Why is reviewer feedback important?",
                answer:
                    "Feedback provides a human assessment of the AI recommendation. BugWise can store this feedback for review and future analysis.",
                keywords: "feedback saved reviewer evaluation",
            },
        ],
    },

    {
        id: "bug-history",
        title: "Bug History & Details",
        description: "Find submitted reports and inspect individual issues.",
        icon: History,
        color: "text-cyan-400",
        keywords: "history saved browse report details search filters",
        content: [
            {
                question: "What is Bug History?",
                answer:
                    "Bug History displays previously submitted bug reports. It helps you browse existing issues and locate the report you need.",
                keywords: "history previous submitted saved reports",
            },
            {
                question: "How do I find a particular report?",
                answer:
                    "Open Bug History and use its available search and filtering options to narrow down the reports. You can then open the relevant report.",
                keywords: "search find filter locate reports",
            },
            {
                question: "What is the Bug Details page?",
                answer:
                    "The Bug Details page shows information about an individual report, helping you inspect its submitted details and available analysis information.",
                keywords: "details individual report information",
            },
            {
                question: "Can I inspect older reports?",
                answer:
                    "Yes. Open Bug History to browse reports already saved in the BugWise database.",
                keywords: "old previous stored historical reports",
            },
        ],
    },

    {
        id: "ai-insights",
        title: "AI Insights",
        description: "Explore analysis information and historical insights.",
        icon: Workflow,
        color: "text-fuchsia-400",
        keywords: "insights analytics historical AI trends",
        content: [
            {
                question: "What is the AI Insights section?",
                answer:
                    "AI Insights provides a dedicated workspace to explore available bug analysis information, team recommendations and historical insights.",
                keywords: "insights overview AI information",
            },
            {
                question: "How are historical insights useful?",
                answer:
                    "Historical issue information can provide useful context for understanding recurring problems, similar reports and potential areas that require attention.",
                keywords: "historical recurring patterns issues",
            },
            {
                question: "Are AI Insights the same as individual analysis results?",
                answer:
                    "No. Analysis Results focuses on an individual submitted bug, while AI Insights provides a broader view of the available analysis information.",
                keywords: "difference analysis results individual",
            },
        ],
    },

    {
        id: "settings",
        title: "Settings & Preferences",
        description: "Manage your BugWise workspace preferences.",
        icon: Settings,
        color: "text-sky-400",
        keywords: "settings profile notifications appearance preferences",
        content: [
            {
                question: "What can I change in Settings?",
                answer:
                    "The Settings page includes profile information, notification preferences, appearance information and general application preferences.",
                keywords: "profile notifications preferences application",
            },
            {
                question: "Can I switch to Light Mode?",
                answer:
                    "BugWise currently uses Dark Mode as its only available appearance.",
                keywords: "dark light appearance theme",
            },
            {
                question: "Are my settings saved?",
                answer:
                    "The current profile, notification and application preferences are saved to the BugWise backend (MongoDB) as workspace-wide settings, with a copy cached in your browser for faster loading.",
                keywords: "save persist local storage browser preferences",
            },
        ],
    },

    {
        id: "troubleshooting",
        title: "Troubleshooting",
        description: "Understand common errors and how to investigate them.",
        icon: AlertTriangle,
        color: "text-orange-400",
        keywords: "error problem failed connection troubleshooting",
        content: [
            {
                question: "The dashboard is not loading data. What should I do?",
                answer:
                    "Check whether the FastAPI backend is running, MongoDB Atlas is reachable and the frontend API base URL points to the correct backend address. Inspect the browser console and backend terminal for errors, then refresh the dashboard.",
                keywords: "dashboard loading database connection backend",
            },
            {
                question: "Why am I seeing an API error?",
                answer:
                    "The backend may be unavailable, an endpoint may have returned an error, or the submitted data may not meet API validation requirements. Check the browser developer console and backend terminal for the relevant error message.",
                keywords: "API request endpoint failed server error",
            },
            {
                question: "Why are some AI results unavailable?",
                answer:
                    "A report may not have a saved analysis record, or an individual analysis component may not have returned a result. Inspect the Analysis Results page and backend logs for additional information.",
                keywords: "AI analysis missing results prediction",
            },
            {
                question: "Why is the report not appearing in Bug History?",
                answer:
                    "Check whether the report submission completed successfully. If it did, verify that the frontend can communicate with the backend and that the report is available in the database.",
                keywords: "missing report saved submission database",
            },
            {
                question: "Why is a report assigned to Manual Triage?",
                answer:
                    "The available information or routing evidence may not be sufficient for a confident team recommendation. A human reviewer can inspect the report.",
                keywords: "manual triage team recommendation routing",
            },
            {
                question: "What should I do if a page is not found?",
                answer:
                    "Check the URL and navigate using the BugWise sidebar. If the problem continues, verify that the page route is registered in the frontend router.",
                keywords: "404 page route navigation URL",
            },
        ],
    },
];

/* --------------------------------------------------
   QUICK NAVIGATION
-------------------------------------------------- */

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
        title: "Human Review",
        description: "Inspect pending review cases.",
        path: "/review",
        icon: ShieldCheck,
    },
    {
        title: "AI Insights",
        description: "Explore historical AI insights.",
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

/* --------------------------------------------------
   SEARCH HELPERS
-------------------------------------------------- */

const stopWords = new Set([
    "how",
    "what",
    "where",
    "when",
    "why",
    "who",
    "do",
    "does",
    "did",
    "is",
    "are",
    "the",
    "a",
    "an",
    "i",
    "me",
    "my",
    "we",
    "our",
    "can",
    "could",
    "would",
    "should",
    "to",
    "for",
    "of",
    "in",
    "on",
    "at",
    "and",
    "or",
    "with",
    "please",
    "tell",
    "show",
    "things",
    "thing",
    "help",
]);

const searchSynonyms = {
    start: ["start", "started", "starting", "begin", "workflow", "first steps"],
    begin: ["begin", "start", "getting started", "first steps"],
    submit: ["submit", "submission", "reporting", "create", "bug report"],
    report: ["report", "submit", "submission", "bug report"],
    error: ["error", "failed", "failure", "problem", "troubleshooting"],
    issue: ["issue", "bug", "defect", "problem"],
    bug: ["bug", "issue", "defect"],
    duplicate: ["duplicate", "similar", "matching", "same issue"],
    confidence: ["confidence", "score", "model prediction"],
    priority: ["priority", "severity", "urgent", "high", "normal", "low"],
    review: ["review", "reviewer", "feedback", "manual triage"],
    history: ["history", "previous", "saved", "submitted"],
    team: ["team", "routing", "assignment", "manual triage"],
    database: ["database", "mongodb", "atlas", "storage"],
    connection: ["connection", "backend", "server", "database"],
    settings: ["settings", "preferences", "profile", "notifications"],
    ai: ["ai", "analysis", "prediction", "insights"],
    rag: ["rag", "retrieval", "historical context"],
};

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function getSearchTokens(value) {
    return normalizeText(value)
        .split(" ")
        .filter((word) => word && !stopWords.has(word) && word.length > 1);
}

function matchesSearch(searchableText, query) {
    const tokens = getSearchTokens(query);

    if (!tokens.length) return true;

    const normalizedContent = normalizeText(searchableText);

    return tokens.every((token) => {
        const alternatives = searchSynonyms[token] || [token];

        return alternatives.some((alternative) =>
            normalizedContent.includes(normalizeText(alternative))
        );
    });
}

/* --------------------------------------------------
   MAIN COMPONENT
-------------------------------------------------- */

export default function HelpSupport() {
    const [search, setSearch] = useState("");
    const [activeSection, setActiveSection] = useState("getting-started");
    const [expandedQuestions, setExpandedQuestions] = useState({});

    const filteredSections = useMemo(() => {
        if (!search.trim()) return helpSections;

        return helpSections
            .map((section) => {
                const filteredContent = section.content.filter((item) => {
                    const searchableText = [
                        section.title,
                        section.description,
                        section.keywords,
                        item.question,
                        item.answer,
                        item.keywords,
                    ].join(" ");

                    return matchesSearch(searchableText, search);
                });

                return {
                    ...section,
                    content: filteredContent,
                };
            })
            .filter((section) => section.content.length > 0);
    }, [search]);

    const resultCount = filteredSections.reduce(
        (total, section) => total + section.content.length,
        0
    );

    const toggleQuestion = (id) => {
        setExpandedQuestions((previous) => ({
            ...previous,
            [id]: !previous[id],
        }));
    };

    const selectSection = (id) => {
        setActiveSection((current) =>
            current === id ? null : id
        );
    };

    const clearSearch = () => {
        setSearch("");
        setActiveSection("getting-started");
    };

    return (
        <div className="space-y-8 pb-6">

            {/* --------------------------------------------------
          PAGE HEADER
      -------------------------------------------------- */}

            <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                    WORKSPACE
                </p>

                <h1 className="mt-2 text-3xl font-bold text-white">
                    Help &amp; Support
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                    Everything you need to understand BugWise, submit bug
                    reports, interpret AI analysis and troubleshoot common issues.
                </p>
            </div>

            {/* --------------------------------------------------
          SEARCH
      -------------------------------------------------- */}

            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <CircleHelp size={23} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-white">
                            What do you need help with?
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            Search questions, features and common problems.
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
                        placeholder="Try: How do I submit a bug? or confidence score..."
                        aria-label="Search help topics"
                        className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={clearSearch}
                            aria-label="Clear search"
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
                        >
                            <X size={19} />
                        </button>
                    )}
                </div>

                {search.trim() ? (
                    <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-400">
                            {resultCount} matching help topic{resultCount === 1 ? "" : "s"}
                        </p>

                        <button
                            type="button"
                            onClick={clearSearch}
                            className="text-xs font-semibold text-blue-400 hover:text-blue-300"
                        >
                            Clear search
                        </button>
                    </div>
                ) : (
                    <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-slate-500">
                            POPULAR SEARCHES
                        </p>

                        <div className="flex flex-wrap gap-2">
                            {[
                                "Getting started",
                                "Submit a bug",
                                "AI analysis",
                                "Duplicate detection",
                                "Human review",
                                "Connection error",
                            ].map((term) => (
                                <button
                                    key={term}
                                    type="button"
                                    onClick={() => setSearch(term)}
                                    className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 transition hover:border-blue-500/50 hover:text-blue-400"
                                >
                                    {term}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            {/* --------------------------------------------------
          START HERE - WORKFLOW
      -------------------------------------------------- */}

            {!search.trim() && (
                <section className="space-y-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <Workflow size={20} className="text-blue-400" />

                            <h2 className="text-xl font-bold text-white">
                                How BugWise Works
                            </h2>
                        </div>

                        <p className="mt-1 text-sm text-slate-400">
                            Follow these steps to use the platform effectively.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Step 1 */}
                        <Link
                            to="/submit-bug"
                            className="group rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:-translate-y-1 hover:border-blue-500/50"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-sm font-bold text-blue-400">
                                    01
                                </span>

                                <Send size={20} className="text-blue-400" />
                            </div>

                            <h3 className="font-semibold text-white">
                                Submit a Bug
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Enter the issue summary, description and project details.
                            </p>

                            <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-400">
                                Open Submit Bug
                                <ArrowRight
                                    size={15}
                                    className="transition group-hover:translate-x-1"
                                />
                            </span>
                        </Link>

                        {/* Step 2 */}
                        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
                            <div className="mb-4 flex items-center justify-between">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-sm font-bold text-violet-400">
                                    02
                                </span>

                                <BrainCircuit size={20} className="text-violet-400" />
                            </div>

                            <h3 className="font-semibold text-white">
                                AI Analysis
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                BugWise analyzes the report and generates available predictions and recommendations.
                            </p>

                            <span className="mt-4 inline-flex items-center text-sm text-slate-500">
                                Automatic after submission
                            </span>
                        </div>

                        {/* Step 3 */}
                        <Link
                            to="/bugs"
                            className="group rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:-translate-y-1 hover:border-blue-500/50"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-bold text-cyan-400">
                                    03
                                </span>

                                <History size={20} className="text-cyan-400" />
                            </div>

                            <h3 className="font-semibold text-white">
                                Track Reports
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Browse saved bug reports and inspect their details.
                            </p>

                            <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-400">
                                Open Bug History
                                <ArrowRight
                                    size={15}
                                    className="transition group-hover:translate-x-1"
                                />
                            </span>
                        </Link>

                        {/* Step 4 */}
                        <Link
                            to="/review"
                            className="group rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:-translate-y-1 hover:border-blue-500/50"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-sm font-bold text-emerald-400">
                                    04
                                </span>

                                <ShieldCheck size={20} className="text-emerald-400" />
                            </div>

                            <h3 className="font-semibold text-white">
                                Human Review
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Inspect available review cases and provide feedback.
                            </p>

                            <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-400">
                                Open Human Review
                                <ArrowRight
                                    size={15}
                                    className="transition group-hover:translate-x-1"
                                />
                            </span>
                        </Link>

                    </div>
                </section>
            )}

            {/* --------------------------------------------------
          QUICK TIPS
      -------------------------------------------------- */}

            {!search.trim() && (
                <section className="grid gap-4 lg:grid-cols-2">

                    <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
                                <Lightbulb size={21} />
                            </div>

                            <h3 className="font-semibold text-white">
                                Tips for better bug reports
                            </h3>
                        </div>

                        <div className="mt-4 space-y-3">
                            {[
                                "Write a short and meaningful summary.",
                                "Explain the issue with clear steps.",
                                "Mention expected and actual behavior.",
                                "Include project and environment details.",
                            ].map((tip) => (
                                <div key={tip} className="flex items-start gap-2">
                                    <CheckCircle2
                                        size={17}
                                        className="mt-0.5 shrink-0 text-emerald-400"
                                    />

                                    <p className="text-sm text-slate-300">{tip}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-400">
                                <BrainCircuit size={21} />
                            </div>

                            <h3 className="font-semibold text-white">
                                Understanding AI recommendations
                            </h3>
                        </div>

                        <p className="mt-4 text-sm leading-6 text-slate-300">
                            BugWise provides decision-support information, not guaranteed
                            answers. Review priority predictions, duplicate candidates
                            and team recommendations before making important decisions.
                        </p>

                        <p className="mt-3 text-xs text-slate-500">
                            Human validation remains an important part of bug triage.
                        </p>
                    </div>

                </section>
            )}

            {/* --------------------------------------------------
          HELP CATEGORIES
      -------------------------------------------------- */}

            <section className="space-y-4">
                <div>
                    <h2 className="text-xl font-bold text-white">
                        {search.trim() ? "Search Results" : "Explore Help Topics"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        {search.trim()
                            ? "Relevant questions and answers matching your search."
                            : "Select a topic to learn more about a specific BugWise feature."}
                    </p>
                </div>

                {filteredSections.length === 0 ? (
                    <div className="rounded-2xl border border-slate-700 bg-slate-900 p-10 text-center">
                        <Search
                            className="mx-auto mb-4 text-slate-500"
                            size={32}
                        />

                        <h3 className="font-semibold text-white">
                            No matching help topics
                        </h3>

                        <p className="mt-2 text-sm text-slate-400">
                            Try searching with a different keyword, such as
                            "submit", "priority", "review" or "database".
                        </p>

                        <button
                            type="button"
                            onClick={clearSearch}
                            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            Show All Help Topics
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {filteredSections.map((section) => {
                            const Icon = section.icon;

                            const isActive = search.trim()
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

                                                <p className="mt-1 text-xs leading-5 text-slate-400">
                                                    {section.description}
                                                </p>

                                                <p className="mt-2 text-xs text-slate-500">
                                                    {section.content.length} help topics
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
                                            {section.content.map((item) => {
                                                const questionId = `${section.id}-${item.question}`;

                                                const isExpanded = search.trim()
                                                    ? true
                                                    : !!expandedQuestions[questionId];

                                                return (
                                                    <div
                                                        key={questionId}
                                                        className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800/60"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleQuestion(questionId)}
                                                            aria-expanded={isExpanded}
                                                            className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-800"
                                                        >
                                                            <span className="text-sm font-medium leading-6 text-slate-200">
                                                                {item.question}
                                                            </span>

                                                            <ChevronDown
                                                                size={17}
                                                                className={`shrink-0 text-slate-400 transition ${isExpanded ? "rotate-180" : ""
                                                                    }`}
                                                            />
                                                        </button>

                                                        {isExpanded && (
                                                            <p className="border-t border-slate-700 px-4 py-3 text-sm leading-7 text-slate-400">
                                                                {item.answer}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* --------------------------------------------------
          QUICK NAVIGATION
      -------------------------------------------------- */}

            {!search.trim() && (
                <section className="space-y-4">
                    <div>
                        <h2 className="text-xl font-bold text-white">
                            Quick Navigation
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            Jump directly to any part of your BugWise workspace.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {quickLinks.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="group flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4 transition hover:border-blue-500/50 hover:bg-slate-800"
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
                                        className="shrink-0 text-slate-500 transition group-hover:text-blue-400"
                                    />
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* --------------------------------------------------
          TROUBLESHOOTING CHECKLIST
      -------------------------------------------------- */}

            {!search.trim() && (
                <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                            <Database size={22} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-white">
                                Before troubleshooting
                            </h2>

                            <p className="text-sm text-slate-400">
                                Check these components when BugWise is not behaving as expected.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-4">
                            <h3 className="text-sm font-semibold text-white">
                                Frontend
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Verify the React development server is running and the
                                browser console has no application errors.
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-4">
                            <h3 className="text-sm font-semibold text-white">
                                Backend
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Verify FastAPI is running, check the backend terminal
                                and inspect failed API requests.
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-4">
                            <h3 className="text-sm font-semibold text-white">
                                Database
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-400">
                                Check MongoDB Atlas connectivity and confirm that
                                the application can retrieve saved reports.
                            </p>
                        </div>
                    </div>
                </section>
            )}

            {/* --------------------------------------------------
          SUPPORT SECTION
      -------------------------------------------------- */}

            <section className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-slate-900 p-5 sm:p-6">
                <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <MessageCircle size={24} />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-semibold text-white">
                            Still need help?
                        </h2>

                        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                            Could not find the answer? For a reproducible software
                            defect, create a bug report with its steps, expected
                            behavior and actual behavior. Check the backend terminal
                            and browser console when investigating technical errors.
                        </p>

                        <div className="mt-5 flex flex-wrap gap-3">
                            <Link
                                to="/submit-bug"
                                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                            >
                                <FileText size={17} />
                                Submit a Bug Report
                                <ArrowRight size={16} />
                            </Link>

                            <Link
                                to="/bugs"
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500/50 hover:text-white"
                            >
                                <History size={17} />
                                View Bug History
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <div className="border-t border-slate-800 pt-5 text-center">
                <p className="text-xs text-slate-500">
                    BugWise · Intelligent Bug Triage Platform
                </p>

                <p className="mt-1 text-xs text-slate-600">
                    AI-assisted recommendations with human review.
                </p>
            </div>

        </div>
    );
}
