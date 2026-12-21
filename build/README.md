# Content & build

All portfolio/CV data lives in **`content/*.md`** (one file per item, YAML front matter).
The old master Excel is retired; a backup `.xlsx` is exported on every build.

## Editing (normal way)

1. Open **https://thirayume.github.io/admin/**
2. *Sign In Using Access Token* — a GitHub fine-grained token with **Contents: Read and write**
   on `thirayume/thirayume.github.io` only (or *Work with Local Repository* in Chrome/Edge, pointing at this folder).
3. Edit and **Save**. Each save is a commit to `main`.
4. GitHub Actions (`.github/workflows/build.yml`) then rebuilds `assets/data.js`, `assets/certs.js`
   and `cv/*.pdf`, commits them, and Pages publishes in ~2 minutes.
   Word files (`.docx`) and the Excel backup are attached to the Actions run as an artifact.

## Rules

- `include: false` hides an item; `order` sorts (smaller first, decimals allowed).
- Never put private data here: this repo is public. NDA client names, contract values, invitation-letter
  files/notes and unpublished letters stay in `cv_build/private/` on the local PC.
- Project links: live demos only — no private GitHub repo links.
- The designed résumé must stay at 2 pages; the build prints a warning if it grows.

## Local build (optional)

```
pip install -r build/requirements.txt
cd build && npm install && cd ..
python build/build_all.py --xlsx      # --no-pdf to skip PDFs
```

Outputs: `assets/data.js`, `assets/certs.js`, `cv/*.pdf`, `build/out/*.docx`, `build/out/CV_Content_Export.xlsx`.

## Files

| File | Role |
|---|---|
| `schema.py` | the one schema: md fields ⇄ old Excel columns ⇄ CMS fields |
| `content.py` | read/write md, convert to rows |
| `build_data.py` | md → `build/data.json`, `assets/data.js`, `assets/certs.js` (+ missing thumbnails) |
| `gen_fullcv.py`, `build.js`, `designed_docx.js`, `resume_html.js` | CV HTML/DOCX generators |
| `render_pdfs.py` | headless Edge/Chrome → `cv/*.pdf` |
| `export_xlsx.py` | md → Excel backup |
| `make_cms_config.py` | schema → `admin/config.yml` (run after changing `schema.py`) |

New certificates for the **All Certificates** page: upload the image in /admin → *All certificates (library)*,
or on the local PC drop the file into `cv_build/assets/certificates/` and run `python cv_build/build_cert_library.py`.
