import React from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Moon,
  Settings,
  Sun,
  Utensils,
} from 'lucide-react';
import { formatDateTR, getTodayKey, getTurkishDayName, isToday, shiftDateKey } from '../utils/dateUtils';

export default function Header({
  dateKey,
  onChangeDate,
  theme,
  onToggleTheme,
  onOpenSettings,
  canInstallPWA,
  onInstallPWA,
}) {
  const today = isToday(dateKey);

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-4xl flex-col gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Üst satır: Logo + Aksiyonlar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/30">
              <Utensils className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
                BesinTakip
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                TürKomp &amp; BLS 4.0 • Çevrimdışı Besin Takibi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canInstallPWA && (
              <button
                type="button"
                onClick={onInstallPWA}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
                title="Uygulamayı cihaza kur"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Kur</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Tema değiştir"
              title={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Ayarlar"
              title="Ayarlar, API Anahtarı ve Yedekleme"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Alt satır: Gün bazlı izole tarih seçici (gg.aa.yyyy) */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => onChangeDate(shiftDateKey(dateKey, -1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Önceki gün"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <label className="relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 py-1 transition hover:bg-white/70 dark:hover:bg-slate-800/70">
            <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <div className="text-center">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {formatDateTR(dateKey)}
              </div>
              <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                {getTurkishDayName(dateKey)} {today ? '• Bugün' : ''}
              </div>
            </div>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => e.target.value && onChangeDate(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Tarih seç"
            />
          </label>

          <div className="flex items-center gap-1">
            {!today && (
              <button
                type="button"
                onClick={() => onChangeDate(getTodayKey())}
                className="rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
              >
                Bugün
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(dateKey, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Sonraki gün"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
