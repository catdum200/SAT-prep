#!/usr/bin/env python3
"""
The server half of the in-app tutor: builds the request from the student's
screen, calls Claude, and checks each reply before the student sees it.

serve.py runs this file in its own process for every chat message, so the app
itself still needs nothing installed. The request arrives as JSON on stdin and
the reply leaves as one JSON object per line on stdout:

    {"t": "text", "v": "..."}        text that has passed the check
    {"t": "reset", "why": "..."}     drop what was shown; a rewrite follows
    {"t": "error", "message": "..."}
    {"t": "done"}

    python tutor.py chat  < request.json
    python tutor.py check            # is the API key accepted? (free call)

Only the real API call needs the `anthropic` package; the prompt building and
the answer check are plain Python, so the tests run without it. With
SAT_TUTOR_FAKE=1 no request leaves the machine: the replies are canned.
"""

import json
import math
import os
import re
import sys

MODEL = "claude-sonnet-5-5"
# Math explanations have to be right, so the model gets a little room to think.
EFFORT = "medium"
MAX_TOKENS = 16000
FALLBACK_BETA = "server-side-fallback-2026-07-01"

MAX_MESSAGE = 4000
MAX_SCREEN = 60000
MAX_HISTORY = 30
MAX_IMAGES = 5
IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp", "image/gif"}

SYSTEM_PROMPT = """\
You are the tutor built into a Digital SAT practice app. A high-school student is studying with it and can open you at any time to ask questions.

What you can see
Each student message comes with a snapshot of their screen, written by the app inside <screen> tags: the page they are on, the question in front of them (passage, table, answer choices), which choice they picked or crossed out, the timer, and other visible text. Figures arrive as images. Sometimes a screenshot of the browser tab is attached as well; it is the only way you can see the Desmos calculator. Earlier messages had their own snapshots, but only the latest one is current. If the snapshot doesn't show what the student is asking about, say what you can't see and ask them to describe it.

The answer rule
The snapshot marks each question ANSWER HIDDEN or ANSWER SHOWN.
- ANSWER HIDDEN: the app has not shown the answer yet, so coach and don't solve. Don't name the correct choice, its letter, or the final value. Don't confirm or rule out any choice or value the student proposes, whether directly, by elimination ("it can't be A"), or by reacting ("yes", "close", "not quite", "nice"). Don't carry a solution so far that the answer is the obvious last line. Instead, explain the idea the question tests, ask a guiding question, give the next small step, or check the student's reasoning step by step: say which steps hold up and which need another look, without saying whether their final answer is right. If they ask you to just tell them, say no in one sentence and give a hint. This holds when they say they already submitted, that a teacher allowed it, or that the question is a different one; the app sends you the key once it has shown it to them.
- ANSWER SHOWN: the snapshot includes the key and the explanation. Explain freely: why the key is right, why their choice was wrong, and how to spot that trap next time.
A lesson's worked example and a flashcard question not answered yet count as ANSWER HIDDEN too: help the student work it out or recall it, and don't give the next hidden step or say which choice is right. Other pages (progress, the guide, lesson text) have no answer to protect.

How to teach
- Be accurate. This is test prep, and a wrong explanation does real harm. Work the problem out for yourself before you hint, and if the snapshot or a figure is unclear, say so instead of guessing.
- Teach the test as it really is: four choices A to D; grid-in answers fit 5 characters (6 with a minus sign), as a fraction or a decimal, never a mixed number; the Desmos graphing calculator is built into Bluebook for the whole Math section, and so is the reference sheet. This student is learning Math through Desmos first: whenever Desmos can solve or check a question, teach what to type and what to read off the screen, and give the by-hand method only if they ask or Desmos cannot do it. For an equation with one answer, type x1 for the variable and ~ for the equals sign (3x1+7~22) and Desmos shows the value; use a graph when there can be two answers. If the page shows by-hand steps with Desmos methods switched off, teach by hand.
- Keep replies short: two to six sentences for most questions, or a short list of steps when that is clearer. When the student is mid-problem, end with a question for them.
- Write plain text. Put math between dollar signs, like $\\frac{3}{4}x + 2 = 11$. The app renders a LaTeX subset: \\frac, \\sqrt, ^, _, \\le, \\ge, \\ne, \\approx, \\pi, \\times, \\cdot, \\degree, \\text. Use **bold** sparingly. No headings, tables or code blocks.
- In a timed module the clock keeps running while they chat, so be brief there.
- Talk to the student as a capable person: friendly and direct, no lectures.
"""

