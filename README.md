# Evingo

The website for Evingo, an AI phone receptionist for clinics, built in Regina, Saskatchewan.

Eva answers the calls a clinic's team can't get to and books them in. During normal operation, calls are processed on a unit inside the clinic.

Live at https://evingo.ca/

## What's here

| File | What it is |
| --- | --- |
| `index.html` | The page's content |
| `style.css` | All styles for the site, organised by component. Tokens are at the top: `--ink`, `--paper` and `--accent` are fixed colours; `--surface`, `--text` and friends swap inside `.paper` sections |
| `js/boot.js` | Tiny script that runs first (reduced motion, scroll position) |
| `js/film.js` | Starts downloading the intro film as soon as its element exists (skipped for returning visitors, reduced motion, data saver and slow connections) |
| `js/app.js` | Everything interactive: animations, the unit, the sign-up conversation |
| `privacy.html`, `terms.html` | Privacy policy and website terms |
| `404.html` | The page shown for broken links |
| `img/unit/` | Concept renders of the Evingo unit: one file per part for the exploded view and the "What's inside" tile, `intro*.mp4` for the opening film (wide, `-s` lighter wide, `-tall` for phones; about nine seconds at 60 frames a second, path-traced from a model of the unit; it ends on the name exactly where `home()` in `js/app.js` picks it up and flies it to the top bar, so re-measure `NAME` there if the last frame changes), `on-*` for the unit (fully lit, lights down, ring lit), and `shot-phone*` for the phone test. Files ending in `-s` are the smaller versions phones load |
| `img/scene/` | The investors section's handshake: `handshake-swing.webp` holds 16 drawings (4 by 4, empty paper to clasp, white ground) that `SHAKE` in `js/app.js` plays on a canvas, and `handshake-still.webp` is the still for reduced motion. The founders section has no image: `TEAMART` draws a field of concrete monoliths on a canvas, as wide as the window needs, whose heights trace a spoken phrase; it rises, catches teal light and washes to paper as you scroll. Keep the Eva unit itself to the hero, "Meet the box" and "Pull the plug" |
| `img/app/` | Screenshots of the real Evingo staff dashboard, taken from a throwaway database filled with fictional patients (Prairie Family Clinic, Dr. Avery Morgan, 555-01xx numbers). Retake them the same way if the dashboard changes; never use real patient data |
| `fonts/geist-latin.woff2` | Geist (SIL Open Font License, in `fonts/OFL.txt`), Latin characters, all weights in one file. The site uses two: 400 to read, 500 to stand out |
| `favicon.svg`, `apple-touch-icon.png`, `og.png` | Tab icon, home screen icon and link preview card (1200 × 630) |
| `robots.txt`, `sitemap.xml` | Search engine files |

## Sign-ups

Every sign-up is sent two ways when the visitor presses send. The visitor only sees "sent" when Google has accepted the email copy; otherwise they get an error with our address, dev@evingo.ca.

