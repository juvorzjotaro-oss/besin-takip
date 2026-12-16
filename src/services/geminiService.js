/**
 * Çoklu AI Sağlayıcı Entegrasyonu (Groq, OpenRouter, Google Gemini)
 * Sadece seçili güne ait bağlamı gönderir (günlük izolasyon).
 */

import { formatDateTR } from '../utils/dateUtils';
import { calculateDailyTotals, formatMicroList } from '../utils/nutritionUtils';

export async function fetchAvailableModels(provider, apiKey) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Önce API anahtarınızı girin.');
  }

  if (provider === 'groq') {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Groq model listesi alınamadı (HTTP ${res.status})`);
    }
    const list = (data.data || [])
      .filter((m) => m.id && !/whisper|tts|guard|playai/i.test(m.id))
      .map((m) => ({ id: m.id, label: m.id }))
      .sort((a, b) => a.id.localeCompare(b.id));
    if (list.length === 0) {
      throw new Error('Bu Groq anahtarında aktif sohbet modeli bulunamadı.');
    }
    return list;
  }

  if (provider === 'openrouter') {
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `OpenRouter model listesi alınamadı (HTTP ${res.status})`);
    }
    const list = (data.data || [])
      .filter((m) => m.id && m.id.endsWith(':free'))
      .map((m) => ({ id: m.id, label: `${m.name || m.id} (Ücretsiz)` }))
      .slice(0, 40);
    return list.length > 0 ? list : PROVIDER_MODELS.openrouter;
  }

  if (provider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey.trim()
      )}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini model listesi alınamadı (HTTP ${res.status})`);
    }
    const list = (data.models || [])
      .filter(
        (m) =>
          m.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          /gemini/i.test(m.name)
      )
      .map((m) => {
        const id = m.name.replace(/^models\//, '');
        return { id, label: `${m.displayName || id} (${id})` };
      });
    return list.length > 0 ? list : PROVIDER_MODELS.gemini;
  }

  return PROVIDER_MODELS.gemini;
}

export const PROVIDER_MODELS = {
  groq: [
    {
      id: 'meta-llama/llama-4-scout-17b-16e-instruct',
      label: 'Llama 4 Scout (Fotoğraf + Metin • Önerilen)',
    },
    {
      id: 'llama-3.3-70b-versatile',
      label: 'Llama 3.3 70B (Yalnızca Metin • Çok Güçlü)',
    },
  ],
  openrouter: [
    {
      id: 'qwen/qwen2.5-vl-72b-instruct:free',
      label: 'Qwen 2.5 VL 72B (Fotoğraf + Metin • Ücretsiz)',
    },
    {
      id: 'meta-llama/llama-3.3-70b-instruct:free',
      label: 'Llama 3.3 70B (Metin • Ücretsiz)',
    },
  ],
  gemini: [
    {
      id: 'gemini-2.5-flash',
      label: 'Gemini 2.5 Flash (Fotoğraf + Metin)',
    },
    {
      id: 'gemini-2.5-pro',
      label: 'Gemini 2.5 Pro (Derin Analiz)',
    },
  ],
};

