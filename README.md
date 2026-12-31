# Patton Football

Independent football writing and interactive tools: https://patton.football/

## Homepage publishing

The homepage is static GitHub Pages HTML and vanilla JavaScript. The existing public tool URLs remain unchanged. The homepage adapts to real published content; empty collections and observations are hidden. Public navigation uses Writing, Explore (including the Explore the Data overview and currently published interactive projects), and About. “From the Data” is the recurring short-observation section. Preserve the existing #tools anchor and /tools/ URLs for inbound links; future interactive projects should be added to the Explore menu consistently on all published pages.

To add an article, first publish the approved article page (or verify its published HTTPS URL), then append its metadata to the `articles` array in the `published-content` JSON block in `index.html`:

- `title`: article headline.
- `summary`: short factual teaser.
- `date`: publication date, ISO YYYY-MM-DD.
- `topic`: one of `quarterbacks`, `running-backs`, `offensive-line`, or `draft-economics`.
- `url`: published article path or verified HTTPS URL.

For an observation, use the `observations` array:

- `title`, `summary`, and `date`: required.
- `context`: optional time window, season/week, or comparison context.
- `url`: optional published post or standalone note URL.
- `toolUrl`: optional public explorer URL, with a verified filter/deep link where supported.
- At least one of `url` and `toolUrl` is required. A concise note with a tool link can live directly on the homepage, without a separate article.

Latest entries sort by date. The latest article is featured, the next two appear immediately below, and the full article index is grouped by topic. The latest four observations are visible, with earlier ones available under a disclosure. The homepage keeps the live tool links prominent before article publication. Substack is a separate discovery/distribution link, not a required hosting dependency.

Do not put unpublished drafts, research evidence or unverified future links into these public arrays. The source is public. Verify publication approval and source/asset rights before adding article or observation content. Do not publish placeholder weekly observations: publish on editorial judgment rather than on a fixed cadence.

The existing search-indexing directive is preserved pending an explicit decision about discoverability. The weekly data refresh and tool releases are separate workflows.
