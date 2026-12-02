# Student Details Form → Google Sheets

Students fill in `index.html`. Each submission becomes **one row** in a Google Sheet, and every uploaded file (Aadhar, PAN, passport, certificates, screenshots) is saved to **Google Drive**. The sheet stores a link to each file and to that student's folder.

```
index.html  ──POST──▶  Apps Script (Code.gs)  ──▶  Google Sheet "Responses" (one row per student)
                                                └──▶  Drive / Student Documents / <Name - time>/ (uploaded files)
```

## Setup steps

### 1. Create the Google Sheet
1. Go to <https://sheets.google.com> and create a blank spreadsheet, e.g. **Student Details**.

### 2. Add the script
1. In the sheet, open **Extensions → Apps Script**.
2. Delete the existing code in `Code.gs` and paste in all of [apps-script/Code.gs](apps-script/Code.gs).
3. Click **Save** (💾).

### 3. Run setup once (grants permissions)
1. In the function dropdown at the top, select **`setup`** and click **Run**.
2. Click **Review permissions**, choose your Google account, then **Advanced → Go to (project) (unsafe) → Allow**.
   (This warning appears for any personal script. It only asks for access to *your own* Sheets and Drive.)
3. Go back to the sheet. You should now see a **Responses** tab with the column headers, and a **Student Documents** folder in your Drive.

### 4. Deploy as a Web App
1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear ⚙ next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

### 5. Connect the form
1. Open [index.html](index.html) and find this line near the bottom:
   ```js
   const SCRIPT_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
   ```
2. Replace the placeholder with your Web app URL and save.

### 6. Test it
1. Open `index.html` in a browser, fill it in with test data, attach a couple of files and click **Submit**.
2. Check that a new row appears in the **Responses** tab and the files show up in Drive → **Student Documents**.

### 7. Put the form online (share the link with students)
Choose one:
- **Netlify Drop (easiest):** go to <https://app.netlify.com/drop> and drag the project folder onto the page. You get a public link right away.
- **GitHub Pages:** push this repo to GitHub, then go to **Settings → Pages → Deploy from branch → main / root**. The link is `https://<username>.github.io/<repo>/`.

Send that link to the students.

## Updating the script later
If you edit `Code.gs`, go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. This keeps the **same URL**. If you create a *new* deployment instead, you get a new URL and must update `index.html`.

## What gets saved

| Column | Content |
|---|---|
| Timestamp | Time of submission |
| Full Name … Blood Group | Text the student entered |
| Aadhar Copy, PAN Card Copy, Passport Copy, UG/PG Certificate, Any Certifications | Google Drive link(s) to the uploaded file(s) |
| Documents Folder | Link to that student's Drive folder |

- Every cell is stored as plain text, so leading zeros in Aadhar and account numbers are kept.
- Accepted files: PDF, JPG, PNG, WEBP and HEIC, up to **5 MB each**.
- Required: everything except the alternate number, passport, PG certificate, other certifications and medical conditions. To change this, edit the `required` attributes in `index.html` **and** the `REQUIRED` / `REQUIRED_FILES` lists in `Code.gs`.

## Privacy (important: this is sensitive data)
- Uploaded files are **private**. Only you (the sheet owner) can open the Drive links. Share the sheet or folder only with the people who need it.
- Anyone who has the Web app URL can submit to it, so share the form link only with your students.
- Don't commit a filled-in sheet or exported data to this repo.

## Troubleshooting
| Problem | Fix |
|---|---|
| "Form is not connected yet" | `SCRIPT_URL` in `index.html` is still the placeholder (step 5). |
| "Submission failed: Failed to fetch" | Make sure the deployment's access is set to **Anyone**, and the URL ends in `/exec` (not `/dev`). |
| Script changes aren't taking effect | Deploy a **new version** of the existing deployment (see "Updating the script later"). |
| "File too large" | Each file must be under 5 MB. Compress the PDF or take a smaller screenshot. |
