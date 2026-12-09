<p align="center"><img src="assets/Vexa.svg" alt="Vexa" width="120"></p>

# Vexa

## Using the assets through jsDelivr

jsDelivr serves static files straight from a public GitHub repo. Replace `USER` and `REPO` (and use a tag or commit instead of `@main` in production):

```
https://cdn.jsdelivr.net/gh/USER/REPO@main/assets/Vexa.svg
https://cdn.jsdelivr.net/gh/USER/REPO@main/assets/style.css
https://cdn.jsdelivr.net/gh/USER/REPO@main/assets/app.js
```

Only the static files in `assets/` work this way. The PHP files (`api.php`, `login.php`, ...) need real PHP + MySQL hosting such as InfinityFree and cannot run on a CDN.

## Before you push to GitHub

* `config.php` is git-ignored. Copy `config.sample.php` to `config.php` on your server and fill it in. Never commit it.
* `uploads/` content (user avatars and images) is git-ignored.
* Rotate any DB password or KLIPY key that was ever in a shared zip.

---

# Discuss v2: chat, DMs, groups, calls, profiles, blocking, admin (InfinityFree)

PHP 7.4+ / MySQL-MariaDB / vanilla JS. No Node, Docker, VPS, WebSockets or background workers.

## Upgrading your existing site (v1 -> v2)
1. **Keep your current `config.php`. Do not overwrite it.** (The zip contains `config.sample.php` only.)
2. Upload everything else from this zip into `htdocs/` (overwrite files; includes the new `media.php`, `uploads/`, `includes/media.php`).
3. Open `https://yourdomain/install.php?key=YOUR_INSTALL_KEY` (use the `install_key` from your config). It adds the new tables and columns without touching existing users, messages or DMs, and lists what it did. Running it again is harmless. (The site also upgrades itself the first time any page loads.)
4. On the same page, **create the Administrator access code** (10+ characters). It is saved only as a one-way hash in the database.
5. **Delete `install.php`** again. Check the installer shows ✔ for "uploads/ folder writable"; if not, create a folder named `uploads` in `htdocs` with permissions 755.

Fresh install: copy `config.sample.php` to `config.php`, fill in the InfinityFree DB host/name/user/password and a random `install_key`, upload, then follow steps 3-5. (`sql/schema.sql` is an optional phpMyAdmin alternative that needs MariaDB.)

## What changed
| Area | Files |
|---|---|
| Backend | `api.php` (all endpoints), `includes/chat.php` (blocking, groups, rosters), `includes/schema.php` (tables + safe migration), `includes/media.php` + `media.php` (image uploads), `includes/bootstrap.php`, `login.php`, `install.php`, `index.php` |
| Front end | `assets/app.js`, `assets/style.css` |
| New tables | `chat_blocks`, `chat_groups`, `chat_group_members`, `chat_settings`, `chat_admins` |
| New columns | `messages.group_id`, `profiles.{display_name,bio,pronouns,avatar,banner,suspended}`, `voice.{room,kind,cam}` |

## Features
**Design**: dark charcoal/black with purple accents and subtle glow, tooltips, active states, skeleton loaders, empty states, inline errors, responsive drawers for tablet/phone. The members (people) icon in the chat header now sits in a button group with the new **Admin Access** shield button right beside it.

