#!/usr/bin/env python3
"""
Programmatic verification of the Math answer keys.

A wrong answer key is the most damaging bug this app can ship, and an answer
that was merely *asserted* correct at generation time is not evidence of
anything. So every Math item carries a `verify` block containing Python that
re-derives the answer from the quantities in the stem. This script runs that
code with sympy and checks:

  1. the code executes and defines `result`;
  2. `result` equals the declared `expect`;
  3. for multiple choice, `expect` equals `choiceValues[answer]` — this is what
     catches a mis-keyed answer index;
  4. for multiple choice, `expect` matches no *other* choice, so the distractors
     are genuinely distinct;
  5. for grid-ins, every string in `acceptedAnswers` evaluates to `answerValue`
     and satisfies the Bluebook entry rules (<=5 chars, 6 if negative; no mixed
     numbers, commas, or percent signs);
  6. the verify code actually computes something rather than restating the key
     (`result = 5` is rejected as circular).

Usage:
    python3 tools/verify_math.py [path ...]        # defaults to data/buckets/*.json
    python3 tools/verify_math.py --json            # machine-readable report
"""

from __future__ import annotations

import argparse
import ast
import glob
import json
import os
import re
import signal
import sys
from contextlib import contextmanager

try:
    import sympy
    from sympy import Eq, simplify, sympify
    from sympy.parsing.sympy_parser import (
        parse_expr,
        standard_transformations,
        implicit_multiplication_application,
        convert_xor,
    )
except ImportError:  # pragma: no cover
    print("sympy is required: pip install sympy", file=sys.stderr)
    raise SystemExit(2)

TRANSFORMS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIMEOUT_SECONDS = 10


class VerifyTimeout(Exception):
    pass


@contextmanager
def time_limit(seconds: int):
    """Guards against a verify snippet that loops forever."""
    if not hasattr(signal, "SIGALRM"):
        yield
        return

    def handler(signum, frame):
        raise VerifyTimeout(f"exceeded {seconds}s")

    previous = signal.signal(signal.SIGALRM, handler)
    signal.alarm(seconds)
    try:
        yield
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, previous)


# --------------------------------------------------------------------- parse


def to_sympy(text):
    """Parses a choice/expect string into a sympy object, tolerantly."""
    if text is None:
        return None
    if isinstance(text, (int, float)):
        return sympify(text)

    s = str(text).strip()
    if not s:
        return None

    # Strip LaTeX wrappers that sometimes survive into choiceValues.
    s = s.replace("$", "").replace("\\left", "").replace("\\right", "")
    s = re.sub(r"\\d?frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", s)
    s = re.sub(r"\\t?frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", s)
    s = re.sub(r"\\sqrt\{([^{}]*)\}", r"sqrt(\1)", s)
    s = re.sub(r"\\sqrt(\w)", r"sqrt(\1)", s)
    s = s.replace("\\cdot", "*").replace("\\times", "*").replace("\\div", "/")
    s = s.replace("\\pi", "pi").replace("−", "-").replace("^", "**")
    s = re.sub(r"\\[a-zA-Z]+", "", s)
    s = s.replace("{", "(").replace("}", ")")
    s = s.replace("%", "/100")

    # An equation or an assignment like "y = 2x + 3": keep the right-hand side.
    if "=" in s and "==" not in s and "<=" not in s and ">=" not in s:
        left, _, right = s.partition("=")
        if re.fullmatch(r"\s*[A-Za-z]\w*(\([^)]*\))?\s*", left):
            s = right

    # Ordered pairs / solution sets.
    tuple_match = re.fullmatch(r"\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)", s)
    if tuple_match:
        return tuple(
            parse_expr(part, transformations=TRANSFORMS)
            for part in tuple_match.groups()
        )

    return parse_expr(s, transformations=TRANSFORMS)


