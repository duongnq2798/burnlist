"""Build Burnlist-judge-guide.pdf from the documents in this repository.

    pip install markdown playwright && playwright install chromium
    npm ci --prefix docs/diagrams                 # the fonts
    python docs/judge-guide/build_guide.py
"""

import base64
import html
import re
import tempfile
from pathlib import Path

import markdown
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).with_name("Burnlist-judge-guide.pdf")
REPO = "https://github.com/duongnq2798/burnlist"
BLOB = REPO + "/blob/main/"
RAW = "https://raw.githubusercontent.com/duongnq2798/burnlist/main/docs/"
PARTS = [
    ("The project", "docs/DEVPOST.md"),
    ("User guide", "docs/USER_GUIDE.md"),
    ("Architecture", "docs/ARCHITECTURE.md"),
    ("Method and limits", "docs/METHOD.md"),
    ("How AI was used", "AI_SHOWCASE.md"),
]
shown = {"hero"}  # on the cover


def data_uri(path: Path) -> str:
    kind = "svg+xml" if path.suffix == ".svg" else "png"
    return f"data:image/{kind};base64," + base64.b64encode(path.read_bytes()).decode()


def convert(rel: str) -> str:
    source = ROOT / rel
    text = source.read_text(encoding="utf-8")
    if rel.endswith("DEVPOST.md"):
        text = text.split("<!-- story:start -->")[1].split("<!-- story:end -->")[0]
        text = re.sub(r"^- [^\w\s*]+ ", "- ", text, flags=re.M)  # the emoji of the link list
        text = re.sub(r"!\[([^\]]*)\]\(" + re.escape(RAW) + r"(?:diagrams/png/([\w-]+)|screenshots/([\w-]+))\.png\)",
                      lambda m: f'<img src="{"diagrams/" + m[2] + ".svg" if m[2] else "screenshots/" + m[3] + ".png"}" alt="{html.escape(m[1])}">', text)
    else:
        text = re.sub(r"^# .+\n", "", text, count=1)

    def image(m: re.Match) -> str:
        path = ROOT / "docs" / m[1]
        if path.stem in shown:
            return "" if path.stem == "hero" else '<span class="ref">(Picture shown earlier in this guide.)</span>'
        shown.add(path.stem)
        return f'<img src="{data_uri(path)}">'

    def link(m: re.Match) -> str:
        url = m[1]
        if re.match(r"https?:", url):
            return m[0]
        file, _, anchor = url.partition("#")
        target = (source.parent / file).resolve().relative_to(ROOT).as_posix() if file else rel
        return f'href="{BLOB}{target}{"#" + anchor if anchor else ""}"'

    page = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])
    page = re.sub(r'href="([^"]+)"', link, page)
    return re.sub(r'<img [^>]*?src="([\w/-]+\.(?:svg|png))"[^>]*>', image, page)


CSS = """@page{size:A4;margin:17mm 16mm 18mm}*{box-sizing:border-box}
body{font:10pt/1.5 Inter,'Segoe UI',sans-serif;color:#18202b;margin:0}
h1{font:600 25pt/1.1 Barlow,'Arial Narrow',sans-serif;margin:0 0 12pt;border-top:3px solid #e2701b;padding-top:9pt}
h2{font:600 16pt/1.2 Barlow,'Arial Narrow',sans-serif;margin:16pt 0 5pt;break-after:avoid}h3{font-size:11.2pt;margin:12pt 0 3pt;break-after:avoid}
p,ul,ol{margin:5pt 0}li{margin:2pt 0}img{width:100%;margin:7pt 0;break-inside:avoid;display:block}
table{border-collapse:collapse;width:100%;font-size:8.9pt;margin:7pt 0}td,th{border-bottom:1px solid #d5dae1;padding:3.5pt 6pt 3.5pt 0;text-align:left;vertical-align:top}
tr{break-inside:avoid}th{border-bottom:1.5px solid #18202b}
code{font:8.6pt Mono,Consolas,monospace;background:#eef1f5;padding:.5pt 2.5pt;border-radius:3px;overflow-wrap:break-word}
pre{background:#eef1f5;padding:7pt 9pt;border-radius:6px;white-space:pre-wrap;break-inside:avoid}pre code{padding:0;background:none}
a{color:#2f5fd0;text-decoration:none}section{break-before:page}.cover img{margin:0 0 14pt}p:has(+ p > img){break-after:avoid}
.ref{color:#66707e;font-size:9pt}ol.toc{padding-left:16pt}"""


def main() -> None:
    links = [
        ("Try the board online, nothing to install", "https://burnlist.maatonbase.workers.dev/example/"),
        ("Demo video (2:33)", "https://youtu.be/Fcey_B5Mzmw"),
        ("Source code (MIT)", REPO),
        ("Install steps", REPO + "#run-it"),
        ("The example plan as a file", BLOB + "docs/examples/example-plan.json"),
        ("AI workflow story (bonus)", BLOB + "AI_SHOWCASE.md"),
        ("JetBrains session log", BLOB + "docs/JETBRAINS.md"),
        ("Every JetBrains Air prompt", BLOB + "docs/air/PROMPTS.md"),
        ("Devpost page", "https://devpost.com/software/burnlist"),
    ]
    rows = "".join(f'<tr><td>{t}</td><td><a href="{u}">{u.removeprefix("https://")}</a></td></tr>' for t, u in links)
    toc = "".join(f'<li><a href="#p{i}">{t}</a></li>' for i, (t, _) in enumerate(PARTS, 1))
    body = (
        f'<div class="cover"><img src="{data_uri(ROOT / "docs/diagrams/hero.svg")}">'
        "<p><b>Judge guide.</b> Cloud9 × JetBrains Sky's The Limit Hackathon 2026, Category 2 (League of Legends). "
        "Everything needed to judge Burnlist in one file; the same documents are in the repository.</p>"
        f"<h2>Links</h2><table>{rows}</table><h2>Contents</h2><ol class=\"toc\">{toc}</ol></div>"
    )
    body += "".join(f'<section id="p{i}"><h1>{i}. {t}</h1>{convert(p)}</section>' for i, (t, p) in enumerate(PARTS, 1))

    fonts = ROOT / "docs/diagrams/node_modules/@fontsource-variable"
    barlow = ROOT / "docs/diagrams/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2"
    faces = "".join(
        f"@font-face{{font-family:{name};font-weight:{weight};src:url(data:font/woff2;base64,{base64.b64encode(p.read_bytes()).decode()})}}"
        for name, weight, p in [
            ("Inter", "100 900", fonts / "inter/files/inter-latin-wght-normal.woff2"),
            ("Mono", "100 800", fonts / "jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2"),
            ("Barlow", "600", barlow),
        ]
    )
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        page_file = Path(tmp) / "guide.html"
        page_file.write_text(
            f'<!doctype html><html lang="en"><meta charset="utf-8"><title>Burnlist: judge guide</title><style>{faces}{CSS}</style><body>{body}',
            encoding="utf-8")
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(page_file.as_uri())
        page.evaluate("document.fonts.ready")
        page.pdf(path=str(OUT), prefer_css_page_size=True, print_background=True, display_header_footer=True,
                 header_template="<span></span>",
                 footer_template="<div style='font-size:7.5pt;width:100%;padding:0 16mm;color:#777;display:flex;"
                 "justify-content:space-between'><span>Burnlist judge guide</span><span class='pageNumber'></span></div>")
        browser.close()
    print(OUT, OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
