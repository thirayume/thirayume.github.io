"""Research metrics + publication citations, pulled from open scholarly databases.

    python build/fetch_research.py            (run by build_all.py and CI before build_data.py)

Sources (all free, no key): OpenAlex (aggregates Crossref, PubMed, ORCID, DOAJ …) for citation counts, h-index and
i10-index; the public ORCID record as the list of works he has claimed. Google Scholar has no public API.

Writes assets/research.json:
  {updated, orcid, openalex, metrics:{works, citations, h_index, i10_index, by_year:[[year, cites], …]},
   cites:{"<key>": n},          # per publication on the site — key = DOI, or the normalised title
   extra:[{type, citation, year, link, cites}]}   # ORCID-linked works not yet in content/publications
build_data.py merges it into assets/data.js. If the network is down the previous file is kept as it is.
"""
import json, os, re, sys, datetime, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
import content

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "research.json")
ORCID = "0000-0001-6414-3607"
UA = {"User-Agent": "thirayume-portfolio-build (+https://thirayume.github.io)", "Accept": "application/json"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.load(r)


def norm(s):
    s = re.sub(r"<[^>]+>", " ", s or "").lower()
    return re.sub(r"[^a-z0-9ก-๙]+", " ", s).strip()


def doi_of(link):
    m = re.search(r"10\.\d{4,9}/\S+", link or "")
    return m.group(0).rstrip(".").lower() if m else ""


def key_for(link, citation):
    return doi_of(link) or norm(citation)[:80]


def short_name(display):
    parts = (display or "").split()
    if len(parts) < 2: return display or ""
    return parts[-1] + " " + "".join(p[0] for p in parts[:-1] if p[:1].isalpha())


def cite_text(w):
    names = [short_name(a["author"]["display_name"]) for a in (w.get("authorships") or [])]
    au = ", ".join(names[:6]) + (", et al" if len(names) > 6 else "")
    venue = (((w.get("primary_location") or {}).get("source") or {}).get("display_name")) or ""
    return "%s. (%s). %s.%s" % (au, w.get("publication_year") or "", (w.get("title") or "").rstrip("."), (" " + venue + ".") if venue else "")


def main():
    pubs = content.rows("Publications")
    author = get("https://api.openalex.org/authors/orcid:%s?select=id,works_count,cited_by_count,summary_stats,counts_by_year" % ORCID)
    sel = "doi,title,publication_year,cited_by_count,type,authorships,primary_location"
    works = get("https://api.openalex.org/works?per-page=200&select=%s&filter=author.orcid:%s" % (sel, ORCID))["results"]
    try:
        orcid_n = len(get("https://pub.orcid.org/v3.0/%s/works" % ORCID).get("group", []))
    except Exception:
        orcid_n = None

    cites, used = {}, set()
    for p in pubs:
        if str(p.get("Include", "Y")).upper() == "N": continue
        link, cit = p.get("Link") or "", p.get("Citation") or ""
        d, nc = doi_of(link), norm(cit)
        for i, w in enumerate(works):
            wd, wt = doi_of(w.get("doi")), norm(w.get("title"))[:60]
            if (d and wd == d) or (not d and len(wt) > 25 and wt in nc):
                cites[key_for(link, cit)] = max(cites.get(key_for(link, cit), 0), w.get("cited_by_count") or 0)
                used.add(i)

    have = {norm(p.get("Citation"))[:80] for p in pubs}
    extra = []
    for i, w in enumerate(works):
        if i in used or not w.get("title"): continue
        wt = norm(w["title"])[:60]
        if any(wt in h for h in have): continue   # same paper already listed under another wording
        extra.append({"type": "Journal" if w.get("type") in ("article", "review") else "Conference",
                      "citation": cite_text(w), "year": str(w.get("publication_year") or ""),
                      "link": w.get("doi") or "", "cites": w.get("cited_by_count") or 0})

    s = author.get("summary_stats") or {}
    data = {
        "updated": datetime.date.today().isoformat(), "orcid": ORCID, "openalex": author.get("id", ""),
        "sources": ["OpenAlex", "ORCID"], "orcid_works": orcid_n,
        "metrics": {"works": author.get("works_count"), "citations": author.get("cited_by_count"),
                    "h_index": s.get("h_index"), "i10_index": s.get("i10_index"),
                    "by_year": sorted([[c["year"], c["cited_by_count"]] for c in author.get("counts_by_year", [])])},
        "cites": cites, "extra": sorted(extra, key=lambda e: e["year"], reverse=True),
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    m = data["metrics"]
    print("research: %s works · %s citations · h-index %s · i10 %s · %d matched · %d new from ORCID/OpenAlex"
          % (m["works"], m["citations"], m["h_index"], m["i10_index"], len(cites), len(extra)))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:   # offline / API hiccup: keep the last snapshot, never fail the build
        print("research: fetch failed (%s) — keeping %s" % (e, "the previous snapshot" if os.path.isfile(OUT) else "no data"))
