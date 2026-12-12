# Orbital Space

[Русский](README.md) · [Architecture](docs/ARCHITECTURE.md) · [Sources and licences](docs/SOURCES.md) · [Changelog](CHANGELOG.md)

Orbital Space is an interactive 3D planetarium for exploring orbital motion, moons, exoplanets and compact objects. It provides 11 scenes, object cards and 10 lessons with quizzes in Russian and English. It uses Three.js and WebGL 2.

**[🪐 Open in Telegram](https://t.me/OrbitalSpace_bot?startapp)** · [Open in browser](https://alumolin.github.io/OrbitalSpace/)

Use the Share planetarium button in the header to send the Mini App link to a Telegram chat.

**License:** original Orbital Space software is licensed under the [MIT License](LICENSE). Third-party libraries, textures, images and the archived original prototype are not relicensed; see [sources and licensing terms](docs/SOURCES.md).

## Why Orbital Space?

- Completely free, non-commercial educational project.
- No ads or paid subscriptions.
- No installation required: runs in a browser or directly in Telegram as a Mini App.
- Source code is publicly available on GitHub.
- Russian and English interface.
- Interactive astronomy education: 3D scenes, time controls, orbits, object cards and lessons with quizzes.

![Solar System view](docs/media/solar.png)

[Orbit animation](docs/media/orbits.gif) · [Black hole animation](docs/media/black-hole.gif) · [Mobile view](docs/media/mobile.png)

## Run locally

Open the standalone HTML from the distribution in a current Chrome, Edge or Firefox browser with WebGL 2. For development, install Node.js 24 LTS and run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To build, test and produce the standalone HTML:

```sh
npm test
npm run build
npm run preview
npx playwright install chromium
npm run test:browser
npm run build:standalone
```

Use `npx playwright install --with-deps chromium` if the Linux system needs browser libraries. Serve `dist/` on any static web server. The browser URL supports `?lang=en&scene=earth` and other scene keys.

## Deploy to GitHub Pages

Push the source to `main` in a public GitHub repository. Under **Settings → Pages**, choose **GitHub Actions** as the publishing source. Run **Deploy Orbital Space** in the Actions tab and open the URL reported by the deploy job. The build uses relative asset URLs for project paths such as `https://OWNER.github.io/OrbitalSpace/`. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Register the Telegram Mini App

Create a bot with `/newbot` in [@BotFather](https://t.me/BotFather). Keep its token private. No bot token is needed by the static app. Set up the bot’s **Main Mini App** using the deployed HTTPS URL, then open `https://t.me/BOT_USERNAME?startapp`. For a named Mini App, use `/newapp` and set a short name such as `orbital`, then open `https://t.me/BOT_USERNAME/orbital`. The optional `/setmenubutton` command adds a launch button to the bot chat. Test WebGL, camera input, fullscreen and lifecycle on Android, iOS and Windows. [Telegram Mini Apps documentation](https://core.telegram.org/bots/webapps)

## Model

The app solves Kepler’s equation using fixed orbital elements. Opening positions are illustrative. Educational scale changes distances and radii while preserving orbital periods. The black hole shader illustrates differential rotation, lensing and brightness asymmetry. Its horizon marker and apparent shadow are drawn separately. The pulsar scene slows down the spin for observation. See the architecture notes for model assumptions and the source register for credits.
