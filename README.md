# হিসাব ঘর (Hisab Ghor)

A simple, offline-first shop app for a gas cylinder and water jar shop in Bangladesh.
Built for an elderly shop owner: big buttons, big text, Bangla by default, clear confirm screens.
One codebase gives both a web app (PWA) and an Android APK (Capacitor).

- App name: **Hisab Ghor** / **হিসাব ঘর**
- Android package name: `com.hisabghor.app`
- Money: BDT, stored in paisa (integers). Dates use timezone **Asia/Dhaka**.

## What is in the app

| Screen | What it does |
| --- | --- |
| Home | 4 big buttons: বিক্রি (Sell), মাল আসলো (Stock In), বাকি (Due), হিসাব (Accounts). Shows total full stock and last backup time. Bangla/English switch. |
| Sell | Pick item → edit price on keypad, qty, container mode (exchange / empty not returned / new cylinder sold), customer, paid amount (full or partial) → confirm → save. Sale takes at most 4 taps plus amount entry. |
| Stock In | Item, qty, buy price, date, empties given to supplier, note → confirm → save. Updates the item buy price for future sales only. |
| Due | Customer list with total due and containers held. Customer page: receive payment, return empties, payment history, return history, due sales, edit/cancel. |
| Accounts | Today / Month / Year stats: units sold, sales amount, cash received, due added, profit, purchases, total due. Current stock (full and empty). |
| Month comparison | Selected month vs previous month (same number of days for the running month). Change in sales amount, profit, due, units, per item qty/amount/average price. Lists the items that caused a drop. The app never invents reasons: only the owner writes a cause note. |
| Excel | Export the selected month to `.xlsx` with sheets Summary, Sales, Stock In, Payments, Dues, Stock. File name: `HisabGhor_<Month>_<Year>_exported-<YYYY-MM-DD>.xlsx`. |
| Corrections | Edit or cancel any sale, stock in, payment or container return. Cancelled records are kept, not deleted. Every create/edit/cancel goes to the change history. Stock, due and profit recalculate automatically. |
| Items | Add, edit, hide (never delete). Variants by company and size. Buy and sell price. Opening full/empty stock. |
| Login | Standard Google Sign-In. Pick a Google account on the phone. No code to type. Each Google account has its own local database and its own Drive backup. |
| Setup | First-run screen: opening full/empty stock and existing customer dues. |
| Backup & settings | Signed-in email, backup now, list Drive files, restore on a new phone, Excel for this month, language, sign out, links. |

### Data model (Dexie / IndexedDB)

- `items`, `customers`, `sales`, `purchases`, `payments`, `returns`, `changes`, `monthNotes`, `settings`
- Every sale stores its own `unitPrice` and `unitBuyPrice` (snapshot). Changing an item price never changes past records.
- Stock and due are **derived** from the records, so edits and cancellations recalculate them:
  - `fullStock = openingFull + Σ purchases.qty − Σ sales.qty`
  - `emptyStock = openingEmpty − Σ purchases.emptiesGiven + Σ exchange sales.qty + Σ containerReturns.qty`
  - `containers held by customer = Σ (not_returned + new) sales.qty − Σ containerReturns.qty`
  - `due = openingDue + Σ (sale total − sale.paid) − Σ payments.amount`
  - `profit = Σ (sale.unitPrice − sale.unitBuyPrice) × qty`
- Voided (`voided: true`) records are kept for history and excluded from all calculations.
- Every record has a UUID. Import skips IDs that already exist, so restores and repeated imports never duplicate data.

### Drive files

The app uses one folder: `Hisab Ghor`.

- Monthly file: `HisabGhor_<Month>_<Year>_exported-<date>.xlsx`. One new file per finished month. Never overwritten or deleted. If the shop is closed at month end, missed months are uploaded at the next launch with internet.
- Daily backup: `HisabGhor_DailyBackup.xlsx` (full data). The old copy is kept as `HisabGhor_DailyBackup_previous.xlsx`. A backup is never written from an empty database.
- Restore: new phone signs in and imports the newest backup from the Drive folder. Existing IDs are skipped.
- Google Drive scope is only `drive.file`. The owner shares the folder with family manually from Google Drive.

## Project layout

```
src/db.ts            Dexie database + types
src/calc.ts          Pure calculations (stock, containers, due, profit, comparison)
src/xlsx.ts          Excel export/import (SheetJS)
src/drive.ts         Google Drive backup/restore (REST API)
src/auth.ts          Google sign-in (native plugin on Android, Google Identity Services on web)
android/app/src/main/java/com/hisabghor/app/GoogleDriveAuthPlugin.java  Native Google Sign-In + Drive scope token
src/actions.ts       Save/edit/cancel operations with change log
src/screens/*.tsx    UI screens
src/calc.test.ts     Unit tests: stock, containers, due, profit, price history, comparison
src/xlsx.test.ts     Unit tests: export format, export→import round trip, duplicate skip
scripts/generate-icons.mjs  Builds all web/Android icons and splash from public/hisab-ghor-logo.svg
android/             Capacitor Android project
.github/workflows/   APK build and web deploy
```

## Run locally

```bash
npm install          # .npmrc has legacy-peer-deps=true
npm test             # vitest: 16 tests
npm run dev          # http://127.0.0.1:5173
npm run build        # typecheck + web build to dist/ (PWA service worker included)
```

## 1. Google Cloud OAuth setup (exact steps)

The OAuth client IDs are already inside the app (`.env` and `src/auth.ts`). Users do not type any code and no client secret is used.

