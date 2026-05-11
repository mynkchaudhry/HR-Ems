import { db } from '../services/db.js';

const stmt = db.prepare(`
  INSERT INTO audit_log (actor_user_id, action, target_type, target_id, details_json)
  VALUES (?, ?, ?, ?, ?)
`);

export function audit({ actorUserId = null, action, targetType, targetId = null, details = null }) {
  stmt.run(
    actorUserId,
    action,
    targetType,
    targetId,
    details ? JSON.stringify(details) : null,
  );
}
