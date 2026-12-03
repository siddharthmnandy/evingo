# Evingo

The website for Evingo, an AI receptionist for clinics, built in Regina, Saskatchewan.

Eva answers every call, books, cancels and reschedules appointments, and writes up the intake. Patient details stay on a unit inside the clinic.

## What's here

| File | What it is |
| --- | --- |
| `index.html` | The whole site in one file: styles, content and scripts |
| `favicon.svg` | The E mark, used as the browser tab icon |
| `og.png` | The preview image shown when the link is shared |
| `404.html` | The page shown for broken links |
| `fonts/` | The site's fonts, hosted here so the page doesn't depend on Google Fonts |
| `js/lenis.min.js` | Smooth scrolling (MIT licence), hosted here instead of a third-party CDN |
| `robots.txt`, `sitemap.xml` | Search engine files |

## Forms

Both "Book a pilot" and "Join the waitlist" send answers to the Evingo Waitlist Google Sheet through its Google Form. Pilot requests come in with the interest set to "Wants to be a pilot business" and the source ending in "pilot". The form IDs are in `CONFIG` near the bottom of `index.html`. Don't delete or reorder the Form's questions; renaming them is fine.

## Team photo

The team section shows an illustration until there's a photo. To use one, add the image to this repo (for example `team.jpg`) and set `TEAM_PHOTO: "team.jpg"` in `CONFIG` near the bottom of `index.html`. It gets the same dithered, hover-to-develop effect.

## Performance

The site picks a quality level for each device (full, lighter or minimal) and steps down automatically if frames start dropping. Effects only animate while they're on screen. To preview a level, add `?quality=low`, `?quality=mid` or `?quality=high` to the address.

## Security

The page sets a Content Security Policy: it only runs its own scripts, loads nothing from other sites, and can only send form data to Google Forms. If you edit an inline `<script>`, the policy's script hash must be updated too, or the browser will block it. The form also ignores bots (hidden field, too-fast submissions) and repeat submissions within two minutes.

## Hosting

Served with GitHub Pages from the `main` branch, root folder.

## Keep it accurate

- The FAQ and "How a pilot works" sections describe how pilots and Eva work (free pilots, early-adopter pricing, urgent calls going to staff and emergencies to 911). Edit them in `index.html` if any of that changes.
- The form has three paths: pilot, waitlist and investor/partner. In the Sheet, the `source` column ends in `pilot`, `wait` or `investor`. Investor rows use "Other appointment-based business" and "n/a" for the clinic-only questions.

- The hardware is a conceptual prototype. Don't add specs, prices or dates until they're real.
- "8 of 10" comes from our own phone test of 10 Regina clinics in 2026.
- Update "Where Evingo stands" as things ship. Only move an item out of "Planned" once it works.
