export function calcExpTier(totalExpYrs) {
  const yrs = Number(totalExpYrs);
  if (!Number.isFinite(yrs) || yrs < 0) return null;
  if (yrs >= 10) return 'Lead';
  if (yrs >= 6)  return 'Senior';
  if (yrs >= 3)  return 'Mid';
  return 'Junior';
}

export function calcCommTier(commScore) {
  const s = Number(commScore);
  if (!Number.isFinite(s) || s < 0) return null;
  if (s >= 9) return 'Excellent';
  if (s >= 7) return 'Strong';
  if (s >= 5) return 'Good';
  return 'Developing';
}

export function applyTiers(row) {
  return {
    ...row,
    exp_tier: calcExpTier(row.total_exp_yrs),
    comm_tier: calcCommTier(row.comm_score),
  };
}
