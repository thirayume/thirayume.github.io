# -*- coding: utf-8 -*-
"""Single schema for the CV/portfolio content.

One table drives everything:
  * content/<folder>/*.md   (front matter = one record)   <- edited in /admin (Sveltia CMS)
  * build/content.py        md  -> Excel-shaped rows       (build_data.py consumes these)
  * build/export_xlsx.py    md  -> .xlsx backup            (same sheets/columns as the old master Excel)
  * build/make_cms_config.py -> admin/content/config.yml

Each field: (excel_header, key, widget, label)
  widget: string | text | number | bool | list (list of strings) | links | image | images (list of images) | select:<a>,<b>
Private columns of the old Excel (Projects.Client, Documents.File/Notes/Confirm) are NOT in this schema:
they stay in the local, non-public file  cv_build/private/private_fields.json.
"""

def F(header, widget="string", label=None, key=None):
    k = key or "".join(ch if ch.isalnum() else "_" for ch in header.lower()).strip("_").replace("__", "_")
    return {"header": header, "key": k, "widget": widget, "label": label or header.replace("_", " ")}

ORDER = F("Order", "number", "Order (smaller = first)")
INCLUDE = F("Include", "bool", "Show")

# folder collections: sheet -> spec
COLLECTIONS = {
  "Education": {"folder": "education", "label": "Education", "summary": "{{degree_en}}", "fields": [
      ORDER, INCLUDE, F("Degree_EN"), F("Degree_TH"), F("Institution_EN"), F("Institution_TH"), F("Year"),
      F("Detail_EN", "text"), F("Detail_TH", "text")]},
  "Experience": {"folder": "experience", "label": "Experience", "summary": "{{title_en}} — {{org_en}}", "fields": [
      ORDER, INCLUDE, F("Title_EN"), F("Title_TH"), F("Org_EN"), F("Org_TH"), F("Period"),
      F("Bullets_EN", "list", "Bullets (EN)"), F("Bullets_TH", "list", "Bullets (TH)")]},
  "Consulting_Advisory": {"folder": "consulting", "label": "Consulting & Advisory", "summary": "{{role_en}} — {{client_program}}", "fields": [
      ORDER, INCLUDE, F("Role_EN"), F("Role_TH"), F("Client_Program", label="Client / Program"), F("Topic_EN", "text"), F("Topic_TH", "text"),
      F("Period"), F("Note")]},
  "Speaking": {"folder": "speaking", "label": "Speaking", "summary": "{{date}} — {{organizer_en}}", "fields": [
      ORDER, INCLUDE, F("Date", label="Date (e.g. 10 Sep 2025)"), F("Event_EN"), F("Event_TH"), F("Organizer_EN"), F("Organizer_TH"),
      F("Topic_EN", "text"), F("Topic_TH", "text"), F("Location"), F("Role"), F("Status"),
      F("Docs", "links", "Invitation letters (label + file, e.g. assets/docs/invitations/x.pdf) — redact phone numbers first")]},
  "Speaking_Topics": {"folder": "speaking-topics", "label": "Speaking topics", "summary": "{{topic_en}}", "fields": [
      ORDER, INCLUDE, F("Topic_EN"), F("Topic_TH")]},
  "Government_Clients": {"folder": "gov-clients", "label": "Government clients", "summary": "{{name_en}}", "fields": [
      ORDER, INCLUDE, F("Name_EN"), F("Name_TH")]},
  "Publications": {"folder": "publications", "label": "Publications", "summary": "{{year}} · {{citation}}", "fields": [
      ORDER, F("Type", "select:Journal,Conference,National"), INCLUDE, F("Citation", "text"), F("Year"), F("Link"),
      F("Featured", "bool", "Featured publication")]},
  "Projects": {"folder": "projects", "label": "Projects", "summary": "{{category}} · {{name}}", "fields": [
      F("Category", "select:GeoAI & Spatial Data,AI & Healthcare,Cybersecurity,Enterprise & FinTech,Global / PEZZ,Mobile & Web,Research & Systems,Community"),
      ORDER, INCLUDE, F("Name"), F("Desc_EN", "text"), F("Desc_TH", "text"), F("Tags", "list", "Tags"),
      F("Access", "select:public,private", "Access (public = show links / private = not open to the public)"),
      F("Link", "links", "Links (label + URL) — first = main button"), F("Featured", "bool", "Featured project"),
      F("Image", "image", "Cover screenshot (16:9)"), F("Gallery", "images", "More screenshots (opened from the cover)")]},
  "Honors": {"folder": "honors", "label": "Honors & awards", "summary": "{{year}} · {{title_en}}", "fields": [
      ORDER, INCLUDE, F("Year"), F("Type", "select:Award,Judge,Invited Speaker,Recognition"), F("Title_EN"), F("Title_TH"),
      F("Org_EN"), F("Org_TH"), F("Ref", label="Reference / certificate")]},
  "Skills": {"folder": "skills", "label": "Skills", "summary": "{{group_en}}", "fields": [
      ORDER, INCLUDE, F("Group_EN"), F("Group_TH"), F("Items", "text")]},
  "Certifications": {"folder": "certifications", "label": "Certifications (CV)", "summary": "{{name_en}}", "fields": [
      ORDER, INCLUDE, F("Name_EN"), F("Name_TH"), F("Ref", label="Reference / ID")]},
  "Memberships": {"folder": "memberships", "label": "Memberships", "summary": "{{role_en}} — {{org_en}}", "fields": [
      ORDER, INCLUDE, F("Role_EN"), F("Role_TH"), F("Org_EN"), F("Org_TH")]},
  "Gallery": {"folder": "gallery", "label": "Gallery", "summary": "{{category}} · {{title_en}}", "fields": [
      ORDER, INCLUDE, F("UseIn", "select:Web,CV,Both", "Use in"), F("Category"), F("File", "image", "Image"),
      F("Title_EN", "text"), F("Title_TH", "text"), F("Caption_EN", "text"), F("Caption_TH", "text")]},
  "Services": {"folder": "services", "label": "Services (hire me as…)", "summary": "{{icon}} {{role_en}}", "fields": [
      ORDER, INCLUDE, F("Icon", label="Icon (emoji)"), F("Role_EN"), F("Role_TH"), F("For_EN", "text", "Who it is for (EN)"), F("For_TH", "text", "Who it is for (TH)"),
      F("Bullets_Deliver_EN", "list", "What you get (EN)"), F("Bullets_Deliver_TH", "list", "What you get (TH)"),
      F("Bullets_Proof_EN", "list", "Proof — real work (EN)"), F("Bullets_Proof_TH", "list", "Proof — real work (TH)"), F("Tags", "list", "Tags")]},
  "Stats": {"folder": "stats", "label": "Hero stats", "summary": "{{number}} {{label_en}}", "fields": [
      ORDER, INCLUDE, F("Number"), F("Label_EN"), F("Label_TH")]},
  "Expertise": {"folder": "expertise", "label": "Expertise cards", "summary": "{{icon}} {{title_en}}", "fields": [
      ORDER, INCLUDE, F("Icon"), F("Title_EN"), F("Title_TH"), F("Desc_EN", "text"), F("Desc_TH", "text"), F("Tags")]},
  "Hubs": {"folder": "hubs", "label": "Knowledge hubs & sub-sites", "summary": "{{status}} · {{name_en}}", "fields": [
      ORDER, INCLUDE, F("Name_EN"), F("Name_TH"), F("URL", label="URL (e.g. /MyCourse/)"), F("Desc_EN", "text"), F("Desc_TH", "text"),
      F("Status", "select:live,soon", "Status (live / soon)"), F("Icon", label="Icon (emoji)"),
      F("Link", "links", "Sub-links (label + URL)")]},
}

