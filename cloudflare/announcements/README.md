# Site announcements and known issues

The banner at the top of every page and the "Known issues" box on `/changelog/` come from the
`ANNOUNCEMENTS` KV namespace bound to the zyro-client Pages project, key **`active`**.

Cloudflare dashboard → Storage & Databases → KV → ANNOUNCEMENTS → add key `active` with a JSON array:

```json
[
  {
    "id": "msa-timeout-dec",
    "level": "issue",
    "title": "Known issue",
    "text": "Microsoft sign-in can time out on the first try. Press Sign in again and it completes.",
    "link": "/faq/",
    "linkText": "Workarounds",
    "starts": "2026-12-20",
    "expires": "2027-01-10",
    "pages": ["/", "/downloads/*"]
  }
]
```

- `level`: `info` (blue "Update"), `warning` (amber "Heads up") or `issue` (red "Known issue").
- `pages` is optional; omit it to show everywhere. A trailing `*` matches a prefix.
- `starts` / `expires` are optional dates; expired entries disappear on their own.
- The first matching entry is the banner; `issue` and `warning` entries are also listed on `/changelog/`.
- Visitors can dismiss a banner; it stays hidden for them until you use a new `id`.
- Changes show within about a minute. Delete the key (or set `[]`) to remove everything.

# Release notes for the changelog

Any version published to the `DOWNLOADS` KV (a `win-<version>` key) appears on `/changelog/` and in
`/changelog.xml` automatically. To give it real notes, add a `notes-<version>` key in `DOWNLOADS`:

```json
{"title":"Zyro Client 2.2.0-beta","date":"2027-01-12","summary":"One-line summary.","added":["..."],"changed":["..."],"fixed":["..."]}
```

Older history lives in `data/releases.json`.