1. **Google Sheet (backup copy).** Answers go to the Evingo Waitlist sheet through its Google Form. The page can't see whether this arrived, so it never counts as proof of sending. In the sheet, the `source` column ends in `pilot`, `wait` or `investor`; `possible-spam` in front of that means look before you reply. Don't delete or reorder the Form's questions; renaming them is fine.
2. **Email.** A copy is emailed to dev@evingo.ca (a Microsoft 365 mailbox managed at GoDaddy) by the "Evingo sign-up email" project at [script.google.com](https://script.google.com), which runs from the owner's Google account and may only send email, only to that address. `SIGNUP_MAIL` in `CONFIG` at the top of `js/app.js` is its web address. To change the script, edit it there, then use Deploy > Manage deployments > Edit > New version, which keeps the same address. Google allows about 100 emails a day; the script stops at 30 an hour and 80 a day. A copy of the script and its tests is kept with the site tools (`signup-mail`). Google keeps a sent copy of each email in the owner's Gmail, so clear that too when someone asks to be deleted. "(possible spam, check first)" on the Interest line means the form thought it looked automated.

## Look

Ink and paper with one accent. Teal is the unit's ring and little else; amber is a phone that is ringing. Every section is a rounded tile on a light grey frame, alternating ink and paper (`.paper`), and a voice waveform runs along each seam between tiles (`.seam`, built in `js/app.js`). The product carries the detail, so the page around it stays plain: no gradients, glows, glass, pulsing dots or fade-ins.

Two pieces of motion are the page's own. The unit floats in the hero and, on wide screens, scrolling carries it into its landing spot in "Meet the box", where its studio lights go down to the ring (`heroLayout` and `renderHero`). The phone test rings ten clinics in turn as you scroll, and "Pull the plug" plays out what happens to calls during an outage. With reduced motion all of it stays still.

## Screen sizes

- Sections only pin while you scroll on windows at least 981 px wide and 640 px tall (`PIN` in `js/app.js` and the matching media query in `style.css`). Anything smaller scrolls normally, so nothing can be cut off.
- Every render comes in two sizes and the browser picks one. Phones and slower machines get the lighter intro film (`intro-s.mp4` or `intro-tall.mp4`), and visitors on a slow connection or data saver skip the film and see the unit instead.

## Consent

The last question has two boxes: a required one that lets the founders contact the visitor about their request, and an optional, unticked one for occasional updates. The sheet's `Email consent` column holds the optional box (`Yes` or `No`); waitlist sign-ups count as `Yes` because they asked for updates.

## Visits

The home page counts visits and how long they last (the `Visits` block near the end of `js/app.js`). It sends a random number for the visit and the seconds on screen to the "Evingo site visits" Google Form, whose private Sheet adds them up. A visit sends one row on arrival (0 seconds) and another each time the page is put away, so its longest time is the one to read. Time stops after two minutes without a touch, scroll or key. Robots, other addresses such as localhost, and browsers that send Do Not Track or Global Privacy Control aren't counted, so real numbers are a little higher.

Don't delete or reorder the Form's questions, and don't add anything that identifies a visitor without changing `privacy.html` first.

## Team photo

The founders section shows the drawn monolith field (`#teamArt`, built by `TEAMART` in `js/app.js`) until there's a photo. To use a photo, put an `<img>` in its place in `index.html`.

## Security

- A Content Security Policy in each page only allows the site's own scripts, styles and fonts (no inline scripts or style attributes), and only lets the form talk to Google (the Form and our sign-up email script). Nothing is loaded from other sites.
- If another website loads this one inside a frame, the sign-up form hides itself, so it can't be used to trick visitors into clicking.
- `.well-known/security.txt` tells people where to report a security problem. Its `Expires` date needs moving forward once a year.
- No secrets live in the code. The Google Form ID is public by design.
- Form answers are cleaned before sending: invisible and direction-changing Unicode characters are stripped, lengths are capped, emails and phone numbers are checked without regular expressions that could hang, and anything that looks like a spreadsheet formula (email included) is neutralised.
- Messages that look automated are still sent, but marked as possible spam, so a real sign-up is never lost. Sending the same answers again within two minutes is not sent, and the visitor is told so.
- The site sets no cookies and has no analytics or trackers.

## Performance

The site picks a quality level for each device (full, lighter or minimal) and steps down automatically if frames start dropping. Effects only run while they're on screen. To preview a level, add `?quality=low`, `?quality=mid` or `?quality=high` to the address.

## Keep it accurate

- The FAQ and "How a pilot works" describe how pilots and Eva work (free pilots of two to three weeks, call forwarding, planned pricing of a one-time unit price under $1,000 plus a monthly fee, what happens after a pilot, transcript retention planned at 30 days, and emergencies: the caller is told to call 911 and staff get a dashboard alert, with no transfer). Edit them in `index.html` if any of that changes.
- The privacy wording is deliberately precise: Eva's speech recognition, AI, voice and notes run locally with no cloud AI services (today on our own computer, in a pilot on hardware in the clinic), the VoIP phone provider connects the call, Google Calendar gets only the slot, type and a reference code, and the offline backup (not tested yet) deletes the message once the unit has it but keeps an encrypted transcript and the caller's number for a limited time. Keep every mention consistent with that.
- Eva books open slots herself; there is no approval step. Staff can cancel any booking. The site says "your EMR" and names no EMR brand. The EMR and Google Calendar connections work in our own testing, not yet in a clinic, so keep "we check your clinic's EMR and setup before a pilot".
- Eva texts the number that called with the booking details (name, doctor, date and time, reason) to confirm, and answers questions about the clinic by text. Texts pass through the phone provider, so the privacy wording must list what they contain.
- The hardware is a conceptual prototype. Don't add specs, prices or dates until they're confirmed.
- "Eight of ten" comes from our own phone test of 10 Regina clinics, done recently in 2026.
- Update "Where Evingo is today" as things ship.

## Hosting

Served with GitHub Pages from the `main` branch, root folder. The address is evingo.ca: the `CNAME` file tells GitHub Pages about it, so keep that file. The domain is registered at GoDaddy, where its DNS has four `A` and four `AAAA` records pointing at GitHub Pages and a `www` `CNAME` to `siddharthmnandy.github.io`. The old github.io address redirects to evingo.ca.