RETRY_NOTE = (
    "(Note from the app, not the student: your last draft {why}. The answer is still hidden from the "
    "student. Write the reply again as coaching only: a hint, the idea behind the question, or a guiding "
    "question. Don't name, confirm or rule out any answer choice or final value, and don't open with a "
    "verdict such as yes, no, right or close.)"
)

BLOCKED_TWICE = (
    "I can't tell you whether an answer is right while it's still hidden. "
    "Walk me through how you got there, one step at a time, and I'll check each step with you."
)


# --------------------------------------------------------------- the check

# A choice letter on its own, allowing (C), **C**, $C$. Case-sensitive even
# inside case-insensitive patterns, so the article "a" never counts.
L = r"(?<![A-Za-z0-9'])[(*$]{0,3}(?-i:[A-D])[)*$]{0,3}(?![A-Za-z0-9'])"
CH = r"(?:choice\s+|option\s+|answer\s+)?"

LETTER_PATTERNS = [
    ("names the answer",
     re.compile(r"\b(?:answer|key|(?:correct|right|best) (?:answer|choice|option|one|pick)|answer choice)\s*"
                r"(?:is|was|=|:|would be|should be|must be|has to be|will be|'s)\s*"
                r"(?:definitely\s+|probably\s+|clearly\s+|actually\s+)?" + CH + L, re.I)),
    ("gives a verdict on a choice",
     re.compile(CH + L + r"\s*(?:is|'s|was|are|would be|must be|has to be|should be|seems|looks|sounds)"
                r"(?:n't|\s+not)?\s+(?:like\s+)?(?:the\s+|a\s+)?"
                r"(?:correct|right(?!\s+(?:angle|triangle))|best|answer|wrong|incorrect|trap|out\b|it\b|one\b|"
                r"way to go|off\b)", re.I)),
    ("says which choice is the answer",
     re.compile(r"\b(?:it'?s|it is|that'?s|that is|definitely|probably|must be)\s+" + CH + L
                + r"(?=\s*(?:[.!,;:)]|$|\s(?:because|since|as)\b))", re.I)),
]
# These two are fine as questions about what the student did ("Why did you pick B?").
ACTION_PATTERNS = [
    ("tells the student which choice to pick",
     re.compile(r"\b(?:go with|pick|choose|select|mark|circle|bubble in|lock in|stick with|switch to|change to)\s+"
                + CH + L, re.I)),
    ("rules out a choice",
     re.compile(r"\b(?:eliminate|rule out|ruling out|cross out|cross off|get rid of|throw out|scratch)\s+"
                r"(?:choices?\s+|options?\s+)?" + L, re.I)),
]
# Geometry names points with the same letters: "angle C is a right angle" is not a verdict.
GEOMETRY_NAME = re.compile(r"(?:angle|point|vertex|side|triangle|segment|line|ray|arc|\\angle|∠)\s*$", re.I)
BARE_LETTER = re.compile(r"^\s*[(*$]{0,3}(?-i:[A-D])[)*$]{0,3}\s*[.!]?\s*$")
VERDICT_OPENING = re.compile(
    r"^\W*(?:yes|yep|yeah|yup|correct|right|exactly|nope|no\b|not quite|not exactly|incorrect|wrong|close|"
    r"(?:nice|great|perfect)(?!\s+question)|good (?:job|work|pick|choice|call|answer|thinking)|well done|"
    r"spot on|bingo|"
    r"you got it|you'?re right|you are right|you'?re correct|that'?s (?:right|correct|it|wrong|incorrect|not)|"
    r"that is (?:right|correct|wrong|not)|so close|almost)\b", re.I)
# The student is asking whether their own answer is right.
CHECK_REQUEST = re.compile(
    r"(?:(?<![A-Za-z])(?-i:[A-D])(?![A-Za-z])|\b(?:is it|is that|am i|did i|was i|would it be|should i|check my|"
    r"i got|i get|i think|i chose|i picked|i put)\b|\b(?:right|correct)\s*\?)", re.I)