def values_equal(a, b, tol=1e-9) -> bool:
    """Symbolic-then-numeric equality, over scalars, tuples, and lists."""
    if a is None or b is None:
        return False

    # Containers compare elementwise, order-insensitively for sets of roots.
    if isinstance(a, (tuple, list)) or isinstance(b, (tuple, list)):
        la = list(a) if isinstance(a, (tuple, list)) else [a]
        lb = list(b) if isinstance(b, (tuple, list)) else [b]
        if len(la) != len(lb):
            return False
        if all(values_equal(x, y, tol) for x, y in zip(la, lb)):
            return True
        remaining = list(lb)
        for x in la:
            for i, y in enumerate(remaining):
                if values_equal(x, y, tol):
                    del remaining[i]
                    break
            else:
                return False
        return True

    if isinstance(a, bool) or isinstance(b, bool):
        return bool(a) == bool(b)

    try:
        diff = simplify(sympify(a) - sympify(b))
        if diff == 0:
            return True
    except Exception:
        pass

    try:
        fa = complex(sympy.N(a))
        fb = complex(sympy.N(b))
        return abs(fa - fb) <= tol * max(1.0, abs(fb))
    except Exception:
        return False


# ------------------------------------------------------------------ running


def is_circular(code: str) -> bool:
    """
    True when the snippet just restates the answer instead of deriving it.

    Rejects bodies whose only real statement is `result = <literal>` (allowing
    imports, a unary minus, or a bare fraction of two literals).
    """
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return False

    meaningful = [
        node
        for node in tree.body
        if not isinstance(node, (ast.Import, ast.ImportFrom, ast.Expr, ast.Pass))
    ]
    if len(meaningful) != 1:
        return False

    node = meaningful[0]
    if not isinstance(node, ast.Assign):
        return False
    if not (len(node.targets) == 1 and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id == "result"):
        return False

    def literal_only(expr) -> bool:
        if isinstance(expr, ast.Constant):
            return isinstance(expr.value, (int, float, complex))
        if isinstance(expr, ast.UnaryOp) and isinstance(expr.op, (ast.UAdd, ast.USub)):
            return literal_only(expr.operand)
        if isinstance(expr, ast.BinOp) and isinstance(expr.op, ast.Div):
            return literal_only(expr.left) and literal_only(expr.right)
        if isinstance(expr, (ast.Tuple, ast.List)):
            return all(literal_only(e) for e in expr.elts)
        return False

    return literal_only(node.value)


def run_verify(code: str):
    """Executes a verify snippet and returns its `result`."""
    namespace = {}
    exec("from sympy import *", namespace)  # noqa: S102 - bank-authored, run locally
    with time_limit(TIMEOUT_SECONDS):
        exec(code, namespace)  # noqa: S102
    if "result" not in namespace:
        raise KeyError("verify.code did not assign `result`")
    return namespace["result"]


# ----------------------------------------------------------------- checking

SPR_RE = re.compile(r"^-?(\d+(\.\d*)?|\.\d+|\d+/\d+)$")


def check_spr_entry(text: str):
    """Bluebook entry-rule check for one accepted answer string."""
    problems = []
    s = str(text).strip()

    if "%" in s:
        problems.append(f"'{s}' contains a percent sign")
    if "," in s:
        problems.append(f"'{s}' contains a comma")
    if re.search(r"\d\s+\d+/", s):
        problems.append(f"'{s}' is a mixed number")

    limit = 6 if s.startswith("-") else 5
    if len(s) > limit:
        problems.append(f"'{s}' is {len(s)} characters, over the {limit}-character limit")

    if not SPR_RE.match(s.replace("−", "-")):
        problems.append(f"'{s}' is not a plain decimal or fraction")

    return problems


