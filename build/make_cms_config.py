# -*- coding: utf-8 -*-
"""schema.py -> admin/content/config.yml (Sveltia CMS). Run after changing schema.py:  python build/make_cms_config.py"""
import os, yaml
from schema import COLLECTIONS, PROFILE_KEYS, SITE_KEYS, LONG_KEYS, CERT_LIBRARY

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# where uploaded images go, per collection (value saved in md = public_folder/<file>, relative to /assets)
MEDIA = {"projects": ("/assets/projects", "projects"), "gallery": ("/assets/gallery", "gallery")}
FIELD_MEDIA = {("cert-library", "thumb"): ("/assets/certs/thumb", "certs/thumb"),
               ("cert-library", "image"): ("/assets/certs/full", "certs/full")}
IDENT = {"projects": "name", "cert-library": "title", "publications": "citation", "documents": "organizer", "gallery": "title_en"}
HINTS = {"include": "ปิดเพื่อซ่อนรายการนี้ (Hide when off)",
         "order": "เลขน้อยแสดงก่อน ใช้ทศนิยมได้ เช่น 0.5",
         "bullets_en": "One bullet per item", "bullets_th": "หนึ่งบรรทัดต่อหนึ่งข้อ",
         "link": "Live demo / site links — the first one is the main 'Try it' button. Leave the label empty for the default. Never link private GitHub repos. "
                 "For a system that is not open to the public set Access = private and keep its URLs ONLY in cv_build/private/private_fields.json → projects_links (this repo is public).",
         "access": "public = show the links · private = production system, the card shows 'not open to the public' and no links",
         "gallery": "Extra screenshots, shown in the lightbox after the cover image",
         "image": "16:9 screenshot. No personal data, PINs or IDs in the picture.",
         "featured": "Featured items show first with a ★ badge",
         "thumb": "Optional — generated automatically from the full image when empty"}


def field(f, folder):
    w = f["widget"]; d = {"name": f["key"], "label": f["label"], "required": False}
    if w in ("string", "text"):
        d["widget"] = w
    elif w == "number":
        d.update(widget="number", value_type="float")
    elif w == "bool":
        d.update(widget="boolean", default=(f["header"] == "Include"))
    elif w == "list":
        d.update(widget="list")
    elif w == "links":
        d.update(widget="list", fields=[{"name": "label", "label": "Label", "widget": "string", "required": False},
                                        {"name": "url", "label": "URL", "widget": "string"}])
    elif w == "images":
        d.update(widget="list", field={"name": "image", "label": "Image", "widget": "image"})
    elif w == "image":
        d["widget"] = "image"
        if (folder, f["key"]) in FIELD_MEDIA:
            d["media_folder"], d["public_folder"] = FIELD_MEDIA[(folder, f["key"])]
    elif w.startswith("select:"):
        d.update(widget="select", options=w.split(":", 1)[1].split(","))
    elif w == "hidden":
        d["widget"] = "hidden"; d.pop("required")
    if f["key"] in HINTS:
        d["hint"] = HINTS[f["key"]]
    return d


def collection(name, spec):
    folder = spec["folder"]
    keys = [f["key"] for f in spec["fields"]]
    ident = IDENT.get(folder) or next((k for k in keys if k not in ("order", "include", "type", "category", "useIn", "usein", "date", "year")), keys[0])
    c = {"name": folder.replace("-", "_"), "label": spec["label"], "folder": "content/" + folder, "extension": "md",
         "format": "frontmatter", "create": True, "slug": "{{slug}}", "identifier_field": ident, "summary": spec["summary"],
         "fields": [field(f, folder) for f in spec["fields"]]}
    sort = [k for k in ("order", "date", "year", ident) if k in keys]
    if sort:
        c["sortable_fields"] = {"fields": sort, "default": {"field": sort[0], "direction": "descending" if sort[0] == "date" else "ascending"}}
    if "category" in keys:
        c["view_groups"] = [{"label": "Category", "field": "category"}]
    if folder in MEDIA:
        c["media_folder"], c["public_folder"] = MEDIA[folder]
    thumb = {"projects": "image", "gallery": "file", "cert-library": "thumb"}.get(folder)
    if thumb:
        c["thumbnail"] = thumb
    for f in c["fields"]:
        if f["name"] == ident and f.get("widget") == "string":
            f["required"] = True
    return c


profile_fields = [{"name": k, "label": k.replace("_", " "), "widget": "text" if k in LONG_KEYS else "string", "required": False} for k in PROFILE_KEYS]
site_fields = [{"name": k, "label": k.replace("_", " "), "widget": "object", "required": False,
                "hint": "rotor: separate phrases with |" if k == "rotor" else None,
                "fields": [{"name": l, "label": l.upper(), "widget": "text" if k in LONG_KEYS else "string", "required": False} for l in ("en", "th")]}
               for k in SITE_KEYS]
for f in site_fields:
    if f["hint"] is None: del f["hint"]

ORDER = ["Projects", "Honors", "Speaking", "Certifications", "Publications", "Experience", "Consulting_Advisory", "Education",
         "Skills", "Memberships", "Speaking_Topics", "Government_Clients", "Services", "Gallery", "Stats", "Expertise", "Hubs"]
cfg = {
    "backend": {"name": "github", "repo": "thirayume/thirayume.github.io", "branch": "main",
                # "Sign In with GitHub" goes through this Cloudflare Worker (sveltia-cms-auth); it holds the app secret.
                "base_url": "https://sveltia-cms-auth.thirayu-m.workers.dev",
                "commit_messages": {"create": "content: create {{collection}} \u201c{{slug}}\u201d",
                                    "update": "content: update {{collection}} \u201c{{slug}}\u201d",
                                    "delete": "content: delete {{collection}} \u201c{{slug}}\u201d",
                                    "uploadMedia": "content: upload \u201c{{path}}\u201d",
                                    "deleteMedia": "content: delete \u201c{{path}}\u201d"}},
    "site_url": "https://thirayume.github.io",
    "display_url": "https://thirayume.github.io",
    "logo": {"src": "/android-chrome-192x192.png"},
    "media_folder": "assets/uploads",
    "public_folder": "uploads",
    "collections": [{"name": "settings", "label": "Profile & website text", "editor": {"preview": False}, "files": [
        {"name": "profile", "label": "Profile (name, contact, summary)", "file": "content/profile.md", "format": "frontmatter", "fields": profile_fields},
        {"name": "site", "label": "Website text (hero, about, contact)", "file": "content/site.md", "format": "frontmatter", "fields": site_fields}]}]
    + [collection(n, COLLECTIONS[n]) for n in ORDER]
    + [collection("cert_library", CERT_LIBRARY)],
}
for c in cfg["collections"]:
    c.setdefault("editor", {"preview": False})

os.makedirs(os.path.join(ROOT, "admin", "content"), exist_ok=True)
with open(os.path.join(ROOT, "admin", "content", "config.yml"), "w", encoding="utf-8", newline="\n") as fh:
    fh.write("# GENERATED by build/make_cms_config.py from build/schema.py — edit those, not this file.\n")
    yaml.safe_dump(cfg, fh, allow_unicode=True, sort_keys=False, width=140)
print("wrote admin/content/config.yml with", len(cfg["collections"]), "collections")
