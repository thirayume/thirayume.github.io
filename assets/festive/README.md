# Festive days

| File | Job |
|---|---|
| `calendar.js` | Dates, rules and wording. Pure functions, always Bangkok time (UTC+7) |
| `art.js` | SVG sprites, portrait costumes, greeting-card pictures |
| `wear-neon.webp` / `wear-silk.webp` | Thai outfits cut from the owner's photos, fitted to `portrait.webp`: neon for Songkran and Loy Krathong, silk for formal days. Refit them if the portrait changes |
| `festive.js` / `festive.css` | The effects, greeting card, countdown, royal pop-up, preview mode |
| `../../admin/festive.js` | Admin tab: preview, approve, suspend, edit text, revision notes |

Control lives in Neon (`site_festive_control`, `site_festive_review`; DDL in MyCourse `db/schema.sql`).
Visitors re-read it every minute. If it cannot be read: last known control, else ordinary days show and royal days stay hidden.

## Rules
- Ordinary fixed days publish themselves every year. Colours, greeting and sprites rotate by year.
- Royal days, and lunar days marked as estimates, need approval in the admin tab **every year**.
- Editing the text of a royal day clears its approval.
- On a royal day no playful effect runs, even while the royal day is unapproved. Only `calm` days may accompany it.
- Royal pop-ups carry no generated likeness, emblem, animation or sales text.

The Children's Day boy (`boyArt`) is a drawing, not a photo of the owner.

## Every year
1. Before December, check the next year in `MOVING` (`calendar.js`) against the official calendar, then add the year to `CONFIRMED`.
   The table ends at 2030; a year without a row simply skips its lunar days. Do not use `Intl` Chinese dates: ICU is wrong for 2027 and 2030.
2. Check in-lieu holidays against the cabinet announcement.
3. Compare royal names and wording with that year's official announcement, then approve in the admin tab.

## Sources checked (December 2026)
- 12 August, after the passing of Queen Sirikit: https://www.thaigov.go.th/th/news/166703
- 24 October: https://www.thaigov.go.th/th/news/170279
- 28 July wording: https://www.offo.or.th/th/blessing/king/2569
- 3 June wording: https://www.coj.go.th/th/eform/category/form/id/8/iid/1378
- 13 October: https://www.thaipbs.or.th/news/content/332732
- 5 December and 2570 holidays: https://ekkasarn.com/blog/official-holidays-calendar
- Chakri Day: https://tre.snru.ac.th/topics/4790 · Naresuan Day: https://tre.snru.ac.th/topics/4869
- Buddhist lunar dates: https://www.horaworld.com/calendar/2570 and /2571

No single official template for online greetings was found, which is why approval is required.