**Blocking** (enforced in PHP, so direct API calls can't bypass it). Rules:
* A blocked user cannot start a DM with you, send you DMs, or call you; you can't do those to them either until you unblock. Existing DM history is kept and still readable by both; nothing is deleted. The blocker sees a "You blocked X" bar; the blocked user just gets a generic "message couldn't be delivered".
* Neither side can add the other to a group (generic "can't be added" message, so a block is never revealed).
* **Shared groups / #general**: nobody is removed and no messages are deleted. For the blocker, the blocked user's messages are collapsed ("Message from a blocked user · Show") and don't count as unread. The blocked user isn't notified.
* **Calls**: blocked pairs are hidden from each other's voice/group-call rosters and signaling between them is refused, so they are never connected.
* Manage the list in **Settings > Blocked users**; block/unblock also from profiles and the conversation "..." menu (with a confirmation prompt).

**Groups**: create with name, optional icon, multiple members; shown in the sidebar beside DMs; history, unread badges, "Seen by N of M"; details modal; roles owner/admin/member. Owner: change roles, delete group. Admins: rename, icon, remove members (below their rank), choose whether *all members* or *only admins* may invite. Anyone can leave; if the owner leaves, ownership passes to the longest-standing admin/member; an empty group is deleted. Max 50 members.

**Group voice/video calls**: Voice/Video buttons in the group header; others get an incoming-call overlay (Accept / Decline) and a Join banner in the group. Mute, camera toggle, leave, participant grid, speaking highlight (Web Audio), mute badges. Media streams and call rows are cleaned up on leave/close/stale (25 s heartbeat).

**Profiles**: avatar, banner, display name (unique `@username` unchanged), bio (160), optional pronouns, accent color. Uploads: JPEG/PNG/WebP only, avatar ≤ 2 MB (≥ 64 px), banner ≤ 4 MB (≥ 300x100), ≤ 12 megapixels, validated on the server, re-encoded with GD (strips hidden payloads; avatars 256x256, banners 1200x400), random file names, stored in `uploads/` (direct access denied by `.htaccess`) and served only to logged-in users by `media.php`. Preview before saving. Defaults: initial-letter avatar / tinted banner. You can edit only your own profile (the server uses your session id, never a request parameter).

**Admin access**: the shield button beside the members icon opens a password-style prompt. The code is verified on the server against a bcrypt hash (never in JS, HTML or public config). 5 wrong attempts per user (or 20 per IP) lock out for ~15 minutes. A correct code grants the admin role to that account; admins get a panel: stats, user list (grant/revoke admin, suspend/restore), delete groups, change the code, delete messages in the public #general channel. Admins **cannot** read private DMs or groups. Lost the code? Re-run `install.php` with your install key to set a new one. Revoke people in the panel if the code leaks, then change it.

## Calls: how they work on InfinityFree, and limits
* Media is peer-to-peer WebRTC; PHP only relays offer/answer/ICE via AJAX polling (every ~1.2 s while a call/voice session is open, 3 s otherwise). No WebSockets exist on free hosting, so expect a few seconds for a call to connect.
* **STUN only by default.** Roughly 10-20% of networks (corporate, some mobile carriers) also need **TURN**. Add one under `ice_servers` in `config.php`. Without it those calls show "Connection failed". Nothing is faked.
* Group calls are a mesh (each person connects to each other person): fine for ~4-6 people, heavy beyond that. Group *video* is sent only if the camera was on when you joined (no renegotiation); you can toggle it on/off afterwards. Joining audio-only still lets you see others' video.
* Polling uses hosting hits/CPU. If you see 503/509 errors raise `poll_ms` to 5000+. Calls only ring while the recipient has the site open.

## Known limitations (honest list)
* **Not verified in real browsers/devices.** The sandbox has no browser, so: audio/video capture, mobile layout and visual appearance were NOT checked by eye, and real TURN/NAT traversal was not exercised. Please test a 2-3 device call (one on mobile data) and a phone-width view after installing.
* Admin message deletion isn't pushed live; other open clients see it after reopening the chat.
* Without GD, uploads are stored as validated originals (not re-encoded). They remain served only via `media.php` with `nosniff` and a locked-down CSP.
* Blocked users may infer a block (failed sends, vanishing from call rosters). Hiding that completely isn't possible without breaking features.
* Admin-code entry grants a permanent admin role to the account until revoked.
* No message editing/deleting by normal users, no reactions or typing indicators (not requested).

## Troubleshooting
| Problem | Fix |
|---|---|
| 404 on `login.php` | Files are in the wrong folder; they must be directly in the domain's own `htdocs`. |
| "Database not reachable" | Host is `sqlNNN.infinityfree.com`, not `localhost`; check name/user/password. Set `debug => true` briefly to see the real error. |
| Upload says folder not writable | Create `htdocs/uploads` (755). |
| Images don't show | They load via `media.php` and need you to be logged in; hard-refresh (Ctrl+F5). |
| Admin prompt: "not set up yet" | Create the code in `install.php` (step 4). |
| Locked out of admin prompt | Wait ~15 minutes. |
| New columns missing errors | Open `install.php?key=...` once more. |
| Call stuck on "Connecting…" | Add a TURN server; check both browsers allow mic/camera and the site uses HTTPS. |
| "Security token expired" | Reload the page. |

## Test summary (PHP 8.3 + MariaDB 10.11, plus headless DOM and a Node WebRTC stack)
* **Upgrade** of a real v1 database: 4 users / 9 messages preserved, 10 columns added, second run a no-op. **Fresh install** from the package and `sql/schema.sql`, both idempotent.
* **API**: registration/login, DMs, #general, blocking in every direction (DM create/send/call, group add, shared-group collapse, unread, call rosters), groups (create, roles, kick, invite policy, leave/ownership transfer, outsider denied), profile saves and rejected uploads (PHP-as-PNG, tiny, huge, text-as-JPG, polyglot PNG+PHP: payload stripped), media access control, admin verification + lockout, suspend, admin-only endpoints, 1:1 call lifecycle, General Voice, group-call signaling auth.
* **UI** (headless DOM, 35 checks, no console errors): group creation, details, rename, group messages, incoming group-call overlay/decline, profile card, block/unblock, blocked-users list, profile editing, admin prompt/panel.
* **Real media connection**: two WebRTC peers (werift, not a browser) negotiated through the live PHP signaling relay and connected (ICE+DTLS) in ~0.9 s, exchanging data both ways; a non-participant's signal was rejected.

## Expanded Admin Console (v4)

After logging in as an administrator, open the existing Admin panel and choose **Open full Admin Dashboard**. The dashboard uses the current PHP session, CSRF token, existing MySQL database, and the `admins` table; each dashboard API action independently calls `require_admin()` on the server.

The v4 schema migration is idempotent and creates these additional tables without deleting existing data: `admin_audit`, `admin_reports`, `admin_announcements`, `admin_feedback`, and `admin_notes`. Existing installations migrate automatically when `ensure_schema()` sees the schema version change. You can also run `install.php` with your existing install key if you prefer to verify the migration manually, then delete/lock down `install.php` according to your normal installation process.

Implemented in this console: database-backed overview metrics and registration trends; paginated user search and online/suspended/admin filters; reasoned suspend/restore/admin-role/warning actions and private staff notes; profile reports and moderation queue; group metadata/deletion and active call counts; persisted announcements with in-app announcement banners; persistent global feature settings; default theme color settings that do not overwrite saved user themes; feedback submissions and staff workflow; searchable/exportable admin audit records; and safe storage/database health checks.

Hosting and scope notes: this app is designed for shared PHP/MySQL hosting such as InfinityFree. It does not have a background worker or WebSocket service. Scheduled announcements, automatic percentage rollouts, reliable screen-share telemetry, raw server error-log access, privileged custom roles, protected database backup/restore, temporary bans with expiry, and several advanced moderation workflows are not implemented by this release. The maintenance-mode, screen-share, upload-size, and some policy settings are stored but are not enforced in every relevant path; the UI labels these limitations. Do not treat a stored flag as an enforcement boundary. Database backups should be created using the hosting provider's private database export facility until a secure backup/restore flow is implemented.

## Admin panel still showing the old version? (fix kit)
Typical causes are a cached script, a stale file on the server, or an un-run migration.
1. Upload `index.php`, `admin.php`, `admin-check.php` and `_htaccess` (rename it to `.htaccess`) into `htdocs/`, overwriting the old ones. Pages now load `app.js`, `style.css`, `admin.js` and `admin.css` with the file's modified time in the URL, so a re-uploaded file is never served from a stale cache.
2. Open `https://yourdomain/admin-check.php?key=YOUR_INSTALL_KEY`. It lists every admin-related file, the newest-version markers inside it, the database schema version and the five admin tables, then tells you exactly which file to re-upload. The "Run database migration" button runs the same safe migration as `install.php`.
3. Hard-refresh once (Ctrl+F5).
4. **Shield button behaviour**: for administrators it now opens the full dashboard (`admin.php`). Shift+click opens the quick legacy panel. Non-admins still see the access-code prompt and are sent to the dashboard after entering the right code.
5. Delete `admin-check.php` when finished.

## v5 design overhaul (presentation layer)
- New: `assets/vx-design.css` (design tokens + restyle of every screen, loaded after `style.css`), `assets/vx-motion.js` (header elevation on scroll, a real "Latest" jump button, pane-enter animation), polish appended to `assets/admin.css`. Wired into `index.php`, `login.php`, `install.php`, `admin-check.php`.
- No database changes and no migrations. No feature code was modified.
- **Upgrading: keep your existing `config.php`** (the one in this zip is a sanitized template) and your existing `uploads/` folder.
- The display font (Archivo) loads from Google Fonts with system fallbacks; remove the `<link>` tags if you want zero third-party requests.
- Rotate your KLIPY key and DB password if the previous zip was shared anywhere.
- **Button sounds:** synthesized in-browser, modelled on aether1.ai (deep sub swells + dark D-minor-7 pad, nothing above ~1.5 kHz). Settings: on/off, Aether/Clicky style, volume (default 50%), separate hover on/off.
- **Wallpaper** now spans the entire app (sidebars + header are frosted glass over it); the "Apply to" option is fixed to the whole app. **v7 visuals:** film grain, orbiting-light border on primary buttons, dot-matrix cursor reveal on secondary buttons, neon tab underlines with dot-matrix glow, bracketed mono section labels, HUD corner ticks on login, floating empty-state icons.
- **Immersive layer v6** (`vx-motion.js` + end of `vx-design.css`): cursor-reactive dust field with constellation lines and click bursts, a target-lock reticle that snaps onto hovered controls, cursor dot + aura, spotlight, magnetic buttons, 3D tilt, text-decode on button hover. Desktop mouse only; off for touch and reduced-motion. Buttons are Lando-style (bold uppercase, white slam on primary) fused with Aether glass + HUD corner ticks.
- **No more auto-scroll:** unchanged messages (text, images, GIFs, embeds) keep their live DOM across refreshes instead of being rebuilt, the view is anchored to the first visible message, and "stuck to bottom" follows where you actually scrolled (not transient layout), so reading older messages is never interrupted.
- **DMs without friending:** `dm_open` no longer requires an accepted friendship (blocking is still enforced both ways).
- **Admin timestamps:** MySQL DATETIMEs carry no timezone and use the DB server clock; admin API responses now convert them to true UTC ISO-8601 (`vx_iso_times()` in `includes/bootstrap.php`, using the DB's actual offset) and `assets/admin.v4.js` renders them in the viewer's local time.