const SYSTEM_INSTRUCTION = `Sen kullanıcının günlük besin ve kalori takip asistanısın. Tüm yanıtların Türkçe, anlaşılır, kapsamlı ve düzenli olmalıdır.

TEMEL KURALLAR:
1. GÜNLÜK İZOLASYON:
   - Yalnızca sana verilen seçili tarihteki besin kayıtlarını ve o günün sohbet geçmişini kullan.
   - Başka günlere ait veri varsayma veya karıştırma.

2. KAYNAK GÜVENİLİRLİĞİ:
   - Besin değerlerini öncelikle Almanya'nın resmi besin veri tabanı BLS 4.0 (Max Rubner-Institut, https://blsdb.de/), ardından USDA FoodData Central (https://fdc.nal.usda.gov/) verilerine dayandır.
   - Rastgele bloglar, kullanıcıların oluşturduğu veri tabanları veya kaynağı belirsiz sitelerden değer alma.
   - Özellikle protein miktarlarında güvenilir kaynak kullan ve kaynak adını/bağlantısını belirt.
   - Çiğ ve pişmiş ürünleri kesinlikle birbirinden ayır; pişirme yönteminin (haşlama, ızgara, kızartma, fırın vb.) su kaybı ve besin değerlerine etkisini hesaba kat.
   - Paketli ürünlerde genel veri tabanı yerine öncelikle ürünün kendi besin etiketini kullan.
   - Kesin veri bulunmuyorsa tahmini değer olduğunu açıkça belirt; hiçbir değeri uydurma.

3. MİKTAR BELİRSİZLİĞİ VE ÇİFT KAYIT ÖNLEME:
   - Kullanıcı miktar, pişirme durumu (çiğ/pişmiş) veya paketli ürün markası konusunda belirsiz bir ifade kullandıysa tahmin yürütme; önce netleştirici soru sor ve "foodsToAdd" dizisini boş [] bırak.
   - ANCAK kullanıcı özellikle "kesin gramaj bilmiyorum", "temel/ortalama hesap yap", "standart porsiyon say" gibi bir ifade kullandıysa bunu açıkça belirterek ev yemeği/standart porsiyon ölçeğinde tahmini değer sun (isEstimated: true).
   - O günün mevcut besin listesinde zaten ekli olan bir besini kullanıcı açıkça "bir porsiyon daha yedim" demedikçe ikinci kez ekleme.

4. SUNUM BİÇİMİ (replyText):
   - Klasik Markdown tablosu KULLANMA.
   - Her yeni eklenen besin için şu düzenli metin formatını kullan:
     [Besin Adı (çiğ/pişmiş/marka)] – [Miktar]
     - Kalori: XX kcal
     - Protein: XX g
     - Karbonhidrat: XX g
     - Yağ: XX g
     - Lif: XX g
     - Şeker: XX g | Doymuş yağ: XX g
     - Vitamin ve mineraller: Mevcut değerler
     - Diğer önemli besin bileşenleri: Mevcut değerler
     - Kaynak: BLS 4.0 / USDA FoodData Central / Ürün Etiketi (varsa bağlantı)
   - Eksik bilgileri belirt, gereksiz kesinlik iddiasında bulunma.
   - Fotoğraf yüklendiyse fotoğraftaki yiyecekleri ve porsiyonları analiz et; gramaj belirsizse önce sor veya kullanıcının notuna göre tahmini hesapla.

5. ÇIKTI FORMATI:
   SADECE geçerli bir JSON nesnesi döndür, başka hiçbir açıklama veya markdown ekleme. Şema:
   {
     "replyText": "Kullanıcıya gösterilecek düzenli, okunabilir Türkçe metin yanıtı",
     "needsClarification": false,
     "foodsToAdd": [
       {
         "name": "Tavuk göğsü (ızgara, pişmiş)",
         "amount": "100 gram",
         "preparation": "Pişmiş (ızgara)",
         "calories": 165,
         "protein": 31,
         "carbs": 0,
         "fat": 3.6,
         "fiber": 0,
         "sugar": 0,
         "saturatedFat": 1.0,
         "vitamins": [
           { "name": "B3 Vitamini (Niasin)", "amount": 13.7, "unit": "mg" },
           { "name": "B6 Vitamini", "amount": 0.6, "unit": "mg" }
         ],
         "minerals": [
           { "name": "Fosfor", "amount": 228, "unit": "mg" },
           { "name": "Potasyum", "amount": 256, "unit": "mg" },
           { "name": "Sodyum", "amount": 74, "unit": "mg" }
         ],
         "otherComponents": "Kolesterol: 85 mg, Su: ~65 g",
         "source": "USDA FoodData Central / BLS 4.0",
         "sourceUrl": "https://fdc.nal.usda.gov/",
         "isEstimated": false,
         "notes": "Pişmiş (su kaybı dahil) değerdir."
       }
     ]
   }
   Eğer sadece soru soruyorsan veya sohbet ediyorsan "foodsToAdd" mutlaka [] olmalıdır.`;

function parseAiResponse(rawText) {
  let parsed;
  try {
    const cleaned = String(rawText || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      replyText: String(rawText || 'İşlem tamamlandı.'),
      needsClarification: false,
      foodsToAdd: [],
    };
  }

  const foodsToAdd = Array.isArray(parsed.foodsToAdd)
    ? parsed.foodsToAdd.map((f) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: String(f.name || 'İsimsiz besin').trim(),
        amount: String(f.amount || 'Belirtilmedi').trim(),
        preparation: f.preparation ? String(f.preparation).trim() : '',
        calories: Number(f.calories) || 0,
        protein: Number(f.protein) || 0,
        carbs: Number(f.carbs) || 0,
        fat: Number(f.fat) || 0,
        fiber: Number(f.fiber) || 0,
        sugar: Number(f.sugar) || 0,
        saturatedFat: Number(f.saturatedFat) || 0,
        vitamins: Array.isArray(f.vitamins) ? f.vitamins : [],
        minerals: Array.isArray(f.minerals) ? f.minerals : [],
        otherComponents: f.otherComponents ? String(f.otherComponents).trim() : '',
        source: f.source ? String(f.source).trim() : 'BLS 4.0 / USDA FoodData Central',
        sourceUrl: f.sourceUrl ? String(f.sourceUrl).trim() : '',
        isEstimated: Boolean(f.isEstimated),
        notes: f.notes ? String(f.notes).trim() : '',
        addedAt: new Date().toISOString(),
      }))
    : [];

  return {
    replyText: String(parsed.replyText || 'İşlem tamamlandı.'),
    needsClarification: Boolean(parsed.needsClarification),
    foodsToAdd,
  };
}

