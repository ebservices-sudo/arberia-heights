# Put the site on Cloudflare for a new client

About 15 minutes of work, plus the waiting time for the domain (step 2).
Why Cloudflare: the big pictures stay in the browser for a year (GitHub: 10 minutes), the address is the client's own domain, and the project can stay private.

You need: a Cloudflare account (the client's or yours), the client's domain, and Node.js on the computer (`node --version` must show 22 or newer).

## 1. Change the content (before the 15 minutes)

* `config.js`: name, texts, phone, colours, sections.
* `apartments.json`: homes, sizes, prices, status.
* `index.html`: the lines at the top with title and description, the first heading, and the text in the footer. The address of the site is changed by the tool in step 3.
* The tower and the homes are 3D pictures of *this* building. Another building needs new renders.

## 2. The domain (5 minutes, then wait)

1. Open https://dash.cloudflare.com, choose **Add a domain**, type the client's domain, choose the **Free** plan.
2. Cloudflare shows two nameservers. Put these two in at the place where the domain was bought, instead of the old ones.
3. **Important:** if the client already has email on this domain, check that the MX and TXT lines are all in the Cloudflare DNS list before you change the nameservers. If not, their email stops.
4. Wait until Cloudflare says the domain is **Active** (some minutes, sometimes up to 24 hours).

No domain yet? Skip this step. After step 4 the site works on a free `...workers.dev` address.

## 3. Build the folder (1 minute)

In the project folder, with the real address of the client, without a slash at the end:

```powershell
node tools/build.mjs https://www.client.com
```

It makes a folder `arberia-dist` next to the project. It gives all big files a version in their address, writes the `_headers` file, leaves out files nobody needs, and checks the limits. It must end with **All checks fine.**

## 4. Upload (5 to 10 minutes, depends on the line: about 900 MB the first time)

```powershell
cd ../arberia-dist
```

```powershell
npx wrangler login
```

```powershell
npx wrangler deploy
```

The first command opens the browser, sign in there. The last one shows the `workers.dev` address at the end. Open it and look at the site.
Dragging the folder into the Cloudflare page does not work: that way takes only 1,000 files, the site has about 3,900.

## 5. Connect the domain (2 minutes)

Cloudflare, **Workers & Pages**, choose the project, **Settings**, **Domains & Routes** (newer accounts: the tab **Domains**), **Add**, **Custom Domain**, type `www.client.com`. Do it again for `client.com`.
If Cloudflare says that a record already exists, delete the old `A` or `CNAME` line of this name under **DNS** first.

## 6. Check (2 minutes)

* Open the site on a computer and on a phone: turn the tower, open a floor, a home and a room, move the time slider.
* `https://www.client.com/?perf` shows the numbers of the device.
* The big files must be kept for a year. This must show `immutable`:

```powershell
(Invoke-WebRequest https://www.client.com/ -UseBasicParsing).Content -match '3d/([0-9a-f]{8})/' | Out-Null; (Invoke-WebRequest "https://www.client.com/3d/$($Matches[1])/sq/blue/mini.webp" -UseBasicParsing).Headers['Cache-Control']
```

## Later changes

Change the files, then steps 3 and 4 again (without `login`). Only new files are uploaded. Visitors see changes at once: the page itself is never kept, and changed pictures get a new version.

## Limits (checked in the Cloudflare documentation, December 2026)

| | Limit | This site |
|---|---|---|
| Files | 20,000 (free plan) | about 3,900 |
| Biggest file | 25 MB | 13 MB |

Not tried yet: the upload itself (steps 2, 4 and 5), because it needs an account. The built folder was tested on a local server in Edge and in WebKit.
