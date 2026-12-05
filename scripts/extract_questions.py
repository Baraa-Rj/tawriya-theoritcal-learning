"""Extract the private-licence theory question bank from the PDF into JSON.

pdftotext -raw keeps each word intact but emits right-to-left runs in visual
order. We rebuild logical order per line by reversing the sequence of
direction runs, then parse "سؤال N" headers and أ/ب/ج/د option labels.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

RLE, PDF_MARK = "‫", "‬"
BIDI_MARKS = re.compile("[‎‏‪-‮⁦-⁩]")
HARAKAT = "ً-ْ"
LABELS = ["أ", "ب", "ج", "د"]
PAIRED = str.maketrans({"(": ")", ")": "(", "[": "]", "]": "["})


def logical_line(line: str) -> str:
    """Convert one pdftotext -raw line from visual to logical order."""
    chunks: list[str] = []
    i = 0
    while i < len(line):
        if line[i] == RLE:
            j = line.find(PDF_MARK, i)
            j = len(line) if j == -1 else j
            chunks.append(line[i + 1 : j])
            i = j + 1
        else:
            j = i
            while j < len(line) and line[j] != RLE:
                j += 1
            # split neutral/LTR text on spaces so words keep their own order
            chunks.extend(re.split(r"(\s+)", line[i:j]))
            i = j
    chunks = [c for c in chunks if c != ""]
    text = "".join(reversed(chunks))
    text = BIDI_MARKS.sub("", text)
    # visual order mirrors brackets; swap them back
    text = text.translate(PAIRED)
    # a tanween that ended up after punctuation belongs to the previous letter
    text = re.sub(rf"([.:،؟?!])([{HARAKAT}])", r"\2\1", text)
    return re.sub(r"\s+", " ", text).strip()


PRESENTATION_FORMS = re.compile("[ﭐ-﷿ﹰ-﻿]+")


def clean(text: str) -> str:
    # Arabic presentation forms (e.g. "ﻻ", "ﻼ") -> base letters
    text = PRESENTATION_FORMS.sub(lambda m: unicodedata.normalize("NFKC", m.group()), text)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"^[.:،\s]+", "", text)  # stray leading punctuation
    # brackets that came out mirrored, e.g. ")1(" -> "(1)"
    text = re.sub(r"\)([^()]{1,40})\(", r"(\1)", text)
    text = text.replace(".)", ").")
    return text.strip()


# Depending on the poppler version, the "سؤال N" cell and the "أ-" option label
# come out at the start or at the end of the logical line; accept both.
HEADER_START = re.compile(r"^سؤال\s*(\d+)\s*(.*)$")
HEADER_END = re.compile(r"^(.*?)\s*سؤال\s*(\d+)$")
LABEL_START = re.compile(r"^([أبجد])\s*-\s*(.*)$")
LABEL_END = re.compile(r"^(.*?)\s*([أبجد])\s*-$")


def match_header(line: str) -> tuple[int, str] | None:
    m = HEADER_START.match(line)
    if m:
        return int(m.group(1)), m.group(2)
    m = HEADER_END.match(line)
    if m:
        return int(m.group(2)), m.group(1)
    return None


def match_label(line: str) -> tuple[str, str] | None:
    m = LABEL_START.match(line)
    if m:
        return m.group(1), m.group(2)
    m = LABEL_END.match(line)
    if m:
        return m.group(2), m.group(1)
    return None


def parse(lines: list[str]) -> list[dict]:
    questions: list[dict] = []
    cur: dict | None = None
    field: str | None = None  # "q" or option label
    for raw in lines:
        line = logical_line(raw)
        if not line or line.startswith("بنك أسئلة الفحص النظري"):
            continue
        header = match_header(line)
        if header:
            cur = {"n": header[0], "q": header[1], "opts": {}}
            questions.append(cur)
            field = "q"
            continue
        if cur is None:
            continue
        label = match_label(line)
        if label and label[0] not in cur["opts"]:
            field = label[0]
            cur["opts"][field] = label[1]
            continue
        if field == "q":
            cur["q"] += " " + line
        elif field:
            cur["opts"][field] += " " + line
    return questions


def main(pdf: Path, out: Path) -> None:
    raw = subprocess.run(
        ["pdftotext", "-raw", str(pdf), "-"], capture_output=True, text=True, check=True
    ).stdout
    # keep page breaks so we know each question's page
    pages = raw.split("\f")
    result = []
    for pno, page_text in enumerate(pages, start=1):
        for q in parse(page_text.splitlines()):
            q["page"] = pno
            result.append(q)

    # questions can spill across pages: merge headerless continuations is not
    # needed here (every page starts with a header), but validate strictly.
    problems = []
    final = []
    for q in result:
        opts = [clean(q["opts"].get(k, "")) for k in LABELS]
        if any(not o for o in opts):
            problems.append((q["n"], "missing option", q["opts"].keys()))
        final.append(
            {
                "id": f"q{q['n']:03d}",
                "n": q["n"],
                "page": q["page"],
                "question": clean(q["q"]),
                "options": opts,
                "correctIndex": 0,  # bank lists the correct answer first (option أ)
            }
        )
    nums = [q["n"] for q in final]
    missing = sorted(set(range(1, max(nums) + 1)) - set(nums))
    dupes = sorted({n for n in nums if nums.count(n) > 1})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(final, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"questions={len(final)} missing={missing} dupes={dupes} problems={len(problems)}")
    for p in problems[:20]:
        print("  ", p)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
