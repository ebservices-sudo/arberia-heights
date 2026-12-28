# Two websites: progress

Branch `two-sites`. Started 28 Dec 2026.

**The owner's newest message, it wins over the order below:** "dont touch this website right here https://arberia-heights.ebservices-agency.workers.dev/ just make another one where it has subdomains like i told you here so i can have two websites to show to the clients one where its just the information or whatever of the buildings and the other just the 3d model"

So `arberia-heights` stays as it is for good. The website lives on `arberia-heights-web`, the 3D on `arberia-heights-3d`. There is no "go live" step any more. `tools/publish.mjs` refuses the name `arberia-heights`.

- [x] 0. The online version saved to GitHub, checked file by file (3353 of 3353 the same)
- [x] 1. One project, three parts: `web/`, `tour/`, `shared/`. One command publishes both: `node tools/publish.mjs`
- [x] 3. The 3D website: tower, list, slim footer. `tower.js`, `solid.js`, `viewer.js`, `pack.js`, `net.js`, `geo.js`, `plan.js`, `perf.js`, `shoot.js` are the same byte for byte. In `app.js` three faults were repaired (REPORT.md)
- [x] 2. The website
- [x] 4. Tests on the real addresses. Not done: Lighthouse, real phones (see REPORT.md)
- [x] 5. Report, both links to the owner. DEPLOY.md written

---

The order, word for word:

# Arbëria Heights: split the website in two

**Owner's words:** "Make a normal website about Arbëria Heights with everything about it, without the 3D model. Then a place where you click and go to the 3D model, on its own address, which shows only the 3D. The 3D is exactly the one we already made. So the website is lighter, loads faster and looks better. The 3D website must also have the list 'Choose your apartment'."

Do all of it. Work without asking. Commit after every point.

| | Address | What is there |
|---|---|---|
| **A. The website** | `arberia-heights.ebservices-agency.workers.dev` (from "go live" on) | Everything about the project, no 3D |
| **B. The 3D** | `arberia-heights-3d.ebservices-agency.workers.dev` (new) | Tower, floors, homes, rooms, and the apartment list |
| **Test address of A** | `arberia-heights-web.ebservices-agency.workers.dev` (new) | The website, until the owner writes "go live" |

The two new names were free on 28 Dec. You may create them in the agency's Cloudflare account (`ebservices.agency@gmail.com`). Do not touch any other project in that account.

**Why, measured on the live page on 28 Dec** (new visitor, scroll to the bottom, 3D never opened): a computer downloads **30.9 MB**, a phone **14 MB**. The normal pictures of the page are only **0.6 MB** of that. Nearly all the rest is 3D.

---

## 0. Before you start

1. **The code on Cloudflare is newer than the code on GitHub.** `js/solid.js`, the new `js/app.js` and `js/tower.js`, and the folder `3d/ring` are online but in no branch. Find the folder they came from (`arberia-cloudflare`), check it file by file against the live address, and save it to GitHub first, in a new branch `two-sites`. If the folder is not on this computer, take the files from the live address.
2. If another session is still changing that folder, stop and tell the owner.
3. Start from that version. Do **not** use the branch `quality-round`: the owner had it taken back.
4. Read the "LESSON" in `PROGRESS.md` of `quality-round`. Last time everything was tested from a fast local server and looked bad on the real line. This time only tests on the real address count.
5. Save this prompt word for word in `PROGRESS.md` in the new branch, and tick off the points.
6. Do not change the live page before "go live". Leave the GitHub page as it is.
7. No new 3D work and no Higgsfield credits. Every picture you need exists already.

## 1. How the two belong together

- One project, three parts: `web/` (A), `tour/` (B), `shared/` (used by both).
- `shared/` holds `config.js`, `apartments.json`, the floor plan code (`js/plans.js`) and the fonts. **A price or a status is changed in one place and is right on both sites.** One command publishes both.
- The two addresses stand once in `config.js` (`links.site`, `links.tour`). Nowhere else in the code. For a real client they become `[www.client.com](https://www.client.com)` and `3d.client.com`.
- Same name, fonts, colours and buttons on both, so it feels like one brand.

