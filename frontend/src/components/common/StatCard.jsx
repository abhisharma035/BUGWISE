
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

const accentStyles = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    rose: "bg-rose-50 text-rose-600",
};

export default function StatCard({
    title,
    value,
    description,
    icon: Icon,
    accent = "blue",
    trend,
    trendDirection = "up",
}) {
    const iconStyle = accentStyles[accent] || accentStyles.blue;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">

            <div className="flex items-start justify-between">

                <div>
                    <p className="text-sm font-medium text-slate-500">
                        {title}
                    </p>

                    <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                        {value}
                    </h3>
                </div>

                {Icon && (
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconStyle}`}>
                        <Icon size={23} />
                    </div>
                )}

            </div>

            {(description || trend) && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">

                    {trend && (
                        <span
                            className={`inline-flex items-center gap-1 font-semibold ${trendDirection === "down"
                                    ? "text-rose-600"
                                    : "text-emerald-600"
                                }`}
                        >
                            {trendDirection === "down" ? (
                                <ArrowDownRight size={15} />
                            ) : (
                                <ArrowUpRight size={15} />
                            )}

                            {trend}
                        </span>
                    )}

                    {description && (
                        <span className="text-slate-500">
                            {description}
                        </span>
                    )}

                </div>
            )}

        </div>
    );
}
