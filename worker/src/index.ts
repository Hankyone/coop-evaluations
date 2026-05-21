interface Env {
  DB: D1Database;
  SESSION_SECRET: string;
}

type Role = "vp" | "manager";

interface User {
  id: number;
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
}

interface EvaluationRow {
  id: number;
  kind: string;
  status: string;
  overall_rating: string;
  strengths: string;
  development_areas: string;
  strength_comments: string;
  development_comments: string;
  supervisor_comments: string;
  supervisor_recommendations: string;
  reviewed_with_student: number;
  student_comments: string;
  wants_student_return: string;
  offered_reemployment: string;
  student_response: string;
  return_work_term_dates: string;
  ready_at: string | null;
  exported_at: string | null;
  student_id: number;
  full_name: string;
  uw_id: string;
  email: string;
  work_term_id: number;
  season: string;
  year: number;
  organization: string;
  job_title: string;
  team: string;
  primary_manager_id: number;
  manager_name: string;
}

interface RatingRow {
  competency_key: string;
  rating: number | null;
  not_observed: number;
}

const COMPETENCIES: Array<[string, string, string]> = [
  ["learn_duties", "Learn job duties and work processes", "Expand and Transfer Expertise"],
  ["use_information", "Locate, evaluate, and use information effectively", "Expand and Transfer Expertise"],
  ["reasoned_conclusions", "Draw reasoned conclusions from multiple sources", "Expand and Transfer Expertise"],
  ["technical_skills", "Learn and employ technical skills necessary for the role", "Expand and Transfer Expertise"],
  ["apply_prior_knowledge", "Apply skills and prior knowledge from academics or previous work", "Expand and Transfer Expertise"],
  ["quality_work", "Deliver quality work", "Design and Deliver Solutions"],
  ["deadlines_pressure", "Meet deadlines and cope with workplace pressures", "Design and Deliver Solutions"],
  ["problem_solving", "Analyze problems and evaluate alternative solutions", "Design and Deliver Solutions"],
  ["curiosity", "Engage with curiosity and ask useful questions", "Design and Deliver Solutions"],
  ["improvement", "Identify improvement opportunities within the team or organization", "Design and Deliver Solutions"],
  ["adaptability", "Adapt to changing priorities and circumstances", "Develop Self"],
  ["limits", "Recognize limits of knowledge, skills, and abilities", "Develop Self"],
  ["feedback", "Respond well to direction and incorporate feedback", "Develop Self"],
  ["new_tasks", "Seek new tasks and responsibilities", "Develop Self"],
  ["learning", "Seek opportunities to learn", "Develop Self"],
  ["writing", "Write clearly and effectively", "Build Relationships"],
  ["speaking", "Orally convey ideas and information clearly and effectively", "Build Relationships"],
  ["collaboration", "Collaborate well with others", "Build Relationships"],
  ["ethical_conduct", "Demonstrate ethical conduct in the workplace", "Build Relationships"],
  ["sensitivity", "Show understanding and sensitivity to others in the workplace", "Build Relationships"],
];

const FUTURE_READY_AREAS = [
  "Discipline and context specific skills",
  "Information and data literacy",
  "Technological agility",
  "Self-management",
  "Self-assessment",
  "Lifelong learning and career development",
  "Communication",
  "Collaboration",
  "Intercultural effectiveness",
  "Innovation mindset",
  "Critical thinking",
  "Implementation",
  "Other",
];

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  input_open: "Input open",
  manager_review: "Manager review",
  ready_for_admin: "Ready for VP review",
  exported: "Exported",
};

const KIND_LABELS: Record<string, string> = { midterm: "Midterm", final: "Final" };
const SEASON_LABELS: Record<string, string> = { winter: "Winter", spring: "Spring", fall: "Fall" };
const OVERALL_LABELS: Record<string, string> = {
  outstanding: "Outstanding Performance",
  excellent: "Excellent Performance",
  very_good: "Very Good Performance",
  good: "Good Performance",
  satisfactory: "Satisfactory Performance",
  marginal: "Marginal Performance",
  unsatisfactory: "Unsatisfactory Performance",
  "": "",
};

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseJsonList(value: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function html(body: string, user?: User, init?: ResponseInit): Response {
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>8090 Evaluations</title>
  <link rel="icon" href="data:image/svg+xml,${FAVICON}">
  <style>${CSS}</style>
</head>
<body>
  <header class="topbar">
    <a class="brand" href="/"><span class="mark">8090</span><span>Evaluations</span></a>
    <nav>
      ${user ? `<a href="/">Dashboard</a>${user.role === "vp" ? `<a href="/exports">Exports</a>` : ""}<form action="/logout" method="post"><button>Sign out</button></form>` : ""}
    </nav>
  </header>
  <main class="shell">${body}</main>
  <script>
    document.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-copy-target]');
      if (!button) return;
      const target = document.querySelector(button.dataset.copyTarget);
      await navigator.clipboard.writeText(target.innerText.trim());
      button.innerText = 'Copied';
      setTimeout(() => button.innerText = 'Copy', 900);
    });
  </script>
