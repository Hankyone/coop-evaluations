INSERT OR IGNORE INTO users (username, password, first_name, last_name, role) VALUES
  ('vp', 'password123', 'Priya', 'VP', 'vp'),
  ('manager', 'password123', 'Morgan', 'Manager', 'manager'),
  ('manager2', 'password123', 'Sam', 'Manager', 'manager');

INSERT OR IGNORE INTO students (id, full_name, uw_id, email) VALUES
  (1, 'Alex Chen', '20810001', 'alex@example.com'),
  (2, 'Maya Patel', '20810002', 'maya@example.com'),
  (3, 'Jordan Lee', '20810003', 'jordan@example.com');

INSERT OR IGNORE INTO work_terms (id, student_id, season, year, organization, job_title, team, primary_manager_id) VALUES
  (1, 1, 'winter', 2026, 'Internal', 'Software Developer Intern', 'Platform', 2),
  (2, 2, 'winter', 2026, 'Internal', 'Security Analyst Intern', 'Security', 2),
  (3, 3, 'winter', 2026, 'Internal', 'Product Operations Intern', 'Operations', 3);

INSERT OR IGNORE INTO evaluations (id, work_term_id, kind, status) VALUES
  (1, 1, 'midterm', 'input_open'),
  (2, 1, 'final', 'ready_for_admin'),
  (3, 2, 'midterm', 'input_open'),
  (4, 2, 'final', 'input_open'),
  (5, 3, 'midterm', 'input_open'),
  (6, 3, 'final', 'input_open');

UPDATE evaluations SET
  overall_rating = 'very_good',
  strengths = '["Technological agility","Critical thinking","Implementation"]',
  development_areas = '["Communication","Self-assessment","Lifelong learning and career development"]',
  strength_comments = 'Alex ramped quickly on the team workflow and delivered reliable implementation work.',
  development_comments = 'Alex should continue narrating tradeoffs earlier during larger tasks.',
  supervisor_comments = 'Alex met expectations across core delivery and exceeded expectations on technical execution in several assignments.',
  supervisor_recommendations = 'Continue giving Alex ownership of scoped implementation work with regular design review checkpoints.',
  reviewed_with_student = 1,
  wants_student_return = 'Yes',
  offered_reemployment = 'To be determined',
  student_response = 'Is Undecided',
  return_work_term_dates = 'To be determined',
  ready_at = COALESCE(ready_at, CURRENT_TIMESTAMP)
WHERE id = 2;

INSERT OR IGNORE INTO competency_ratings (evaluation_id, competency_key, rating, not_observed) VALUES
  (2, 'learn_duties', 3, 0),
  (2, 'use_information', 3, 0),
  (2, 'reasoned_conclusions', 3, 0),
  (2, 'technical_skills', 3, 0),
  (2, 'apply_prior_knowledge', 3, 0),
  (2, 'quality_work', 3, 0),
  (2, 'deadlines_pressure', 3, 0),
  (2, 'problem_solving', 3, 0),
  (2, 'curiosity', 3, 0),
  (2, 'improvement', 3, 0),
  (2, 'adaptability', 3, 0),
  (2, 'limits', 3, 0),
  (2, 'feedback', 3, 0),
  (2, 'new_tasks', 3, 0),
  (2, 'learning', 3, 0),
  (2, 'writing', 3, 0),
  (2, 'speaking', 3, 0),
  (2, 'collaboration', 3, 0),
  (2, 'ethical_conduct', 3, 0),
  (2, 'sensitivity', 3, 0);

INSERT OR IGNORE INTO activity_log (evaluation_id, actor_id, action) VALUES
  (2, 2, 'Manager submitted evaluation for VP review');
