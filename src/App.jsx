import React, { useEffect, useMemo, useState } from 'react';
import { ListChecks, MessageSquareText } from 'lucide-react';
import Header from './components/Header';
import DailySummary from './components/DailySummary';
import FoodList from './components/FoodList';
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
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'foods' (mobil görünüm için)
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
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        dateKey={dateKey}
        onChangeDate={handleChangeDate}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        canInstallPWA={Boolean(deferredPrompt)}
        onInstallPWA={handleInstallPWA}
      />

      <main className="mx-auto max-w-4xl space-y-4 px-3 pt-4 sm:px-5">
        {/* Günlük Toplam Özeti */}
        <DailySummary
          dateKey={dateKey}
          totals={totals}
          goals={settings.goals}
          foodCount={dayData.foods.length}
        />

        {/* Mobil Sekme Değiştirici */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 md:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === 'chat'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
            <span>Asistan &amp; Ekle</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('foods')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === 'foods'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>Besin Listesi ({dayData.foods.length})</span>
          </button>
        </div>

        {/* Ana İçerik: Mobilde sekme bazlı, masaüstünde 2 sütun */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className={`${activeTab === 'chat' ? 'block' : 'hidden'} md:col-span-7 md:block`}>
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

          <div className={`${activeTab === 'foods' ? 'block' : 'hidden'} md:col-span-5 md:block`}>
            <div className="mb-2 hidden items-center justify-between md:flex">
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
