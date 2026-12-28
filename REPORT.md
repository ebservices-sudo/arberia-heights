# Arbëria Heights: report of the quality round

This file is only in the branch `quality-round`, never on the live page. "Now" went live on 27 Dec 2026 and was TAKEN BACK on 28 Dec 2026: the owner saw blurry pictures on the real page and found it much worse than before. The live page is ab2d3f3 again. The numbers below come mostly from a fast local server and do not show what a first visitor on a slow line sees; see the top of PROGRESS.md.
"Before" is the live page. "Now" is this branch, on the test address.

Measured on two computers:
- points 1 to 6: main PC, NVIDIA RTX 4060, 200 Hz screen
- point 7: laptop, NVIDIA RTX 3050 Laptop (4 GB). Times from the laptop are not comparable with times from the main PC.

## Before and after

| Point | What was measured | Before | Now | Goal | Reached |
|---|---|---|---|---|---|
| 1 Tower | dark specks in the sky, 12 angles between two pictures, blue hour | 303.7 | 8.0 | none visible | yes, the real pictures themselves have 2.5 to 7 |
| 1 Tower | torn edges, share of the picture | 1.088 % | 0.132 % (all times 0.13 to 0.21 %) | none visible | yes |
| 2 Homes | points that jump, home from above | 1.03 % | 0.014 to 0.158 % | under 0.25 % | yes |
| 2 Homes | points that jump, whole floor | 2.8 % | 0.110 to 0.201 % | under 0.7 % | yes |
| 2 Homes | points that jump, living rooms | not measured | 0.28 to 0.40 % | under 0.5 % | yes |
| 3 Quick to detailed home | points that clearly change | 3.7 % | 0.33 %, spread over 0.6 s | nobody sees it | yes |
| 4 Smooth, computer | longest frame: turn / slider | 24 / 65 to 70 ms | 19 to 25 / 15 to 25 ms | under 33 ms | yes |
| 4 Smooth, computer | longest frame: floor / home | 114 to 163 / 80 ms | 15 to 40 / 26 to 40 ms (single ones 60 and 87) | under 33 ms | not completely |
| 4 Smooth, computer | longest frame: room / way back | 42 to 76 / 51 to 174 ms | 34 to 44 / 10 to 41 ms | under 33 ms | not completely |
| 4 Smooth, slow phone | longest frame: turn / slider / way back | 64 / 14 / 41 ms | 15 / 15 / 25 ms | under 33 ms | yes |
| 4 Smooth, slow phone | longest frame: floor / home / room | 167 / 106 / 121 ms | 43 moving, 79 standing / 30 moving, 106 standing / 35 ms | under 33 ms | not completely |
| 4 Smooth | 95 % of all frames, computer and slow phone | not measured | under 10.2 ms | under 17 ms | yes |
| 5 Loading, 20 Mbit/s | sharp tower on the screen | not measured | 0.25 s computer, 0.2 s phone | under 1 s | yes |
| 5 Loading, 20 Mbit/s | tower can be turned | not measured | 0.93 s computer, 1.2 to 1.4 s phone | under 2 s | yes |
| 5 Loading, 20 Mbit/s | slider works | not measured | 1.6 to 1.7 s computer, 1.2 to 1.4 s phone | under 2 s | yes |
| 5 Loading | files loaded twice or never used | 4 | 0 | 0 | yes |

"Slow phone" is phone size with the processor slowed down 4 times, in a browser on the PC. It is not a real phone.

## Pictures

- `report/1-tower-before-after.jpg`, `report/1-tower-12-angles.jpg`
- `report/2-homes-before-after.jpg`
- `report/6-small-before-after.jpg`
- `report/7-mirrors-before-after.jpg`
- `report/7-sky-before-after.jpg`

## Found by using the site like a first-time buyer, and fixed

