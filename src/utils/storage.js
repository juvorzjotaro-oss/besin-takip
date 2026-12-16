/**
 * Yerel depolama (localStorage), gün bazlı izolasyon ve JSON yedekleme/geri yükleme
 */

const STORAGE_KEY_DAYS = 'besintakip_days_v1';
const STORAGE_KEY_SETTINGS = 'besintakip_settings_v1';

export const DEFAULT_SETTINGS = {
  provider: 'groq', // 'groq' | 'openrouter' | 'gemini'
  apiKey: '',
  model: 'meta-llama/llama-4-scout-17b-16e-instruct',
  theme: 'dark', // 'light' | 'dark'
  goals: {
    calories: 2000,
    protein: 130,
    carbs: 220,
    fat: 65,
    fiber: 30,
  },
};

export function createEmptyDay(dateKey) {
  return {
    dateKey,
    foods: [],
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadAllDays() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DAYS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllDays(daysMap) {
  localStorage.setItem(STORAGE_KEY_DAYS, JSON.stringify(daysMap));
}

export function loadDay(dateKey) {
  const all = loadAllDays();
  return all[dateKey] ? { ...createEmptyDay(dateKey), ...all[dateKey] } : createEmptyDay(dateKey);
}

export function saveDay(dateKey, dayData) {
  const all = loadAllDays();
  all[dateKey] = {
    ...dayData,
    dateKey,
    updatedAt: new Date().toISOString(),
  };
  saveAllDays(all);
  return all[dateKey];
}

export function listSavedDateKeys() {
  const all = loadAllDays();
  return Object.keys(all)
    .filter((k) => {
      const d = all[k];
      return d && ((d.foods && d.foods.length > 0) || (d.messages && d.messages.length > 0));
    })
    .sort((a, b) => b.localeCompare(a));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const migratedModel =
      parsed.model === 'gemini-2.5-flash'
        ? 'gemini-3.5-flash-lite'
        : parsed.model === 'gemini-2.5-pro'
          ? 'gemini-3.6-flash'
          : parsed.model;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      model: migratedModel || DEFAULT_SETTINGS.model,
      goals: {
        ...DEFAULT_SETTINGS.goals,
        ...(parsed.goals || {}),
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
}

/**
 * Tüm verileri (günler + hedefler; güvenlik için API anahtarı hariç tutulabilir) JSON olarak dışa aktarır.
 */
export function exportBackupJSON(includeApiKey = false) {
  const days = loadAllDays();
  const settings = loadSettings();
  const safeSettings = includeApiKey ? settings : { ...settings, apiKey: '' };

  const payload = {
    app: 'BesinTakip',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: safeSettings,
    days,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * JSON yedeğini doğrular ve yerel depolamaya geri yükler.
 */
export function importBackupJSON(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || !parsed.days || typeof parsed.days !== 'object') {
    throw new Error('Geçersiz yedek dosyası formatı. "days" alanı bulunamadı.');
  }

  saveAllDays(parsed.days);

  if (parsed.settings && typeof parsed.settings === 'object') {
    const current = loadSettings();
    saveSettings({
      ...current,
      ...parsed.settings,
      // Eğer yedekte API anahtarı boşsa mevcut anahtarı koru
      apiKey: parsed.settings.apiKey ? parsed.settings.apiKey : current.apiKey,
      goals: {
        ...current.goals,
        ...(parsed.settings.goals || {}),
      },
    });
  }

  return {
    dayCount: Object.keys(parsed.days).length,
  };
}
