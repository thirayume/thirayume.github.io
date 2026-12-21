# -*- coding: utf-8 -*-
"""Print the CV/resume HTML in build/out/ to PDF straight into /cv (headless Edge or Chrome).
Works on Windows (Edge/Chrome) and Linux CI (google-chrome / chromium). Override with env BROWSER=<path>."""
from pathlib import Path
import os, shutil, subprocess, tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / "out"
CV = ROOT / "cv"

JOBS = [
    ("CV_en.html", "Thirayu_Meererksom_CV_EN.pdf"),
    ("CV_th.html", "Thirayu_Meererksom_CV_TH.pdf"),
    ("Resume_Designed_EN.html", "Thirayu_Meererksom_Resume_Designed_EN.pdf"),
    ("Resume_Designed_TH.html", "Thirayu_Meererksom_Resume_Designed_TH.pdf"),
]
# the designed resume is laid out for exactly 2 pages
MAX_PAGES = {"Thirayu_Meererksom_Resume_Designed_EN.pdf": 2, "Thirayu_Meererksom_Resume_Designed_TH.pdf": 2}


def find_browser():
    env = os.environ.get("BROWSER")
    if env and Path(env).is_file():
        return env
    cands = [
        Path(os.environ.get("PROGRAMFILES(X86)", r"C:\Program Files (x86)")) / "Microsoft/Edge/Application/msedge.exe",
        Path(os.environ.get("PROGRAMFILES", r"C:\Program Files")) / "Google/Chrome/Application/chrome.exe",
    ]
    for c in cands:
        if c.is_file():
            return str(c)
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"):
        p = shutil.which(name)
        if p:
            return p
    raise FileNotFoundError("No Edge/Chrome found; set BROWSER=<path to browser>")


def page_count(pdf):
    try:
        import pymupdf as fitz
    except ImportError:
        try:
            import fitz
        except ImportError:
            from pypdf import PdfReader
            return len(PdfReader(str(pdf)).pages)
    return fitz.open(str(pdf)).page_count


def render(browser, src, dest):
    if not src.is_file():
        raise FileNotFoundError(src)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="thirayu-cv-", ignore_cleanup_errors=True) as profile:
        staged = Path(profile) / dest.name
        args = [browser, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--no-sandbox",
                "--virtual-time-budget=8000", "--user-data-dir=" + profile, "--print-to-pdf=" + str(staged), src.as_uri()]
        result = subprocess.run(args, capture_output=True, text=True, errors="replace", timeout=180)
        if result.returncode or not staged.is_file() or staged.stat().st_size == 0:
            raise RuntimeError("PDF rendering failed for %s: %s" % (src.name, result.stderr[-2000:]))
        if staged.read_bytes()[:5] != b"%PDF-":
            raise RuntimeError("Invalid PDF output for " + src.name)
        tmp = dest.with_name(dest.name + ".part")      # same-drive copy, then atomic swap
        shutil.copyfile(staged, tmp)
        os.replace(tmp, dest)
    n = page_count(dest)
    print("  printed %s (%d pages)" % (dest.relative_to(ROOT), n))
    if dest.name in MAX_PAGES and n > MAX_PAGES[dest.name]:
        print("::warning::%s has %d pages (layout expects %d) — shorten the content" % (dest.name, n, MAX_PAGES[dest.name]))


def main():
    browser = find_browser()
    print("  browser:", browser)
    for src, pdf in JOBS:
        render(browser, OUT / src, CV / pdf)


if __name__ == "__main__":
    main()
