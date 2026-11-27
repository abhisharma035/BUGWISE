
"""
BugWise - Team Recommendation Service

Implements the original Phase 4 skill-based
developer/team recommendation engine.

This is a rule-based recommendation system,
not a trained ML classification model.
"""

import re


# ============================================================
# PART 1: DEFINE THE ORIGINAL PHASE 4 SKILL RULES
# ============================================================

SKILL_RULES = {

    "Java/JVM Backend Team": [
        ("NullPointerException", r"\bnullpointerexception\b", 2.5),
        ("JVM", r"\bjvm\b", 2.0),
        ("JDK", r"\bjdk\b", 2.0),
        ("JRE", r"\bjre\b", 2.0),
        ("Garbage Collection", r"\bgarbage collection\b", 2.5),
        ("Heap Memory", r"\bheap memory\b", 2.0),
        ("Bytecode", r"\bbytecode\b", 2.0),
        ("Class Loading", r"\bclassloader\b|\bclass loading\b", 2.0),
        ("JMX", r"\bjmx\b", 2.0),
        ("Java", r"\bjava\b", 0.4),
        ("Threading", r"\bthreads?\b|\bthreading\b", 1.0)
    ],

    "Cassandra Database & Storage Team": [
        ("SSTable", r"\bsstables?\b", 2.5),
        ("Compaction", r"\bcompaction\b", 2.5),
        ("Memtable", r"\bmemtables?\b", 2.5),
        ("Commit Log", r"\bcommit.?log\b", 2.5),
        ("CQL", r"\bcql\b", 2.0),
        ("Keyspace", r"\bkeyspaces?\b", 2.0),
        ("Tombstone", r"\btombstones?\b", 2.0),
        ("Bloom Filter", r"\bbloom filters?\b", 2.0),
        ("Primary Key", r"\bprimary key\b", 1.8),
        ("Partition", r"\bpartitions?\b", 1.0),
        ("Schema", r"\bschema\b", 1.0),
        ("Storage", r"\bstorage\b", 0.8),
        ("Cassandra", r"\bcassandra\b", 0.4)
    ],

    "Distributed Systems Team": [
        ("Gossip", r"\bgossip\b", 2.5),
        ("Replication", r"\breplication\b", 2.0),
        ("Hinted Handoff", r"\bhinted handoff\b", 2.5),
        ("Snitch", r"\bsnitch\b", 2.5),
        ("Quorum", r"\bquorum\b", 2.0),
        ("Failover", r"\bfailover\b", 2.0),
        ("Bootstrap", r"\bbootstrap\b", 1.5),
        ("Topology", r"\btopology\b", 1.5),
        ("Coordinator", r"\bcoordinator\b", 1.5),
        ("Datacenter", r"\bdata.?cent(?:er|re)\b", 1.5),
        ("Consistency", r"\bconsistency\b", 1.0),
        ("Cluster", r"\bclusters?\b", 0.8),
        ("Node", r"\bnodes?\b", 0.7)
    ],

    "Security Team": [
        ("CVE", r"\bcve-\d{4}-\d+\b", 3.0),
        ("CVSS", r"\bcvss\b", 3.0),
        ("Vulnerability", r"\bvulnerabilit(?:y|ies)\b", 2.5),
        ("Authentication", r"\bauthentication\b", 2.0),
        ("Authorization", r"\bauthorization\b", 2.0),
        ("Encryption", r"\bencryption\b", 2.0),
        ("TLS", r"\btls\b", 2.0),
        ("SSL", r"\bssl\b", 2.0),
        ("Certificate", r"\bcertificates?\b", 1.5),
        ("Credentials", r"\bcredentials?\b", 1.5),
        ("Permissions", r"\bpermissions?\b", 1.0),
        ("Security", r"\bsecurity\b", 0.8)
    ],

    "Build & CI/CD Team": [
        ("Maven", r"\bmaven\b", 2.5),
        ("Gradle", r"\bgradle\b", 2.5),
        ("Jenkins", r"\bjenkins\b", 2.5),
        ("CircleCI", r"\bcircleci\b", 2.5),
        ("Pipeline", r"\bpipelines?\b", 1.8),
        ("Compilation", r"\bcompil(?:e|ation|ing)\b", 1.8),
        ("Packaging", r"\bpackaging\b", 1.8),
        ("Continuous Integration", r"\bcontinuous integration\b|\bci/cd\b", 2.0),
        ("Dependency", r"\bdependenc(?:y|ies)\b", 1.0),
        ("Build", r"\bbuilds?\b", 0.7),
        ("Release", r"\breleases?\b", 0.8)
    ],

    "Testing & QA Team": [
        ("JUnit", r"\bjunit\b", 2.5),
        ("Unit Testing", r"\bunit tests?\b", 2.5),
        ("Integration Testing", r"\bintegration tests?\b", 2.5),
        ("Regression Testing", r"\bregression tests?\b", 2.5),
        ("Flaky Tests", r"\bflaky tests?\b|\bflaky\b", 2.0),
        ("Test Coverage", r"\btest coverage\b", 2.0),
        ("Test Suite", r"\btest suites?\b", 1.8),
        ("Assertion", r"\bassertions?\b", 1.5),
        ("Testing", r"\btesting\b", 0.7)
    ],

    "Networking & Protocols Team": [
        ("TCP", r"\btcp\b", 2.0),
        ("UDP", r"\budp\b", 2.0),
        ("HTTP", r"\bhttp\b|\bhttps\b", 1.8),
        ("RPC", r"\brpc\b", 2.0),
        ("DNS", r"\bdns\b", 2.0),
        ("Netty", r"\bnetty\b", 2.5),
        ("Socket", r"\bsockets?\b", 1.5),
        ("Protocol", r"\bprotocols?\b", 1.0),
        ("Transport", r"\btransport\b", 1.0),
        ("Connection", r"\bconnections?\b", 0.5),
        ("Network", r"\bnetworks?\b", 0.5)
    ],

    "Performance & Reliability Team": [
        ("Memory Leak", r"\bmemory leaks?\b", 2.5),
        ("Deadlock", r"\bdeadlocks?\b", 2.5),
        ("Out of Memory", r"\bout of memory\b|\boom\b", 2.5),
        ("Latency", r"\blatency\b", 2.0),
        ("Throughput", r"\bthroughput\b", 2.0),
        ("CPU", r"\bcpu\b", 1.5),
        ("Stability", r"\bstability\b", 1.5),
        ("Performance", r"\bperformance\b", 1.0),
        ("Crash", r"\bcrashes?\b", 0.8),
        ("Failure", r"\bfailures?\b", 0.5)
    ],

    "Documentation Team": [
        ("Javadoc", r"\bjavadoc\b", 2.5),
        ("README", r"\breadme\b", 2.0),
        ("Documentation", r"\bdocumentation\b", 1.5),
        ("Typo", r"\btypos?\b", 1.8),
        ("Manual", r"\bmanuals?\b", 1.5),
        ("Tutorial", r"\btutorials?\b", 1.5),
        ("Guide", r"\bguides?\b", 1.0),
        ("Examples", r"\bexamples?\b", 0.8),
        ("Docs", r"\bdocs?\b", 0.7)
    ],

    "Configuration & Deployment Team": [
        ("YAML", r"\byaml\b|\byml\b", 2.0),
        ("XML", r"\bxml\b", 1.5),
        ("Configuration", r"\bconfigurations?\b", 1.5),
        ("Properties", r"\bproperties\b|\bproperty\b", 1.0),
        ("Installation", r"\binstall(?:ation)?\b", 1.5),
        ("Deployment", r"\bdeploy(?:ment|ments)?\b", 1.8),
        ("Command Line", r"\bcommand.?line\b", 1.5),
        ("Startup", r"\bstartup\b", 1.0),
        ("Settings", r"\bsettings?\b", 0.8),
        ("Upgrade", r"\bupgrad(?:e|es|ed|ing)\b", 0.6),
        ("Config", r"\bconfigs?\b", 0.6)
    ]
}


