/** Small pure helpers shared by pages (and covered by unit tests). */

export const BUG_STATUSES = [
    "Submitted",
    "Triaged",
    "In Progress",
    "Resolved",
    "Duplicate",
];

export function formatNumber(value, digits = 2) {
    if (value === null || value === undefined || value === "") {
        return "N/A";
    }

    const number = Number(value);

    return Number.isFinite(number) ? number.toFixed(digits) : "N/A";
}

/** Format a 0-1 fraction as a percentage; never returns "NaN%". */
export function formatPercent(value, digits = 2) {
    if (value === null || value === undefined || value === "") {
        return "N/A";
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? `${(number * 100).toFixed(digits)}%`
        : "N/A";
}

export function formatDecision(decision) {
    return typeof decision === "string" && decision
        ? decision.replaceAll("_", " ")
        : "Unknown";
}

/** Predicted priority of a report as returned by the list endpoint. */
export function getPriority(report) {
    return report?.priority_prediction?.predicted_priority || null;
}

/** True when a report still needs a human decision. */
export function needsHumanReview(report) {
    const team = report?.team_recommendation;

    if (!report?.has_analysis || !team) return false;
    if (report.review_status === "Reviewed") return false;

    return (
        team.review_required === true ||
        team.human_approval_before_assignment === true ||
        team.specialist_review_required === true
    );
}

/** Build the CSV export path for the current Bug History filters. */
export function buildExportPath({ status, priority, search } = {}) {
    const params = new URLSearchParams();

    if (status && status !== "All") params.set("status", status);
    if (priority && priority !== "All") params.set("priority", priority);
    if (typeof search === "string" && search.trim()) {
        params.set("search", search.trim());
    }

    const query = params.toString();
    return `/api/v1/bugs/export.csv${query ? `?${query}` : ""}`;
}

/** Up to two initials from a profile name, falling back to "BW". */
export function getInitials(name) {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (parts.length === 0) return "BW";

    return parts
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
}
