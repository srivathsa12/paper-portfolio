# Paper Portfolio

My portfolio, built as a sheet of graph paper on a desk. Scroll, and the sheet folds itself into a plane and flies you through my work. The last stop is a letter you can write to me.

**[Visit the site](https://srivathsa-sherla-portfolio.vercel.app)** · [Flat version](https://srivathsa-sherla-portfolio.vercel.app/flat) · [How the fold works](#how-the-fold-works) · [Run it locally](#run-it-locally)

[![The home page: a sheet of graph paper with my name on it, next to a notebook, a pen and an ID card](docs/preview.jpg)](https://srivathsa-sherla-portfolio.vercel.app)

## Things to try

- Click the notebook, the pen or the ID card on the desk.
- Press <kbd>F</kbd> to lay the site flat, with no 3D.
- Drag the notes and photos around in About.
- Draw a line in the contact section. The plane will fly it.
- Write a letter and send it. It folds into an envelope, then opens in your mail app.

## How the fold works

The fold is calculated in code, not played back from a 3D animation file. It all lives in [`lib/fold.ts`](lib/fold.ts).

1. The sheet is a grid of points in A4 proportions.
2. A crease is a straight line. Points on one side of it swing around it, like a door on a hinge.
3. Points close to the crease turn a little less, so the fold looks soft, like real paper.
4. The plane takes four stages: corners in, edges in, fold in half, wings down. Each stage starts from the paper the last one left behind.

Your scroll position sets how far along the fold is, so scrolling back up unfolds the paper.

## Details

- **Day and night.** The desk lighting follows the time in Bengaluru.
- **Reduced motion.** If your device asks for less motion, or can't draw 3D, you get a plain page instead.
- **Light on the GPU.** The 3D scene stops drawing when nothing is moving or it's off screen.

## Run it locally

You need Node.js 20.19 or newer.

```bash
git clone https://github.com/srivathsa12/paper-portfolio.git
cd paper-portfolio
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

No environment variables are needed. In production, `NEXT_PUBLIC_SITE_URL` sets the address used in share cards and the sitemap.

## Find your way around

| Path | What's there |
| --- | --- |
| [`content/site.ts`](content/site.ts) | Name, intro, about and contact text |
| [`content/projects.ts`](content/projects.ts) | The projects, one entry each |
| [`app/`](app) | Pages, fonts and global styles |
| [`components/paper/`](components/paper) | The 3D desk, sheet and plane |
| [`components/journey/`](components/journey) | The scroll sequence on the home page |
| [`lib/`](lib) | Folding math and small helpers |

To add a project, copy an entry in `content/projects.ts` and put a 1440 × 900 screenshot at `public/work/<slug>.webp`.

## Built with

[Next.js](https://nextjs.org), [React Three Fiber](https://r3f.docs.pmnd.rs), [GSAP](https://gsap.com) and [Lenis](https://lenis.dev), written in TypeScript and hosted on Vercel.

## License

© 2026 Srivathsa Sherla. All rights reserved. Read the code and learn from it, but please don't reuse the site as your own. See [LICENSE](LICENSE) for the full terms and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for work by others.
