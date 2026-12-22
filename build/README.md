# Content & build

All portfolio/CV data lives in **`content/*.md`** (one file per item, YAML front matter).
The old master Excel is retired; a backup `.xlsx` is exported on every build.

## Editing (normal way)

1. Open **https://thirayume.github.io/admin/** (admin hub, Google sign-in) → *Website content*, or go straight to **https://thirayume.github.io/admin/content/**
2. *Sign In with GitHub* (via the `sveltia-cms-auth` Cloudflare Worker set as `base_url`; the GitHub App must be
   installed on `thirayume/thirayume.github.io`), or *Sign In Using Access Token* (or *Work with Local Repository* in Chrome/Edge, pointing at this folder).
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
| `make_cms_config.py` | schema → `admin/content/config.yml` (run after changing `schema.py`) |

New certificates for the **All Certificates** page: upload the image in /admin → *All certificates (library)*,
or on the local PC drop the file into `cv_build/assets/certificates/` and run `python cv_build/build_cert_library.py`.

## Dynamic "years of experience"
Write `{{years}}` in any content field instead of a fixed number — it means full years since the first job
(May 2008, the GAS2008 project). `{{years:2009}}` or `{{years:2009-05}}` counts from another start.
The website resolves the tokens live in the browser (index.html), so the figure moves on by itself every May;
`build_data.py` resolves them into `build/data.json` for the CV/résumé generators (re-render PDFs to refresh).
Examples: stats number `'{{years}}+'` → 18+ · "Over {{years}} years" · "กว่า {{years}} ปี".
The count is month-precise: it goes up on 1 May each year (Apr 2027 → 18, May 2027 → 19).

## PDFs always follow the current content
Every push to `content/**` (an /admin save is a push) runs `.github/workflows/build.yml`, which rebuilds `data.js` and
re-renders `cv/*.pdf` from the templates. The same workflow also runs every Monday (08:00 Bangkok) so time-based text
such as `{{years}}` and the citation numbers move on without a content edit. GitHub pauses scheduled workflows after
60 days without repository activity — re-enable it under *Actions* if that happens, or run it by hand (*Run workflow*).
The 2-page designed résumé shows a compact stack (first 5 items of each group, no parenthetical detail) and only the
speaker / trainer / presenter rows; the full CV keeps everything. `render_pdfs.py` warns if a résumé spills past 2 pages.

## Invitation letters on the speaking list
*Speaking & training* entries have a **Docs** field (label + file). Put the PDF in `assets/docs/invitations/` and link it,
e.g. `Invitation letter = assets/docs/invitations/2025-08-vu-smart-public-health.pdf`. Before publishing a letter, black
out staff mobile numbers, personal e-mails, meeting IDs/passwords and anything financial, and export it image-only
(so no text survives under the boxes). Entries with and without a letter stay in one list.

## Services ("Hire me as…")
`content/services/*.md` — one card per role (icon, role, who it is for, what you get, proof from real work, tags).
Section heading, intro, the 4 engagement steps (`A — detail | B — detail | …`) and the calendar URL are in `content/site.md`
(`services_*`, `availability_*`, `calendar_url`). The calendar must stay shared as *free/busy only* in Google Calendar.

## Research metrics (automatic)
`build/fetch_research.py` reads the works linked to ORCID 0000-0001-6414-3607 from **OpenAlex** (which aggregates Crossref,
PubMed, ORCID …) and writes `assets/research.json`: citations, h-index, i10-index, citations per year, a "cited by" count per
publication (matched by DOI, or by title when there is no DOI) and any ORCID-linked paper that is not yet in
`content/publications` (added to the list and the CV automatically). The website also refreshes the four numbers live from
OpenAlex when the Research section scrolls into view. Google Scholar has no public API, so its numbers can't be pulled.
If a paper is matched wrongly, give it its DOI in /admin → Publications; if a new paper shows up twice, write its exact title.
