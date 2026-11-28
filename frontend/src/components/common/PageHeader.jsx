
export default function PageHeader({
    title,
    description,
    eyebrow = "BUGWISE WORKSPACE",
    action,
}) {
    return (
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-400">
                    {eyebrow}
                </p>

                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {title}
                </h1>

                {description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                        {description}
                    </p>
                )}
            </div>

            {action && (
                <div className="shrink-0">
                    {action}
                </div>
            )}
        </div>
    );
}
