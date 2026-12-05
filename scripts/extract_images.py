"""Attach the PDF's sign images and intersection diagrams to their questions.

Each question block on a page runs from its "سؤال N" header down to the next
header. An image belongs to the block its vertical centre falls in. When a
question has two or more images that each line up with a different option
row, they are option images (e.g. "which sign means ...?"); otherwise they
are shown with the question.
"""
from __future__ import annotations

import io
import json
import re
import sys
from pathlib import Path

import pymupdf
from PIL import Image

HEADER = re.compile(r"(\d+)\s*سؤال|سؤال\s*(\d+)")
LABELS = {"أ": 0, "ب": 1, "ج": 2, "د": 3}

ROOT = Path(__file__).resolve().parent.parent
# Hand fixes for brackets the automatic pass cannot repair safely. They contain
# exam text, so they live in the git-ignored data/ folder, never in source.
# Format: {"<n>": {"question": "...", "options": {"<index>": "..."}}}
FIXES_PATH = ROOT / "data" / "text_fixes.json"


def load_text_fixes(path: Path = FIXES_PATH) -> dict[int, dict]:
    if not path.exists():
        print(f"note: {path} not found, skipping hand text fixes")
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    fixes: dict[int, dict] = {}
    for n, fix in raw.items():
        entry: dict = {}
        if "question" in fix:
            entry["question"] = fix["question"]
        if "options" in fix:
            entry["options"] = {int(i): t for i, t in fix["options"].items()}
        fixes[int(n)] = entry
    return fixes


def page_layout(page: pymupdf.Page):
    headers, labels, images = [], [], []
    for block in page.get_text("dict")["blocks"]:
        if block["type"] == 1:
            images.append(block["bbox"])
            continue
        for line in block["lines"]:
            text = "".join(s["text"] for s in line["spans"]).strip()
            y = line["bbox"][1]
            if "سؤال" in text:
                m = HEADER.search(text)
                if m:
                    headers.append((y, int(m.group(1) or m.group(2))))
            for span in line["spans"]:
                stripped = span["text"].replace(" ", "")
                if stripped in {"-" + k for k in LABELS} or stripped in {k + "-" for k in LABELS}:
                    labels.append((y, LABELS[stripped.strip("-")]))
    headers.sort()
    return headers, labels, images


def save_clip(page: pymupdf.Page, bbox, path: Path) -> None:
    pix = page.get_pixmap(clip=pymupdf.Rect(bbox), dpi=200, alpha=False)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    img.thumbnail((520, 520))
    img.save(path, "WEBP", quality=72, method=6)


def main(pdf_path: Path, questions_path: Path, out_json: Path, img_dir: Path) -> None:
    questions = {q["n"]: q for q in json.loads(questions_path.read_text(encoding="utf-8"))}
    for n, fix in load_text_fixes().items():
        if "question" in fix:
            questions[n]["question"] = fix["question"]
        for i, text in fix.get("options", {}).items():
            questions[n]["options"][i] = text

    img_dir.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(pdf_path)
    unassigned = []
    for page in doc:
        headers, labels, images = page_layout(page)
        if not images:
            continue
        for bbox in images:
            cy = (bbox[1] + bbox[3]) / 2
            owner = None
            for idx, (hy, n) in enumerate(headers):
                next_y = headers[idx + 1][0] if idx + 1 < len(headers) else 10_000
                if hy - 15 <= cy < next_y - 5:
                    owner = (n, hy, next_y)
            if owner is None:
                unassigned.append((page.number + 1, [round(v) for v in bbox]))
                continue
            n, hy, next_y = owner
            q = questions[n]
            q.setdefault("_imgs", []).append(bbox)
            q.setdefault("_labels", [l for l in labels if hy <= l[0] < next_y])
            q["_page"] = page.number

    stats = {"question_images": 0, "option_images": 0}
    for q in questions.values():
        boxes = q.pop("_imgs", None)
        labels = q.pop("_labels", [])
        pno = q.pop("_page", None)
        if not boxes:
            continue
        page = doc[pno]
        # nearest option row for each image
        nearest = []
        for b in boxes:
            cy = (b[1] + b[3]) / 2
            if labels:
                dist, opt = min((abs(cy - (ly + 6)), o) for ly, o in labels)
                nearest.append((opt, dist))
        aligned = {}
        for b, (opt, dist) in zip(boxes, nearest):
            names_a_sign = re.search(r"\d{3}", q["options"][opt]) is not None
            if dist < 30 and opt not in aligned and names_a_sign:
                aligned[opt] = b
        # option images only when several images line up with distinct options
        if len(aligned) >= 2:
            q["optionImages"] = [None] * 4
            for opt, b in aligned.items():
                name = f"{q['id']}-o{opt}.webp"
                save_clip(page, b, img_dir / name)
                q["optionImages"][opt] = name
                stats["option_images"] += 1
            rest = [b for b in boxes if all(b is not a for a in aligned.values())]
        else:
            rest = boxes
        if rest:
            q["images"] = []
            for k, b in enumerate(sorted(rest, key=lambda b: (b[1], -b[0]))):
                name = f"{q['id']}-{k}.webp"
                save_clip(page, b, img_dir / name)
                q["images"].append(name)
                stats["question_images"] += 1

    result = sorted(questions.values(), key=lambda q: q["n"])
    out_json.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(stats, "unassigned:", unassigned)


if __name__ == "__main__":
    main(*(Path(a) for a in sys.argv[1:5]))