# Profile sheet (Key/Value) -> content/profile.md ; Site sheet (Key/EN/TH) -> content/site.md
PROFILE_KEYS = ["name_en", "name_th", "headline_en", "headline_th", "summary_en", "summary_th", "phone", "email", "email2",
                "website", "linkedin", "orcid", "location_en", "location_th", "photo", "languages_en", "languages_th",
                "github1", "github2"]
SITE_KEYS = ["hero_kicker", "hero_iam", "hero_justa", "rotor", "hero_lead", "cta_talk", "cta_cv", "about_title", "about_p1",
             "about_p2", "contact_title", "contact_sub", "fact_education", "fact_focus", "fact_status",
             "services_title", "services_sub", "services_steps", "availability_title", "availability_sub", "calendar_url"]
LONG_KEYS = {"summary_en", "summary_th", "hero_lead", "about_p1", "about_p2", "contact_sub", "services_sub", "services_steps", "availability_sub"}

# All-certificates library (not in the old Excel): content/cert-library/*.md
CERT_LIBRARY = {"folder": "cert-library", "label": "All certificates (library)", "summary": "{{date}} · {{issuer}} · {{title}}", "fields": [
    F("Include", "bool", "Show on the All Certificates page"), F("Date", label="Date (YYYY-MM-DD, YYYY-MM or YYYY)"),
    F("Issuer"), F("Title"), F("Category", "select:Technology & AI,Health & Research,Teaching & Education,Business & Marketing,Awards & Roles,Other"),
    F("Thumb", "image", "Thumbnail"), F("Image", "image", "Full image"),
    F("Source", "hidden", "Original file (local)")]}
