import React, { useMemo, useState } from 'react';
import { Barcode, Check, Loader2, Plus, Search, WifiOff, X } from 'lucide-react';
import {
  createFoodEntryFromItem,
  getFoodByBarcode,
  searchFoods,
} from '../services/foodService';

export default function QuickFoodSearch({ onAddFood }) {
  const [mode, setMode] = useState('search'); // 'search' | 'barcode'
  const [query, setQuery] = useState('');
  const [barcode, setBarcode] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [grams, setGrams] = useState('100');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeError, setBarcodeError] = useState('');
  const [addedFeedback, setAddedFeedback] = useState('');

  const results = useMemo(() => searchFoods(query), [query]);

  const handleSelectFood = (item) => {
    setSelectedItem(item);
    setGrams(String(item.defaultPortionGram || 100));
    setBarcodeError('');
  };

  const handleBarcodeLookup = async (e) => {
    e.preventDefault();
    if (!barcode.trim()) return;
    setBarcodeError('');
    setBarcodeLoading(true);
    try {
      const item = await getFoodByBarcode(barcode);
      setSelectedItem(item);
      setGrams(String(item.defaultPortionGram || 100));
    } catch (err) {
      setBarcodeError(err.message || 'Barkod sorgulanamadı.');
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleConfirmAdd = () => {
    if (!selectedItem) return;
    const entry = createFoodEntryFromItem(selectedItem, Number(grams));
    onAddFood(entry);
    setAddedFeedback(`${entry.name} (${entry.amount}) eklendi!`);
    setSelectedItem(null);
    setQuery('');
    setBarcode('');
    setTimeout(() => setAddedFeedback(''), 2200);
  };

  const previewRatio = (Math.max(1, Number(grams) || 0)) / 100;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Üst Başlık ve Sekmeler */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Hızlı Besin Ekle
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <WifiOff className="h-2.5 w-2.5" />
            0ms Çevrimdışı
          </span>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('search');
              setBarcodeError('');
            }}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              mode === 'search'
                ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-700 dark:text-emerald-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Search className="h-3 w-3" />
            Ara
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('barcode');
              setBarcodeError('');
            }}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              mode === 'barcode'
                ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-700 dark:text-emerald-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Barcode className="h-3 w-3" />
            Barkod
          </button>
        </div>
      </div>

      {/* Eklendi bildirimi */}
      {addedFeedback && (
        <div className="mb-2.5 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{addedFeedback}</span>
        </div>
      )}

      {/* Seçili Besin Gramaj Onay Kartı */}
      {selectedItem ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/20">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {selectedItem.name}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedItem.category}
                {selectedItem.fromCache ? ' • Önbellekten (0ms)' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label="İptal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Gramaj Girişi */}
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            <input
              type="number"
              min="1"
              step="1"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">gram</span>

            {selectedItem.defaultPortionGram && (
              <button
                type="button"
                onClick={() => setGrams(String(selectedItem.defaultPortionGram))}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
              >
                {selectedItem.portionName || `${selectedItem.defaultPortionGram}g`} ({selectedItem.defaultPortionGram}g)
              </button>
            )}
            <button
              type="button"
              onClick={() => setGrams('100')}
              className="rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
            >
              100g
            </button>
          </div>

          {/* Anlık Hesaplanan Makrolar */}
          <div className="mb-3 grid grid-cols-4 gap-1.5 rounded-lg bg-white/80 p-2 text-center dark:bg-slate-900/70">
            <div>
              <div className="text-[10px] text-slate-500">Kalori</div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {Math.round((selectedItem.kcal || 0) * previewRatio)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Protein</div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {Math.round((selectedItem.protein || 0) * previewRatio * 10) / 10}g
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Karb</div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {Math.round((selectedItem.carbs || 0) * previewRatio * 10) / 10}g
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Yağ</div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {Math.round((selectedItem.fat || 0) * previewRatio * 10) / 10}g
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirmAdd}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Güne Ekle
          </button>
        </div>
      ) : mode === 'search' ? (
        /* ANINDA YEREL ARAMA */
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Besin ara (ör. tavuk, menemen, yulaf, pilav)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-0.5">
            {results.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500 dark:text-slate-400">
                Yerel listede bulunamadı. Barkod sekmesini veya sohbeti kullanabilirsiniz.
              </p>
            ) : (
              results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectFood(item)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      100g: {item.kcal} kcal • P:{item.protein}g • K:{item.carbs}g • Y:{item.fat}g
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-50 p-1 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        /* BARKOD SORGULAMA (Open Food Facts + LocalStorage Cache) */
        <form onSubmit={handleBarcodeLookup} className="space-y-2">
          <div className="flex gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Barkod girin (ör. 8690504016106)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={barcodeLoading || !barcode.trim()}
              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {barcodeLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              Bul
            </button>
          </div>
          {barcodeError && (
            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {barcodeError}
            </p>
          )}
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Ücretsiz Open Food Facts veritabanından çekilir ve bir sonraki aramada internetsiz çalışması için önbelleğe kaydedilir.
          </p>
        </form>
      )}
    </section>
  );
}