</body>
</html>`, {
    headers: { "content-type": "text/html; charset=utf-8", ...(init?.headers ?? {}) },
    status: init?.status ?? 200,
  });
}

function redirect(location: string, headers?: HeadersInit): Response {
  return new Response(null, { status: 302, headers: { location, ...(headers ?? {}) } });
}

function notFound(user?: User): Response {
  return html(`<section class="panel"><h1>Not found</h1><p class="lede">That record is not available for this account.</p></section>`, user, { status: 404 });
}

function forbidden(user?: User): Response {
  return html(`<section class="panel"><h1>Forbidden</h1><p class="lede">This account cannot perform that action.</p></section>`, user, { status: 403 });
}

async function hmac(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sessionCookie(user: User, secret: string): Promise<string> {
  const payload = btoa(`${user.id}:${user.username}:${user.role}`);
  return `session=${payload}.${await hmac(secret, payload)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`;
}

function clearSessionCookie(): string {
  return "session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}

async function currentUser(request: Request, env: Env): Promise<User | undefined> {
  const match = request.headers.get("cookie")?.match(/(?:^|;\s*)session=([^;]+)/);
  if (!match) return undefined;
  const [payload, signature] = match[1].split(".");
  if (!payload || !signature || signature !== await hmac(env.SESSION_SECRET, payload)) return undefined;
  const [id] = atob(payload).split(":");
  return await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(Number(id)).first<User>() ?? undefined;
}

async function requireUser(request: Request, env: Env): Promise<User | Response> {
  const user = await currentUser(request, env);
  return user ?? redirect("/login");
}

function fullName(user: Pick<User, "first_name" | "last_name" | "username">): string {
  const name = `${user.first_name} ${user.last_name}`.trim();
  return name || user.username;
}

async function getEvaluation(env: Env, id: number, user: User): Promise<EvaluationRow | null> {
  const query = `
    SELECT e.*, s.id AS student_id, s.full_name, s.uw_id, s.email,
      wt.id AS work_term_id, wt.season, wt.year, wt.organization, wt.job_title, wt.team, wt.primary_manager_id,
      (u.first_name || ' ' || u.last_name) AS manager_name
    FROM evaluations e
    JOIN work_terms wt ON wt.id = e.work_term_id
    JOIN students s ON s.id = wt.student_id
    JOIN users u ON u.id = wt.primary_manager_id
    WHERE e.id = ?
    ${user.role === "manager" ? "AND wt.primary_manager_id = ?" : ""}
  `;
  const stmt = env.DB.prepare(query);
  return user.role === "manager"
    ? await stmt.bind(id, user.id).first<EvaluationRow>()
    : await stmt.bind(id).first<EvaluationRow>();
}

async function getRatings(env: Env, evaluationId: number): Promise<Record<string, RatingRow>> {
  const result = await env.DB.prepare("SELECT competency_key, rating, not_observed FROM competency_ratings WHERE evaluation_id = ?").bind(evaluationId).all<RatingRow>();
  return Object.fromEntries((result.results ?? []).map((row) => [row.competency_key, row]));
}

function ratingDisplay(row?: RatingRow): string {
  if (!row) return "Not rated";
  if (row.not_observed) return "Not observed";
  return row.rating ? String(row.rating) : "Not rated";
}

function pageHead(eyebrow: string, title: string, lede = "", actions = ""): string {
  return `<section class="page-head"><div><p class="eyebrow">${escapeHtml(eyebrow)}</p><h1>${escapeHtml(title)}</h1>${lede ? `<p class="lede">${escapeHtml(lede)}</p>` : ""}</div>${actions}</section>`;
}

async function loginPage(env: Env, message = ""): Promise<Response> {
  const users = await env.DB.prepare("SELECT username, password, role FROM users ORDER BY role DESC, username").all<User>();
  return html(`${pageHead("Demo", "Sign in", "Use one of the seeded accounts.")}
    <section class="auth-panel">
      ${message ? `<div class="message">${escapeHtml(message)}</div>` : ""}
      <form method="post" class="stack">
        <label>Username<input name="username" autocomplete="username"></label>
        <label>Password<input name="password" type="password" autocomplete="current-password"></label>
        <button class="primary" type="submit">Sign in</button>
      </form>
      <div class="demo-credentials">
        <p class="eyebrow">Demo users</p>
        <table><thead><tr><th>User</th><th>Password</th><th>Role</th></tr></thead><tbody>
          ${(users.results ?? []).map((u) => `<tr><td><code>${escapeHtml(u.username)}</code></td><td><code>${escapeHtml(u.password)}</code></td><td>${u.role === "vp" ? "VP review and export" : "Manager"}</td></tr>`).join("")}
        </tbody></table>
      </div>
    </section>`);
}

async function handleLogin(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  const user = await env.DB.prepare("SELECT * FROM users WHERE username = ? AND password = ?").bind(username, password).first<User>();
  if (!user) return loginPage(env, "Invalid username or password.");
  return redirect("/", { "set-cookie": await sessionCookie(user, env.SESSION_SECRET) });
}

async function dashboard(env: Env, user: User): Promise<Response> {
  const rows = await env.DB.prepare(`
    SELECT wt.id, s.full_name, wt.job_title, wt.team, u.first_name || ' ' || u.last_name AS manager_name,
      GROUP_CONCAT(e.id || ':' || e.kind || ':' || e.status, '|') AS evaluations
    FROM work_terms wt
    JOIN students s ON s.id = wt.student_id
    JOIN users u ON u.id = wt.primary_manager_id
    JOIN evaluations e ON e.work_term_id = wt.id
    ${user.role === "manager" ? "WHERE wt.primary_manager_id = ?" : ""}
    GROUP BY wt.id
    ORDER BY s.full_name
  `).bind(...(user.role === "manager" ? [user.id] : [])).all<{ id: number; full_name: string; job_title: string; team: string; manager_name: string; evaluations: string }>();
  const readyCount = await env.DB.prepare(`SELECT COUNT(*) AS count FROM evaluations e JOIN work_terms wt ON wt.id = e.work_term_id WHERE e.status = 'ready_for_admin' ${user.role === "manager" ? "AND wt.primary_manager_id = ?" : ""}`).bind(...(user.role === "manager" ? [user.id] : [])).first<{ count: number }>();
  const openCount = await env.DB.prepare(`SELECT COUNT(*) AS count FROM evaluations e JOIN work_terms wt ON wt.id = e.work_term_id WHERE e.status NOT IN ('ready_for_admin','exported') ${user.role === "manager" ? "AND wt.primary_manager_id = ?" : ""}`).bind(...(user.role === "manager" ? [user.id] : [])).first<{ count: number }>();

  return html(`${pageHead(`Signed in as ${user.username}`, "Quality. Control. Consistency.", "UW co-op evaluations with relationship-aware access and a full review trail.")}
    <section class="metrics">
      <div><strong>${rows.results?.length ?? 0}</strong><span>Work terms</span></div>
      <div><strong>${openCount?.count ?? 0}</strong><span>Open evaluations</span></div>
      <div><strong>${readyCount?.count ?? 0}</strong><span>VP review</span></div>
    </section>
    <section class="panel">
      <div class="section-head"><h2>Assigned students</h2>${user.role === "vp" ? `<a class="button" href="/exports">Open export queue</a>` : ""}</div>
      <table><thead><tr><th>Student</th><th>Role</th><th>Manager</th><th>Evaluations</th></tr></thead><tbody>
        ${(rows.results ?? []).map((row) => `<tr>
          <td>${escapeHtml(row.full_name)}</td>
          <td>${escapeHtml(row.job_title)}${row.team ? `<span class="muted">, ${escapeHtml(row.team)}</span>` : ""}</td>
          <td>${escapeHtml(row.manager_name)}</td>
          <td>${row.evaluations.split("|").map((token) => {
            const [id, kind, status] = token.split(":");
            return `<a class="status ${escapeHtml(status)}" href="/evaluations/${id}">${KIND_LABELS[kind]}: ${STATUS_LABELS[status]}</a>`;
          }).join("")}</td>
        </tr>`).join("")}
      </tbody></table>
    </section>`, user);
}

async function evaluationDetail(env: Env, user: User, id: number): Promise<Response> {
  const evaluation = await getEvaluation(env, id, user);
  if (!evaluation) return notFound(user);
  return html(`${pageHead(evaluation.full_name, `${KIND_LABELS[evaluation.kind]} evaluation`, `Status: ${STATUS_LABELS[evaluation.status]}`, `<div class="actions"><a class="button primary" href="/evaluations/${evaluation.id}/final">Compose final</a>${user.role === "vp" ? `<a class="button" href="/exports/${evaluation.id}">VP review</a>` : ""}</div>`)}
    <section class="grid two">
      <div class="panel"><h2>Manager ownership</h2><dl><dt>Manager</dt><dd>${escapeHtml(evaluation.manager_name)}</dd><dt>Student</dt><dd>${escapeHtml(evaluation.full_name)}</dd><dt>Role</dt><dd>${escapeHtml(evaluation.job_title)}</dd></dl></div>
      <div class="panel"><h2>Final summary</h2><dl><dt>Overall rating</dt><dd>${OVERALL_LABELS[evaluation.overall_rating] || "Not selected"}</dd><dt>Strengths</dt><dd>${escapeHtml(parseJsonList(evaluation.strengths).join(", ") || "Not selected")}</dd><dt>Development areas</dt><dd>${escapeHtml(parseJsonList(evaluation.development_areas).join(", ") || "Not selected")}</dd><dt>Reviewed with student</dt><dd>${evaluation.reviewed_with_student ? "Yes" : "No"}</dd></dl></div>
    </section>`, user);
}

function checkboxList(name: string, selected: string[]): string {
  return `<div class="choice-grid"><div>${FUTURE_READY_AREAS.map((area) => `<label><input type="checkbox" name="${name}" value="${escapeHtml(area)}" ${selected.includes(area) ? "checked" : ""}>${escapeHtml(area)}</label>`).join("")}</div></div>`;
}

function select(name: string, value: string, options: Array<[string, string]>): string {
  return `<select name="${name}">${options.map(([key, label]) => `<option value="${escapeHtml(key)}" ${key === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}</select>`;
}

async function finalForm(env: Env, user: User, id: number): Promise<Response> {
  const evaluation = await getEvaluation(env, id, user);
  if (!evaluation) return notFound(user);
  if (user.role !== "vp" && evaluation.primary_manager_id !== user.id) return forbidden(user);
  const ratings = await getRatings(env, evaluation.id);
  const grouped = new Map<string, Array<[string, string]>>();
  for (const [key, label, group] of COMPETENCIES) grouped.set(group, [...(grouped.get(group) ?? []), [key, label]]);

  return html(`${pageHead(evaluation.full_name, "Manager feedback", `${evaluation.job_title}${evaluation.team ? `, ${evaluation.team}` : ""}`)}
    <form method="post" class="form-workspace">
      <aside class="review-rail">
        <div class="rail-block"><span class="eyebrow">Student</span><strong>${escapeHtml(evaluation.full_name)}</strong><span>${SEASON_LABELS[evaluation.season]} ${evaluation.year}</span></div>
        <div class="rail-block"><span class="eyebrow">Manager</span><strong>${escapeHtml(evaluation.manager_name)}</strong><span>${KIND_LABELS[evaluation.kind]} evaluation</span></div>
        <div class="rail-block"><span class="eyebrow">Status</span><strong>${STATUS_LABELS[evaluation.status]}</strong><span>VP checks this before UW export.</span></div>
        <div class="rail-actions"><button class="button" name="action" value="save">Save draft</button><button class="primary" name="action" value="ready">Submit for VP review</button></div>
      </aside>
      <div class="review-main">
        <section class="panel review-panel"><div class="section-head"><div><p class="eyebrow">UW ratings</p><h2>Competency assessment</h2></div></div>
          ${[...grouped.entries()].map(([group, items]) => `<div class="competency-group"><h3>${escapeHtml(group)}</h3><div class="rating-list">${items.map(([key, label]) => {
            const rating = ratings[key];
            const value = rating?.not_observed ? "not_observed" : String(rating?.rating ?? "");
            return `<label><span>${escapeHtml(label)}</span>${select(`rating_${key}`, value, [["", "Not rated"], ["not_observed", "Not observed"], ["1", "1 - Poor"], ["2", "2 - Developing"], ["3", "3 - Good"], ["4", "4 - Strong"]])}</label>`;
          }).join("")}</div></div>`).join("")}
        </section>
        <section class="panel review-panel"><p class="eyebrow">Signal</p><h2>Strengths and growth areas</h2>
          <div class="form-section"><label class="field-label">Strengths</label>${checkboxList("strengths", parseJsonList(evaluation.strengths))}<div class="field"><label>Strength comments</label><textarea name="strength_comments" rows="4">${escapeHtml(evaluation.strength_comments)}</textarea></div></div>
          <div class="form-section"><label class="field-label">Development areas</label>${checkboxList("development_areas", parseJsonList(evaluation.development_areas))}<div class="field"><label>Development comments</label><textarea name="development_comments" rows="4">${escapeHtml(evaluation.development_comments)}</textarea></div></div>
        </section>
        <section class="panel review-panel"><p class="eyebrow">Narrative</p><h2>Final feedback</h2>
          <div class="form-split"><div class="field"><label>Overall rating</label>${select("overall_rating", evaluation.overall_rating, [["", "Not selected"], ...Object.entries(OVERALL_LABELS).filter(([k]) => k).map(([k, v]) => [k, v] as [string, string])])}</div><div class="field check-field"><input type="checkbox" name="reviewed_with_student" ${evaluation.reviewed_with_student ? "checked" : ""}><label>Reviewed with student</label></div></div>
          <div class="field"><label>Supervisor comments</label><textarea name="supervisor_comments" rows="6">${escapeHtml(evaluation.supervisor_comments)}</textarea></div>
          <div class="field"><label>Supervisor recommendations</label><textarea name="supervisor_recommendations" rows="4">${escapeHtml(evaluation.supervisor_recommendations)}</textarea></div>
          <div class="field"><label>Student comments</label><textarea name="student_comments" rows="4">${escapeHtml(evaluation.student_comments)}</textarea></div>
        </section>
        <section class="panel review-panel"><p class="eyebrow">Next term</p><h2>Return decision</h2>
          <div class="form-split three"><div class="field"><label>Return next term</label>${select("wants_student_return", evaluation.wants_student_return, [["", "Not answered"], ["Yes", "Yes"], ["No", "No"], ["Not Applicable", "Not Applicable"]])}</div><div class="field"><label>Offered re-employment</label>${select("offered_reemployment", evaluation.offered_reemployment, [["", "Not answered"], ["Yes", "Yes"], ["No", "No"], ["To be determined", "To be determined"]])}</div><div class="field"><label>Student response</label>${select("student_response", evaluation.student_response, [["", "Not answered"], ["Accepted", "Accepted"], ["Declined", "Declined"], ["Is Undecided", "Is Undecided"]])}</div></div>
          <div class="field"><label>Return work term dates</label><input name="return_work_term_dates" value="${escapeHtml(evaluation.return_work_term_dates)}"></div>
          <div class="actions bottom-actions"><button class="button" name="action" value="save">Save draft</button><button class="primary" name="action" value="ready">Submit for VP review</button></div>
        </section>
      </div>
    </form>`, user);
}

async function saveFinalForm(request: Request, env: Env, user: User, id: number): Promise<Response> {
  const evaluation = await getEvaluation(env, id, user);
  if (!evaluation) return notFound(user);
  if (user.role !== "vp" && evaluation.primary_manager_id !== user.id) return forbidden(user);
  const form = await request.formData();
  const action = String(form.get("action") ?? "save");
  const now = new Date().toISOString();
  const status = action === "ready" ? "ready_for_admin" : (evaluation.status === "input_open" ? "manager_review" : evaluation.status);
  await env.DB.prepare(`
    UPDATE evaluations SET status = ?, overall_rating = ?, strengths = ?, development_areas = ?, strength_comments = ?,
      development_comments = ?, supervisor_comments = ?, supervisor_recommendations = ?, reviewed_with_student = ?,
      student_comments = ?, wants_student_return = ?, offered_reemployment = ?, student_response = ?, return_work_term_dates = ?,
      ready_at = CASE WHEN ? = 'ready_for_admin' THEN ? ELSE ready_at END, updated_at = ?
    WHERE id = ?
  `).bind(
    status,
    String(form.get("overall_rating") ?? ""),
    JSON.stringify(form.getAll("strengths").map(String)),
    JSON.stringify(form.getAll("development_areas").map(String)),
    String(form.get("strength_comments") ?? ""),
    String(form.get("development_comments") ?? ""),
    String(form.get("supervisor_comments") ?? ""),
    String(form.get("supervisor_recommendations") ?? ""),
    form.has("reviewed_with_student") ? 1 : 0,
    String(form.get("student_comments") ?? ""),
    String(form.get("wants_student_return") ?? ""),
    String(form.get("offered_reemployment") ?? ""),
    String(form.get("student_response") ?? ""),
    String(form.get("return_work_term_dates") ?? ""),
    status,
    now,
    now,
    id,
  ).run();
  for (const [key] of COMPETENCIES) {
    const value = String(form.get(`rating_${key}`) ?? "");
    await env.DB.prepare(`
      INSERT INTO competency_ratings (evaluation_id, competency_key, rating, not_observed)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(evaluation_id, competency_key) DO UPDATE SET rating = excluded.rating, not_observed = excluded.not_observed
    `).bind(id, key, value && value !== "not_observed" ? Number(value) : null, value === "not_observed" ? 1 : 0).run();
  }
  await env.DB.prepare("INSERT INTO activity_log (evaluation_id, actor_id, action) VALUES (?, ?, ?)").bind(id, user.id, action === "ready" ? "Manager submitted evaluation for VP review" : "Manager saved final evaluation draft").run();
  return redirect(`/evaluations/${id}`);
}

async function exportQueue(env: Env, user: User): Promise<Response> {
  if (user.role !== "vp") return forbidden(user);
  const rows = await env.DB.prepare(`
    SELECT e.id, e.kind, e.status, s.full_name, wt.job_title, u.first_name || ' ' || u.last_name AS manager_name
    FROM evaluations e
    JOIN work_terms wt ON wt.id = e.work_term_id
    JOIN students s ON s.id = wt.student_id
    JOIN users u ON u.id = wt.primary_manager_id
    WHERE e.status IN ('ready_for_admin', 'exported')
    ORDER BY s.full_name, e.kind
  `).all<{ id: number; kind: string; status: string; full_name: string; job_title: string; manager_name: string }>();
  return html(`${pageHead("VP review", "Evaluations to check")}
    <section class="panel"><table><thead><tr><th>Student</th><th>Evaluation</th><th>Manager</th><th>Status</th><th></th></tr></thead><tbody>
      ${(rows.results ?? []).map((row) => `<tr><td>${escapeHtml(row.full_name)}</td><td>${KIND_LABELS[row.kind]}</td><td>${escapeHtml(row.manager_name)}</td><td><span class="status ${row.status}">${STATUS_LABELS[row.status]}</span></td><td><a href="/exports/${row.id}">Review and copy</a></td></tr>`).join("") || `<tr><td colspan="5">No evaluations ready for export.</td></tr>`}
    </tbody></table></section>`, user);
}

function serializedEvaluation(evaluation: EvaluationRow, ratings: Record<string, RatingRow>) {
  return {
    student: { name: evaluation.full_name, uw_id: evaluation.uw_id, email: evaluation.email },
    work_term: { season: SEASON_LABELS[evaluation.season], year: evaluation.year, organization: evaluation.organization, job_title: evaluation.job_title, team: evaluation.team, manager: evaluation.manager_name },
    evaluation: {
      kind: KIND_LABELS[evaluation.kind],
      status: STATUS_LABELS[evaluation.status],
      overall_rating: OVERALL_LABELS[evaluation.overall_rating],
      strengths: parseJsonList(evaluation.strengths),
      strength_comments: evaluation.strength_comments,
      development_areas: parseJsonList(evaluation.development_areas),
      development_comments: evaluation.development_comments,
      supervisor_comments: evaluation.supervisor_comments,
      supervisor_recommendations: evaluation.supervisor_recommendations,
      reviewed_with_student: Boolean(evaluation.reviewed_with_student),
      student_comments: evaluation.student_comments,
      return_next_term: evaluation.wants_student_return,
      offered_reemployment: evaluation.offered_reemployment,
      student_response: evaluation.student_response,
      return_work_term_dates: evaluation.return_work_term_dates,
      ready_at: evaluation.ready_at,
      exported_at: evaluation.exported_at,
    },
    competency_ratings: COMPETENCIES.map(([key, label, group]) => ({ key, label, group, value: ratingDisplay(ratings[key]) })),
  };
}

async function exportDetail(env: Env, user: User, id: number): Promise<Response> {
  if (user.role !== "vp") return forbidden(user);
  const evaluation = await getEvaluation(env, id, user);
  if (!evaluation) return notFound(user);
  const ratings = await getRatings(env, id);
  const groups = new Map<string, Array<[string, string, string]>>();
  for (const [key, label, group] of COMPETENCIES) groups.set(group, [...(groups.get(group) ?? []), [key, label, ratingDisplay(ratings[key])]]);
  return html(`${pageHead("VP review and UW copy", evaluation.full_name, `${evaluation.job_title}${evaluation.team ? `, ${evaluation.team}` : ""}`, `<div class="actions"><a class="button" href="/exports/${id}/one.json">Export one.json</a><form method="post"><button class="primary">Approve and mark exported</button></form></div>`)}
    <section class="review-summary"><div><span class="eyebrow">Manager</span><strong>${escapeHtml(evaluation.manager_name)}</strong></div><div><span class="eyebrow">Evaluation</span><strong>${KIND_LABELS[evaluation.kind]}</strong></div><div><span class="eyebrow">Status</span><strong>${STATUS_LABELS[evaluation.status]}</strong></div><div><span class="eyebrow">Overall</span><strong>${OVERALL_LABELS[evaluation.overall_rating] || "Not selected"}</strong></div></section>
    <section class="review-grid">
      <div class="panel review-panel"><p class="eyebrow">Student and term</p><h2>Context</h2>${copyRow("student-name", "Student name", evaluation.full_name)}${copyRow("organization", "Organization", evaluation.organization)}${copyRow("job-title", "Job title", evaluation.job_title)}</div>
      <div class="panel review-panel"><p class="eyebrow">Narrative</p><h2>Written feedback</h2>${copyRow("strengths", "Top strengths", parseJsonList(evaluation.strengths).join(", "))}${copyRow("strength-comments", "Strength comments", evaluation.strength_comments)}${copyRow("development", "Development areas", parseJsonList(evaluation.development_areas).join(", "))}${copyRow("development-comments", "Development comments", evaluation.development_comments)}${copyRow("supervisor-comments", "Supervisor comments", evaluation.supervisor_comments)}${copyRow("recommendations", "Recommendations", evaluation.supervisor_recommendations)}</div>
      <div class="panel review-panel"><p class="eyebrow">Ratings</p><h2>Competency review</h2>${[...groups.entries()].map(([group, items]) => `<div class="rating-review-group"><h3>${escapeHtml(group)}</h3><div class="rating-review-list">${items.map(([key, label, value]) => `<div class="rating-review-row"><span>${escapeHtml(label)}</span><strong id="rating-${key}">${escapeHtml(value)}</strong><button data-copy-target="#rating-${key}">Copy</button></div>`).join("")}</div></div>`).join("")}</div>
      <div class="panel review-panel"><p class="eyebrow">Completion</p><h2>Student review and return</h2>${copyRow("overall", "Overall rating", OVERALL_LABELS[evaluation.overall_rating])}${copyRow("reviewed", "Reviewed with student", evaluation.reviewed_with_student ? "Yes" : "No")}${copyRow("student-comments", "Student comments", evaluation.student_comments)}${copyRow("return", "Return next term", evaluation.wants_student_return)}${copyRow("offered", "Offered re-employment", evaluation.offered_reemployment)}${copyRow("response", "Student response", evaluation.student_response)}${copyRow("dates", "Return dates", evaluation.return_work_term_dates)}</div>
    </section>`, user);
}

function copyRow(id: string, label: string, value: string): string {
  return `<div class="copy-row"><span>${escapeHtml(label)}</span><pre id="${escapeHtml(id)}">${escapeHtml(value)}</pre><button data-copy-target="#${escapeHtml(id)}">Copy</button></div>`;
}

async function markExported(env: Env, user: User, id: number): Promise<Response> {
  if (user.role !== "vp") return forbidden(user);
  const now = new Date().toISOString();
  await env.DB.prepare("UPDATE evaluations SET status = 'exported', exported_at = ?, exported_by = ?, updated_at = ? WHERE id = ?").bind(now, user.id, now, id).run();
  await env.DB.prepare("INSERT INTO activity_log (evaluation_id, actor_id, action) VALUES (?, ?, ?)").bind(id, user.id, "VP reviewed and marked evaluation exported to UW").run();
  return redirect("/exports");
}

async function exportJson(env: Env, user: User, id: number): Promise<Response> {
  if (user.role !== "vp") return forbidden(user);
  const evaluation = await getEvaluation(env, id, user);
  if (!evaluation) return notFound(user);
  const ratings = await getRatings(env, id);
  return Response.json(serializedEvaluation(evaluation, ratings), {
    headers: { "content-disposition": `attachment; filename="evaluation-${id}.one.json"` },
  });
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/health") return Response.json({ ok: true });
  if (url.pathname === "/login" && request.method === "GET") return loginPage(env);
  if (url.pathname === "/login" && request.method === "POST") return handleLogin(request, env);
  if (url.pathname === "/logout" && request.method === "POST") return redirect("/login", { "set-cookie": clearSessionCookie() });

  const auth = await requireUser(request, env);
  if (auth instanceof Response) return auth;
  const user = auth;

  if (url.pathname === "/" && request.method === "GET") return dashboard(env, user);
  if (url.pathname === "/exports" && request.method === "GET") return exportQueue(env, user);
  let match = url.pathname.match(/^\/evaluations\/(\d+)$/);
  if (match && request.method === "GET") return evaluationDetail(env, user, Number(match[1]));
  match = url.pathname.match(/^\/evaluations\/(\d+)\/final$/);
  if (match && request.method === "GET") return finalForm(env, user, Number(match[1]));
  if (match && request.method === "POST") return saveFinalForm(request, env, user, Number(match[1]));
  match = url.pathname.match(/^\/exports\/(\d+)$/);
  if (match && request.method === "GET") return exportDetail(env, user, Number(match[1]));
  if (match && request.method === "POST") return markExported(env, user, Number(match[1]));
  match = url.pathname.match(/^\/exports\/(\d+)\/one\.json$/);
  if (match && request.method === "GET") return exportJson(env, user, Number(match[1]));
  return notFound(user);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return route(request, env).catch((error: unknown) => {
      console.error(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
      return new Response("Internal Server Error", { status: 500 });
    });
  },
};

const CSS = `
:root{color-scheme:dark;--bg:#1e1d1d;--bg-2:#212122;--panel:rgba(98,98,98,.16);--panel-strong:rgba(242,240,237,.06);--cream:#f2f0ed;--silver:#cfcfcf;--muted:#8a9aae;--line:rgba(242,240,237,.14);--line-strong:#626262;--slate:#45556c;--dark:#111;--ready:#b9f0c8;--warning:#f1c27d}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(circle at 72% -12%,rgba(69,85,108,.42),transparent 32rem),linear-gradient(176deg,var(--bg-2) 0%,var(--bg) 54%);color:var(--cream);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}a{color:var(--cream);text-decoration:none}a:hover{color:var(--silver)}.topbar{width:min(1188px,calc(100vw - 32px));min-height:81px;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:0 24px;border:1px solid rgba(255,255,255,.08);border-radius:8px;background:rgba(78,78,78,.3);box-shadow:0 0 4px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.06),inset 0 -1px 0 rgba(0,0,0,.15);backdrop-filter:blur(60px) saturate(180%);position:sticky;top:24px;z-index:2;margin:24px auto 0}.brand{display:inline-flex;align-items:center;gap:12px;font-weight:650;color:var(--cream)}.mark{display:inline-grid;place-items:center;height:24px;min-width:78px;padding:0 6px;background:var(--cream);color:var(--dark);border-radius:2px;font-weight:800}.topbar nav{display:flex;gap:28px;align-items:center}.topbar form{margin:0}.topbar button,.button,button{border:1px solid var(--line-strong);background:rgba(98,98,98,.2);color:var(--silver);border-radius:4px;padding:11px 16px;font:inherit;font-size:14px;cursor:pointer}.topbar button:hover,.button:hover,button:hover{background:var(--slate);border-color:var(--slate);color:var(--cream);text-decoration:none}.primary,button.primary{background:var(--cream);border-color:var(--cream);color:var(--dark)}.shell{width:min(1188px,calc(100vw - 32px));margin:56px auto 72px}.page-head{display:flex;justify-content:space-between;gap:28px;align-items:flex-end;margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid var(--line-strong)}h1{max-width:980px;font-family:Georgia,"Times New Roman",serif;font-size:clamp(48px,8vw,104px);font-weight:400;line-height:.94;margin:0 0 14px;color:var(--cream)}h2{font-size:22px;font-weight:500;margin:0 0 18px;color:var(--cream)}h3{font-size:16px;font-weight:500;margin:26px 0 10px;color:var(--silver)}p{line-height:1.45}.lede{color:var(--silver);font-size:clamp(16px,1.3vw,20px);max-width:720px;margin:0}.eyebrow,.muted{color:var(--muted)}.eyebrow{text-transform:uppercase;font-size:12px;letter-spacing:.08em;margin:0 0 12px}.panel{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:24px;margin-bottom:22px}.grid{display:grid;gap:22px}.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.metrics{display:flex;gap:12px;margin-bottom:22px}.metrics div,.review-summary div,.rail-block{background:var(--panel-strong);border:1px solid var(--line);border-radius:8px;padding:16px}.metrics strong{display:block;font-size:32px;font-weight:500}.metrics span,.review-summary span{color:var(--muted);font-size:13px}.section-head,.actions{display:flex;justify-content:space-between;align-items:center;gap:12px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:16px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:500;font-size:13px}td{color:var(--silver)}td:first-child{color:var(--cream)}.status{display:inline-block;border:1px solid var(--line);border-radius:4px;padding:4px 8px;font-size:12px;margin:2px 4px 2px 0;color:var(--silver);background:rgba(98,98,98,.16)}.ready_for_admin,.exported{color:var(--ready);border-color:rgba(185,240,200,.35);background:rgba(185,240,200,.08)}.manager_review,.input_open{color:var(--warning);border-color:rgba(241,194,125,.35);background:rgba(241,194,125,.08)}dl{display:grid;grid-template-columns:160px 1fr;gap:12px 16px}dt{color:var(--muted)}dd{margin:0;color:var(--silver)}label{color:var(--silver)}input,select,textarea{width:100%;border:1px solid var(--line-strong);border-radius:4px;padding:11px 12px;font:inherit;background:rgba(17,17,17,.46);color:var(--cream)}select option{background:var(--bg);color:var(--cream)}textarea{resize:vertical}.stack{display:grid;gap:16px}.auth-panel{width:min(720px,100%);margin:0 auto;background:rgba(98,98,98,.18);border:1px solid var(--line);border-radius:8px;padding:30px}.demo-credentials{margin-top:24px;padding-top:20px;border-top:1px solid var(--line)}code{color:var(--cream)}.form-workspace{display:grid;grid-template-columns:300px minmax(0,1fr);gap:22px;align-items:start}.review-rail{position:sticky;top:128px;display:grid;gap:12px}.rail-block{display:grid;gap:6px}.rail-block strong{font-size:20px;font-weight:500}.rail-block span:last-child{color:var(--muted);line-height:1.4}.rail-actions{display:grid;gap:10px;padding:14px;border:1px solid var(--line);border-radius:8px;background:rgba(78,78,78,.22)}.rail-actions button{width:100%}.review-main{display:grid;gap:18px}.review-panel{display:grid;gap:18px;background:linear-gradient(180deg,rgba(242,240,237,.075),rgba(98,98,98,.12)),var(--panel)}.competency-group,.form-section,.rating-review-group{padding-top:14px;border-top:1px solid var(--line)}.rating-list{display:grid;gap:8px}.rating-list label{display:grid;grid-template-columns:minmax(260px,1fr) 220px;align-items:center;gap:16px;padding:12px 14px;border:1px solid var(--line);border-radius:6px;background:rgba(17,17,17,.22)}.field{display:grid;gap:7px}.field-label{color:var(--cream);font-size:18px;font-weight:500}.choice-grid>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.choice-grid label{min-height:44px;display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:6px;background:rgba(17,17,17,.22)}.choice-grid input,.check-field input{width:16px;height:16px;accent-color:var(--cream)}.form-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.form-split.three{grid-template-columns:repeat(3,minmax(0,1fr))}.check-field{display:flex;align-items:center;gap:10px;align-self:end;min-height:46px;padding:0 12px;border:1px solid var(--line-strong);border-radius:4px;background:rgba(17,17,17,.3)}.bottom-actions{justify-content:flex-end;padding-top:12px;border-top:1px solid var(--line)}.copy-row{display:grid;grid-template-columns:220px minmax(0,1fr) 82px;gap:12px;align-items:start;border-top:1px solid var(--line);padding:14px 0}.copy-row span{color:var(--muted)}pre{white-space:pre-wrap;margin:0;font:inherit;line-height:1.45;color:var(--cream)}.review-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:22px}.review-summary strong{font-size:20px;font-weight:500;line-height:1.2}.review-grid{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:22px;align-items:start}.rating-review-list{display:grid;gap:8px}.rating-review-row{display:grid;grid-template-columns:minmax(0,1fr) 96px 74px;gap:12px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:6px;background:rgba(17,17,17,.22)}.rating-review-row span{color:var(--silver)}.rating-review-row strong{font-weight:500}@media (max-width:760px){.topbar,.page-head,.section-head,.actions{align-items:flex-start;flex-direction:column}.topbar{position:static;margin-top:12px}.topbar nav{gap:14px;flex-wrap:wrap}.grid.two,.copy-row,.form-workspace,.form-split,.form-split.three,.choice-grid>div,.review-summary,.review-grid,.rating-review-row,.rating-list label{grid-template-columns:1fr}.review-rail{position:static}.metrics{width:100%;flex-direction:column}dl{grid-template-columns:1fr}.shell{width:min(100vw - 24px,1188px);margin-top:36px}}
`;

const FAVICON = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#1e1d1d"/>
  <path fill="#f2f0ed" d="M15 14h34v8H23v8h22v8H23v12h26v8H15z"/>
  <path fill="#8a9aae" d="M43 10h8v44h-8z"/>
</svg>`);
