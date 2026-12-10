# Shoji Mori — website refresh

Five static pages, built in ver2/ so the existing GitHub Pages site stays intact during review. The redesign makes the research question, publications, and CV immediately accessible, with an editorial layout and credited research imagery.

## Preview and validation

Node.js 22 or later is sufficient. There are no package dependencies to install.

    cd ver2
    npm run dev

Open http://127.0.0.1:4321/. The server binds only to the local machine, watches src/, and rebuilds after edits. Refresh the page to see changes.

    npm test
    npm run build
    npm run check

The build produces dist/ with five main routes, two print-preview routes, a 404 page, a redirect from the former /news/ page to /talks/, a sitemap, a bibliography download, and copies of the existing public PDFs. dist/ is ignored. The checker validates document structure, internal links and fragments, local assets, citation exports, and record counts.

Disk Lab (/disk-lab/) is not built here: it is static files kept at the repository root (disk-lab/, the rebuilt Disk Lab since 2026-12-10, its notes in disk-lab/DESIGN.md; the first Disk Lab is at disk-lab-old/ and /disk-lab-old/, its notes in disk-lab-old/README.md and disk-lab-old/DESIGN.md). The build copies disk-lab/ into dist/ so that the preview serves it and the checker finds what the home and research pages' Disk Lab card links to; release leaves it alone. The card's picture is public/images/web/disk-lab-*.webp, the rebuilt page as it opens. (The cross-document view transition in src/layouts/base.html grew the first Disk Lab's still into its stage, disk-lab-old/DESIGN.md section 12; the rebuilt page takes no part in one.)

## Updating the site

All content is in src/data/*.json (site.json: profile, contact, home statement and representative papers; publications.seed.json; presentations.json; research.json; cv.json; materials.json). To publish a change:

    cd ver2
    npm run release        # build, check, test, and copy the generated site into the repository root
    cd ..
    git status             # review the changes
    git add -A && git commit -m "..." && git push

GitHub Pages serves the repository root from main, so the push publishes the site.

New papers can be pulled from NASA ADS by ORCID:

    ADS_API_TOKEN=... npm run sync:ads

This adds refereed papers that are not yet listed to publications.seed.json, in the existing format. Add a plain-language summary or "selected": true if wanted, then release. The token is created at https://ui.adsabs.harvard.edu/user/settings/token and is not stored in the repository.

A talk with "highlight": true (invited talks by default) is shown in full and may carry summaryEn/summaryJa. After adding Japanese text, run `python3 tools/subset-jp-font.py --check`; see docs/asset-sources.md for rebuilding the font subset.

## Content

- src/pages/: page structure and bilingual editorial text.
- src/layouts/base.html: navigation, language controls, metadata, and contact.
- src/styles/styles.css: responsive typography, layouts, and print styles.
- src/scripts/site.js: language persistence, filters, menus, citation copying, printing, and the existing contact integration.
- src/data/publications.seed.json: 22 publications migrated from the existing site.
- src/data/presentations.json: 61 presentations, including three records without an assigned domestic/international scope. These remain visible in the complete list and under “Unspecified.”
- src/data/research.json, cv.json, materials.json: four research themes spanning 2016–2025, eight CV sections, and 12 materials. Research references use stable publication IDs.
- src/data/provenance.json: original source hashes and migration counts.
- docs/asset-sources.md: figure sources and credits.
- docs/2026-09-12-design-review.md: design references, the rationale for the revision, research evidence, and the feature audit.

Each record's id should remain stable when editing or reordering it. Add new records with a new, unique ID. Publication and presentation content is rendered into HTML, so it is readable without JavaScript. Filters, language switching, and copying require JavaScript. The language preference uses the same localStorage key (lang) as the current site.

The new JSON files are the content inputs for this preview. They are a preserved snapshot of the existing site's content, **not an updated ADS feed**. This implementation does not add ADS synchronization or display unverified citation metrics. The current site's root data files and admin/ are unchanged.

Before production use, connect the existing admin export to the new build. The admin currently exports publications_data.js and presentations_data.js, so replacing those root files alone does not update this preview's JSON inputs. The feature audit records this remaining integration work.

The earlier July design and implementation documents describe a wider Astro/data-automation migration. This revision implements the design and usability work with the existing static-site approach and no new dependencies. It does not claim completion of that separate infrastructure plan.

## Bibliography and PDF output

Publication titles and names retain the published language. English papers remain in English even in the Japanese interface; the Japanese review retains its Japanese title. Accessible summaries remain bilingual. The home page's representative papers are an editorial selection spanning the research history, independent of the older archive's selected-work flags.

The publications and talks pages link to dedicated print previews at /publications/print/ and /talks/print/. Users choose Japanese or English and either the complete list or the current search results, then use their browser's print-to-PDF command. Empty search results disable the print button. The talks export contains presentations, excluding the separate materials catalogue.

Search filters are encoded in the archive URL and carried into the preview. Print language changes do not modify the saved website language; the return link restores the source language and filters, including after a preview reload. The print routes are excluded from the sitemap and marked noindex. Without JavaScript, browser printing still provides the complete English list.

## Contact and external services

The existing Formspark endpoint, honeypot, email address, and Cloudflare Turnstile site key are preserved. Turnstile loads only when the contact form is opened. No external message was sent during development. Actual delivery and the production domain's CAPTCHA configuration require a production check; direct email is always available.

## Publishing

The repository currently publishes its root from main. Nothing in this preview changes that setup or deploys automatically. The local preview is the review artifact.

After explicit approval to publish, rebuild and validate the site, then copy the generated HTML, CSS, JavaScript, images, bibliography, sitemap, and route directories from ver2/dist/ into the repository root, preserving the existing public files and admin/. Review the resulting diff before committing and pushing. Do not copy dist/ wholesale over unrelated root directories.

Old home-page anchors for research, publications, presentations, materials, and CV are redirected to their new routes. Existing PDF URLs and Google verification are retained.