def check_question(q: dict) -> list[str]:
    """Returns a list of problems; empty means the item passed."""
    problems = []
    qid = q.get("id", "<no id>")

    if q.get("section") != "math":
        return problems

    verify = q.get("verify")
    if not isinstance(verify, dict) or not verify.get("code"):
        return [f"{qid}: no verify block"]

    code = verify["code"]

    if is_circular(code):
        problems.append(f"{qid}: verify.code restates the answer instead of deriving it")

    try:
        result = run_verify(code)
    except VerifyTimeout as exc:
        return problems + [f"{qid}: verify.code timed out ({exc})"]
    except Exception as exc:
        return problems + [f"{qid}: verify.code failed: {type(exc).__name__}: {exc}"]

    # A single-element solution list is the common sympy shape; unwrap it.
    if isinstance(result, (list, tuple)) and len(result) == 1:
        result = result[0]

    try:
        expect = to_sympy(verify.get("expect"))
    except Exception as exc:
        return problems + [f"{qid}: could not parse verify.expect: {exc}"]

    if expect is None:
        problems.append(f"{qid}: verify.expect is missing")
    elif not values_equal(result, expect):
        problems.append(
            f"{qid}: verify.code produced {result!r} but expect is {verify.get('expect')!r}"
        )

    if q.get("format") == "mc":
        answer = q.get("answer")
        choice_values = verify.get("choiceValues")

        if not isinstance(answer, int) or not 0 <= answer <= 3:
            problems.append(f"{qid}: answer index {answer!r} is not 0-3")
            return problems

        if not isinstance(choice_values, list) or len(choice_values) != 4:
            problems.append(f"{qid}: verify.choiceValues must be a 4-element list")
            return problems

        parsed = []
        for i, raw in enumerate(choice_values):
            if raw is None:
                parsed.append(None)
                continue
            try:
                parsed.append(to_sympy(raw))
            except Exception as exc:
                parsed.append(None)
                problems.append(f"{qid}: choiceValues[{i}] ({raw!r}) did not parse: {exc}")

        keyed = parsed[answer]
        if keyed is None:
            problems.append(f"{qid}: the credited choice has no parseable choiceValue")
        elif expect is not None and not values_equal(expect, keyed):
            problems.append(
                f"{qid}: ANSWER KEY MISMATCH — computed {verify.get('expect')!r} "
                f"but choice {'ABCD'[answer]} is {choice_values[answer]!r}"
            )

        for i, value in enumerate(parsed):
            if i == answer or value is None or expect is None:
                continue
            if values_equal(expect, value):
                problems.append(
                    f"{qid}: choice {'ABCD'[i]} ({choice_values[i]!r}) also equals the answer"
                )

    elif q.get("format") == "spr":
        accepted = q.get("acceptedAnswers") or []
        answer_value = q.get("answerValue")

        if not accepted:
            problems.append(f"{qid}: no acceptedAnswers")
        if answer_value is None:
            problems.append(f"{qid}: no answerValue")

        if answer_value is not None and expect is not None:
            if not values_equal(expect, sympify(answer_value)):
                problems.append(
                    f"{qid}: answerValue {answer_value!r} does not match computed "
                    f"{verify.get('expect')!r}"
                )

        for entry in accepted:
            for problem in check_spr_entry(entry):
                problems.append(f"{qid}: {problem}")
            try:
                parsed = to_sympy(entry)
            except Exception:
                problems.append(f"{qid}: acceptedAnswer '{entry}' did not parse")
                continue
            if answer_value is not None and not values_equal(parsed, sympify(answer_value)):
                # A truncated repeating decimal is legitimately not exact.
                text = str(entry)
                decimals = len(text.split(".")[1]) if "." in text else 0
                tolerant = decimals >= 3 and abs(
                    float(sympy.N(parsed)) - float(answer_value)
                ) <= 10 ** -(decimals - 1)
                if not tolerant:
                    problems.append(
                        f"{qid}: acceptedAnswer '{entry}' evaluates to {sympy.N(parsed)}, "
                        f"not answerValue {answer_value}"
                    )

    return problems


# --------------------------------------------------------------------- main


def load(paths):
    questions = []
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        items = data if isinstance(data, list) else data.get("questions", [])
        for item in items:
            item.setdefault("_source", os.path.basename(path))
        questions.extend(items)
    return questions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="*", help="JSON files (default: data/buckets/*.json)")
    parser.add_argument("--json", action="store_true", help="machine-readable output")
    parser.add_argument("--quiet", action="store_true", help="only print failures")
    args = parser.parse_args()

    paths = args.paths or sorted(glob.glob(os.path.join(REPO, "data", "buckets", "*.json")))
    if not paths:
        print("No input files found.", file=sys.stderr)
        return 1

    questions = load(paths)
    math_questions = [q for q in questions if q.get("section") == "math"]

    failures = {}
    for q in math_questions:
        problems = check_question(q)
        if problems:
            failures[q.get("id", "<no id>")] = problems

    passed = len(math_questions) - len(failures)

    if args.json:
        print(json.dumps({
            "checked": len(math_questions),
            "passed": passed,
            "failed": len(failures),
            "failures": failures,
        }, indent=2))
    else:
        if failures:
            print(f"\n{len(failures)} math question(s) failed verification:\n")
            for qid, problems in sorted(failures.items()):
                print(f"  {qid}")
                for problem in problems:
                    print(f"      - {problem.split(': ', 1)[-1]}")
            print()
        if not args.quiet or failures:
            print(f"Math verification: {passed}/{len(math_questions)} passed, {len(failures)} failed")

    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
