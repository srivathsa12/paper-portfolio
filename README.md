# One sheet of paper — portfolio

A portfolio where one sheet of graph paper folds itself as you scroll, and unfolds at the end into a letter.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Press **F** to switch between the journey and the flat page.

## Where things live

| To change | Edit |
| --- | --- |
| Your name, intro, about, contact | `content/site.ts` |
| Projects (one block = one sheet) | `content/projects.ts` |
| Colours, grid, fonts, sizes | `app/globals.css` (top of the file) |
| Home sections | `components/Sections.tsx` |
| Project page | `app/work/[slug]/page.tsx` |

## Status (Sunday sprint)

- [x] Wed: skeleton, content, flat page, project pages, 404, graph-paper look
- [ ] Thu: paper fold prototype in 3D (React Three Fiber), scrubbed by scroll
- [ ] Fri: the journey: plane, stack of sheets, unfolding letter
- [ ] Sat: loader, pen cursor, crumpled 404, performance, accessibility
- [ ] Sun: test, fix, deploy on Vercel

Review before launch: the tagline and the closing line in `content/site.ts` are drafts.

## License

© 2026 Srivathsa Sherla. All rights reserved. You're welcome to read the code and learn from it, but please don't copy the site or reuse it as your own. The full terms are in [LICENSE](LICENSE). Fonts, libraries and artwork by others are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
