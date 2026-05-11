import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { db } from './services/db.js';

const CORE_FIELDS = [
  { field_name: 'name',            field_label: 'Full Name',                          field_type: 'text',     is_required: 1, options_json: null, display_order: 10,  maps_to_column: 'name' },
  { field_name: 'designation',     field_label: 'Designation',                        field_type: 'text',     is_required: 1, options_json: null, display_order: 20,  maps_to_column: 'designation' },
  { field_name: 'department',      field_label: 'Department',                         field_type: 'dropdown', is_required: 1, options_json: JSON.stringify(['Engineering','Design','Product','Sales','Marketing','HR','Operations','Finance']), display_order: 30, maps_to_column: 'department' },
  { field_name: 'manager',         field_label: 'Reporting Manager',                  field_type: 'text',     is_required: 1, options_json: null, display_order: 40,  maps_to_column: 'manager' },
  { field_name: 'total_exp_yrs',   field_label: 'Total Experience (yrs)',             field_type: 'number',   is_required: 1, options_json: null, display_order: 50,  maps_to_column: 'total_exp_yrs' },
  { field_name: 'jft_exp_yrs',     field_label: 'Experience at JFT (yrs)',            field_type: 'number',   is_required: 1, options_json: null, display_order: 60,  maps_to_column: 'jft_exp_yrs' },
  { field_name: 'comm_score',      field_label: 'Communication Score (0–10)',         field_type: 'number',   is_required: 1, options_json: null, display_order: 70,  maps_to_column: 'comm_score' },
  { field_name: 'primary_skills',  field_label: 'Primary Skills (comma separated)',   field_type: 'text',     is_required: 1, options_json: null, display_order: 80,  maps_to_column: 'primary_skills' },
  { field_name: 'current_project', field_label: 'Current Project',                    field_type: 'text',     is_required: 0, options_json: null, display_order: 90,  maps_to_column: 'current_project' },
  { field_name: 'photo',           field_label: 'Photo',                              field_type: 'file',     is_required: 1, options_json: null, display_order: 100, maps_to_column: 'photo_path' },
];

function generateTempPassword() {
  return crypto.randomBytes(9).toString('base64').replace(/[+/=]/g, '').slice(0, 12);
}

export function bootstrap() {
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'super_admin' AND is_active = 1 LIMIT 1").get();

  if (!existingAdmin) {
    const username   = process.env.SEED_ADMIN_USERNAME || 'superadmin';
    const envPw      = process.env.SEED_ADMIN_PASSWORD;
    const useEnvPw   = typeof envPw === 'string' && envPw.length >= 8;
    const password   = useEnvPw ? envPw : generateTempPassword();
    const forceReset = useEnvPw ? 0 : 1;
    const hash       = bcrypt.hashSync(password, 10);

    db.prepare(`
      INSERT INTO users (username, password_hash, role, is_active, must_change_password)
      VALUES (?, ?, 'super_admin', 1, ?)
    `).run(username, hash, forceReset);

    console.log('\n' + '='.repeat(60));
    console.log('SUPER ADMIN CREATED');
    console.log('='.repeat(60));
    console.log(`Username:           ${username}`);
    if (useEnvPw) {
      console.log(`Password:           (from SEED_ADMIN_PASSWORD env var)`);
    } else {
      console.log(`Temporary password: ${password}`);
      console.log(`(Forced reset on first login.)`);
    }
    console.log('='.repeat(60) + '\n');
  } else {
    console.log('• Super admin already exists — bootstrap skipped.');
  }

  const exists = db.prepare('SELECT id FROM form_fields WHERE field_name = ?');
  const insert = db.prepare(`
    INSERT INTO form_fields (field_name, field_label, field_type, is_required, options_json, display_order, is_active, is_core, maps_to_column)
    VALUES (@field_name, @field_label, @field_type, @is_required, @options_json, @display_order, 1, 1, @maps_to_column)
  `);
  let added = 0;
  for (const f of CORE_FIELDS) {
    if (!exists.get(f.field_name)) { insert.run(f); added++; }
  }
  if (added > 0) console.log(`• Core form fields: ${added} added.`);
}
