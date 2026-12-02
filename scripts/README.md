# Site check

`site-check.py` is an offline linter for this static site. Scout and Auditor can run it instead of (or before) a manual pass. It uses only the Python 3 standard library and never fetches the live site.

## Run it locally

From the repository root, with Python 3.9+:

```bash
python3 scripts/site-check.py
```

Useful flags:

```bash
python3 scripts/site-check.py --json        # machine-readable report
python3 scripts/site-check.py --warn-only   # print the same issues, always exit 0
```

The script exits `0` when there are no errors (warnings are allowed) and `1` when any **ERROR** is found, unless `--warn-only` is set. Run it against the branch you are reviewing, or against `main`, to see current issues.

## What it checks

Issues are printed in two groups, `ERROR` and `WARNING`, as `file: detail`.

**Errors** (fail the script and the GitHub Action):

- **Broken internal links and assets** — `href`, `src`, and `srcset` values that resolve to a file in this repo are checked; a missing file is an error. External URLs, `mailto:`, `tel:`, `sms:`, `javascript:`, `data:`, and hash-only links (`#…`) are ignored and are not fetched.
- **Sitemap vs pages** — every `<loc>` in `sitemap.xml` must map to an HTML file in the repo, and every content HTML page must be listed. `404.html` and similar error/utility pages, plus Google site-verification files, are excluded.
- **Host and scheme** — in `canonical`, `og:*`, `twitter:*`, and JSON-LD URL values that point at this site, the host must be exactly `thetreeservicellc.com` (lowercase, no `www`). `http://` and the `johnsbmbtreeservice.com` / GitHub Pages hosts are errors. Third-party URLs in JSON-LD (maps, sameAs, and the like) are left alone.
- **Canonical consistency** — `og:url` must equal the canonical URL, and the canonical must match the file path (`https://thetreeservicellc.com/` for `index.html`, `https://thetreeservicellc.com/page.html` for `page.html`).
- **Required tags** — missing or empty `<title>`, meta description, `og:title`, `og:description`, or `og:url`. An `<img>` with no `alt` attribute is an error.
- **Truncated text** — a title or description that starts with `&` (usually a cut-off “&amp; operated…” line).
- **JSON-LD** — every `application/ld+json` block must parse as valid JSON.

**Warnings** (do not fail the script):

- Title, meta description, `og:title`, or `og:description` starts with a lowercase letter, or ends in a dangling dash (`–`, `—`, or `-`).
- An `<img>` with an empty `alt=""` (often decorative, but worth a look).
- A duplicate `<loc>` in the sitemap, or a sitemap entry that points at a utility page.

The script does **not** check that external links return 200, and it does not replace a live crawl of https://thetreeservicellc.com.

## How to read the CI result

A free GitHub Actions workflow (`.github/workflows/site-check.yml`) is meant to run this script on every push and pull request, on `ubuntu-latest`, with `actions/checkout` and `actions/setup-python`. The workflow file will be added to this PR once a GitHub token with the `workflow` scope can push it. Until then, run the script locally as above. After the workflow is in the repo:

1. Open the pull request and look at the checks at the bottom, or go to the repo’s **Actions** tab and open the **Site check** run for that commit.
2. A green check means the job exited 0: no errors. Warnings, if any, are still in the log.
3. A red X means the job exited 1: at least one **ERROR**. Open the **Run offline site checks** step and read the `ERROR (N)` block. Each line is `file: detail`.
4. Existing issues on `main` will fail this check until a separate HTML-fix PR lands. This workflow only reports problems; it does not change pages.

`--warn-only` is for a local preview. CI does not use it, so errors still fail the pull request.