**From A to B**, in the same tab so the back button works:
- "Explore in 3D" opens the tower.
- `…/#apartment/A-14-01` opens that home, `…/#floor/14` opens that floor. These links work already.

**From B to A:**
- A small, always visible link "← Website" on the tower screen, on phones too.
- "Book a viewing" goes to the form on A. From inside a home it brings the number along (`/?apartment=A-14-01#contact`), and the form is already filled in with it.

**Old links:** somebody opening A with `#apartment/…` or `#floor/…` lands at the same place on B at once, before A is drawn.

**No gap between the two:** the first picture on A is the tower from the front at 20:30, the same picture B starts with (`3d/tower/s/000.webp`; upright phones: the square crop from 1159/3840 to 3319/3840 of its width). So a click on "Explore in 3D" feels as if the picture comes alive. Same place and same size on both sites, at every screen size.

## 2. The website (A)

A calm, high-quality property website that a buyer understands in one minute. It must look clearly better than the sections we have now. Same content, new page: do not just move the old sections over.

**Look**
- Keep Inter and Inter Tight, the warm white background, near-black text and the warm beige. No new colours, no gradients as decoration, no icon rows, no stock pictures, nothing that looks like a template.
- Now every section is built the same way: heading left, small text right, a line, white cards. Give each section its own shape. Large pictures, some over the whole width, few boxes, much air, clear big numbers.
- Soft and short movement when scrolling, never on text somebody is reading, and none for people who switched movement off.
- Computer and phone each get their own layout. On the phone nothing is just a squeezed version.

**Sections, in this order**
1. **Start.** Full-screen tower picture. "Your home, above Prishtina", one line of text, two buttons: "See the apartments" and "Explore in 3D". Below: 16 floors, 90 apartments, how many are available (counted from `apartments.json`), ready in 2027. No slider and no turning here, only the sharp picture.
2. **Explore in 3D.** The most important section after the start. A wide picture of the tower at night with a short invitation: turn the tower, choose a floor, walk through your home. One big button. Two or three real pictures from the 3D (a floor from above, a room), so everyone understands what is waiting. Only pictures, nothing loads from B.
3. **Apartments.** The four types with picture, size and price from. Below them the list "Choose your apartment" with the same filters, sorting and "Show more" as now.
   - A click on an apartment opens its details on A: the floor plan as a drawing (from `plans.js`), net and gross size, balcony, direction, view, floor, price, status, two or three pictures of that type. Buttons: "See this apartment in 3D", "Book a viewing", and the PDF that exists already.
   - Every apartment has its own link that can be sent to somebody (`/#home/A-14-01`), and the back button closes it.
   - Sold ones show no price, as now.
4. **Inside.** The interior pictures, large, with the viewer that exists.
5. **The building.** Specifications and lobby.
6. **Location.** Map and driving times. The map loads only when it comes near the screen.
7. **How buying works.** The five steps and the payment plan 30 / 40 / 30, readable without clicking.
8. **Progress.** Where the construction is now.
9. **Developer.** Text, numbers, three finished projects.
10. **Contact.** Address, hours, phone, WhatsApp, form. The form stays a demo and says so.
11. **Footer** with the concept notice and the copyright text, word for word.

Texts, prices and numbers stay as they are in `config.js`. New lines only where a new section needs them: short, plain, no advertising words. Menu: Apartments, The building, Location, Payment, Contact, and "Explore in 3D" as its own button beside "Book a viewing".

**Pictures:** use `img/`, `assets/img/`, and the tower pictures in `3d/tower` (120 directions, four times of day, 2560 wide; the front at 20:30 also 3840). Make AVIF and WebP in fitting sizes. Checked: the start picture is 143 KB as AVIF at 2560 wide. On sharp phones every picture must be sharp at its real size.

**Limits for A**

