
import {
    BookOpen,
    MessageCircle,
    Bug,
    ShieldCheck
} from "lucide-react";

const helpItems = [
    {
        icon: BookOpen,
        title: "Getting Started",
        description: "Learn how to submit and manage bug reports."
    },
    {
        icon: Bug,
        title: "Bug Reporting",
        description: "Understand how to create detailed bug reports."
    },
    {
        icon: ShieldCheck,
        title: "AI Analysis",
        description: "Learn about priority prediction and team recommendations."
    },
    {
        icon: MessageCircle,
        title: "Support",
        description: "Find information about getting help with BugWise."
    }
];

export default function HelpSupport() {
    return (
        <div className="space-y-6">
            <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
                    Workspace
                </p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">
                    Help & Support
                </h1>
                <p className="mt-2 text-slate-500">
                    Find guidance for using the BugWise platform.
                </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
                {helpItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.title}
                            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                        >
                            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Icon size={22} />
                            </div>

                            <h2 className="font-semibold text-slate-900">
                                {item.title}
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                {item.description}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