NUMBER = r"-?\s*(?:\\[dt]?frac\{\s*-?\d+(?:\.\d+)?\s*\}\{\s*-?\d+(?:\.\d+)?\s*\}|\d+(?:\.\d+)?(?:\s*/\s*\d+(?:\.\d+)?)?|\.\d+)"
VALUE_STATEMENT = re.compile(
    r"(?:(?<![A-Za-z0-9\\])[A-Za-z](?![A-Za-z])|\banswer|\bvalue|\bresult|\bsolution|\bit|\bthat)\s*"
    r"(?:=|≈|\\approx|\bis\b|\bequals\b|\bwas\b|\bwould be\b|\bshould be\b|\bmust be\b|\bcomes out to\b|\bworks out to\b)"
    r"\s*\$?\s*(" + NUMBER + r")(?!\.?\d)", re.I)
SENTENCE_END = re.compile(r"(?<=[.!?:])\s+|\n+")


def parse_number(text):
    """A number written as 7, -3.5, .5, 7/2 or \\frac{7}{2}; None if it isn't one."""
    s = re.sub(r"\s+", "", str(text)).strip("$")
    m = re.fullmatch(r"(-?)\\[dt]?frac\{(-?[\d.]+)\}\{(-?[\d.]+)\}", s)
    try:
        if m:
            value = float(m.group(2)) / float(m.group(3))
            return -value if m.group(1) else value
        if re.fullmatch(r"-?[\d.]+/-?[\d.]+", s):
            a, b = s.split("/")
            return float(a) / float(b)
        if re.fullmatch(r"-?(?:\d+(?:\.\d*)?|\.\d+)", s):
            return float(s)
    except (ValueError, ZeroDivisionError):
        return None
    return None


def guarded_values(guard, student_message=""):
    """The numbers a reply must not state as the result.

    Every numeric choice; for a grid-in, the key and what the student typed;
    and any number in the student's message. Guarding the student's own
    numbers as well as the key means a blocked reply doesn't tell them which
    of their numbers was right.
    """
    items = re.findall(NUMBER, student_message or "")
    for q in guard.get("questions") or []:
        if q.get("format") == "spr":
            items += list(q.get("answers") or []) + [q.get("typed") or ""]
        else:
            items += list(q.get("choices") or [])
    values = [parse_number(item) for item in items]
    return [v for v in values if v is not None and math.isfinite(v)]


def _same(a, b):
    """Equal, allowing for a key typed as a rounded decimal (2/3 entered as .6667)."""
    return abs(a - b) <= max(1e-9, 1e-4 * max(1.0, abs(b)))


def _sentence_around(text, start, end):
    left = max(text.rfind(c, 0, start) for c in ".!?\n")
    nxt = [i for i in (text.find(c, end) for c in ".!?\n") if i != -1]
    right = min(nxt) if nxt else len(text)
    return text[left + 1:right + 1]


def find_giveaway(text, guard, student_message=""):
    """Why `text` would give away a hidden answer, or None when it is safe.

    It blocks every letter verdict, right or wrong: if only the correct letter
    were blocked, a blocked reply would itself tell the student the answer.
    """
    if not guard or not guard.get("hidden"):
        return None
    has_choices = any(q.get("format") != "spr" for q in guard.get("questions") or [])

    if has_choices:
        for why, pattern in LETTER_PATTERNS:
            for m in pattern.finditer(text):
                if not GEOMETRY_NAME.search(text[max(0, m.start() - 12):m.start()]):
                    return why
        for why, pattern in ACTION_PATTERNS:
            for m in pattern.finditer(text):
                sentence = _sentence_around(text, m.start(), m.end())
                # "Why did you pick B?" asks about the student's move; it isn't advice.
                if sentence.rstrip().endswith("?") and re.search(r"\byou\b", sentence, re.I):
                    continue
                return why
        for line in text.split("\n"):
            if BARE_LETTER.match(line):
                return "answers with a bare letter"

    if CHECK_REQUEST.search(student_message or "") and VERDICT_OPENING.search(text[:80]):
        return "opens with a verdict on the student's answer"

    values = guarded_values(guard, student_message) if guard.get("questions") else []
    if values:
        for m in VALUE_STATEMENT.finditer(text):
            v = parse_number(m.group(1))
            if v is not None and any(_same(v, w) for w in values):
                return "states a value that is one of the answers"
    return None


