const xlsx = require('xlsx');
const { parse } = require('csv-parse/sync');
const fs = require('fs');
const path = require('path');

/**
 * Parse recruiter data from CSV, XLSX, XLS, or CSP file
 * Expected columns (case-insensitive): companyName, hrName, hrEmail
 * Optional: jobTitle, location, website
 */
const parseRecruiterFile = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  let rows = [];

  if (ext === '.csv' || ext === '.csp') {
    const content = fs.readFileSync(filePath, 'utf-8');
    rows = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });
  } else if (ext === '.xlsx' || ext === '.xls') {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
  } else {
    throw new Error(`Unsupported file format: ${ext}`);
  }

  if (!rows.length) throw new Error('File is empty or has no data rows.');

  // Normalize column names
  const normalize = (key) => key.toLowerCase().replace(/[\s_-]/g, '');

  const columnMap = {
    companyname: 'companyName',
    company: 'companyName',
    organization: 'companyName',
    org: 'companyName',
    hrname: 'hrName',
    name: 'hrName',
    recruitername: 'hrName',
    contactname: 'hrName',
    hremail: 'hrEmail',
    email: 'hrEmail',
    recruiteremail: 'hrEmail',
    contactemail: 'hrEmail',
    jobtitle: 'jobTitle',
    position: 'jobTitle',
    role: 'jobTitle',
    location: 'location',
    city: 'location',
    website: 'website',
    url: 'website',
    linkedin: 'website',
  };

  const parsed = rows.map((row, index) => {
    const normalized = {};
    Object.entries(row).forEach(([key, value]) => {
      const mappedKey = columnMap[normalize(key)];
      if (mappedKey) normalized[mappedKey] = String(value || '').trim();
    });
    return { ...normalized, rowIndex: index + 2 }; // +2 for header row
  });

  // Validate required fields
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const valid = [];
  const invalid = [];

  parsed.forEach((row) => {
    const errors = [];
    if (!row.companyName) errors.push('Missing company name');
    if (!row.hrName) errors.push('Missing HR name');
    if (!row.hrEmail) errors.push('Missing HR email');
    else if (!emailRegex.test(row.hrEmail)) errors.push(`Invalid email: ${row.hrEmail}`);

    if (errors.length) {
      invalid.push({ ...row, errors });
    } else {
      valid.push({ ...row, isValid: true });
    }
  });

  return { valid, invalid, total: parsed.length };
};

/**
 * Replace template variables with actual recruiter data
 */
const replaceTemplateVariables = (template, data) => {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return data[key] !== undefined ? data[key] : match;
  });
};

/**
 * Extract template variables from a string
 */
const extractVariables = (template) => {
  const matches = template.match(/\{\{(\w+)\}\}/g) || [];
  return [...new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, '')))];
};

// Clean up temp file after parsing
const cleanupFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn('Could not delete temp file:', filePath);
  }
};

module.exports = { parseRecruiterFile, replaceTemplateVariables, extractVariables, cleanupFile };