# ============================================================
# PART 2: MAIN TEAM RECOMMENDATION FUNCTION
# ============================================================

def recommend_team(summary, description):
    """
    Recommend a technical team for a new bug report.

    Uses the original Phase 4 weighted keyword rules.

    Returns:
        A dictionary containing team recommendation,
        rule evidence, heuristic confidence and review details.
    """

    # --------------------------------------------------------
    # 1. PREPARE THE INPUT TEXT
    # --------------------------------------------------------

    summary = (
        "" if summary is None
        else str(summary)
    )

    description = (
        "" if description is None
        else str(description)
    )

    summary = summary.lower()
    description = description.lower()

    scores = {}
    matched_keywords = {}
    matched_signal_counts = {}

    summary_weight = 1.5
    description_weight = 1.0

    # --------------------------------------------------------
    # 2. CALCULATE WEIGHTED TEAM SCORES
    # --------------------------------------------------------

    for team, rules in SKILL_RULES.items():

        matched = []

        for keyword, pattern, weight in rules:

            summary_match = bool(
                re.search(
                    pattern,
                    summary,
                    flags=re.IGNORECASE
                )
            )

            description_match = bool(
                re.search(
                    pattern,
                    description,
                    flags=re.IGNORECASE
                )
            )

            # Count each technical keyword only once.
            if summary_match or description_match:

                if summary_match:

                    evidence_weight = summary_weight
                    source = "Summary"

                else:

                    evidence_weight = description_weight
                    source = "Description"

                signal_score = weight * evidence_weight

                matched.append({
                    "keyword": keyword,
                    "source": source,
                    "weight": weight,
                    "evidence_score": signal_score
                })

        # Keep the three strongest signals.
        strongest_signals = sorted(
            matched,
            key=lambda item: item["evidence_score"],
            reverse=True
        )[:3]

        team_score = sum(
            item["evidence_score"]
            for item in strongest_signals
        )

        scores[team] = round(team_score, 3)

        matched_keywords[team] = strongest_signals

        # Count all distinct matched signals, not just the top three.
        matched_signal_counts[team] = len(matched)

    # --------------------------------------------------------
    # 3. RANK THE TEAMS
    # --------------------------------------------------------

    ranked_teams = sorted(
        scores.items(),
        key=lambda item: item[1],
        reverse=True
    )

    top_team, top_score = ranked_teams[0]

    second_team, second_score = ranked_teams[1]

    score_margin = top_score - second_score

    top_signal_count = matched_signal_counts[top_team]

    # --------------------------------------------------------
    # 4. DECIDE THE ROUTING RESULT
    # --------------------------------------------------------

    enough_evidence = (
        top_score >= 2.5
        and top_signal_count >= 2
    )

    ambiguous = (
        second_score > 0
        and score_margin < 0.75
    )

    if not enough_evidence:

        recommended_team = "Manual Triage"

    elif ambiguous:

        recommended_team = "Cross-functional Review"

    else:

        recommended_team = top_team

    # --------------------------------------------------------
    # 5. DETERMINE THE QUALITATIVE SIGNAL
    # --------------------------------------------------------

    if (
        enough_evidence
        and not ambiguous
        and top_score >= 4.5
        and score_margin >= 1.5
    ):

        signal = "Strong rule signal"

    elif enough_evidence and not ambiguous:

        signal = "Moderate rule signal"

    else:

        signal = "Weak or ambiguous rule signal"

    # --------------------------------------------------------
    # 6. DETERMINE WHETHER REVIEW IS REQUIRED
    # --------------------------------------------------------

    review_required = (
        recommended_team in [
            "Manual Triage",
            "Cross-functional Review"
        ]
        or signal != "Strong rule signal"
    )

    # --------------------------------------------------------
    # 7. BUILD EVIDENCE SUMMARIES
    # --------------------------------------------------------

    matched_domains = [
        f"{team} ({score})"
        for team, score in ranked_teams
        if score > 0
    ]

    keyword_evidence = []

    for team, score in ranked_teams:

        if score > 0:

            evidence = ", ".join(
                item["keyword"]
                for item in matched_keywords[team]
            )

            keyword_evidence.append(
                f"{team}: {evidence}"
            )

    # --------------------------------------------------------
    # 8. CALCULATE HEURISTIC CONFIDENCE INDEX
    # --------------------------------------------------------
    # These are the original Phase 4 design weights.
    # They are NOT trained probability estimates.

    score_strength = (
        min(max(top_score, 0), 5) / 5
    ) * 40

    margin_strength = (
        min(max(score_margin, 0), 2) / 2
    ) * 35

    evidence_strength = (
        min(max(top_signal_count, 0), 3) / 3
    ) * 25

    heuristic_confidence = round(
        score_strength
        + margin_strength
        + evidence_strength,
        2
    )

    # --------------------------------------------------------
    # 9. ASSIGN CONFIDENCE CATEGORY
    # --------------------------------------------------------

    special_routes = [
        "Manual Triage",
        "Cross-functional Review"
    ]

    is_direct_recommendation = (
        recommended_team not in special_routes
    )

    high_confidence = (
        is_direct_recommendation
        and heuristic_confidence >= 80
        and top_score >= 4.5
        and score_margin >= 1.5
        and top_signal_count >= 3
    )

    moderate_confidence = (
        is_direct_recommendation
        and heuristic_confidence >= 50
        and top_score >= 3
        and score_margin >= 0.75
        and top_signal_count >= 2
    )

    if high_confidence:

        confidence_level = "High"

    elif moderate_confidence:

        confidence_level = "Moderate"

    else:

        confidence_level = "Low"

    # --------------------------------------------------------
    # 10. DETERMINE HUMAN REVIEW REQUIREMENT
    # --------------------------------------------------------

    specialist_review_required = (
        confidence_level != "High"
    )

    # Actual assignment always requires human approval.
    human_approval_before_assignment = True

    # --------------------------------------------------------
    # 11. GENERATE RECOMMENDED ACTION
    # --------------------------------------------------------

    if recommended_team == "Manual Triage":

        recommended_action = (
            "Manual triage - insufficient rule evidence"
        )

    elif recommended_team == "Cross-functional Review":

        recommended_action = (
            "Cross-functional review - multiple team signals"
        )

    elif confidence_level == "High":

        recommended_action = (
            "Strong team suggestion - confirm before assignment"
        )

    elif confidence_level == "Moderate":

        recommended_action = (
            "Team suggestion - specialist review required"
        )

    else:

        recommended_action = (
            "Weak team suggestion - specialist review required"
        )

    # --------------------------------------------------------
    # 12. GENERATE REVIEW REASON
    # --------------------------------------------------------

    if recommended_team == "Manual Triage":

        review_reason = (
            "Insufficient technical keyword evidence "
            "to recommend a specific team."
        )

    elif recommended_team == "Cross-functional Review":

        review_reason = (
            "Multiple technical teams have similar "
            "evidence scores. Specialist review is required."
        )

    elif confidence_level == "High":

        review_reason = (
            "Strong rule evidence, multiple matching signals "
            "and a clear leading team. Confirm before assignment."
        )

    elif confidence_level == "Moderate":

        review_reason = (
            f"Some relevant evidence is present "
            f"({int(top_signal_count)} signals), but the recommendation "
            f"does not meet all High-confidence conditions."
        )

    else:

        review_reason = (
            f"Weak or insufficient evidence "
            f"(score margin: {score_margin:.2f}). "
            "Specialist review is recommended."
        )

    # --------------------------------------------------------
    # 13. ASSIGN REVIEW PRIORITY
    # --------------------------------------------------------

    if confidence_level == "Low":

        review_priority = "P1 - High review priority"

    elif confidence_level == "Moderate":

        review_priority = "P2 - Standard review priority"

    else:

        review_priority = "P3 - Strong suggestion confirmation"

    # --------------------------------------------------------
    # 14. BUILD FINAL RESPONSE
    # --------------------------------------------------------

    return {

        "recommended_team": recommended_team,

        "primary_candidate": (
            top_team if top_score > 0 else "None"
        ),

        "secondary_candidate": (
            second_team if second_score > 0 else "None"
        ),

        "top_rule_score": top_score,

        "second_rule_score": second_score,

        "score_margin": round(score_margin, 3),

        "matched_signal_count": top_signal_count,

        "matched_domains": " | ".join(matched_domains),

        "matched_keywords": " | ".join(keyword_evidence),

        "recommendation_signal": signal,

        "review_required": review_required,

        "heuristic_confidence_index": heuristic_confidence,

        "confidence_level": confidence_level,

        "specialist_review_required": (
            specialist_review_required
        ),

        "human_approval_before_assignment": (
            human_approval_before_assignment
        ),

        "recommended_action": recommended_action,

        "review_reason": review_reason,

        "review_priority": review_priority,

        "team_scores": scores,

        "confidence_note": (
            "Heuristic confidence index based on rule evidence. "
            "It is not a calibrated probability."
        )
    }
