# GitHub Pages + Google Sheets raffle

A free-entry, four-winner raffle. The registration page is static GitHub Pages; an embedded Google Form writes each entry to your private Google Sheet. A spreadsheet-bound Apps Script provides an editor-only draw console. No server, API key, public spreadsheet, or administrator password is needed.

## 1. Set up Google Sheets

1. Create a new blank spreadsheet at https://sheets.google.com/ and name it for the event.
2. Choose **Extensions → Apps Script**. Replace the contents of `Code.gs` with `apps-script/Code.gs`.
3. In the Apps Script editor, click **+ → HTML**, name it `Draw` (without extension), and paste `apps-script/Draw.html`. Repeat for `Links` using `apps-script/Links.html`. Save all three files.
4. Return to the spreadsheet and refresh the browser. Choose **Raffle → Set up registration form**. Approve the permissions requested by Google. If the menu does not appear, reload again. Enter your event title.
5. Copy the full public registration URL in the dialog. Open the form editor using the provided link. In Google Forms, verify it is published and responder access is **Anyone with the link** (if your account permits it), that email collection and sign-in restrictions are off, and that response summaries are not shared. Test from a private browser window without signing in. Institutional accounts can restrict external access; if so, contact your administrator or use an approved account.
6. The form automatically creates a linked response sheet; the script creates `Raffle Winners`. Keep the spreadsheet private; share it only with trusted organizers. Do not edit the response rows, winner log or original Full name question during an event.

No Apps Script web app deployment is required. The administrator UI runs inside the spreadsheet using Google authentication. Google Forms handles public submissions.

## 2. Publish GitHub Pages

1. Create a repository named `raffle` (or use a subfolder in an existing Pages site).
2. Upload the `docs/` directory, including its three files. Edit `docs/config.js`: set `eventTitle`, `organizer`, and `formUrl` to the full public responder URL copied in step 1. Do not use the edit URL or a shortened forms.gle URL; open a short URL first and copy the expanded `docs.google.com/forms/.../viewform` URL.
3. In GitHub, open **Settings → Pages → Build and deployment → Deploy from a branch**, select `main` and `/docs`, and save. Your page will be at `https://YOUR-ACCOUNT.github.io/raffle/` for a project repository. For an existing Pages site, put the three frontend files in its `raffle/` subfolder instead.
4. Open the live site on a phone. Submit test names, and confirm they appear in the linked sheet. You can distribute the GitHub Pages link or generate a QR code from that link in your browser.

## 3. Draw the winners

- In the spreadsheet, select **Raffle → Open draw console**. Counts refresh every 15 seconds while the console is open and registration is active.
- Choose **Close registration** to stop submissions. Reopen only before the first winner if necessary.
- Select **Draw one winner** four times, or **Draw remaining winners** once. The draw is stored in the `Raffle Winners` tab before it appears on screen. Subsequent draws exclude existing winners; the maximum is four. Fewer than four unique names prevents a draw. The console displays the winners in selection order.
- To project the winners, maximize the spreadsheet window and show the draw dialog. Be aware that the spreadsheet behind the dialog can expose data; switch to a blank sheet tab before opening it and avoid showing other tabs or the response sheet.
- Use a new spreadsheet and form for every new event, and update `config.js` with the new URL. For a rehearsal, use a separate test sheet/form to avoid contaminating the real raffle.

## Fairness and limitations

The script normalizes Unicode, whitespace and letter case, then counts identical full names as one entry. For example, ` Jane Smith ` and `JANE SMITH` count as one. Different people with identical full names will be merged; ask participants with the same name to use a middle initial. A name-only public form cannot guarantee one entry per person or prevent intentional aliases. For stronger verification, use an event-issued unique identifier and adapt the deduplication key. This is intended for free, informal event raffles, not audited or regulated lottery drawings. The draw uses uniform random selection without replacement (`Math.random`), protected by a document lock; Google Sheets records the selection. Spreadsheet editors can modify records, so restrict access. Apps Script and Google Forms quotas apply.

The supplied source and local draw-logic tests can be checked without Google credentials. Actual Google Forms permissions, linking, Apps Script execution and Pages publication must be tested in your own account. No live sheet or repository has been created by this package.

## Local test

Run `node tests/draw.test.js` from the repository root. To preview the registration shell, run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000. The real form needs your configured URL.
