# Arbëria Heights: residential tower sales site (demo)

A light, editorial sales website for a fictional 16-floor residential tower in Prishtina.
Plain HTML, CSS and JavaScript. No framework, no build step. The repository root is the website.

Live demo: https://ebservices-sudo.github.io/arberia-heights/

## What's in it

| Path | What it is |
|---|---|
| `index.html` | The page (12 sections, in the order of the brief) |
| `config.js` | **Everything a rebrand touches**: names, wordmark, colors, fonts, contact, copy, developer, specs, distances, progress, and the traced floor outlines of the hero photo |
| `apartments.json` | Every apartment: id, floor, type, net/gross/balcony m², orientation, status, price. Generated, see below |
| `assets/js/plans.js` | The floor plans, drawn in code as SVG (3 typical floors + 1 penthouse floor). Also the source of every m² |
| `assets/js/app.js` | Selector (building → floor → apartment), filters, URL routing, PDF export, gallery, map, form |
| `assets/css/site.css` | Design system |
| `tools/` | Generators: apartment data, hero floor tracing, image export, construction-photo editing |

## The scroll film and the 3D model

- **Scroll film (desktop).** The hero is a pinned stage: at rest it is the building photo with clickable floors; as you scroll, the photo pushes toward a 12th-floor balcony, a warm bloom hands over to `assets/film.mp4`, and the video scrubs through the balcony door into the living room. Logic in `assets/js/film.js`, captions in `config.js` (`copy.film1` to `copy.film4`). Phones, portrait tablets and reduced-motion visitors get the still hero instead; the gate is one media query, identical in `site.css` and `film.js`.
- **3D model.** Every apartment has a "3D model" tab next to its floor plan, built live from the same plan data (`assets/js/model3d.js`, Three.js in `assets/vendor/`). It loads only when someone opens it.
- **New film for a client:** make a 16:9 start frame from their hero photo, generate the shots, then encode for scrubbing with a keyframe every 8 frames: `ffmpeg -i in.mp4 -c:v libx264 -crf 27 -preset slow -g 8 -keyint_min 8 -pix_fmt yuv420p -movflags +faststart -an assets/film.mp4`, and update `VIDEO_BYTES` in `film.js`.

## Rebrand for a real client in under an hour

1. **Names, contact, copy, colors** (15 min): edit `config.js`. Every text on the page, the wordmark (two lines), phone/WhatsApp/email, office, hours, the map pin (`contact.map`), developer text and projects, specs and distances live there. The page reads it on load.
   Also update `<title>`, the meta description and the `og:` tags at the top of `index.html` (search engines read those before JavaScript runs).
2. **Logo** (5 min): the wordmark is an inline SVG in `index.html` (two `<text>` lines filled from `config.js`). To use a real logo, replace both `<svg class="wordmark">` blocks with the client's SVG.
3. **Photos** (15 min): put the client's photos in `assets/img/` in several sizes:
   `python3 tools/export_img.py photo.jpg assets/img/living 640,1024,1600`
   (makes AVIF + WebP + one JPEG fallback). Keep the same names, or change the names in `config.js`.
4. **The hero building and its floor outlines** (15 min): export the new hero as `hero` at `640,960,1440,1920,2560`, then trace one outline per floor:
   `python3 tools/trace_floors.py hero-master.png > tools/hero-floors.json`
   Set `P` (floor height in px) and `BASE` (y of the slab under floor 1) at the top of the script to match the photo, check the overlay, and paste the 16 point lists into `hero.floors` in `config.js`. If the photo isn't straight-on, draw the polygons by hand in any vector tool using the photo's pixel coordinates.
5. **Apartments** (10 min): either edit `apartments.json` directly (status and price are the usual changes), or change the layouts in `plans.js` and run `node tools/gen-apartments.js` to regenerate it from the plans.

## Preview locally

`fetch` does not work from `file://`, so serve the folder:

```bash
python3 -m http.server 8080
```

## Deploy (GitHub Pages)

The site is served by GitHub Pages from the root of `main`. Push to `main` and the live site updates within a minute or two. No build step; `.nojekyll` makes Pages serve every file as-is.

To host it anywhere else (Netlify, Cloudflare Pages, any web server), upload the repository contents except `tools/` and `README.md`.

## Notes

- **Demo data.** The footer says so: "Arbëria Heights is a concept project created for demonstration purposes." The booking form shows an honest success state and sends nothing.
- **Unit count.** The brief's structure (14 typical floors × 6 + 2 penthouse floors × 3) gives 90 apartments, so the site says 90, not 96.
- **Penthouses** are 165–198 m². The 32 × 19 m floor plate cannot fit a 210 m² unit next to two 165 m² ones.
- **Images.** Exteriors (hero, blue hour, lobby, courtyard, balcony view, construction stages, previous projects) were generated with ElevenLabs (Seedream 5 Lite). The hero was corrected by hand to show exactly 16 residential floors, and the construction stages were cut back to the floor the brief states. Interiors are free Unsplash photos (Unsplash License). The scroll film is two Veo 3.1 Lite shots (ElevenLabs) joined into one 12-second scrub.
- **Map** uses OpenStreetMap tiles, shown in greyscale.
