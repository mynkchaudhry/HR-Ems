import { db, withTx, nowIso } from '../src/services/db.js';
import { applyTiers } from '../src/services/tier-calc.js';

const DEMO = [
  { name: 'Aanya Mehta',   designation: 'Design Lead',         department: 'Design',      manager: 'V. Rao',      total_exp_yrs: 12, jft_exp_yrs: 5, comm_score: 9.5, primary_skills: 'Figma, Design Systems, Research, Brand',           current_project: 'Atlas Design Refresh' },
  { name: 'Vikram Rao',    designation: 'Engineering Manager', department: 'Engineering', manager: 'CEO',         total_exp_yrs: 11, jft_exp_yrs: 7, comm_score: 8.7, primary_skills: 'Architecture, Mentoring, Go, AWS',                  current_project: 'Platform Modernisation' },
  { name: 'Priya Sharma',  designation: 'Senior Engineer',     department: 'Engineering', manager: 'V. Rao',      total_exp_yrs: 7,  jft_exp_yrs: 4, comm_score: 8.2, primary_skills: 'TypeScript, React, Node.js, Postgres',              current_project: 'Insights Dashboard v3' },
  { name: 'Marcus Chen',   designation: 'Product Lead',        department: 'Product',     manager: 'CEO',         total_exp_yrs: 10, jft_exp_yrs: 3, comm_score: 9.1, primary_skills: 'Strategy, Discovery, Roadmaps, Analytics',          current_project: 'North-Star Initiative' },
  { name: 'Sarah Connor',  designation: 'Marketing Manager',   department: 'Marketing',   manager: 'CEO',         total_exp_yrs: 8,  jft_exp_yrs: 2, comm_score: 8.8, primary_skills: 'Content, SEO, Lifecycle, Brand',                    current_project: 'Spring Launch Campaign' },
  { name: 'Ravi Patel',    designation: 'Account Executive',   department: 'Sales',       manager: 'S. Connor',   total_exp_yrs: 4,  jft_exp_yrs: 4, comm_score: 7.5, primary_skills: 'Enterprise Sales, Negotiation, Salesforce',         current_project: 'Q3 Enterprise Pipeline' },
  { name: 'Diana Wu',      designation: 'UX Researcher',       department: 'Design',      manager: 'A. Mehta',    total_exp_yrs: 6,  jft_exp_yrs: 2, comm_score: 9.0, primary_skills: 'Research, Usability, Synthesis, Interviews',       current_project: 'Persona Refresh' },
  { name: 'Omar Hadid',    designation: 'Backend Engineer',    department: 'Engineering', manager: 'V. Rao',      total_exp_yrs: 6,  jft_exp_yrs: 2, comm_score: 7.8, primary_skills: 'Go, Postgres, Kafka, Distributed',                 current_project: 'Event Pipeline' },
  { name: 'Lena Park',     designation: 'HR Business Partner', department: 'HR',          manager: 'CEO',         total_exp_yrs: 5,  jft_exp_yrs: 5, comm_score: 8.5, primary_skills: 'Coaching, Policy, Talent, Comp',                   current_project: 'Career Ladder Rollout' },
  { name: 'James Cole',    designation: 'Operations Analyst',  department: 'Operations',  manager: 'L. Park',     total_exp_yrs: 1,  jft_exp_yrs: 1, comm_score: 6.4, primary_skills: 'SQL, Excel, Reporting',                            current_project: 'Vendor Audit' },
  { name: 'Iris Bauer',    designation: 'Finance Lead',        department: 'Finance',     manager: 'CEO',         total_exp_yrs: 11, jft_exp_yrs: 4, comm_score: 8.6, primary_skills: 'FP&A, Audit, Forecasting',                          current_project: 'Annual Plan FY27' },
  { name: 'Kenji Sato',    designation: 'Frontend Engineer',   department: 'Engineering', manager: 'P. Sharma',   total_exp_yrs: 3,  jft_exp_yrs: 1, comm_score: 7.9, primary_skills: 'React, TypeScript, CSS, Testing',                  current_project: 'Insights Dashboard v3' },
];

const PENDING = [
  { name: 'Naomi Park',    designation: 'Senior Recruiter',    department: 'HR',          manager: 'L. Park',     total_exp_yrs: 5,  jft_exp_yrs: 0, comm_score: 8.4, primary_skills: 'Sourcing, Negotiation, ATS',                       current_project: 'Onboarding refresh' },
  { name: 'Yuki Tanaka',   designation: 'Data Analyst',        department: 'Operations',  manager: 'L. Park',     total_exp_yrs: 2,  jft_exp_yrs: 0, comm_score: 7.1, primary_skills: 'SQL, Python, Dashboards',                          current_project: '—' },
];

function clear() {
  withTx(() => {
    db.prepare("DELETE FROM employee_custom_data WHERE source_table = 'employees'").run();
    db.prepare('DELETE FROM employees').run();
    db.prepare("DELETE FROM employee_custom_data WHERE source_table = 'pending_submissions'").run();
    db.prepare('DELETE FROM pending_submissions').run();
  });
}

function insertEmployee(row) {
  const r = applyTiers(row);
  db.prepare(`
    INSERT INTO employees
      (name, designation, department, manager, total_exp_yrs, jft_exp_yrs,
       exp_tier, comm_score, comm_tier, primary_skills, current_project,
       photo_path, created_at, updated_at)
    VALUES
      (@name, @designation, @department, @manager, @total_exp_yrs, @jft_exp_yrs,
       @exp_tier, @comm_score, @comm_tier, @primary_skills, @current_project,
       NULL, @now, @now)
  `).run({ ...r, now: nowIso() });
}

function insertPending(row) {
  const r = applyTiers(row);
  db.prepare(`
    INSERT INTO pending_submissions
      (name, designation, department, manager, total_exp_yrs, jft_exp_yrs,
       exp_tier, comm_score, comm_tier, primary_skills, current_project,
       photo_path, status, submitted_at, created_at, updated_at)
    VALUES
      (@name, @designation, @department, @manager, @total_exp_yrs, @jft_exp_yrs,
       @exp_tier, @comm_score, @comm_tier, @primary_skills, @current_project,
       NULL, 'pending', @now, @now, @now)
  `).run({ ...r, now: nowIso() });
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--reset')) {
    console.log('• Clearing employees + pending submissions…');
    clear();
  }
  withTx(() => {
    for (const e of DEMO)    insertEmployee(e);
    for (const p of PENDING) insertPending(p);
  });
  console.log(`• Inserted ${DEMO.length} approved + ${PENDING.length} pending demo records.`);
}

main();
