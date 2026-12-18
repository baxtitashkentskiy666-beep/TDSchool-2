import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';
import { Footer } from './components/Footer';
import { Header, type NavSection } from './components/Header';
import { HomeView } from './components/HomeView';
import { MealsView } from './components/MealsView';
import { NewsModal } from './components/NewsModal';
import { NewsView } from './components/NewsView';
import { ScheduleView } from './components/ScheduleView';
import { fetchSchoolData } from './lib/api';
import type { NewsArticle, SchoolDatabase } from './types/school';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [schoolData, setSchoolData] = useState<SchoolDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsArticle | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchSchoolData();
      setSchoolData(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить данные школьного портала.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B1E3D]">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        isAdminAuthenticated={Boolean(adminToken)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="space-y-6 animate-pulse">
              <div className="h-10 w-72 bg-slate-200 rounded-lg" />
              <div className="h-64 w-full bg-slate-100 rounded-2xl" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="h-40 bg-slate-100 rounded-xl" />
                <div className="h-40 bg-slate-100 rounded-xl" />
                <div className="h-40 bg-slate-100 rounded-xl" />
              </div>
            </div>
          </div>
        ) : error || !schoolData ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#0B1E3D]">
              Временная ошибка загрузки
            </h1>
            <p className="text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] cursor-pointer"
            >
              Повторить попытку
            </button>
          </div>
        ) : (
          <>
            {activeSection === 'home' && (
              <HomeView
                data={schoolData}
                onNavigate={handleNavigate}
                onSelectNews={setSelectedNews}
              />
            )}
            {activeSection === 'schedule' && <ScheduleView data={schoolData} />}
            {activeSection === 'meals' && <MealsView data={schoolData} />}
            {activeSection === 'news' && (
              <NewsView data={schoolData} onSelectNews={setSelectedNews} />
            )}
            {activeSection === 'about' && <AboutView data={schoolData} />}
            {activeSection === 'admin' && (
              <AdminView
                data={schoolData}
                token={adminToken}
                onTokenChange={setAdminToken}
                onDataRefresh={loadData}
              />
            )}
          </>
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <NewsModal article={selectedNews} onClose={() => setSelectedNews(null)} />
    </div>
  );
}
