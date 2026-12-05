// script.js - frontend logic (talks to the Express API)
const form = document.getElementById('studentForm');
const nameInput = document.getElementById('name');
const dobInput = document.getElementById('dob');
const subjectInput = document.getElementById('subject');
const saveBtn = document.getElementById('saveBtn');
const csvBtn = document.getElementById('csvBtn');
const messageBox = document.getElementById('message');
const tbody = document.getElementById('studentBody');
const countBadge = document.getElementById('count');

// Prevent picking a future date in the calendar
dobInput.max = new Date().toISOString().split('T')[0];

function showMessage(text, type) {
  messageBox.textContent = text; // textContent = safe
  messageBox.className = 'message ' + type;
  messageBox.hidden = false;
  setTimeout(() => { messageBox.hidden = true; }, 4000);
}

// Build a table row safely (no innerHTML)
function createRow(student) {
  const tr = document.createElement('tr');
  [student.id, student.name, student.dob, student.subject, student.created_at].forEach((value) => {
    const td = document.createElement('td');
    td.textContent = value;
    tr.appendChild(td);
  });
  return tr;
}

function showEmptyRow(text) {
  tbody.replaceChildren();
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = 5;
  td.className = 'empty';
  td.textContent = text;
  tr.appendChild(td);
  tbody.appendChild(tr);
}

async function loadStudents() {
  try {
    const res = await fetch('/api/students');
    if (!res.ok) throw new Error('Server error');
    const students = await res.json();
    countBadge.textContent = students.length;
    if (students.length === 0) {
      showEmptyRow('No students registered yet.');
      return;
    }
    tbody.replaceChildren(...students.map(createRow));
  } catch (err) {
    showEmptyRow('Could not load students.');
    showMessage('Could not load students. Is the server running?', 'error');
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const dob = dobInput.value;
  const subject = subjectInput.value;

  if (!name || !dob || !subject) {
    showMessage('Please fill in all fields.', 'error');
    return;
  }

  saveBtn.disabled = true;
  try {
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, dob, subject })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save student.');

    showMessage('Student saved successfully!', 'success');
    form.reset();
    await loadStudents(); // refresh list automatically
  } catch (err) {
    showMessage(err.message, 'error');
  } finally {
    saveBtn.disabled = false;
  }
});

csvBtn.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/students/export');
    if (!res.ok) throw new Error('Export failed.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showMessage('CSV downloaded.', 'success');
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

loadStudents();
