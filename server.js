// server.js - Express backend + serves the frontend
const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('./database');

const app = express();
const PORT = 3000;
const SUBJECTS = ['Mathematics', 'Science', 'English', 'History', 'Computer Science'];

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Wrap a CSV value in quotes and escape quotes inside it
function csvEscape(value) {
  let text = String(value ?? '');
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

// Build CSV text from the database (used by the download AND the file in the project folder)
function buildCsv() {
  const rows = db.prepare('SELECT * FROM students ORDER BY id ASC').all();
  const lines = [['ID', 'Name', 'Date of Birth', 'Subject', 'Created At'].map(csvEscape).join(',')];
  for (const r of rows) {
    lines.push([r.id, r.name, r.dob, r.subject, r.created_at].map(csvEscape).join(','));
  }
  return '\uFEFF' + lines.join('\r\n'); // BOM so Excel reads UTF-8 correctly
}

// Keep students.csv in the project folder in sync with the database
const CSV_FILE = path.join(__dirname, 'students.csv');
function syncCsvFile() {
  try {
    fs.writeFileSync(CSV_FILE, buildCsv());
  } catch (err) {
    console.error('Could not update students.csv:', err.message);
  }
}

// GET /api/students - return all students
app.get('/api/students', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM students ORDER BY id DESC').all();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load students.' });
  }
});

// POST /api/students - save a new student
app.post('/api/students', (req, res) => {
  const name = String(req.body.name || '').trim();
  const dob = String(req.body.dob || '').trim();
  const subject = String(req.body.subject || '').trim();

  if (!name || !dob || !subject) {
    return res.status(400).json({ error: 'Name, date of birth and subject are required.' });
  }
  if (name.length > 100) {
    return res.status(400).json({ error: 'Name must be 100 characters or less.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || isNaN(new Date(dob).getTime())) {
    return res.status(400).json({ error: 'Invalid date of birth.' });
  }
  if (new Date(dob) > new Date()) {
    return res.status(400).json({ error: 'Date of birth cannot be in the future.' });
  }
  if (!SUBJECTS.includes(subject)) {
    return res.status(400).json({ error: 'Invalid subject selected.' });
  }

  try {
    const result = db
      .prepare('INSERT INTO students (name, dob, subject) VALUES (?, ?, ?)')
      .run(name, dob, subject);
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(result.lastInsertRowid);
    syncCsvFile(); // students.csv updates automatically
    res.status(201).json(student);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save student.' });
  }
});

// GET /api/students/export - download all students as CSV
app.get('/api/students/export', (req, res) => {
  try {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
    res.send(buildCsv());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to export CSV.' });
  }
});

syncCsvFile(); // create students.csv on startup

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
