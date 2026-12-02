/**
 * Student Details – Google Apps Script backend
 *
 * Receives form submissions from index.html, saves uploaded files to
 * Google Drive and appends one row per student to the "Responses" sheet.
 *
 * Paste this file into: Google Sheet → Extensions → Apps Script → Code.gs
 */

// ---------- Settings ----------
const SHEET_NAME = 'Responses';            // tab inside the spreadsheet
const ROOT_FOLDER_NAME = 'Student Documents'; // Drive folder for uploads
const MAX_FILE_BYTES = 5 * 1024 * 1024;    // 5 MB per file
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
];

// Column order in the sheet: [key sent by the form, column header]
const COLUMNS = [
  ['timestamp',        'Timestamp'],
  ['fullName',         'Full Name'],
  ['dob',              'DOB'],
  ['mobile',           'Mobile Number'],
  ['altMobile',        'Alternate / Secondary Number'],
  ['email',            'Personal Email ID'],
  ['permanentAddress', 'Permanent Address'],
  ['currentAddress',   'Current Address'],
  ['aadharNumber',     'Aadhar Number'],
  ['aadharCopy',       'Aadhar Copy'],
  ['panNumber',        'PAN Number'],
  ['panCopy',          'PAN Card Copy'],
  ['passportCopy',     'Passport Copy'],
  ['bankName',         'Bank Name'],
  ['accountNumber',    'Account Number'],
  ['ifsc',             'IFSC Code'],
  ['branch',           'Branch'],
  ['ugCertificate',    'Undergraduate Certificate'],
  ['pgCertificate',    'Postgraduate Certificate'],
  ['certifications',   'Any Certifications'],
  ['medical',          'Medical Conditions'],
  ['tshirtSize',       'T-Shirt Size'],
  ['bloodGroup',       'Blood Group'],
  ['folder',           'Documents Folder'],
];

const FILE_FIELDS = ['aadharCopy', 'panCopy', 'passportCopy', 'ugCertificate', 'pgCertificate', 'certifications'];
const REQUIRED = ['fullName', 'dob', 'mobile', 'email', 'permanentAddress', 'currentAddress',
  'aadharNumber', 'panNumber', 'bankName', 'accountNumber', 'ifsc', 'branch', 'tshirtSize', 'bloodGroup'];
const REQUIRED_FILES = ['aadharCopy', 'panCopy', 'ugCertificate'];

// ---------- Web app entry points ----------
function doGet() {
  return json_({ ok: true, message: 'Student Details endpoint is running.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    const files = data.files || {};

    // Basic server-side validation
    const missing = REQUIRED.filter(k => !String(data[k] || '').trim())
      .concat(REQUIRED_FILES.filter(k => !(files[k] && files[k].length)));
    if (missing.length) throw new Error('Missing required fields: ' + missing.join(', '));

    // Save uploads to Drive: Student Documents / <Name> - <time>
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const folder = getRootFolder_().createFolder(clean_(data.fullName) + ' - ' + stamp);
    const links = {};
    FILE_FIELDS.forEach(key => {
      links[key] = (files[key] || []).map((f, i) => saveFile_(folder, f, key, i)).join('\n');
    });

    // Build the row
    const row = COLUMNS.map(([key]) => {
      if (key === 'timestamp') return stamp;
      if (key === 'folder') return folder.getUrl();
      if (key in links) return links[key];
      return String(data[key] || '').trim();
    });

    // Write (locked so simultaneous submissions don't overwrite each other)
    lock.waitLock(30000);
    const sheet = getSheet_();
    const range = sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length);
    range.setNumberFormat('@'); // plain text: keeps leading zeros, blocks formulas
    range.setValues([row]);
    SpreadsheetApp.flush();

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

// ---------- Helpers ----------
function saveFile_(folder, f, key, index) {
  if (!f || !f.data) throw new Error('Empty file for ' + key);
  const type = String(f.type || '').toLowerCase();
  if (ALLOWED_TYPES.indexOf(type) === -1) throw new Error('File type not allowed: ' + f.name);
  const bytes = Utilities.base64Decode(f.data);
  if (bytes.length > MAX_FILE_BYTES) throw new Error('File too large (max 5 MB): ' + f.name);
  const name = key + (index ? '_' + (index + 1) : '') + ' - ' + clean_(f.name);
  const file = folder.createFile(Utilities.newBlob(bytes, type, name));
  return file.getUrl(); // file stays private to the sheet owner
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, COLUMNS.length)
      .setValues([COLUMNS.map(c => c[1])])
      .setFontWeight('bold')
      .setBackground('#e8eefc');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getRootFolder_() {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function clean_(s) {
  return String(s || 'file').replace(/[\\/:*?"<>|#\n\r]+/g, ' ').trim().slice(0, 80);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor to create the sheet headers and grant permissions. */
function setup() {
  getSheet_();
  getRootFolder_();
}
