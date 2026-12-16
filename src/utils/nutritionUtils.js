/**
 * Besin değerlerini toplama ve okunabilir metin formatına dönüştürme yardımcıları
 */

export function round1(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10) / 10;
}

export function round2(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

/**
 * Bir günün tüm besin kayıtlarından günlük toplamları hesaplar.
 * @param {Array} foods
 */
export function calculateDailyTotals(foods = []) {
  const totals = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    sugar: 0,
    saturatedFat: 0,
    vitamins: {},
    minerals: {},
  };

  for (const item of foods) {
    totals.calories += Number(item.calories) || 0;
    totals.protein += Number(item.protein) || 0;
    totals.carbs += Number(item.carbs) || 0;
    totals.fat += Number(item.fat) || 0;
    totals.fiber += Number(item.fiber) || 0;
    totals.sugar += Number(item.sugar) || 0;
    totals.saturatedFat += Number(item.saturatedFat) || 0;

    mergeMicros(totals.vitamins, item.vitamins);
    mergeMicros(totals.minerals, item.minerals);
  }

  totals.calories = Math.round(totals.calories);
  totals.protein = round1(totals.protein);
  totals.carbs = round1(totals.carbs);
  totals.fat = round1(totals.fat);
  totals.fiber = round1(totals.fiber);
  totals.sugar = round1(totals.sugar);
  totals.saturatedFat = round1(totals.saturatedFat);

  return totals;
}

function mergeMicros(target, source) {
  if (!source) return;

  // Desteklenen formatlar: [{ name, amount, unit }] veya { "C Vitamini": "12 mg" }
  if (Array.isArray(source)) {
    for (const entry of source) {
      if (!entry || !entry.name) continue;
      const name = String(entry.name).trim();
      const unit = entry.unit ? String(entry.unit).trim() : '';
      const num = parseFloat(String(entry.amount).replace(',', '.'));
      const key = `${name}${unit ? ` (${unit})` : ''}`;

      if (Number.isFinite(num)) {
        if (!target[key]) {
          target[key] = { name, unit, amount: 0, isNumeric: true };
        }
        target[key].amount = round2(target[key].amount + num);
      } else if (entry.amount) {
        if (!target[key]) {
          target[key] = { name, unit, amount: String(entry.amount), isNumeric: false };
        }
      }
    }
    return;
  }

  if (typeof source === 'object') {
    for (const [rawKey, rawVal] of Object.entries(source)) {
      if (rawVal === null || rawVal === undefined || rawVal === '') continue;
      const strVal = String(rawVal).trim();
      const match = strVal.match(/^([\d.,]+)\s*(.*)$/);
      if (match) {
        const num = parseFloat(match[1].replace(',', '.'));
        const unit = match[2].trim();
        const key = `${rawKey}${unit ? ` (${unit})` : ''}`;
        if (!target[key]) {
          target[key] = { name: rawKey, unit, amount: 0, isNumeric: true };
        }
        target[key].amount = round2(target[key].amount + num);
      } else {
        target[rawKey] = { name: rawKey, unit: '', amount: strVal, isNumeric: false };
      }
    }
  }
}

export function formatMicroList(microMap) {
  const entries = Object.values(microMap || {});
  if (entries.length === 0) return 'Henüz kayıtlı veri yok';
  return entries
    .map((m) => `${m.name}: ${m.amount}${m.unit ? ' ' + m.unit : ''}`)
    .join(', ');
}

export function formatFoodMicros(list) {
  if (!list || (Array.isArray(list) && list.length === 0)) return 'Belirtilmedi / veri sınırlı';
  if (Array.isArray(list)) {
    return list
      .filter((x) => x && x.name && (x.amount !== undefined && x.amount !== null && x.amount !== ''))
      .map((x) => `${x.name}: ${x.amount}${x.unit ? ' ' + x.unit : ''}`)
      .join(', ') || 'Belirtilmedi / veri sınırlı';
  }
  if (typeof list === 'object') {
    return Object.entries(list)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ') || 'Belirtilmedi / veri sınırlı';
  }
  return String(list);
}
