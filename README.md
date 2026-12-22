# Evingo

The website for Evingo, an AI receptionist for clinics, built in Regina, Saskatchewan.

Eva answers the calls a clinic's team can't get to and books them in. Patient details stay on a unit inside the clinic.

Live at https://siddharthmnandy.github.io/evingo/

## What's here

| File | What it is |
| --- | --- |
| `index.html` | The page's content |
| `style.css` | All styles for the site |
| `js/boot.js` | Tiny script that runs first (reduced motion, scroll position) |
| `js/app.js` | Everything interactive: animations, the unit, the sign-up conversation |
| `js/mail.js` | Fills in the contact address on the privacy and terms pages |
| `js/lenis.min.js` | Smooth scrolling (MIT licence), hosted here instead of a third-party CDN |
| `privacy.html`, `terms.html` | Privacy policy and website terms |
| `404.html` | The page shown for broken links |
| `img/unit/` | Concept renders of the unit: one file per part for the exploded view and the "What's inside" tile, `open.*` for the intro film, `on-*` for the unit (fully lit, lights down, ring lit), `turn-0` to `turn-2` for the menu previews, and `shot-*` for the phone and the workbench. Files ending in `-s` are the smaller versions phones load |
| `fonts/archivo.woff2` | Archivo, a variable font (SIL Open Font License), hosted here |
| `favicon.svg`, `apple-touch-icon.png`, `og.png` | Tab icon, home screen icon and link preview image |
| `robots.txt`, `sitemap.xml` | Search engine files |

## Sign-ups

Every sign-up is sent two ways when the visitor presses send:

1. **Google Sheet.** Answers go to the Evingo Waitlist sheet through its Google Form. In the sheet, the `source` column ends in `pilot`, `wait` or `investor`. Don't delete or reorder the Form's questions; renaming them is fine.
2. **Email.** A copy is emailed to the founders through [FormSubmit](https://formsubmit.co). The very first submission triggers a one-time activation email from FormSubmit; click the link in it, or later emails won't arrive. After activating, FormSubmit sends a random alias address. Put that alias in `EMAIL_TARGET` in `CONFIG` at the top of `js/app.js` so the real address no longer appears in the code.

## Look

Ink and paper with one accent. Teal is the unit's ring and little else; amber is a phone that is ringing. Every section is a rounded tile on a light grey frame, alternating ink and paper (`.paper`), and a voice waveform runs along each seam between tiles (`.seam`, built in `js/app.js`). The product carries the detail, so the page around it stays plain: no gradients, glows, glass, pulsing dots or fade-ins.

Two pieces of motion are the page's own. The unit floats in the hero and, on wide screens, scrolling carries it into its landing spot in "Meet the box", where its studio lights go down to the ring (`heroLayout` and `renderHero`). The phone test rings ten clinics in turn as you scroll, and "Pull the plug" plays out what happens to calls during an outage. With reduced motion all of it stays still.

## Screen sizes

- Sections only pin while you scroll on windows at least 981 px wide and 640 px tall (`PIN` in `js/app.js` and the matching media query in `style.css`). Anything smaller scrolls normally, so nothing can be cut off.
- Every render comes in two sizes and the browser picks one. Phones and slower machines get the lighter intro film (`open-s.*`), and visitors on a slow connection or data saver skip the film and see the closed unit instead.

## Team photo

The founders section shows the unit on a workbench with its parts laid out until there's a photo. Add the image to this repo (for example `team.jpg`) and set `TEAM_PHOTO: "team.jpg"` in `CONFIG` at the top of `js/app.js`.

## Security

- A Content Security Policy in each page only allows the site's own scripts and fonts, and only lets the form talk to Google Forms and FormSubmit. Nothing is loaded from other sites.
- If another website loads this one inside a frame, the sign-up form hides itself, so it can't be used to trick visitors into clicking.
- No secrets live in the code. The Google Form ID is public by design.
- Form answers are cleaned before sending: invisible and direction-changing Unicode characters are stripped, lengths are capped, emails and phone numbers are checked without regular expressions that could hang, and anything that looks like a spreadsheet formula is neutralised.
- Bots are filtered with a hidden field and a minimum completion time, and repeat sends within two minutes are ignored.
- The site sets no cookies and has no analytics or trackers.

## Performance

The site picks a quality level for each device (full, lighter or minimal) and steps down automatically if frames start dropping. Effects only run while they're on screen. To preview a level, add `?quality=low`, `?quality=mid` or `?quality=high` to the address.

## Keep it accurate

- The FAQ and "How a pilot works" describe how pilots and Eva work (free pilots, early-adopter pricing, urgent calls going to staff and emergencies to 911). Edit them in `index.html` if any of that changes.
- The hardware is a conceptual prototype. Don't add specs, prices or dates until they're confirmed.
- "Eight of ten" comes from our own phone test of 10 Regina clinics in 2026.
- Update "Where Evingo is today" as things ship.

## Hosting

Served with GitHub Pages from the `main` branch, root folder.