| | Phone (390 x 844) | Computer (1920 x 1080) |
|---|---|---|
| First screen, everything | under 500 KB | under 800 KB |
| Whole page, scrolled to the end | under 2.5 MB | under 4 MB |
| Main picture sharp, 5 Mbit/s, first visit | under 1.5 s | under 1.5 s |

- No three.js, no WebGL, no file of the 3D models or tours, not even in the background.
- Own code under 80 KB packed. The normal page works without waiting for it.
- Nothing jumps while loading: every picture has its place reserved.
- When the finger or mouse is on a 3D button, open only the connection to B (`preconnect`). Do not download B in advance.

## 3. The 3D website (B)

**This is the 3D we have, not a new one.** Tower, floors, homes, rooms, time slider, plans, speed and picture quality stay exactly as on the live address today. Do not "improve" `tower.js`, `solid.js`, `viewer.js`, `pack.js`, `net.js` or `geo.js`, and do not rename or pack the picture files again. Change only what the split needs, mostly in `index.html`, `site.js`, `page.css` and the links in `app.js`.

**Stays:**
- the tower as the first screen, with everything on it
- directly below it the section **"Choose your apartment"**, complete as now: the type buttons, "Available only", "Sort by", the cards with number, size, floor, price and status, "See in 3D →", "Show 37 more". A click opens the home over the page, closing it returns to the same place in the list
- a slim footer: link to the website, concept notice, copyright

**Goes away (it lives on A now):** apartment types, inside, building, location, payment, progress, developer, contact form, the map, and the code and styles only they used.

**Menu:** name (to the tower), "Apartments" (to the list), "← Website", "Book a viewing" (to the form on A).

**Check that nothing else depends on the removed sections:** the back button at every step, the phone menu, links inside the page, "Book" from the tower, a floor, a home, a room and a plan.

Own title, description, sharing picture and canonical address for B. The files `_headers` (3D files kept for 30 days) and the upload as it is now stay.

## 4. Test, on the real addresses

A local server does not count. New browser profile, empty cache, 5 Mbit/s and also the owner's real line. Chrome and Edge at 1366 x 768 and 1920 x 1080, WebKit at 375 x 667, 390 x 844 and 430 x 932.

**A**
- Every limit in the table, with the measured number. Lighthouse on the phone setting: performance, accessibility, best practices and SEO each 95 or more.
- List every file it loads: nothing may come from B or from a 3D folder except the few finished pictures you chose.
- Look at every section at 100% on every size. No blurry picture, no cut text, no empty box.
- Ten different apartments: right plan, size, price and status, right link to B, right number in the form.

**B**
- Side by side with today's live page: tower at 6 directions and 4 times of day, floors 1, 9, 14 and 16, three homes, five rooms. **The pictures must look the same and must not come later than today.** If anything is worse, fix it before you go on.
- The list: all filters, all sortings, "Show more", open and close five homes from it.

**Both together**
- The whole way like a buyer, on computer and phone: A, 3D, floor, home, room, book, form filled in on A. Then the same way back with the back button only.
- Old links with `#apartment/…` and `#floor/…`.
- Change one price in `shared/` on the test only, publish, see it on both, change it back.

Then use both for ten minutes like somebody who sees them for the first time, write down everything that looks wrong, and fix it.

## 5. Show it to the owner

- Put B on its new address and A on the test address. Send both links, with a short table: MB and seconds before and after.
- `REPORT.md` in the branch: the numbers, screenshots of every section on computer and phone, and an honest list of what is not reached.
- Then stop. **Do not touch `arberia-heights` until the owner writes "go live".**

**When he writes "go live":**
1. Keep a copy of what is on `arberia-heights` now, so it can be put back in a few minutes. Write down how.
2. Publish A there, with that address as `links.site` in both sites.
3. The test address must not appear in Google and gets a link to the real one.
4. Test the whole way once more on the real addresses.
5. Update `DEPLOY.md`: how to set up both sites for a new client with `[www.client.com](https://www.client.com)` and `3d.client.com`, from one folder, in 15 minutes.