| What | Also on the live page |
|---|---|
| Phone: the day/night slider gets stuck at both ends, a finger cannot drag it back | yes |
| Phone: a tap on the menu right after opening the page does nothing | the cause is in the live code too, not tried there |
| Apartment list: a filter chosen very early is ignored | the cause is in the live code too, not tried there |
| A floor cannot be turned when the finger or mouse starts on an apartment label | yes on the phone, mouse not tried there |
| Black floor when a floor is clicked very early (about 1 in 25) | yes |
| After changing the time and back, mirrors keep the other time | yes |
| Phone: the camera jumps closer in one frame at the end of a flight | yes |
| "Back" during the very first flight leaves the site | not checked |
| Mirrors showed wrong, strong colours after stepping in early | no, only in this branch |
| After several homes the light of the home before was used again (error in the browser) | no, only in this branch |
| After changing the time, the pictures of the other times loaded first and the town stayed soft | not checked |
| Turquoise and pink patches in the white evening sky behind a window (A-09-01, bedroom 3, 19:00): 2,303 points, now 0 | yes, 2,381 points |
| Browsers without packed pictures (WebKit on Windows): after changing the time the tower kept the old light for 5.3 s, now 0.3 to 0.45 s | no, only in this branch |

## Tests of point 7 (laptop)

| Screen | Browser | Homes walked through | Errors |
|---|---|---|---|
| 1366x768 | Chrome | A-09-01, A-09-04 | none |
| 2560x1440 | Edge | A-09-02, A-15-02 | none |
| 1440x900 | WebKit | A-09-01, A-15-03 | none |
| 375x667 | WebKit | A-09-05, A-15-01 | none |
| 390x844 | Chrome | A-09-03, A-15-03 | none |
| 430x932 | WebKit | A-09-06, A-09-04 | none |
| 1920x1080 | Edge | all nine | none |
| 390x844 | WebKit | all nine | none |

- Each of the first six: tower, floors 1, 9, 14, 15, 16, then two homes: from above, every room, way back. The four times of day are spread over the floors and homes. Not every home was seen at every time on every screen.
- The two runs with all nine homes and most of the six screens ran before the last two repairs (sky, order of the tower pictures). After these two, only what they touch was tested again: that room, the tower and the slider in Chrome and WebKit.
- All pictures were looked at. The only fault in them besides the soft tower was the sky, both are repaired.

## Honest list: what is not reached

- **Single longer frames.** The goal "no frame over 33 ms" is not reached when a floor, a home or a room opens for the first time. Usual worst case on the computer 35 to 45 ms, single ones 60 and 87 ms. On the slow phone up to 0.1 s, but only while the picture stands still.
- **Mirrors need longer than on the live page.** The nearest mirror is right about 0.5 to 4.5 s after stepping in, a second one after 4 to 7 s (laptop). The live page needs 0.5 to 1.3 s, but does the work in one go and stutters. Until then the mirror is a calm picture without details.
- **WebKit on Windows is slow.** The town around a floor is sharp after 5 to 8 s there (before this fix 16 to 24 s), in Edge after 1 to 2 s, at phone size in WebKit after 1 s.
- **Fast turning in browsers without packed pictures** (WebKit on Windows, perhaps very old phones): only about 4 of 10 frames show the sharp pictures of the chosen time while the tower is thrown around, at 62 ms per frame. The live page is about the same (35 %, 51 to 61 ms). In Chrome it is 100 % at 7 ms.
- **First floor about 1 s later than on the live page** when it is opened 2.5 s after the start, over the real line: 3.2 s against 2.1 s (one run each with the files close by, laptop, Chrome). The new version finishes the tower and the slider first. The real 3D of a room comes equally fast (9.2 against 9.4 s), a sharp all-round picture stands there meanwhile.
- **iPhone (the owner's, iOS 18.7, Safari 27.3, one visit, 28 Dec):** 59 pictures per second, longest stop 56 ms while turning, 28 to 50 ms in the other steps, small picture format (astc) works, tower after 1.94 s, can be turned after 4.33 s, floor after 2.33 s. While turning he saw only the small soft pictures (100 %), because 12 pictures were ready. Rebuilt at iPhone size with 8 Mbit/s (`q_early.mjs`): soft in 73 % of the frames with 3 pictures ready, 59 % with 8, 18 % with 14. Nothing is broken, the sharp pictures (about 95 KB each, 40 for a round) are still on their way. Not known yet: a turn after everything is loaded, and if the map is grey.
- **Cloudflare upload is not tested**, there is no account. The package itself is tested (`DEPLOY.md`).
- **Space on GitHub is nearly full**: 944 MB of 950 MB while old and new are both there. At "go live" about 50 MB can go.
