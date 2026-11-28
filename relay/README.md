# lifegame relay

Online rooms for the arcade, on Cloudflare. Remote play used to run on
Firebase, which is Google at both ends — the SDK comes off `gstatic.com`, the
database lives on `firebaseio.com` — and neither host is reachable from
mainland China, so a game with a friend there could not connect at all. It did
not even fail: it sat on "连接中…" forever.

One Durable Object per room code holds that room's state; every player keeps a
WebSocket open to it. Manilha and gomoku use a shared map with presence at
`/room/<code>`. Undercover uses a separate room type at `/undercover/<code>`
that deals private words and enforces turns and voting on the server.

Who uses it:

- **Manilha** (`game/truco.html` in the browser, and the Manilha iOS app,
  `chf-NewStart/manilha-ios`). Both speak the room contract in
  `game/truco-online.js`, so the same room can be played from both, with
  either one hosting. Rooms are `wss://…/room/<7-letter code>`.
- **gomoku** can use it too: set `RELAY` in `game/gomoku.html` (empty means
  it keeps using Firebase).

- **Undercover** (`game/undercover.html`) uses the dedicated room protocol below.

## Undercover rooms

Clients connect to `/undercover/<7-character code>` and send
`{t:"hello", mode:"create"|"join"|"resume", token, name, avatar}`. A client
generates 32 random bytes for its private seat credential and encodes them as
64 lowercase hex characters. Only the room code belongs in an invite link.
The room stores the token digest and binds the authenticated seat to the
socket. Reconnecting with the same token restores the seat and replaces its
old connection. Host controls transfer to a connected member when needed.

The server sends each member a `state` message with their public seat ID, the
roster, room settings, recent messages and their own game view. During a match
only that member's word is included. If the host enables the informed option,
undercover players privately receive their role. Final results show everyone's
words and roles. The host can change settings in the lobby and start a game
with 3–10 connected members.

`chat` takes up to 280 characters and works in every phase, including after
elimination. `clue` takes up to 120 characters on the speaker's turn and
`vote` takes a target seat. Host controls include `skip` for an offline
speaker, `tally` after every connected eligible voter has voted, and `lobby` to
return the group to the lobby. A client can send `leave` to relinquish its seat.
An optional unique `requestId` on an action yields an `ack` or `error` with the
same ID. Recent successful IDs survive reconnection for safe retries. The room
retains up to 160 recent events within a 48 KB transcript and expires after
six hours without activity.

## Shared map messages

Client → room:

| message | |
|---|---|
| `{"t":"set","p":key,"v":value}` | write a key (`null` deletes it); keys ≤ 64 chars, values ≤ 64 KB, room ≤ 256 KB |
| `{"t":"ping"}` | keep-alive, answered `{"t":"pong"}` by the runtime without waking the room |
| `{"t":"who"}` | ask who is connected |

Room → client:

| message | |
|---|---|
| `{"t":"init","d":{…},"who":[ids]}` | on connect: the whole map and who is here |
| `{"t":"u","p":key,"v":value}` | a key changed — sent to the writer too, so everyone sees the same order |
| `{"t":"who","ids":[ids]}` | someone arrived or left (also the answer to `who`) |

A socket that has not pinged for 45 s is treated as gone and closed (a phone
that went to sleep does not always say goodbye). A room nobody has written to
for six hours deletes itself.

## Deploying it

You need a Cloudflare account; the free plan is enough. Either:

**From GitHub** (like Monet studio): add a `CLOUDFLARE_API_TOKEN` repository
secret to this repo (Cloudflare → My Profile → API Tokens → Create Token →
"Edit Cloudflare Workers"), then run the *Deploy relay* workflow (Actions tab).
It redeploys by itself whenever `relay/` changes on main.

**From this Mac:**

```sh
cd relay
npx wrangler@4 login
npx wrangler@4 deploy
```

Either way it lands at `https://lifegame-relay.<your-subdomain>.workers.dev`
(for this account: `houfuchen0702`). Check it with
`curl https://lifegame-relay.houfuchen0702.workers.dev/health` — it should
answer `lifegame relay: ok`.

The address is written into `game/truco.html` (`RELAY`), into the Manilha app
(`RelayConfig.defaultURL`), and into `game/truco-relay.json`, which the app
reads on launch — so moving the relay later (say, to a custom domain) only
needs this file changed, not an app update.

Then lock it to your own pages, so the relay is not a free WebSocket service
for the internet: uncomment the `ALLOW_ORIGINS` block in `wrangler.toml` and
deploy again. The Manilha app sends `Origin: https://lifegameproject.com`.

## Mainland China

Cloudflare itself is reachable from China, but `*.workers.dev` addresses are
widely reported to be blocked there. For friends in China, give the Worker a
custom domain (e.g. `relay.lifegameproject.com`): that needs the domain's DNS
on Cloudflare (free plan), then Workers → lifegame-relay → Settings → Domains.
Update `game/truco-relay.json` and `RELAY` in `game/truco.html` to the new
`wss://` address. Test from China before relying on it.

## Trying it locally

```sh
cd relay && npx wrangler@4 dev --port 8787          # the relay, on this Mac
python3 -m http.server 8000                          # the site, from the repo root
open "http://127.0.0.1:8000/game/truco.html?relay=ws://127.0.0.1:8787"
RELAY_URL=ws://127.0.0.1:8787 node --test tests/relay-live.test.mjs
```

On localhost only, `?relay=` points the page at the local relay and
`&autoplay=1` lets the computer play the page's seat. The iOS app takes
`-relay ws://127.0.0.1:8787` (DEBUG builds).

## Cost

Free-plan limits (per day): 100,000 Worker requests, 100,000 Durable Object
requests (WebSocket messages count 20 to 1), 100,000 storage rows written.
A Manilha match is a few hundred writes (one per move, each about two rows),
so the free plan covers on the order of a hundred matches a day. On the free
plan nothing is billed: past a limit, requests simply fail until the next day.
Idle rooms hibernate and cost nothing.

### Undercover moderation

The room checks nicknames, chat and clues against the English/Chinese content filter before posting. Each installation generates an opaque safety credential for cross-room blocks. Room participants receive room-specific public IDs. A report forwards only the selected message, clue or nickname and its moderation references to the private SQLite-backed `UndercoverSafety` Durable Object. The Worker has no public route to this inbox. Support and appeals use the contact listed at <https://lifegameproject.com/game/undercover-support.html>.

The responsible operator should review pending reports daily and promptly on emailed safety concerns. In the Cloudflare dashboard, open **Durable Objects → UndercoverSafety → Data Studio**, using the object name `moderation`. Open the `reports` table, filter to `decision = 'pending'` and review the reason and selected evidence. Match a follow-up email using its report receipt (the `id` column). Set that row's `decision` to `dismiss` when appropriate, `remove` to remove the reported post or nickname, or `suspend` to also suspend the reported game identity across online rooms. Ban checks run on admission and are refreshed during room activity at most 15 seconds apart. For an approved appeal, change the suspension decision to `remove` or `dismiss`. Previously deleted posts stay deleted. Operators can delete a report or block on a verified privacy request.

Reports and related suspensions expire 30 days after filing. Blocks expire after one year or on unblock. The daily alarm clears expired rows separately from six-hour room expiry. Initializing a room does not create a report or maintain a global history of room membership. Legacy clients without an install credential remain interoperable, with safety actions limited to their room credential. Safety credentials do not identify a real person, and reinstalling or clearing storage generates a new identity.
