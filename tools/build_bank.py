#!/usr/bin/env python3
"""
Assembles data/buckets/*.json into the shipped data/questions.json.

Every item is validated against the schema in docs/QUESTION_SCHEMA.md, and
every Math item is run through tools/verify_math.py's checks. Anything that
fails is written to data/quarantine.json with the reason and kept out of the
shipped bank — a question with an unverified answer key is worse than no
question at all.

Usage:
    python3 tools/build_bank.py                # build, quarantining failures
    python3 tools/build_bank.py --strict       # non-zero exit if anything fails
    python3 tools/build_bank.py --report       # validate only, write nothing
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verify_math import check_question as verify_math_question  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUCKETS = os.path.join(REPO, "data", "buckets")
OUT = os.path.join(REPO, "data", "questions.json")
QUARANTINE = os.path.join(REPO, "data", "quarantine.json")

SECTIONS = {"rw", "math"}
DIFFICULTIES = {"easy", "medium", "hard"}
FORMATS = {"mc", "spr"}

DOMAINS = {
    "rw": {
        "Craft and Structure",
        "Information and Ideas",
        "Standard English Conventions",
        "Expression of Ideas",
    },
    "math": {
        "Algebra",
        "Advanced Math",
        "Problem-Solving and Data Analysis",
        "Geometry and Trigonometry",
    },
}

MIN_STIMULUS_WORDS = 15
MAX_STIMULUS_WORDS = 220

# Figure types js/figure.js can draw (its FIGURE_TYPES). The drawing itself is
# checked by tests/bank.test.mjs, which runs the real builder in Node.
FIGURE_TYPES = {"geom", "graph", "solid", "bars", "dotplot", "numberline"}


def validate_structure(q: dict) -> list[str]:
    """Schema and content checks that apply to every question."""
    problems = []
    qid = q.get("id")

    if not qid or not isinstance(qid, str):
        return ["missing or non-string id"]

    section = q.get("section")
    if section not in SECTIONS:
        problems.append(f"section {section!r} is not one of {sorted(SECTIONS)}")

    if section in DOMAINS and q.get("domain") not in DOMAINS[section]:
        problems.append(f"domain {q.get('domain')!r} is not a {section} domain")

    if q.get("difficulty") not in DIFFICULTIES:
        problems.append(f"difficulty {q.get('difficulty')!r} is invalid")

    fmt = q.get("format")
    if fmt not in FORMATS:
        problems.append(f"format {fmt!r} is invalid")
    if fmt == "spr" and section != "math":
        problems.append("student-produced response is Math-only")

    if not str(q.get("prompt") or "").strip():
        problems.append("empty prompt")

    explanation = str(q.get("explanation") or "").strip()
    if not explanation:
        problems.append("empty explanation")
    elif len(explanation) < 40:
        problems.append(f"explanation is only {len(explanation)} characters")

    if fmt == "mc":
        choices = q.get("choices")
        if not isinstance(choices, list) or len(choices) != 4:
            problems.append("multiple choice needs exactly 4 choices")
        else:
            stripped = [str(c).strip() for c in choices]
            if any(not c for c in stripped):
                problems.append("a choice is empty")
            if len(set(stripped)) != 4:
                dupes = [c for c, n in Counter(stripped).items() if n > 1]
                problems.append(f"duplicate choice text: {dupes}")

        answer = q.get("answer")
        if not isinstance(answer, int) or not 0 <= answer <= 3:
            problems.append(f"answer index {answer!r} is not 0-3")

        notes = q.get("distractorNotes")
        if section == "rw":
            if not isinstance(notes, list) or len(notes) != 4:
                problems.append("R&W items need 4 distractorNotes")
            elif any(not str(n or "").strip() for n in notes):
                problems.append("a distractorNote is empty")
        elif notes is not None and (not isinstance(notes, list) or len(notes) != 4):
            problems.append("distractorNotes, when present, must have 4 entries")

    elif fmt == "spr":
        if q.get("choices"):
            problems.append("grid-in items must not have choices")
        if not q.get("acceptedAnswers"):
            problems.append("grid-in items need acceptedAnswers")
        if q.get("answerValue") is None:
            problems.append("grid-in items need answerValue")

    if section == "rw":
        stimulus = str(q.get("stimulus") or "").strip()
        if not stimulus:
            problems.append("R&W items need a stimulus")
        else:
            words = len(stimulus.split())
            if words < MIN_STIMULUS_WORDS:
                problems.append(f"stimulus is only {words} words")
            elif words > MAX_STIMULUS_WORDS:
                problems.append(f"stimulus is {words} words, over {MAX_STIMULUS_WORDS}")

    if "figure" in q:
        figure = q["figure"]
        if not isinstance(figure, dict):
            problems.append("figure must be an object")
        else:
            if not isinstance(figure.get("type"), str) or figure["type"] not in FIGURE_TYPES:
                problems.append(f"figure type {figure.get('type')!r} is not one of {sorted(FIGURE_TYPES)}")
            alt = figure.get("alt")
            if not isinstance(alt, str) or len(alt.strip()) < 12:
                problems.append("figure needs alt text (a sentence describing it)")

    # Unbalanced math delimiters render as literal dollar signs in the UI.
    # Every field below is passed through the math renderer, so all of them
    # have to balance - not just the prompt.
    texts = []
    for field in ("prompt", "explanation", "stimulus", "stimulusNote", "answerNote"):
        if q.get(field):
            texts.append((field, str(q[field])))
    for i, choice in enumerate(q.get("choices") or []):
        texts.append((f"choices[{i}]", str(choice)))
    for i, note in enumerate(q.get("distractorNotes") or []):
        if note:
            texts.append((f"distractorNotes[{i}]", str(note)))

    for field, text in texts:
        if text.replace("\\$", "").count("$") % 2 != 0:
            problems.append(f"unbalanced $ math delimiters in {field}")

    return problems


def bucket_key(q: dict) -> str:
    return f"{q.get('section')}|{q.get('domain')}|{q.get('difficulty')}"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="fail the build on any rejection")
    parser.add_argument("--report", action="store_true", help="validate only; write nothing")
    parser.add_argument("--version", type=int, default=None, help="bank version to stamp")
    args = parser.parse_args()

    paths = sorted(glob.glob(os.path.join(BUCKETS, "*.json")))
    if not paths:
        print(f"No bucket files in {BUCKETS}", file=sys.stderr)
        return 1

    accepted = []
    rejected = []
    seen_ids: dict[str, str] = {}
    seen_prompts: dict[str, str] = {}

    for path in paths:
        name = os.path.basename(path)
        try:
            with open(path, encoding="utf-8") as handle:
                data = json.load(handle)
        except json.JSONDecodeError as exc:
            print(f"  {name}: INVALID JSON — {exc}", file=sys.stderr)
            continue

        items = data if isinstance(data, list) else data.get("questions", [])

        for q in items:
            problems = validate_structure(q)
            qid = q.get("id", "<no id>")

            if qid in seen_ids:
                problems.append(f"duplicate id, already defined in {seen_ids[qid]}")
            else:
                seen_ids[qid] = name

            # Near-identical items across buckets mean a templated duplicate.
            # Reading and Writing stems are standardised by design — every Words
            # in Context item asks the same question — so the passage has to be
            # part of the fingerprint or every item in a skill looks like a dupe.
            body = f"{q.get('stimulus', '')} {q.get('prompt', '')}"
            fingerprint = re.sub(r"[^a-z0-9 ]", "", body.lower())
            fingerprint = re.sub(r"\s+", " ", fingerprint).strip()[:200]
            if fingerprint and len(fingerprint) > 60:
                if fingerprint in seen_prompts and seen_prompts[fingerprint] != qid:
                    problems.append(f"duplicates {seen_prompts[fingerprint]}")
                else:
                    seen_prompts[fingerprint] = qid

            if q.get("section") == "math" and not problems:
                problems.extend(
                    p.split(": ", 1)[-1] for p in verify_math_question(q)
                )

            if problems:
                rejected.append({"id": qid, "source": name, "problems": problems, "question": q})
            else:
                clean = {k: v for k, v in q.items() if not k.startswith("_")}
                accepted.append(clean)

    # ------------------------------------------------------------- reporting

    by_bucket = defaultdict(int)
    for q in accepted:
        by_bucket[bucket_key(q)] += 1

    section_counts = Counter(q["section"] for q in accepted)
    domain_counts = Counter(q["domain"] for q in accepted)
    difficulty_counts = Counter(q["difficulty"] for q in accepted)
    math_total = section_counts.get("math", 0)
    spr_total = sum(1 for q in accepted if q.get("format") == "spr")

    print(f"\nBuckets read:      {len(paths)}")
    print(f"Accepted:          {len(accepted)}")
    print(f"Rejected:          {len(rejected)}")
    print()
    print(f"  Reading & Writing: {section_counts.get('rw', 0)}")
    print(f"  Math:              {math_total}"
          + (f"  ({spr_total} grid-in, {spr_total / math_total:.0%})" if math_total else ""))
    print()
    for domain, n in sorted(domain_counts.items()):
        print(f"  {domain:<40} {n:>4}")
    print()
    print("  " + "  ".join(f"{d}: {difficulty_counts.get(d, 0)}" for d in ("easy", "medium", "hard")))

    # Answer-position balance. Numeric Math choices are conventionally listed in
    # increasing order, so the key's position is decided by where the credited
    # value falls among the distractors rather than chosen freely; some skew
    # there is expected. A strong skew in Reading and Writing, where the choices
    # have no natural order, would be a genuine flaw a guesser could exploit.
    print()
    for section in ("rw", "math"):
        mc = [q for q in accepted if q["section"] == section and q.get("format") == "mc"]
        if not mc:
            continue
        positions = Counter(q["answer"] for q in mc)
        parts = " ".join(
            f"{'ABCD'[i]}={positions.get(i, 0):>3} ({positions.get(i, 0) / len(mc):>4.0%})"
            for i in range(4)
        )
        worst = max(abs(positions.get(i, 0) / len(mc) - 0.25) for i in range(4))
        flag = "  <- skewed" if worst > 0.08 else ""
        print(f"  answer position, {section:<4} (n={len(mc):>3}): {parts}{flag}")

    thin = [key for key, n in by_bucket.items() if n < 5]
    if thin:
        print(f"\n  Thin buckets (<5 questions): {len(thin)}")
        for key in sorted(thin):
            print(f"    {key} → {by_bucket[key]}")

    if rejected:
        print(f"\n{len(rejected)} question(s) rejected:\n")
        for row in rejected[:40]:
            print(f"  {row['id']} ({row['source']})")
            for problem in row["problems"][:4]:
                print(f"      - {problem}")
        if len(rejected) > 40:
            print(f"  … and {len(rejected) - 40} more (see data/quarantine.json)")

    if args.report:
        print("\n(--report: nothing written)")
        return 1 if (args.strict and rejected) else 0

    # ---------------------------------------------------------------- write

    accepted.sort(key=lambda q: q["id"])

    version = args.version
    if version is None:
        version = 1
        if os.path.exists(OUT):
            try:
                with open(OUT, encoding="utf-8") as handle:
                    version = int(json.load(handle).get("version", 0)) + 1
            except Exception:
                version = 1

    payload = {
        "version": version,
        "generated": True,
        "count": len(accepted),
        "questions": accepted,
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=1)

    with open(QUARANTINE, "w", encoding="utf-8") as handle:
        json.dump(
            {"count": len(rejected), "rejected": rejected},
            handle, ensure_ascii=False, indent=1,
        )

    size_mb = os.path.getsize(OUT) / 1024 / 1024
    print(f"\nWrote {OUT} — {len(accepted)} questions, version {version}, {size_mb:.2f} MB")
    if rejected:
        print(f"Wrote {QUARANTINE} — {len(rejected)} quarantined")

    return 1 if (args.strict and rejected) else 0


if __name__ == "__main__":
    raise SystemExit(main())
