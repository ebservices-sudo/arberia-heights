# Publishing

## Change a price, a status or a text
1. Prices and status: `shared/apartments.json`. Texts, phone, addresses: `shared/config.js`.
2. `node tools/publish.mjs`. It puts both websites together and publishes them. About 20 seconds when only texts changed.

`node tools/publish.mjs web` or `tour` publishes one of them. `build` only puts them together in `dist/`.
A changed number of apartments, size or price is right on both websites after one publish. The prices "from" of the four types stand in `config.js` (`types`).

## Set up both websites for a new client
You need: Node, wrangler signed in to the right Cloudflare account, and the client's domain in that account.

1. Copy the folder and make a new git repository from it.
2. `shared/config.js`, `links`: `site: 'https://www.client.com'`, `tour: 'https://3d.client.com'`. These two lines are the only place where the addresses stand.
3. `tools/names.json`: the account number and two new names, for example `client-web` and `client-3d`. Names in `never` are refused.
4. `shared/config.js` and `shared/apartments.json`: name, texts, contact, apartments.
5. Pictures of the website: change the sources in `tools/pics.py`, then `python tools/pics.py`. The 3D pictures and models are in `tour/3d`.
6. `node tools/publish.mjs`. The first upload of the 3D is about 780 MB, it took 10 minutes here. Later ones take seconds.

With an own domain the tool tells Cloudflare to connect it (`custom_domain`). This step is written but has not been tried with a real domain yet.

## The old page
`arberia-heights` is not published from here, by order of the owner of 28 Dec 2026. The tool refuses the name. Its exact files are in commit `db07cc0`.
