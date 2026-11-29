import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    buildExportPath,
    formatDecision,
    formatNumber,
    formatPercent,
    getInitials,
    getPriority,
    needsHumanReview,
} from "./format.js";

describe("formatPercent / formatNumber", () => {
    it("formats fractions", () => {
        assert.equal(formatPercent(0.1234), "12.34%");
        assert.equal(formatNumber(3.14159), "3.14");
    });

    it("never renders NaN", () => {
        assert.equal(formatPercent(undefined), "N/A");
        assert.equal(formatPercent(null), "N/A");
        assert.equal(formatPercent("abc"), "N/A");
        assert.equal(formatNumber(NaN), "N/A");
        assert.equal(formatNumber("oops"), "N/A");
    });
});

describe("formatDecision", () => {
    it("replaces every underscore and tolerates missing values", () => {
        assert.equal(formatDecision("needs_revision"), "needs revision");
        assert.equal(formatDecision(undefined), "Unknown");
        assert.equal(formatDecision(null), "Unknown");
    });
});

describe("getPriority", () => {
    it("reads the nested prediction", () => {
        assert.equal(getPriority({ priority_prediction: { predicted_priority: "High" } }), "High");
        assert.equal(getPriority({}), null);
        assert.equal(getPriority(null), null);
    });
});

describe("needsHumanReview", () => {
    const base = {
        has_analysis: true,
        team_recommendation: { review_required: true },
    };

    it("is true for flagged analysed reports", () => {
        assert.equal(needsHumanReview(base), true);
    });

    it("drops reports that were already reviewed", () => {
        assert.equal(needsHumanReview({ ...base, review_status: "Reviewed" }), false);
    });

    it("keeps reports that need revision in the queue", () => {
        assert.equal(needsHumanReview({ ...base, review_status: "Needs Revision" }), true);
    });

    it("ignores unanalysed or unflagged reports", () => {
        assert.equal(needsHumanReview({ ...base, has_analysis: false }), false);
        assert.equal(
            needsHumanReview({ has_analysis: true, team_recommendation: { review_required: false } }),
            false
        );
        assert.equal(needsHumanReview(null), false);
    });
});

describe("buildExportPath", () => {
    it("omits empty and 'All' filters", () => {
        assert.equal(buildExportPath(), "/api/v1/bugs/export.csv");
        assert.equal(
            buildExportPath({ status: "All", priority: "All", search: "   " }),
            "/api/v1/bugs/export.csv"
        );
    });

    it("encodes active filters", () => {
        assert.equal(
            buildExportPath({ status: "In Progress", priority: "High", search: "a&b" }),
            "/api/v1/bugs/export.csv?status=In+Progress&priority=High&search=a%26b"
        );
    });
});

describe("getInitials", () => {
    it("builds initials with a safe fallback", () => {
        assert.equal(getInitials("asha rao"), "AR");
        assert.equal(getInitials("  Madonna "), "M");
        assert.equal(getInitials(""), "BW");
        assert.equal(getInitials(undefined), "BW");
    });
});
