import React, { useEffect, useMemo, useState } from 'react';
import { Flame, ListChecks, MessageSquareText } from 'lucide-react';
import Header from './components/Header';
import DailySummary from './components/DailySummary';
import FoodList from './components/FoodList';
import QuickFoodSearch from './components/QuickFoodSearch';
import ChatPanel from './components/ChatPanel';
import SettingsModal from './components/SettingsModal';
import { getTodayKey } from './utils/dateUtils';
import { calculateDailyTotals } from './utils/nutritionUtils';
import { loadDay, loadSettings, saveDay, saveSettings } from './utils/storage';
import { sendNutritionMessage } from './services/geminiService';

export default function App() {
  const [dateKey, setDateKey] = useState(getTodayKey);
  const [dayData, setDayData] = useState(() => loadDay(getTodayKey()));
  const [settings, setSettings] = useState(() => loadSettings());
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'summary' | 'foods' (mobil uygulama sekmeleri)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  // Tema sınıfını <html> elementine uygula
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // PWA kurulum istemini yakala
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Tarih değiştiğinde yalnızca o günün izole verisini yükle
  const handleChangeDate = (newDateKey) => {
    setDateKey(newDateKey);
    setDayData(loadDay(newDateKey));
    setChatError('');
  };

  const totals = useMemo(() => calculateDailyTotals(dayData.foods), [dayData.foods]);

  const handleToggleTheme = () => {
    const next = { ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' };
    setSettings(next);
    saveSettings(next);
  };

  const handleSaveSettings = (nextSettings) => {
    setSettings(nextSettings);
    saveSettings(nextSettings);
  };

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleAddFood = (foodEntry) => {
    const updated = {
      ...dayData,
      foods: [...dayData.foods, foodEntry],
    };
    setDayData(saveDay(dateKey, updated));
  };

  const handleDeleteFood = (foodId) => {
    const updated = {
      ...dayData,
      foods: dayData.foods.filter((f) => f.id !== foodId),
    };
    setDayData(saveDay(dateKey, updated));
  };

  const handleClearChat = () => {
    const updated = {
      ...dayData,
      messages: [],
    };
    setDayData(saveDay(dateKey, updated));
    setChatError('');
  };

  const handleSendMessage = async ({ text, imageBase64, imageMimeType, imagePreview }) => {
    setChatError('');

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || 'Yemek fotoğrafı yüklendi.',
      imagePreview: imagePreview || null,
      createdAt: new Date().toISOString(),
    };

    const withUserMsg = saveDay(dateKey, {
      ...dayData,
      messages: [...dayData.messages, userMsg],
    });
    setDayData(withUserMsg);
    setIsLoading(true);

    try {
      const result = await sendNutritionMessage({
        provider: settings.provider || 'groq',
        apiKey: settings.apiKey,
        model: settings.model,
        dateKey,
        existingFoods: withUserMsg.foods,
        chatHistory: dayData.messages,
        userText: text,
        imageBase64,
        imageMimeType,
      });

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: result.replyText,
        createdAt: new Date().toISOString(),
      };

      const nextFoods =
        result.foodsToAdd.length > 0
          ? [...withUserMsg.foods, ...result.foodsToAdd]
          : withUserMsg.foods;

      const updatedDay = saveDay(dateKey, {
        ...withUserMsg,
        foods: nextFoods,
        messages: [...withUserMsg.messages, assistantMsg],
      });

      setDayData(updatedDay);
    } catch (err) {
      setChatError(err.message || 'Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackupRestored = () => {
    setSettings(loadSettings());
    setDayData(loadDay(dateKey));
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:block md:h-auto md:min-h-screen md:overflow-visible md:pb-10">
      <Header
        dateKey={dateKey}
        onChangeDate={handleChangeDate}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        canInstallPWA={Boolean(deferredPrompt)}
        onInstallPWA={handleInstallPWA}
      />

      {/* MOBİL UYGULAMA GÖRÜNÜMÜ (Tam ekran native uygulama düzeni) */}
      <main className="flex min-h-0 flex-1 flex-col md:hidden">
        {activeTab === 'chat' && (
          <div className="min-h-0 flex-1">
            <ChatPanel
              dateKey={dateKey}
              messages={dayData.messages}
              isLoading={isLoading}
              error={chatError}
              hasApiKey={Boolean(settings.apiKey?.trim())}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <DailySummary
              dateKey={dateKey}
              totals={totals}
              goals={settings.goals}
              foodCount={dayData.foods.length}
            />
          </div>
        )}

        {activeTab === 'foods' && (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            <QuickFoodSearch onAddFood={handleAddFood} />
            <FoodList foods={dayData.foods} onDeleteFood={handleDeleteFood} />
          </div>
        )}
      </main>

      {/* MOBİL SABİT ALT MENÜ BARI */}
      <nav className="safe-bottom grid shrink-0 grid-cols-3 border-t border-slate-200 bg-white/95 pt-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'chat'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <MessageSquareText className="h-5 w-5" />
          <span>Sohbet</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('summary')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'summary'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Flame className="h-5 w-5" />
          <span>Özet ({totals.calories})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('foods')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition ${
            activeTab === 'foods'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <ListChecks className="h-5 w-5" />
          <span>Besinler ({dayData.foods.length})</span>
        </button>
      </nav>

      {/* MASAÜSTÜ GÖRÜNÜMÜ (Aynen korunur) */}
      <main className="mx-auto hidden max-w-4xl space-y-4 px-5 pt-4 md:block">
        <DailySummary
          dateKey={dateKey}
          totals={totals}
          goals={settings.goals}
          foodCount={dayData.foods.length}
        />

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-7">
            <ChatPanel
              dateKey={dateKey}
              messages={dayData.messages}
              isLoading={isLoading}
              error={chatError}
              hasApiKey={Boolean(settings.apiKey?.trim())}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          </div>

          <div className="col-span-5 space-y-3">
            <QuickFoodSearch onAddFood={handleAddFood} />
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Günün Besin Kayıtları ({dayData.foods.length})
              </h2>
            </div>
            <FoodList foods={dayData.foods} onDeleteFood={handleDeleteFood} />
          </div>
        </div>
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onSelectDate={handleChangeDate}
        onBackupRestored={handleBackupRestored}
      />
    </div>
  );
}