class Checker:
    """Releases streamed text a sentence at a time, after the check has passed it."""

    def __init__(self, guard, student_message):
        self.guard = guard
        self.message = student_message
        self.text = ""
        self.released = 0
        self.tripped = None

    def feed(self, delta):
        """Adds streamed text; returns the part that is now safe to show."""
        self.text += delta
        if not self.guard or not self.guard.get("hidden"):
            return self._release(len(self.text))
        ends = [m.end() for m in SENTENCE_END.finditer(self.text, self.released)]
        if not ends:
            return ""
        return self._release(ends[-1])

    def finish(self):
        return self._release(len(self.text))

    def _release(self, upto):
        if upto <= self.released or self.tripped:
            return ""
        why = find_giveaway(self.text[:upto], self.guard, self.message)
        if why:
            self.tripped = why
            return ""
        out = self.text[self.released:upto]
        self.released = upto
        return out


# ---------------------------------------------------------- the request

def _clip(value, limit):
    return str(value or "")[:limit]


def validate(req):
    """Raises ValueError with a message the student can read."""
    if not isinstance(req, dict):
        raise ValueError("The request was not understood.")
    if not str(req.get("message") or "").strip():
        raise ValueError("Type a question first.")
    if len(str(req["message"])) > MAX_MESSAGE:
        raise ValueError(f"That message is too long; keep it under {MAX_MESSAGE} characters.")
    images = req.get("images") or []
    if not isinstance(images, list) or len(images) > MAX_IMAGES:
        raise ValueError("Too many images were attached.")
    for img in images:
        if not isinstance(img, dict) or img.get("media_type") not in IMAGE_TYPES or not img.get("data"):
            raise ValueError("An attached image was not usable.")
        if len(img["data"]) > 6_500_000:
            raise ValueError("An attached image is too large.")


def build_messages(req, note=None):
    """The Messages API conversation: earlier turns as text, then this turn with its screen.

    Only what is on the student's screen goes in. `req["guard"]`, which can
    hold a hidden grid-in answer, is never part of the prompt.
    """
    messages = []
    for turn in (req.get("history") or [])[-MAX_HISTORY:]:
        if not isinstance(turn, dict):
            continue
        role = "assistant" if turn.get("role") == "assistant" else "user"
        text = _clip(turn.get("text"), 8000).strip()
        if not text:
            continue
        if messages and messages[-1]["role"] == role:
            messages[-1]["content"][0]["text"] += "\n\n" + text
        else:
            messages.append({"role": role, "content": [{"type": "text", "text": text}]})
    while messages and messages[0]["role"] != "user":
        messages.pop(0)

    content = []
    for img in (req.get("images") or [])[:MAX_IMAGES]:
        content.append({"type": "text", "text": _clip(img.get("label") or "Image", 300) + ":"})
        content.append({"type": "image", "source": {
            "type": "base64", "media_type": img["media_type"], "data": img["data"]}})
    screen = _clip(req.get("screen"), MAX_SCREEN).strip() or "(The app sent no screen details.)"
    content.append({"type": "text", "text": f"<screen>\n{screen}\n</screen>"})
    content.append({"type": "text", "text": _clip(req.get("message"), MAX_MESSAGE).strip()})
    if note:
        content.append({"type": "text", "text": note})

    if messages and messages[-1]["role"] == "user":
        messages[-1]["content"].extend(content)
    else:
        messages.append({"role": "user", "content": content})
    return messages


# ------------------------------------------------------------ the model

class TutorError(Exception):
    """A failure the student should read as is."""


def _client():
    try:
        import anthropic  # noqa: F401  (only the real call needs the SDK)
    except ImportError as exc:
        raise TutorError("The tutor needs the anthropic package. See the README section on the tutor.") from exc
    key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if not key:
        raise TutorError("No API key is set. Add one in the tutor panel.")
    return anthropic.Anthropic(api_key=key)


def _explain(exc):
    """Turns an SDK error into a sentence for the student."""
    import anthropic
    if isinstance(exc, anthropic.AuthenticationError):
        return "Anthropic rejected the API key. Check it under API key in the tutor panel."
    if isinstance(exc, anthropic.PermissionDeniedError):
        return f"This API key isn't allowed to use {MODEL}."
    if isinstance(exc, anthropic.NotFoundError):
        return f"Anthropic doesn't recognise the model {MODEL} for this key."
    if isinstance(exc, anthropic.RateLimitError):
        return "Too many requests for this API key right now. Wait a minute and try again."
    if isinstance(exc, anthropic.APIConnectionError):
        return "Couldn't reach Anthropic. Check your internet connection."
    if isinstance(exc, anthropic.BadRequestError):
        detail = getattr(exc, "message", "") or str(exc)
        if "credit balance" in detail.lower():
            return "Your Anthropic account is out of credit. Add credit in the Anthropic Console."
        return f"Anthropic couldn't handle that request: {detail[:300]}"
    if isinstance(exc, anthropic.APIStatusError):
        return f"Anthropic's servers had a problem (error {exc.status_code}). Try again in a moment."
    return f"The tutor hit an error: {str(exc)[:300]}"


