import React, { useState } from 'react';
import { Check, Copy, Flame, Sparkles } from 'lucide-react';
import { formatDateTR } from '../utils/dateUtils';
import { formatMicroList } from '../utils/nutritionUtils';

function ProgressBar({ label, value, goal, unit, colorClass }) {
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-semibold text-slate-900 dark:text-white">
          {value} {unit}{' '}
          <span className="font-normal text-slate-400 dark:text-slate-500">
            / {goal} {unit}
          </span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function DailySummary({ dateKey, totals, goals, foodCount }) {
  const [copied, setCopied] = useState(false);

  const handleCopyReport = () => {
    const text = [
      `Günlük toplam tüketim (${formatDateTR(dateKey)})`,
      `- Toplam kalori: ${totals.calories} kcal (Hedef: ${goals.calories} kcal)`,
      `- Toplam protein: ${totals.protein} g (Hedef: ${goals.protein} g)`,
      `- Toplam karbonhidrat: ${totals.carbs} g (Hedef: ${goals.carbs} g)`,
      `- Toplam yağ: ${totals.fat} g (Hedef: ${goals.fat} g)`,
      `- Toplam lif: ${totals.fiber} g (Hedef: ${goals.fiber} g)`,
      `- Toplam şeker: ${totals.sugar} g | Doymuş yağ: ${totals.saturatedFat} g`,
      `- Alınan vitaminler: ${formatMicroList(totals.vitamins)}`,
      `- Alınan mineraller: ${formatMicroList(totals.minerals)}`,
    ].join('\n');

    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Günlük toplam tüketim
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {foodCount} kayıt
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyReport}
          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Günlük özeti metin olarak kopyala"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>Kopyalandı</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Kopyala</span>
            </>
          )}
        </button>
      </div>

      {/* Ana makro çubukları */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <ProgressBar
            label="Toplam kalori"
            value={totals.calories}
            goal={goals.calories}
            unit="kcal"
            colorClass="bg-emerald-500"
          />
        </div>
        <ProgressBar
          label="Toplam protein"
          value={totals.protein}
          goal={goals.protein}
          unit="g"
          colorClass="bg-blue-500"
        />
        <ProgressBar
          label="Toplam karbonhidrat"
          value={totals.carbs}
          goal={goals.carbs}
          unit="g"
          colorClass="bg-amber-500"
        />
        <ProgressBar
          label="Toplam yağ"
          value={totals.fat}
          goal={goals.fat}
          unit="g"
          colorClass="bg-rose-500"
        />
        <ProgressBar
          label="Toplam lif"
          value={totals.fiber}
          goal={goals.fiber}
          unit="g"
          colorClass="bg-teal-500"
        />
      </div>

      {/* Düzenli metin özeti: Şeker, Doymuş yağ, Vitamin ve Mineraller */}
      <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <p>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Şeker / Doymuş yağ:
          </span>{' '}
          {totals.sugar} g şeker • {totals.saturatedFat} g doymuş yağ
        </p>
        <p className="flex items-start gap-1.5">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Alınan vitaminler:
            </span>{' '}
            {formatMicroList(totals.vitamins)}
          </span>
        </p>
        <p className="flex items-start gap-1.5">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
          <span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Alınan mineraller:
            </span>{' '}
            {formatMicroList(totals.minerals)}
          </span>
        </p>
      </div>
    </section>
  );
}
