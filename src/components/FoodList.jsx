import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Info, Trash2, UtensilsCrossed } from 'lucide-react';
import { formatFoodMicros } from '../utils/nutritionUtils';

export default function FoodList({ foods, onDeleteFood }) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyItem = (item) => {
    const lines = [
      `${item.name} – ${item.amount}`,
      `- Kalori: ${item.calories} kcal`,
      `- Protein: ${item.protein} g`,
      `- Karbonhidrat: ${item.carbs} g`,
      `- Yağ: ${item.fat} g`,
      `- Lif: ${item.fiber} g`,
      `- Şeker / Doymuş yağ: ${item.sugar} g / ${item.saturatedFat} g`,
      `- Vitaminler: ${formatFoodMicros(item.vitamins)}`,
      `- Mineraller: ${formatFoodMicros(item.minerals)}`,
      item.otherComponents ? `- Diğer önemli besin bileşenleri: ${item.otherComponents}` : null,
      `- Kaynak: ${item.source}${item.sourceUrl ? ` (${item.sourceUrl})` : ''}`,
    ].filter(Boolean);

    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };
  if (!foods || foods.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
        <UtensilsCrossed className="mx-auto mb-2 h-8 w-8 text-slate-400" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Bu gün için henüz besin kaydı yok
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Sohbet bölümünden yediğiniz yiyecekleri yazın veya yemek fotoğrafı yükleyin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {foods.map((item) => (
        <article
          key={item.id}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Başlık: Tavuk göğsü – 100 gram */}
          <div className="mb-2.5 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {item.name} – <span className="text-emerald-600 dark:text-emerald-400">{item.amount}</span>
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {item.preparation && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {item.preparation}
                  </span>
                )}
                {item.isEstimated && (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    Tahmini değer
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleCopyItem(item)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                aria-label={`${item.name} kaydını kopyala`}
                title="Metin olarak kopyala"
              >
                {copiedId === item.id ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onDeleteFood(item.id)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                aria-label={`${item.name} kaydını sil`}
                title="Kaydı sil"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Düzenli metin listesi (klasik tablo yerine) */}
          <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">- Kalori:</span>{' '}
              {item.calories} kcal
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">- Protein:</span>{' '}
              {item.protein} g
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">- Karbonhidrat:</span>{' '}
              {item.carbs} g
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">- Yağ:</span>{' '}
              {item.fat} g
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">- Lif:</span>{' '}
              {item.fiber} g
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                - Şeker / Doymuş yağ:
              </span>{' '}
              {item.sugar} g / {item.saturatedFat} g
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                - Vitaminler:
              </span>{' '}
              {formatFoodMicros(item.vitamins)}
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                - Mineraller:
              </span>{' '}
              {formatFoodMicros(item.minerals)}
            </li>
            {item.otherComponents && (
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  - Diğer önemli besin bileşenleri:
                </span>{' '}
                {item.otherComponents}
              </li>
            )}
          </ul>

          {/* Kaynak ve Notlar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-1">
              <span>Kaynak:</span>
              {item.sourceUrl ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {item.source}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="font-medium text-slate-700 dark:text-slate-300">{item.source}</span>
              )}
            </div>

            {item.notes && (
              <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Info className="h-3 w-3 shrink-0" />
                <span>{item.notes}</span>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
