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

## Forms

Both "Book a pilot" and "Join the waitlist" send answers to the Evingo Waitlist Google Sheet through its Google Form. Pilot requests come in with the interest set to "Wants to be a pilot business" and the source ending in "pilot". The form IDs are in `CONFIG` near the bottom of `index.html`. Don't delete or reorder the Form's questions; renaming them is fine.

## Team photo

The team section shows an illustration until there's a photo. To use one, add the image to this repo (for example `team.jpg`) and set `TEAM_PHOTO: "team.jpg"` in `CONFIG` near the bottom of `index.html`. It gets the same dithered, hover-to-develop effect.

## Hosting

Served with GitHub Pages from the `main` branch, root folder.

## Keep it accurate

- The hardware is a conceptual prototype. Don't add specs, prices or dates until they're real.
- "8 of 10" comes from our own phone test of 10 Regina clinics in 2026.
- Update "Where Evingo stands" as things ship. Only move an item out of "Planned" once it works.