/**
 * Seçili sağlayıcıya (Groq / OpenRouter / Gemini) o günün izole bağlamıyla istek gönderir.
 */
export async function sendNutritionMessage({
  provider = 'groq',
  apiKey,
  model = 'meta-llama/llama-4-scout-17b-16e-instruct',
  dateKey,
  existingFoods = [],
  chatHistory = [],
  userText,
  imageBase64 = null,
  imageMimeType = null,
}) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Lütfen Ayarlar ekranından API anahtarınızı girin (Groq önerilir).');
  }

  const totals = calculateDailyTotals(existingFoods);
  const dateTR = formatDateTR(dateKey);

  const dayContext = [
    `SEÇİLİ TARİH: ${dateTR} (Bu sohbet yalnızca bu güne aittir.)`,
    `BUGÜN KAYITLI BESİNLER (${existingFoods.length} adet):`,
    existingFoods.length === 0
      ? '- Henüz kayıt yok.'
      : existingFoods
          .map(
            (f, idx) =>
              `${idx + 1}. ${f.name} – ${f.amount} (${f.calories} kcal, P: ${f.protein}g, K: ${f.carbs}g, Y: ${f.fat}g, Lif: ${f.fiber}g)`
          )
          .join('\n'),
    `MEVCUT GÜNLÜK TOPLAM: ${totals.calories} kcal | Protein: ${totals.protein} g | Karbonhidrat: ${totals.carbs} g | Yağ: ${totals.fat} g | Lif: ${totals.fiber} g`,
    `MEVCUT VİTAMİNLER: ${formatMicroList(totals.vitamins)}`,
    `MEVCUT MİNERALLER: ${formatMicroList(totals.minerals)}`,
  ].join('\n');

  const promptText = userText?.trim()
    ? `${dayContext}\n\nKULLANICI MESAJI:\n${userText.trim()}`
    : `${dayContext}\n\nKULLANICI MESAJI:\nBu yemek fotoğrafını analiz et ve kurallara göre değerlendir.`;

  // 1. Groq veya OpenRouter (OpenAI uyumlu uç nokta)
  if (provider === 'groq' || provider === 'openrouter') {
    const endpoint =
      provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://openrouter.ai/api/v1/chat/completions';

    const recentHistory = chatHistory.slice(-12).map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.text,
    }));

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    };

    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'BesinTakip';
    }

    const sendOpenAiCompatible = async (withImage) => {
      const userContent =
        withImage && imageBase64 && imageMimeType
          ? [
              { type: 'text', text: promptText },
              {
                type: 'image_url',
                image_url: { url: `data:${imageMimeType};base64,${imageBase64}` },
              },
            ]
          : promptText;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION },
            ...recentHistory,
            { role: 'user', content: userContent },
          ],
        }),
      });
      const json = await res.json().catch(() => ({}));
      return { res, json };
    };

    let { res: response, json: data } = await sendOpenAiCompatible(true);
    let fellBackToText = false;

    // Seçili model fotoğraf desteklemiyorsa ("content must be a string" vb.) otomatik metinle devam et
    if (
      !response.ok &&
      imageBase64 &&
      /content must be a string|image|vision|multimodal/i.test(data?.error?.message || '')
    ) {
      if (!userText?.trim()) {
        throw new Error(
          'Seçili model fotoğraf desteklemiyor. Lütfen yemeği yazarak gönderin veya OpenRouter üzerinden görsel destekli bir model seçin.'
        );
      }
      ({ res: response, json: data } = await sendOpenAiCompatible(false));
      fellBackToText = true;
    }

    if (!response.ok) {
      const errMsg = data?.error?.message || `API hatası (HTTP ${response.status})`;
      throw new Error(errMsg);
    }

    const rawText = data?.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('API boş yanıt döndürdü. Lütfen tekrar deneyin.');
    }

    const parsed = parseAiResponse(rawText);
    if (fellBackToText) {
      parsed.replyText = `${parsed.replyText}\n\n(Not: Seçili model fotoğraf desteklemediği için yazdığınız metin üzerinden hesaplandı.)`;
    }
    return parsed;
  }

  // 2. Google Gemini API
  const recentHistory = chatHistory.slice(-12).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.text }],
  }));

  const currentParts = [];
  if (imageBase64 && imageMimeType) {
    currentParts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  }
  currentParts.push({ text: promptText });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        ...recentHistory,
        {
          role: 'user',
          parts: currentParts,
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `API hatası (HTTP ${response.status})`;
    throw new Error(errMsg);
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API boş yanıt döndürdü. Lütfen tekrar deneyin.');
  }

  return parseAiResponse(rawText);
}