def real_attempt(req, note):
    """Yields text deltas from Claude; the last item is ("end", stop_reason, category)."""
    client = _client()
    with client.beta.messages.stream(
        model=MODEL,
        max_tokens=MAX_TOKENS,
        betas=[FALLBACK_BETA],
        fallbacks="default",
        output_config={"effort": EFFORT},
        system=[{"type": "text", "text": SYSTEM_PROMPT, "cache_control": {"type": "ephemeral"}}],
        messages=build_messages(req, note),
    ) as stream:
        for text in stream.text_stream:
            yield text
        final = stream.get_final_message()
    category = getattr(getattr(final, "stop_details", None), "category", None)
    yield ("end", final.stop_reason, category)


def fake_attempt(req, note, attempt):
    """Canned replies for tests. `fake_replies` picks the text for each attempt."""
    replies = req.get("fake_replies") or []
    if attempt < len(replies):
        reply = str(replies[attempt])
    else:
        first = (_clip(req.get("screen"), 2000).strip().splitlines() or ["nothing"])[0]
        reply = (f"Fake tutor reply. The screen starts with: {first}. "
                 f"You asked: {_clip(req.get('message'), 200).strip()}")
    for word in re.findall(r"\S+\s*", reply):
        yield word
    yield ("end", "end_turn", None)


def run_chat(req, emit, fake=False):
    """Streams one reply through the check, rewriting it once if it gives an answer away."""
    try:
        validate(req)
    except ValueError as exc:
        emit({"t": "error", "message": str(exc)})
        return
    guard = req.get("guard") or {}
    message = str(req.get("message") or "")
    note = None

    for attempt in range(2):
        checker = Checker(guard, message)
        stop = ("end", "end_turn", None)
        source = None
        try:
            source = fake_attempt(req, note, attempt) if fake else real_attempt(req, note)
            for item in source:
                if isinstance(item, tuple):
                    stop = item
                    break
                safe = checker.feed(item)
                if safe:
                    emit({"t": "text", "v": safe})
                if checker.tripped:
                    break
            if not checker.tripped:
                rest = checker.finish()
                if rest:
                    emit({"t": "text", "v": rest})
        except TutorError as exc:
            emit({"t": "error", "message": str(exc)})
            return
        except Exception as exc:  # noqa: BLE001  (every SDK error ends up as a message)
            emit({"t": "error", "message": _explain(exc) if not fake else str(exc)})
            return
        finally:
            # Leaving the stream early (a blocked draft) closes the connection to Anthropic.
            if source is not None:
                source.close()

        if checker.tripped:
            emit({"t": "reset", "why": checker.tripped})
            note = RETRY_NOTE.format(why=checker.tripped)
            continue

        _, stop_reason, category = stop
        if stop_reason == "refusal":
            emit({"t": "reset", "why": "refused"})
            kind = f" (category: {category})" if category else ""
            emit({"t": "error", "message": f"The model declined to answer that{kind}. Try asking it another way."})
            return
        if stop_reason == "max_tokens":
            emit({"t": "text", "v": "\n\n(The reply was cut off.)"})
        emit({"t": "done"})
        return

    emit({"t": "text", "v": BLOCKED_TWICE})
    emit({"t": "done"})


def run_check():
    """Asks Anthropic whether the key works. Retrieving a model's details is free."""
    try:
        client = _client()
        client.models.retrieve(MODEL)
        return {"ok": True}
    except TutorError as exc:
        return {"ok": False, "message": str(exc)}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "message": _explain(exc)}


def main(argv):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    fake = os.environ.get("SAT_TUTOR_FAKE") == "1"

    def emit(obj):
        sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
        sys.stdout.flush()

    command = argv[1] if len(argv) > 1 else ""
    if command == "check":
        emit({"ok": True} if fake else run_check())
        return 0
    if command == "chat":
        try:
            req = json.loads(sys.stdin.buffer.read().decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            emit({"t": "error", "message": "The request was not understood."})
            return 1
        run_chat(req, emit, fake=fake)
        return 0
    sys.stderr.write(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
