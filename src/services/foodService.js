/**
 * Çevrimdışı Öncelikli (Offline-First) Besin ve Barkod Servisi
 * - Yerel tr_foods.json + localStorage önbelleğinde 0ms Türkçe arama
 * - Ücretsiz Open Food Facts API v2 barkod sorgulama + otomatik yerel önbellekleme
 */

import trFoods from '../data/tr_foods.json';

const CACHE_KEY = 'besintakip_food_cache_v1';

/**
 * Türkçe karakterleri (ı/İ/ş/ğ/ü/ö/ç) normalize ederek arama için sadeleştirir.
 */
export function normalizeTR(text = '') {
  return String(text)
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .trim();
}

function loadFoodCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveFoodToCache(key, item) {
  try {
    const cache = loadFoodCache();
    cache[key] = item;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // localStorage doluysa sessizce devam et
  }
}

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

/**
 * Yerel tr_foods.json ve localStorage önbelleğinde anında (0ms) arama yapar.
 */
export function searchFoods(query = '') {
  const cachedItems = Object.values(loadFoodCache());
  const allFoods = [...cachedItems, ...trFoods];

  const q = normalizeTR(query);
  if (!q) {
    return trFoods.slice(0, 12);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];

  for (const item of allFoods) {
    const normName = normalizeTR(item.name);
    const normCat = normalizeTR(item.category || '');
    const haystack = `${normName} ${normCat}`;

    const matchesAll = tokens.every((t) => haystack.includes(t));
    if (!matchesAll) continue;

    let score = 0;
    if (normName === q) score = 100;
    else if (normName.startsWith(q)) score = 80;
    else if (normName.includes(q)) score = 60;
    else score = 30;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'tr'));
  return scored.slice(0, 20).map((s) => s.item);
}

/**
 * Barkod ile ürün arar:
 * 1) Önce localStorage önbelleğine bakar (çevrimdışı, 0ms)
 * 2) Yoksa ücretsiz Open Food Facts API v2'den çeker, 100g makroları parse eder ve önbelleğe kaydeder.
 */
export async function getFoodByBarcode(barcode) {
  const cleanBarcode = String(barcode || '').replace(/\D/g, '').trim();
  if (!cleanBarcode || cleanBarcode.length < 6) {
    throw new Error('Lütfen geçerli bir barkod numarası girin (en az 6 rakam).');
  }

  const cache = loadFoodCache();
  if (cache[cleanBarcode]) {
    return { ...cache[cleanBarcode], fromCache: true };
  }

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    cleanBarcode
  )}.json?fields=product_name,product_name_tr,generic_name,brands,nutriments,serving_quantity,serving_size`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Barkod sorgusu zaman aşımına uğradı. İnternet bağlantınızı kontrol edin.');
    }
    throw new Error('Open Food Facts sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`Barkod sorgulanamadı (HTTP ${response.status}).`);
  }

  const data = await response.json().catch(() => ({}));
  if (data.status !== 1 || !data.product) {
    throw new Error(`"${cleanBarcode}" barkodlu ürün Open Food Facts veri tabanında bulunamadı.`);
  }

  const p = data.product;
  const nutriments = p.nutriments || {};

  const kcal =
    nutriments['energy-kcal_100g'] ??
    (nutriments['energy-kj_100g'] ? nutriments['energy-kj_100g'] / 4.184 : 0);

  const brand = p.brands ? String(p.brands).split(',')[0].trim() : '';
  const rawName = p.product_name_tr || p.product_name || p.generic_name || `Ürün (${cleanBarcode})`;
  const fullName = brand && !normalizeTR(rawName).includes(normalizeTR(brand))
    ? `${brand} ${rawName}`
    : rawName;

  const foodItem = {
    id: `barcode-${cleanBarcode}`,
    barcode: cleanBarcode,
    name: fullName.trim(),
    category: 'Paketli Ürün (Barkod)',
    kcal: round1(kcal),
    protein: round1(nutriments.proteins_100g),
    carbs: round1(nutriments.carbohydrates_100g),
    fat: round1(nutriments.fat_100g),
    fiber: round1(nutriments.fiber_100g),
    sugar: round1(nutriments.sugars_100g),
    saturatedFat: round1(nutriments['saturated-fat_100g']),
    defaultPortionGram: Number(p.serving_quantity) > 0 ? Math.round(Number(p.serving_quantity)) : 100,
    portionName: p.serving_size ? String(p.serving_size) : '100 gram',
    source: 'Open Food Facts',
    sourceUrl: `https://world.openfoodfacts.org/product/${cleanBarcode}`,
  };

  saveFoodToCache(cleanBarcode, foodItem);
  return { ...foodItem, fromCache: false };
}

/**
 * Seçilen besini verilen gramaja göre ölçekleyerek günlük kayıt formatına dönüştürür.
 */
export function createFoodEntryFromItem(item, grams) {
  const g = Math.max(1, Number(grams) || item.defaultPortionGram || 100);
  const ratio = g / 100;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: item.name,
    amount: `${g} gram`,
    preparation: item.category || '',
    calories: Math.round((Number(item.kcal) || 0) * ratio),
    protein: round1((Number(item.protein) || 0) * ratio),
    carbs: round1((Number(item.carbs) || 0) * ratio),
    fat: round1((Number(item.fat) || 0) * ratio),
    fiber: round1((Number(item.fiber) || 0) * ratio),
    sugar: round1((Number(item.sugar) || 0) * ratio),
    saturatedFat: round1((Number(item.saturatedFat) || 0) * ratio),
    vitamins: [],
    minerals: [],
    otherComponents: '',
    source: item.source || 'Yerel TR Besin Veri Tabanı (Offline)',
    sourceUrl: item.sourceUrl || '',
    isEstimated: false,
    notes: item.barcode ? `Barkod: ${item.barcode}` : '',
    addedAt: new Date().toISOString(),
  };
}
