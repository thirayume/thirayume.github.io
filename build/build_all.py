# -*- coding: utf-8 -*-
"""Rebuild the website data + CV documents from content/*.md.

  python build/build_all.py            # data + CV html/docx + PDFs
  python build/build_all.py --no-pdf   # skip PDF printing
  python build/build_all.py --xlsx     # also export build/out/CV_Content_Export.xlsx (backup)

Same steps run in GitHub Actions (.github/workflows/build.yml) after every edit in /admin.
"""
import os, sys, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("PYTHONIOENCODING", "utf-8")
PY = sys.executable

STEPS = [
    ("research metrics (OpenAlex + ORCID) -> assets/research.json", [PY, "fetch_research.py"]),
    ("content -> data.json + assets/data.js + assets/certs.js", [PY, "build_data.py"]),
    ("full CV html", [PY, "gen_fullcv.py"]),
    ("full CV + ATS resume .docx", ["node", "build.js"]),
    ("designed resume .docx", ["node", "designed_docx.js"]),
    ("designed resume html", ["node", "resume_html.js"]),
]


def run(label, cmd):
    print("==>", label, flush=True)
    r = subprocess.run(cmd, cwd=HERE)
    if r.returncode:
        sys.exit("FAILED: %s" % label)


def main():
    args = set(sys.argv[1:])
    for label, cmd in STEPS:
        run(label, cmd)
    if "--no-pdf" not in args:
        run("PDFs -> /cv", [PY, "render_pdfs.py"])
    if "--xlsx" in args:
        run("xlsx backup export", [PY, "export_xlsx.py"])
    print("DONE")


if __name__ == "__main__":
    main()
