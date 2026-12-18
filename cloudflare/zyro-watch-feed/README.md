# Zyro Watch feed

The Watch page is backed by the Cloudflare Worker `zyro-watch-feed`.

## Publishing rule
A video is published only when:
- its channel is active in the `watch_channels` D1 table; and
- the exact hashtag `#zyro-client` appears in its title or description (case-insensitive; partial hashtags such as `#zyro-client-news` do not match).

The Worker checks each active channel's public YouTube RSS feed every 15 minutes, stores matching video IDs in the existing `zyro-website-db` D1 database, and exposes the approved list at `/videos`. The website embeds videos with YouTube's privacy-enhanced `youtube-nocookie.com` player. Video files are not copied or hosted by Zyro.

## Current source
- Handle: `@buildwithaniket`
- It is seeded in D1 as a pending handle; the Worker resolves the stable YouTube channel ID on its first sync.

## Add another approved channel
Insert a row in D1:
```sql
INSERT INTO watch_channels (channel_id, handle, display_name, active)
VALUES ('pending-yourhandle', '@yourhandle', 'Channel display name', 1);
```
The Worker resolves pending handles on the next scheduled run. Set `active=0` to pause a source without deleting its history.

## Runtime
- Worker: `zyro-watch-feed`
- Cron: `*/15 * * * *`
- D1: `zyro-website-db`
- API: `https://zyro-watch-feed.aniketbanerjee12233.workers.dev/videos`
- Public website: `https://zyro-client.pages.dev/watch/`

The API only permits browser reads from the Zyro Client Pages origin.
