// "Is this animal suitable to sell?" is a rule of thumb, not veterinary advice.
// Edit SALE_RULES to match your own practice: minimum age (months) and weight (kg) per animal type.
export const SALE_RULES = {
  horse: { months: 24, kg: 280 },
  cattle: { months: 18, kg: 280 },
  camel: { months: 36, kg: 450 },
  sheep: { months: 10, kg: 40 },
  goat: { months: 10, kg: 25 },
};

// level: 'ready' | 'not' | 'listed' | 'sold'. blockers = what is still missing.
export function saleReadiness(a) {
  if (a.status === 'sold') return { level: 'sold', blockers: [] };
  if (a.status === 'for_sale') return { level: 'listed', blockers: [] };
  const rule = SALE_RULES[a.species_code];
  const blockers = [];
  if (a.vaccination_status === 'overdue') blockers.push('Вакцин хоцорсон');
  else if (a.vaccination_status === 'upcoming') blockers.push('Вакцин хийгдээгүй');
  else if (a.vaccination_status === 'no_record') blockers.push('Вакцины бүртгэлгүй');
  if (rule && a.age_months != null && a.age_months < rule.months) blockers.push(`${rule.months} сараас залуу`);
  if (rule) {
    if (a.latest_weight_kg == null) blockers.push('Жин бүртгээгүй');
    else if (Number(a.latest_weight_kg) < rule.kg) blockers.push(`${rule.kg} кг хүрээгүй`);
  }
  return { level: blockers.length ? 'not' : 'ready', blockers, breeding: a.purpose === 'Breeding' };
}
