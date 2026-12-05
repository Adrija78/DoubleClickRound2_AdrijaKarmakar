# Student Registration

Express + SQLite + Vanilla JS app with CSV export.

## Run
```
npm install express better-sqlite3
npm start
```
Open http://localhost:3000

## API
- `GET /api/students` – list all students
- `POST /api/students` – save a student `{name, dob, subject}`
- `GET /api/students/export` – download CSV
