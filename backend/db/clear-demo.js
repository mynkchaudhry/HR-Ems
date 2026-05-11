import { db, withTx } from '../src/services/db.js';

const DEMO_EMPLOYEES = [
  'Aanya Mehta','Vikram Rao','Priya Sharma','Marcus Chen','Sarah Connor','Ravi Patel',
  'Diana Wu','Omar Hadid','Lena Park','James Cole','Iris Bauer','Kenji Sato',
];
const DEMO_PENDING = ['Naomi Park','Yuki Tanaka'];

function main() {
  withTx(() => {
    let empDeleted = 0, pendDeleted = 0;

    for (const name of DEMO_EMPLOYEES) {
      const rows = db.prepare('SELECT id FROM employees WHERE name = ?').all(name);
      for (const r of rows) {
        db.prepare("DELETE FROM employee_custom_data WHERE source_table = 'employees' AND employee_id = ?").run(r.id);
        db.prepare('DELETE FROM employees WHERE id = ?').run(r.id);
        empDeleted++;
      }
    }
    for (const name of DEMO_PENDING) {
      const rows = db.prepare('SELECT id FROM pending_submissions WHERE name = ?').all(name);
      for (const r of rows) {
        db.prepare("DELETE FROM employee_custom_data WHERE source_table = 'pending_submissions' AND employee_id = ?").run(r.id);
        db.prepare('DELETE FROM pending_submissions WHERE id = ?').run(r.id);
        pendDeleted++;
      }
    }

    console.log(`• Removed ${empDeleted} demo employees, ${pendDeleted} demo pending submissions.`);
  });

  const empCount  = db.prepare('SELECT COUNT(*) AS c FROM employees').get().c;
  const pendCount = db.prepare("SELECT COUNT(*) AS c FROM pending_submissions WHERE status = 'pending'").get().c;
  console.log(`• Remaining: ${empCount} employees, ${pendCount} pending.`);
}

main();
