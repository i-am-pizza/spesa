# Spesa

The family shopping list. An installable, offline-first web app for Android
(Chrome installs it as a real app with its own icon), with a Google Sheet as
the database and a small Apps Script web app in between.

## How it fits together

```
Phone (Spesa app, GitHub Pages)  <-->  Apps Script web app  <-->  Google Sheet "Spesa"
  list + outbox kept on the phone       checks who you are         tabs: list, history
  works with no signal                  applies changes, logs them  Claude edits it too
```

* **Who can use it:** anyone who can edit the Spesa Sheet: Editors of the
  file, or members of its Shared drive as Manager, Content manager or
  Contributor. Viewers and commenters cannot. To add someone, share the Sheet
  (or the Shared drive) with them. To remove someone, take that access away;
  they are locked out within 5 minutes.
* **No secrets in this repo.** No email addresses, keys or passwords. The two
  values in `docs/config.js` (the Apps Script URL and the Google sign-in
  client ID) are public by design: every browser that opens the app sees them.
* **Offline:** every tap is saved on the phone first, then sent when there is
  signal (also in the background after the app is closed). The cloud icon at
  the top shows the state; a red number means changes waiting to be sent.
* **Merge rule:** if two people change the same item while offline,
  "ticked" wins, and for quantity and note the latest change wins.
* **Status values in the Sheet:** `open` (to buy), `done` (ticked or not
  needed), `missing` ("non c'era", still to buy).

## Screens

* **Spesa** (shop mode): only what is needed, by aisle in Aldi walking order.
  Every aisle starts folded; finishing an aisle opens the next one. Tap the
  circle on the left to tick an item (big target, thumb friendly). Tap the
  rest of the row for the note, quantity and "Non c'è" ("Salva" saves; the
  panel never ticks). Ticked items go to
  "Nel carrello" at the bottom, with Annulla to undo.
  Swipe a row right for "got it", left for "Non c'è".
* **Catalogo:** every item. Tap the circle to put it on the list or take it
  off. Search, or add a new item ("Nuovo").
* **Storico:** who changed what, and when. "Ripristina" puts back the latest
  change to an item (for example, something ticked by mistake).
* **Settings (cog, top right):** language (Italiano or English), theme, and the
  short tour (shown once after first sign-in).
* **Profile (your initial):** your email, share the app link, sign out.

## Setup (one time)

Do these in order. Each step says what you will have at the end.

### 1. Google sign-in client ID (free)

1. Open <https://console.cloud.google.com/>.
2. Create a project called `Spesa` (top bar, project picker, New project).
3. Go to **APIs & Services > OAuth consent screen** (also called "Google Auth
   Platform"). Choose **External**, app name `Spesa`, your email as support
   and developer contact. Add no scopes. Save.
4. Under **Audience**, press **Publish app** so it is "In production".
   (In "Testing" only listed test users could sign in. With no extra scopes,
   Google does not need to review it.)
5. Go to **Clients > Create client**: type **Web application**, name `Spesa`.
   Under **Authorised JavaScript origins** add `https://i-am-pizza.github.io`.
   Leave redirect URIs empty. Create.
6. Copy the **Client ID** (ends in `.apps.googleusercontent.com`).

Result: a client ID. It goes into `docs/config.js` (`GOOGLE_CLIENT_ID`) and
`apps-script/Code.js` (`CLIENT_ID`).

### 2. Push the Apps Script with clasp

On a computer with Node.js 20 or newer:

1. Turn on the Apps Script API: <https://script.google.com/home/usersettings>.
2. In a terminal:

   ```bash
   git clone https://github.com/i-am-pizza/spesa.git
   ```

   ```bash
   cd spesa
   ```

   ```bash
   npm install
   ```

   ```bash
   npx clasp login
   ```

   Sign in with the Google account that can edit the Spesa Sheet.

3. Create the script project (once). clasp overwrites the local files with
   empty ones when it creates a project, so restore them straight after:

   ```bash
   npx clasp create-script --title "Spesa API" --rootDir apps-script
   ```

   ```bash
   git checkout -- apps-script
   ```

   ```bash
   npx clasp push --force
   ```

4. Open the editor with `npx clasp open-script`, pick `checkSetup` in the
   function menu and press **Run**. Allow the permissions it asks for (read and
   edit your spreadsheets, connect to an external service). The log should say
   "Sheet OK" and count the people allowed.
5. Deploy: **Deploy > New deployment > Web app**. Execute as **Me**, Who has
   access **Anyone**. Copy the **Web app URL** (ends in `/exec`).

   "Anyone" only means the URL can be called; every call is still refused
   unless it carries a sign-in from someone the Sheet is shared with.

Result: the `/exec` URL. It goes into `docs/config.js` (`API_URL`).

Commit `.clasp.json` (it only holds the script ID, not a secret).

**Later updates to the script:** `npx clasp push --force`, then in the editor
**Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy**.
The URL stays the same.

### 3. Turn on GitHub Pages

Repo **Settings > Pages**: Source **Deploy from a branch**, branch `main`,
folder `/docs`. Save. After a minute the app is at
<https://i-am-pizza.github.io/spesa/>.

### 4. Install on each phone

1. Open <https://i-am-pizza.github.io/spesa/> in **Chrome** on Android.
2. Sign in with Google.
3. Chrome menu (three dots) > **Add to home screen > Install**.

The app then appears in the app drawer with its own icon and opens full
screen. On some Pixel phones it does not show up in the app drawer search;
it is still there in the drawer list.

### 5. Share the Sheet

Give each person who should use the app edit access to the Spesa Sheet:
either share the file with them as **Editor**, or add them to its Shared drive
as Contributor or above. That is the whole access list.

## For Claude

Claude can keep editing the `list` tab through the Sheets connector, as now:
add rows (an `id` is filled in automatically on the next sync if left blank),
set `status` to `open` to put an item on the list, fix names (everyday Italian, with the English shelf name in brackets when it isn't obvious in a UK shop). Keep the
aisle text exactly as in the existing rows; the app shows aisles in the order
they first appear in the Sheet, so keep rows grouped by aisle in Aldi order.

## Development

* No build step: the app is plain HTML, CSS and JavaScript in `docs/`.
* `npm test` runs the Apps Script code in Node against a fake Sheet.
* `npm run test:e2e` drives the app in headless Chromium as a Pixel phone,
  with Google sign-in stubbed (needs Playwright).
* `npm run icons` redraws the icons.
* When changing files in `docs/`, bump `CACHE` in `docs/sw.js` so phones pick
  up the new version promptly.
