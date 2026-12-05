"""Inline styles, scripts, the question bank and images into one offline HTML file."""
from __future__ import annotations

import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main(questions: Path, img_dir: Path, out: Path) -> None:
    bank = json.loads(questions.read_text(encoding="utf-8"))
    needed = set()
    for q in bank:
        needed.update(q.get("images", []))
        needed.update(n for n in q.get("optionImages", []) or [] if n)
    images = {}
    for name in sorted(needed):
        data = (img_dir / name).read_bytes()
        images[name] = "data:image/webp;base64," + base64.b64encode(data).decode("ascii")
    missing = needed - set(images)
    if missing:
        raise SystemExit(f"missing images: {sorted(missing)[:5]}")

    # keep only the fields the app uses
    slim = [
        {k: q[k] for k in ("id", "n", "question", "options", "correctIndex", "images", "optionImages") if k in q}
        for q in bank
    ]
    data_js = (
        "window.BANK=" + json.dumps(slim, ensure_ascii=False, separators=(",", ":")) + ";\n"
        "window.IMAGES=" + json.dumps(images, separators=(",", ":")) + ";"
    ).replace("</", "<\\/")

    src = ROOT / "src"
    html = (src / "index.html").read_text(encoding="utf-8")
    for marker, content in (
        ("/*__STYLES__*/", (src / "styles.css").read_text(encoding="utf-8")),
        ("/*__DATA__*/", data_js),
        ("/*__DOMAIN__*/", (src / "domain.js").read_text(encoding="utf-8")),
        ("/*__APP__*/", (src / "app.js").read_text(encoding="utf-8")),
    ):
        if marker not in html:
            raise SystemExit(f"marker {marker} not found")
        html = html.replace(marker, content)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size / 1e6:.2f} MB, {len(bank)} questions, {len(images)} images)")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