- Web client ID: `253537262174-01016v3si5eic3v9a1q4tes6fr93tug2.apps.googleusercontent.com`
- Android client ID: `253537262174-ubjjbhrlfkl7f0rp7osn33mutdnte1rk.apps.googleusercontent.com` (package `com.hisabghor.app`, SHA-1 of the release keystore)
- Project: `hishab-ghor-518611`

What the Google Cloud project must have:
1. **Google Drive API** enabled (**APIs & Services → Library**).
2. **OAuth consent screen** (now called **Google Auth Platform → Audience**):
   - User type: **External**.
   - Scope `https://www.googleapis.com/auth/drive.file` added under **Data Access**.
   - **Publishing status: In production** (**Audience → Publish app**). In Testing, only listed test users can sign in. The `drive.file` scope is not sensitive, so publishing does not need review.
3. **Android OAuth client**: package `com.hisabghor.app` and the SHA-1 of the keystore that signs the APK.
4. **Web OAuth client**: add **Authorized JavaScript origins** for the web PWA address (for example `https://<user>.github.io` and `http://localhost:5173`). Not needed for Android.

How sign-in works:
- Android: Credential Manager account chooser, then Google authorization for `drive.file`. A short-lived access token is used for Drive. When it expires the app asks Google again without UI.
- Web: Google Identity Services token client.
- Each Google account gets its own local database (`hisab-ghor--<email>`) and its own Drive backup folder `Hisab Ghor`. Sign out from **ব্যাকআপ ও সেটিংস** to switch accounts.
- Data from an older single-database install is copied into the first account that signs in.
- If an account has no local data, the app tries a Drive restore once; if no backup exists it opens Setup.
- To share accounts with family: open Google Drive → `Hisab Ghor` folder → Share → add the family member's Gmail (Viewer).

## 2. Web deploy (free)

**GitHub Pages (workflow included):**
1. Push the repo to GitHub.
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. Add repo secret `VITE_GOOGLE_CLIENT_ID` (Actions → Secrets and variables).
4. Push to `main`. `.github/workflows/web-deploy.yml` runs tests, builds and publishes `dist/` to Pages.

**Cloudflare Pages (alternative):**
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_GOOGLE_CLIENT_ID`
- Add the Pages URL to the Web OAuth client's Authorized JavaScript origins.

After install from Chrome, the PWA works offline (service worker caches the app shell). All data stays on the device in IndexedDB.

## 3. APK build

### Local build (used to produce the APK in this repo)

Requirements: Node 20+, JDK 17, Android SDK (platform 34, build-tools 34).

```bash
export JAVA_HOME=/path/to/jdk-17
export ANDROID_HOME=/path/to/Android/Sdk
npm install
npm run build
npx cap sync android
node scripts/generate-icons.mjs     # regenerate icons/splash after resets
cd android && ./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`
A copy for convenience is placed in `apk/HisabGhor-v1.0.0.apk`.

Signing:
- Keystore: `android/hisabghor-release.jks` (alias `hisabghor`)
- Passwords: `android/keystore.properties` (ignored by git)
- **Back up the keystore and passwords in a safe place.** Android updates need the same keystore.
- To keep it out of git, `android/hisabghor-release.jks` and `android/keystore.properties` are in `.gitignore`. For GitHub Actions, add them as secrets (below).

### GitHub Actions build (workflow included)

`.github/workflows/android.yml` builds a signed release APK and uploads it as a build artifact. Add these repo secrets:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 android/hisabghor-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | value of `storePassword` in `keystore.properties` |
| `ANDROID_KEY_ALIAS` | `hisabghor` |
| `ANDROID_KEY_PASSWORD` | value of `keyPassword` in `keystore.properties` |
| `VITE_GOOGLE_CLIENT_ID` | Optional; the web client ID is already in `.env` |

Remember: the SHA-1 registered in Google Cloud must be from this same keystore.

## 4. Install on the phone

1. Copy `apk/HisabGhor-v1.0.1.apk` to the phone (USB, Bluetooth, SD card or a direct download link).
2. On the phone open the file with **Files / My Files**.
3. If Android asks, allow **Install unknown apps** for the Files app.
4. Tap **Install** → **Open**. The app label is **হিসাব ঘর**.
5. First screen is **Sign in with Google**. Tap it and pick the Google account on the phone. No code or client ID is needed.
6. If that account has a Drive backup, the app restores it. If not, the **Setup** screen opens: add each item with its current full stock, empty stock, buy price, sell price; add customers with old dues.
7. After 1–2 seconds on the home screen the first daily backup is uploaded. Home shows the last backup time.

Alternative with adb: `adb install -r apk/HisabGhor-v1.0.1.apk`

## What was tested and what is not

Tested automatically (`npm test`, 16 tests pass):
- Stock math: opening, purchases, sales, empties to supplier, exchanges, returns, voided entries
- Containers held per customer
- Customer due: opening due, unpaid sales, payments, voided entries
- Profit with the sale's own price snapshot; price history (item price change does not change old sales)
- Month comparison: same-day window for a running month, full month for finished months, January/year change, February clamping, drop causes
- Excel: file name format, six required sheets, summary header info, month filter
- Export → import round trip into an empty database, and re-import skipping duplicate IDs (no double count)
- TypeScript typecheck and production web build (PWA service worker generated)

Not tested (needs a Google account, OAuth credentials and a real phone):
- Google sign-in on a real device (Credential Manager + Drive scope), web sign-in, and per-account switching — the client IDs are built in, but no phone/Google account test was run here
- Real Google Drive upload, monthly file skip, previous-copy rotation, and restore from Drive — code is complete but was not run against Drive
- Installing and running the APK on an Android phone/emulator — the APK was built and signed here but not launched on a device
- Visual check of the UI on a phone screen (layout is built for large touch targets but was not viewed on a device)
