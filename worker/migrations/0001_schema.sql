CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('vp', 'manager'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  uw_id TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS work_terms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  year INTEGER NOT NULL,
  organization TEXT NOT NULL DEFAULT 'Internal',
  job_title TEXT NOT NULL,
  team TEXT NOT NULL DEFAULT '',
  primary_manager_id INTEGER NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_term_id INTEGER NOT NULL REFERENCES work_terms(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('midterm', 'final')),
  status TEXT NOT NULL DEFAULT 'input_open',
  overall_rating TEXT NOT NULL DEFAULT '',
  strengths TEXT NOT NULL DEFAULT '[]',
  development_areas TEXT NOT NULL DEFAULT '[]',
  strength_comments TEXT NOT NULL DEFAULT '',
  development_comments TEXT NOT NULL DEFAULT '',
  supervisor_comments TEXT NOT NULL DEFAULT '',
  supervisor_recommendations TEXT NOT NULL DEFAULT '',
  reviewed_with_student INTEGER NOT NULL DEFAULT 0,
  student_comments TEXT NOT NULL DEFAULT '',
  wants_student_return TEXT NOT NULL DEFAULT '',
  offered_reemployment TEXT NOT NULL DEFAULT '',
  student_response TEXT NOT NULL DEFAULT '',
  return_work_term_dates TEXT NOT NULL DEFAULT '',
  ready_at TEXT,
  exported_at TEXT,
  exported_by INTEGER REFERENCES users(id),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(work_term_id, kind)
);

CREATE TABLE IF NOT EXISTS competency_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evaluation_id INTEGER NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
  competency_key TEXT NOT NULL,
  rating INTEGER,
  not_observed INTEGER NOT NULL DEFAULT 0,
  UNIQUE(evaluation_id, competency_key)
);

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evaluation_id INTEGER NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
  actor_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
