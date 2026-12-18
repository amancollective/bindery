<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/bindery-logo-on-dark.svg">
    <img src="assets/brand/bindery-logo.svg" alt="Bindery" width="300">
  </picture>
</p>

<p align="center"><b>Print-ready journals and puzzle books, without the layout grind.</b><br>Make interiors and covers that fit the spine for Amazon KDP, right in your browser.</p>

<p align="center">
  <a href="https://amancollective.github.io/bindery/"><b>Open Bindery</b></a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#putting-it-on-kdp">Putting it on KDP</a> ·
  <a href="#host-your-own-copy">Host your own copy</a>
</p>

## What it does

Notebooks, journals, planners and puzzle books sell well on Amazon KDP, but getting the files right takes hours in a layout app: the inside margin changes with the page count, the cover has to be exactly as wide as the spine, and puzzle books need puzzles that actually work. Bindery does all of that for you.

- **Nine kinds of book:** lined, dot grid and graph paper notebooks, blank sketchbooks, journals, daily planners, habit trackers, sudoku books and word search books.
- **Every KDP trim size** from 5 × 8 in to 8.5 × 11 in, on white or cream paper, in black or colour.
- **Margins done for you.** The inside margin grows with the page count, exactly as KDP asks, so nothing disappears into the spine.
- **A cover that fits.** The cover PDF is the full wrap, back, spine and front, sized for your page count and paper. Spine text goes on automatically once the book is thick enough.
- **Puzzles that work.** Every sudoku has exactly one solution, in four levels. Word searches are made from your own lists, or from ten ready themes. Solutions go at the back.
- **Preview first.** See the pages and the cover, with the trim, fold and barcode lines marked, before you download.
- **Private.** Nothing is uploaded. The files are made in your browser.

## Use it

1. Open **[amancollective.github.io/bindery](https://amancollective.github.io/bindery/)**.
2. Choose the kind of book, the trim size and the paper.
3. Set the number of pages, or for a puzzle book, how many puzzles and how hard.
4. Add a title and, if you like, a subtitle and your name. Pick cover colours and write a few lines for the back.
5. Check the preview, then press **Download interior PDF** and **Download cover PDF**.

The numbers at the top tell you what KDP will see, for example **6 × 9 in, 120 pages, white paper: spine 0.270 in, full cover 12.52 × 9.25 in.**

Your settings are remembered in this browser. **Make new puzzles** gives a fresh set; the same settings otherwise make the same puzzles again, so you can download the cover later and it will still match.

## Putting it on KDP

1. On KDP, create a paperback and fill in the details.
2. Under **Print options**, choose the same paper, ink and trim size as in Bindery, and the same bleed setting.
3. Under **Manuscript**, upload the interior PDF.
4. Under **Book cover**, choose **Upload a cover you already have** and upload the cover PDF.
5. Open **Launch Previewer** and look through every page before you publish.

If you change the number of pages or the paper, download the cover again, because the spine width changes with them.

**Want to design the cover yourself?** Use the full cover size and spine width Bindery shows, keep text 0.125 in inside the trim, and leave the barcode area at the bottom right of the back clear. Bindery's cover preview marks all three.

### The rules Bindery follows

These come from KDP's help pages on [trim size, bleed and margins](https://kdp.amazon.com/help/topic/GVBQ3CMEQW3W2VL6) and [cover size](https://kdp.amazon.com/help/topic/G201953020), checked in December 2026. They are tested in [`test/kdp.test.js`](test/kdp.test.js).

| Rule | What Bindery does |
| --- | --- |
| Inside margin | 0.375 in up to 150 pages, then 0.5, 0.625, 0.75 and 0.875 in as the book gets thicker. Bindery adds an extra 0.125 in of breathing room. |
| Outside, top and bottom | At least 0.25 in, or 0.375 in with bleed, plus the same extra 0.125 in. |
| Bleed | Adds 0.125 in to the page width and 0.25 in to the height. |
| Spine width | Pages × 0.002252 in on white paper, 0.0025 in on cream, 0.002347 in for premium colour. |
| Cover | 0.125 in bleed all round, around the back, spine and front. |
| Spine text | Only from 80 pages. |
| Page count | 24 to 828 pages on white paper (590 at 8.5 × 8.5 and 8.5 × 11 in), 24 to 776 on cream, 72 to 600 for standard colour. Bindery adds note pages to reach the minimum and to make an even number. |

KDP sometimes changes its rules. If a file is rejected, [open an issue](https://github.com/amancollective/bindery/issues/new/choose) with the message KDP gave.

## Host your own copy

The `app` folder is the whole app: plain files with no server code.

### Netlify, in one click

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/amancollective/bindery)

Netlify copies this project into your GitHub account and publishes it at a web address of your own.

### GitHub Pages

1. Sign in to GitHub and press **Fork** at the top of this page.
2. In your copy, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish to GitHub Pages** and press **Run workflow**. Your copy appears at `https://your-name.github.io/bindery/`.

### Any web server

Copy everything inside the `app` folder to your web server.

### On your own computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else gets installed.

```bash
git clone https://github.com/amancollective/bindery.git
cd bindery
npm run dev
```

Then open http://localhost:4321.

## Questions

**Can I sell the books I make?** Yes. The pages, puzzles and covers Bindery makes are yours to publish and sell. Bindery's licence covers the app itself, not what you make with it.

**Does it work for other printers, like IngramSpark or Lulu?** The interiors usually do, since trim sizes are standard. Covers are sized with KDP's spine numbers, which differ a little between printers, so check their cover template.

**Why does it use Times and Helvetica inside the books?** They are built into every PDF reader and printer, so the files stay small and print the same everywhere.

**Can I add my own pictures or fonts?** Not yet. For a custom cover, use Bindery's sizes in your design app.

**Is it free?** Yes. Bindery is open source and runs in your browser.

## Want help?

Bindery is made by **Aman Dudeja**. If you'd like help publishing your books, or a tool like this built for your catalogue, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Contributing

Bug reports, new page designs and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Brand files and rules for the logo are in [docs/brand.md](docs/brand.md).

## Licence

Bindery is released under the [GNU Affero General Public Licence, version 3](LICENSE). You can use it, change it and host it for free. If you change it and offer it to other people as a service, you share your changes under the same licence. The books you make with it are yours, under any terms you like.

The fonts in `app/fonts` keep their own [SIL Open Font Licence](app/fonts/README.md). The Bindery name and logo are covered by the rules in [docs/brand.md](docs/brand.md#using-the-name-and-logo).

Bindery is not made by or connected with Amazon. Kindle Direct Publishing and KDP are Amazon's names.
