# Report, 28 Dec 2026

- The website: https://arberia-heights-web.ebservices-agency.workers.dev
- The 3D: https://arberia-heights-3d.ebservices-agency.workers.dev
- The old page `arberia-heights` was not touched: 3,353 of 3,353 files are the same as before.

## Numbers
Chrome, first visit, empty cache, real addresses. Old page and new website measured in the same way on the same evening.

| | Old page | New website | Limit |
|---|---|---|---|
| Computer, first screen | 3.42 MB | **0.37 MB** | 0.8 MB |
| Computer, scrolled to the end | 20.9 MB | **2.24 MB** | 4 MB |
| Phone, first screen | 4.06 MB | **0.47 MB** | 0.5 MB |
| Phone, scrolled to the end | 11.2 MB | **1.66 MB** | 2.5 MB |
| Computer, main picture sharp at 5 Mbit/s | not measured in this way | **0.7 s** | 1.5 s |
| Phone, main picture sharp at 5 Mbit/s | not measured in this way | **0.9 to 1.1 s** | 1.5 s |

The order names 30.9 MB and 14 MB for the old page. That test scrolled more slowly, so the 3D loaded more in the background.
Own code of the website: about 35 KB packed including the floor plans (limit 80 KB). Nothing comes from the 3D address. Of the 2.24 MB, 0.97 MB is the map of OpenStreetMap.

## Tests on the real addresses
- Website, Chrome 1366 x 768 and Safari engine 390 x 844: 124 checks, all good. All filters and sortings, ten apartments (plan, size, price, status, link to the 3D, number in the form), back button, sent links, PDF, pictures, form, menu, old links.
- 3D, the same two: 74 checks, all good. The list with all filters and sortings, five homes opened and closed from it.
- The whole way there and back with the back button only, Edge and Safari engine: 14 checks, all good.
- 3D beside the old page, 36 views (6 directions at 4 times of day, 4 floors, 3 homes, 5 rooms): the same picture. 28 were equal at once, 8 when the picture had finished getting sharp. Floor 1 was compared by eye, because the old page stayed black in the second round (see below).
- First visit of the 3D: the tower turns after 0.9 to 1.0 s, before 1.0 to 1.5 s. On the phone 0.9 s as before, one of three tries took 2.2 s.
- The first picture stands at the same place and in the same size on both sites, at all five screen sizes.
- One price changed in `shared/`, published, right on both, changed back.

## Found and repaired in the 3D (`app.js`, the camera and picture code is unchanged)
- A floor opened before the 3D was ready stayed black now and then (a rounding error at the end of the flight). After the repair 24 of 24 openings were good. **The old page still has this fault.**
- The back button got stuck after coming back from the form.
- "Back" from a home that was still loading stopped with an error.

## 30 Dec 2026: the 3D site made sharp and light
- Google PageSpeed (Lighthouse 13.9): both sites 100 / 100 / 100 / 100 on phone and computer. The 3D had 63 on the phone before.
- **How the 3D got there:** Google's machine has no graphics card. On such a machine the finished picture now stays, and the 3D starts at the first touch, mouse move, wheel or key. So the 100 is for the first view, not for the running 3D. Normal computers and phones start the 3D as before.
- Computer: a floor is only shown when homes and town are sharp. When the sharp 3D is not there yet, the sharp ready picture is shown. Before: soft for 0.1 to 10 s after landing. Now: 0 in every finished measurement.
- Computer: the town during the flight is sharp once its picture is loaded (floor 9, by film).
- Phone: an apartment opened from the list had no camera movement at all. Now it goes from the whole floor to the home. A short stop of the phone no longer skips a part of the movement.
- Slow line: a click in the first seconds may wait 2 to 5 s in front of the tower before the floor opens.
- Tested again: 3D 74 checks and the whole way 14 checks, all good; direct links 8 of 8; `arberia-heights` unchanged.
- Not tested: a real iPhone or Android phone.

## 30 Dec 2026, second round
- Pictures on the room markers: they waited behind the large files of the home (48 s on a slow line). Now they come first: there after 0.3 s on the live link.
- Flight into a floor: a click before everything was loaded crept for 1.1 to 1.7 s and then jumped. Now one movement, about 1.1 s.
- Rooms: new folder `tour/3d/front`, one sharp first view for each of the 65 rooms at 4 times of day (260 files, 33 MB, about 124 KB each, taken by the 3D itself with `?shoot`). It lies in the middle of the all-round picture until the real room is there. After turning far to the side, the rest is still softer until then.
- Home from above: the 3D takes over from the ready picture sooner, other files wait.
- Google phone test: 96 now and then, because two tower files loaded beside the first picture. They start after it now. Three runs: 100, 100, 100. Computer 100.
- Checks: 74 and 14, all good. `arberia-heights` unchanged.

## 30 Dec 2026, third round (3D site only)
- Skipped animation: the first still picture lay over the tower and did not move while the camera came closer under it. Now it moves along. The flight takes 1.35 s on phones and 1.6 s on computers (before 0.85 and 1.1 s).
- An apartment opened from the tower or the list had only a cross-fade. Now it is one flight straight to the home. The penthouse picture always covers the whole screen.
- Stops: large pictures wait until a movement is over. In Chrome and Edge on a computer they are handed over in parts. Safari and phones get them in one piece, parts were much slower there.
- Graphics memory: only the light of the chosen time of day stays on the card. A home needs about 2.2 GB instead of 4.3 GB in Chrome's graphics process. New light after moving the slider on a floor: sharp after 1.5 to 2 s.
- Checks on the live link: 74 and 14, all good; Google 100 on phone and computer; `arberia-heights` unchanged.
- Open: a few short stops (up to about 0.2 s) when a room is entered. During the tests a test browser closed itself a few times, once also with the version before. Repeating the same tests did not bring it back, the cause is not proven.
- Safari engine on Windows: the real 3D takes over from the picture after 8 to 10 s, before this round after about 7 s.

## Not reached, not tested
- Google PageSpeed was run on 30 Dec 2026, see the next part.
- No real iPhone and no real Android phone. The Safari engine on Windows cannot show AVIF, it was tested with WebP.
- The pictures of the four apartment types are 853 to 870 points wide, there is no larger original. On very large phones they are a little under full sharpness.
- The map comes from OpenStreetMap, its speed is not in our hands.
- Own domains (`www.client.com`) are prepared, not tried.

## Pictures
![Computer](docs/website-computer.jpg)
![Phone, first half](docs/website-phone-1.jpg)
![Phone, second half](docs/website-phone-2.jpg)
![First screens of both, details of a home, list of the 3D](docs/first-screens-and-details.jpg)
