import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ImagePlus,
  Layers,
  Lock,
  LogOut,
  Newspaper,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  Utensils,
} from 'lucide-react';
import {
  addGalleryPhoto,
  createNewsArticle,
  createSchoolClass,
  deleteGalleryPhoto,
  deleteNewsArticle,
  deleteSchoolClass,
  fetchAuthStatus,
  loginWithPasscode,
  saveDaySchedule,
  setupAdminPasscode,
  updateMealItem,
  updateNewsArticle,
  updateSchoolClass,
  uploadImageFile,
} from '../lib/api';
import type {
  AuthStatusResponse,
  LessonItem,
  MealItem,
  NewsArticle,
  NewsCategory,
  SchoolClass,
  SchoolDatabase,
  WeekdayKey,
} from '../types/school';
import { SafeImage } from './SafeImage';

interface AdminViewProps {
  data: SchoolDatabase;
  token: string | null;
  onTokenChange: (token: string | null) => void;
  onDataRefresh: () => Promise<void>;
}

type AdminTab = 'news' | 'schedule' | 'meals' | 'gallery' | 'classes';

const NEWS_CATEGORIES: NewsCategory[] = [
  'События',
  'Праздники',
  'Олимпиады',
  'Спорт',
  'Экскурсии',
  'Объявления',
];

const WEEKDAYS: Array<{ key: WeekdayKey; label: string }> = [
  { key: 'mon', label: 'Понедельник' },
  { key: 'tue', label: 'Вторник' },
  { key: 'wed', label: 'Среда' },
  { key: 'thu', label: 'Четверг' },
  { key: 'fri', label: 'Пятница' },
];

const GALLERY_SECTIONS = [
  'Кампус',
  'Учебная среда',
  'Наука и олимпиады',
  'Столовая',
  'Спорт',
  'Мероприятия',
];

const DEFAULT_BELL_SLOTS: Array<{ start: string; end: string }> = [
  { start: '09:00', end: '09:40' },
  { start: '09:50', end: '10:30' },
  { start: '10:45', end: '11:25' },
  { start: '11:35', end: '12:15' },
  { start: '12:55', end: '13:35' },
  { start: '13:45', end: '14:25' },
  { start: '14:40', end: '15:25' },
  { start: '15:45', end: '16:35' },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Не удалось прочитать файл.'));
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла.'));
    reader.readAsDataURL(file);
  });
}

export const AdminView: React.FC<AdminViewProps> = ({
  data,
  token,
  onTokenChange,
  onDataRefresh,
}) => {
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('news');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // News state
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('События');
  const [newsDate, setNewsDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsImageUrl, setNewsImageUrl] = useState('/src/assets/images/tds_campus_hero_1797584582540.jpg');
  const [newsFeatured, setNewsFeatured] = useState(false);
  const [newsBusy, setNewsBusy] = useState(false);

  // Schedule state
  const [schedClassId, setSchedClassId] = useState<string>(() => data.classes[0]?.id ?? '');
  const [schedDay, setSchedDay] = useState<WeekdayKey>('mon');
  const [schedLessons, setSchedLessons] = useState<LessonItem[]>([]);
  const [schedBusy, setSchedBusy] = useState(false);

  // Meals state
  const [mealForms, setMealForms] = useState<
    Record<
      MealItem['id'],
      { dishTitle: string; description: string; calories: string; imageUrl: string; componentsText: string }
    >
  >(() => {
    const map = {} as Record<
      MealItem['id'],
      { dishTitle: string; description: string; calories: string; imageUrl: string; componentsText: string }
    >;
    for (const m of data.meals) {
      map[m.id] = {
        dishTitle: m.dishTitle,
        description: m.description,
        calories: m.calories,
        imageUrl: m.imageUrl,
        componentsText: m.components.join('\n'),
      };
    }
    return map;
  });
  const [mealBusyId, setMealBusyId] = useState<string | null>(null);

  // Gallery state
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoSection, setPhotoSection] = useState(GALLERY_SECTIONS[0]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  // Classes state
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(5);
  const [newClassProfile, setNewClassProfile] = useState('Общеобразовательная программа');
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [classBusy, setClassBusy] = useState(false);

  useEffect(() => {
    fetchAuthStatus()
      .then(setAuthStatus)
      .catch(() => setAuthStatus({ configured: true, mode: 'local' }));
  }, []);

  useEffect(() => {
    if (!data.classes.some((c) => c.id === schedClassId) && data.classes[0]) {
      setSchedClassId(data.classes[0].id);
    }
  }, [data.classes, schedClassId]);

  useEffect(() => {
    if (!schedClassId) return;
    const list = data.schedules[schedClassId]?.[schedDay] ?? [];
    setSchedLessons(list.map((l) => ({ ...l })));
  }, [data.schedules, schedClassId, schedDay]);

  useEffect(() => {
    setMealForms(() => {
      const next = {} as Record<
        MealItem['id'],
        { dishTitle: string; description: string; calories: string; imageUrl: string; componentsText: string }
      >;
      for (const m of data.meals) {
        next[m.id] = {
          dishTitle: m.dishTitle,
          description: m.description,
          calories: m.calories,
          imageUrl: m.imageUrl,
          componentsText: m.components.join('\n'),
        };
      }
      return next;
    });
  }, [data.meals]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authStatus?.mode === 'setup_required') {
        if (passwordInput.trim().length < 6) {
          setAuthError('Пароль должен содержать минимум 6 символов.');
          setAuthBusy(false);
          return;
        }
        if (passwordInput !== confirmPasswordInput) {
          setAuthError('Пароли не совпадают.');
          setAuthBusy(false);
          return;
        }
        const res = await setupAdminPasscode(passwordInput);
        onTokenChange(res.token);
        setAuthStatus({ configured: true, mode: 'local' });
      } else {
        const res = await loginWithPasscode(passwordInput);
        onTokenChange(res.token);
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка входа.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUploadImage = async (
    file: File,
    onUrl: (url: string) => void
  ) => {
    if (!token) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { url } = await uploadImageFile(token, dataUrl);
      onUrl(url);
      showToast('ok', 'Изображение загружено.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Ошибка загрузки файла.');
    }
  };

  // --- News handlers ---
  const resetNewsForm = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsCategory('События');
    setNewsDate(new Date().toISOString().slice(0, 10));
    setNewsSummary('');
    setNewsContent('');
    setNewsImageUrl('/src/assets/images/tds_campus_hero_1797584582540.jpg');
    setNewsFeatured(false);
  };

  const handleStartEditNews = (item: NewsArticle) => {
    setEditingNewsId(item.id);
    setNewsTitle(item.title);
    setNewsCategory(item.category);
    setNewsDate(item.date);
    setNewsSummary(item.summary);
    setNewsContent(item.content);
    setNewsImageUrl(item.imageUrl);
    setNewsFeatured(Boolean(item.featured));
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setNewsBusy(true);
    try {
      const payload = {
        title: newsTitle,
        category: newsCategory,
        date: newsDate,
        summary: newsSummary,
        content: newsContent,
        imageUrl: newsImageUrl,
        featured: newsFeatured,
      };
      if (editingNewsId) {
        await updateNewsArticle(token, editingNewsId, payload);
        showToast('ok', 'Новость обновлена.');
      } else {
        await createNewsArticle(token, payload);
        showToast('ok', 'Новость опубликована.');
      }
      resetNewsForm();
      await onDataRefresh();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось сохранить новость.');
    } finally {
      setNewsBusy(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    if (!token) return;
    try {
      await deleteNewsArticle(token, id);
      if (editingNewsId === id) resetNewsForm();
      await onDataRefresh();
      showToast('ok', 'Новость удалена.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось удалить новость.');
    }
  };

  // --- Schedule handlers ---
  const handleAddLessonRow = () => {
    const idx = schedLessons.length;
    const slot = DEFAULT_BELL_SLOTS[idx] ?? { start: '15:45', end: '16:35' };
    setSchedLessons((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}-${idx}`,
        order: idx + 1,
        subject: '',
        startTime: slot.start,
        endTime: slot.end,
      },
    ]);
  };

  const handleMoveLesson = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= schedLessons.length) return;
    const copy = [...schedLessons];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    setSchedLessons(copy.map((l, i) => ({ ...l, order: i + 1 })));
  };

  const handleSaveSchedule = async () => {
    if (!token || !schedClassId) return;
    setSchedBusy(true);
    try {
      await saveDaySchedule(token, {
        classId: schedClassId,
        day: schedDay,
        lessons: schedLessons.map((l, i) => ({ ...l, order: i + 1 })),
      });
      await onDataRefresh();
      showToast('ok', 'Расписание успешно сохранено.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось сохранить расписание.');
    } finally {
      setSchedBusy(false);
    }
  };

  // --- Meal handler ---
  const handleSaveMeal = async (mealId: MealItem['id']) => {
    if (!token) return;
    const form = mealForms[mealId];
    if (!form) return;
    setMealBusyId(mealId);
    try {
      const components = form.componentsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await updateMealItem(token, mealId, {
        dishTitle: form.dishTitle,
        description: form.description,
        calories: form.calories,
        imageUrl: form.imageUrl,
        components,
      });
      await onDataRefresh();
      showToast('ok', 'Меню питания обновлено.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Ошибка обновления меню.');
    } finally {
      setMealBusyId(null);
    }
  };

  // --- Gallery handlers ---
  const handleAddGalleryPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPhotoBusy(true);
    try {
      await addGalleryPhoto(token, {
        title: photoTitle,
        caption: photoCaption,
        section: photoSection,
        imageUrl: photoUrl,
      });
      setPhotoTitle('');
      setPhotoCaption('');
      setPhotoUrl('');
      await onDataRefresh();
      showToast('ok', 'Фотография добавлена в школьный архив.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось добавить фотографию.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleDeleteGalleryPhoto = async (id: string) => {
    if (!token) return;
    try {
      await deleteGalleryPhoto(token, id);
      await onDataRefresh();
      showToast('ok', 'Фотография удалена.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось удалить фотографию.');
    }
  };

  // --- Class handlers ---
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setClassBusy(true);
    try {
      await createSchoolClass(token, {
        name: newClassName,
        gradeLevel: Number(newClassGrade),
        profile: newClassProfile,
      });
      setNewClassName('');
      await onDataRefresh();
      showToast('ok', 'Новый класс добавлен.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Ошибка добавления класса.');
    } finally {
      setClassBusy(false);
    }
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingClass) return;
    setClassBusy(true);
    try {
      await updateSchoolClass(token, editingClass.id, {
        name: editingClass.name,
        gradeLevel: Number(editingClass.gradeLevel),
        profile: editingClass.profile,
      });
      setEditingClass(null);
      await onDataRefresh();
      showToast('ok', 'Данные класса обновлены.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Ошибка обновления класса.');
    } finally {
      setClassBusy(false);
    }
  };

  const handleDeleteClass = async (id: string) => {
    if (!token) return;
    try {
      await deleteSchoolClass(token, id);
      if (editingClass?.id === id) setEditingClass(null);
      await onDataRefresh();
      showToast('ok', 'Класс удалён.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Не удалось удалить класс.');
    }
  };

  // --- Login / First-run setup gate ---
  if (!token) {
    const isSetup = authStatus?.mode === 'setup_required';
    return (
      <div className="max-w-lg mx-auto px-4 py-16 sm:py-24 animate-tds-enter">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#0B1E3D]">
                {isSetup ? 'Настройка администратора TDS' : 'Вход в админ-панель TDS'}
              </h1>
              <p className="text-xs text-slate-500">
                {isSetup
                  ? 'Задайте пароль для управления расписанием, питанием и новостями.'
                  : 'Введите пароль администратора для редактирования материалов сайта.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold text-[#0B1E3D]"
              >
                {isSetup ? 'Новый пароль администратора' : 'Пароль администратора'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={isSetup ? 6 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Введите пароль..."
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm text-[#0B1E3D] focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            {isSetup && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-xs font-semibold text-[#0B1E3D]"
                >
                  Подтвердите пароль
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Повторите пароль..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm text-[#0B1E3D] focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 px-5 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authBusy
                ? 'Проверка...'
                : isSetup
                ? 'Сохранить пароль и войти'
                : 'Войти в панель управления'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-tds-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0284C7]">
            Административная панель школы TDS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
            Управление контентом и расписанием
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onTokenChange(null)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Выйти</span>
        </button>
      </div>

      {/* Feedback toast */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium ${
            feedback.type === 'ok'
              ? 'bg-sky-50 border-sky-200 text-[#0B1E3D]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${
              feedback.type === 'ok' ? 'text-[#0284C7]' : 'text-rose-600'
            }`}
            aria-hidden="true"
          />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Admin Section Tabs */}
      <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl">
        {[
          { id: 'news' as AdminTab, label: 'Новости', icon: Newspaper },
          { id: 'schedule' as AdminTab, label: 'Расписание уроков', icon: CalendarDays },
          { id: 'meals' as AdminTab, label: 'Меню питания', icon: Utensils },
          { id: 'gallery' as AdminTab, label: 'Фотографии', icon: ImagePlus },
          { id: 'classes' as AdminTab, label: 'Классы', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#0B1E3D] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1E3D]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: NEWS */}
      {activeTab === 'news' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveNews}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                {editingNewsId ? 'Редактировать новость' : 'Добавить новость'}
              </h2>
              {editingNewsId && (
                <button
                  type="button"
                  onClick={resetNewsForm}
                  className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  Отменить
                </button>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Заголовок</label>
              <input
                type="text"
                required
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Заголовок события или объявления"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Категория</label>
                <select
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value as NewsCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0284C7]"
                >
                  {NEWS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Дата</label>
                <input
                  type="date"
                  required
                  value={newsDate}
                  onChange={(e) => setNewsDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono-num focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Краткий анонс</label>
              <textarea
                required
                rows={2}
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="1–2 предложения для карточки новости"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Полный текст</label>
              <textarea
                required
                rows={4}
                value={newsContent}
                onChange={(e) => setNewsContent(e.target.value)}
                placeholder="Подробная информация о событии..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">Фотография</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newsImageUrl}
                  onChange={(e) => setNewsImageUrl(e.target.value)}
                  placeholder="/src/assets/... или https://..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0284C7]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B1E3D] cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Файл</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleUploadImage(file, setNewsImageUrl);
                    }}
                  />
                </label>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newsFeatured}
                onChange={(e) => setNewsFeatured(e.target.checked)}
                className="rounded border-slate-300 text-[#0284C7]"
              />
              <span>Закрепить как главную новость на главной странице</span>
            </label>

            <button
              type="submit"
              disabled={newsBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{editingNewsId ? 'Сохранить изменения' : 'Опубликовать новость'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
              Опубликованные новости ({data.news.length})
            </h2>
            <div className="space-y-3">
              {data.news.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0284C7]">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{item.date}</span>
                        {item.featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0B1E3D] font-semibold">Главная</span>
                          </>
                        )}
                      </div>
                      <p className="font-semibold text-sm text-[#0B1E3D] truncate">
                        {item.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEditNews(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1E3D] hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Изменить</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNews(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Удалить</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCHEDULE */}
      {activeTab === 'schedule' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                Редактор расписания уроков
              </h2>
              <p className="text-xs text-slate-500">
                Первый урок начинается в 09:00. Указывайте только названия предметов и время (без номеров кабинетов и имён).
              </p>
            </div>

            <button
              type="button"
              onClick={handleSaveSchedule}
              disabled={schedBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{schedBusy ? 'Сохранение...' : 'Сохранить расписание'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">Класс</label>
              <select
                value={schedClassId}
                onChange={(e) => setSchedClassId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-[#0B1E3D] bg-white focus:outline-none focus:border-[#0284C7]"
              >
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.profile}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">День недели</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSchedDay(d.key)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      schedDay === d.key
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-slate-100 text-[#0B1E3D] hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {schedLessons.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <BookOpen className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm text-slate-600">В этот день пока нет уроков.</p>
              </div>
            ) : (
              schedLessons.map((lesson, idx) => (
                <div
                  key={lesson.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-slate-50 border border-slate-200 rounded-xl p-3.5"
                >
                  <div className="sm:col-span-1 font-mono-num text-xs font-bold text-slate-500">
                    Урок {idx + 1}
                  </div>
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={lesson.subject}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSchedLessons((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, subject: val } : item))
                        );
                      }}
                      placeholder="Название предмета"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1E3D] focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="time"
                      value={lesson.startTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSchedLessons((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, startTime: val } : item))
                        );
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono-num focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="time"
                      value={lesson.endTime}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSchedLessons((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, endTime: val } : item))
                        );
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-mono-num focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveLesson(idx, -1)}
                      disabled={idx === 0}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer"
                      aria-label="Переместить выше"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveLesson(idx, 1)}
                      disabled={idx === schedLessons.length - 1}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer"
                      aria-label="Переместить ниже"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSchedLessons((prev) =>
                          prev
                            .filter((_, i) => i !== idx)
                            .map((item, i) => ({ ...item, order: i + 1 }))
                        )
                      }
                      className="p-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label="Удалить урок"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={handleAddLessonRow}
            disabled={schedLessons.length >= 10}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1E3D] hover:border-[#0284C7] hover:text-[#0284C7] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Добавить урок</span>
          </button>
        </div>
      )}

      {/* TAB 3: MEALS */}
      {activeTab === 'meals' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {data.meals.map((meal) => {
            const form = mealForms[meal.id];
            if (!form) return null;
            return (
              <div
                key={meal.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                      {meal.typeLabel}
                    </h2>
                    <span className="font-mono-num text-sm font-bold text-[#0284C7]">
                      {meal.time}
                    </span>
                  </div>

                  <div className="aspect-4/3 rounded-xl overflow-hidden bg-slate-100">
                    <SafeImage
                      src={form.imageUrl}
                      alt={form.dishTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Название блюда
                    </label>
                    <input
                      type="text"
                      value={form.dishTitle}
                      onChange={(e) =>
                        setMealForms((prev) => ({
                          ...prev,
                          [meal.id]: { ...prev[meal.id], dishTitle: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Описание
                    </label>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) =>
                        setMealForms((prev) => ({
                          ...prev,
                          [meal.id]: { ...prev[meal.id], description: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Позиции меню (по одной в строке)
                    </label>
                    <textarea
                      rows={3}
                      value={form.componentsText}
                      onChange={(e) =>
                        setMealForms((prev) => ({
                          ...prev,
                          [meal.id]: { ...prev[meal.id], componentsText: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-600">
                        Калорийность
                      </label>
                      <input
                        type="text"
                        value={form.calories}
                        onChange={(e) =>
                          setMealForms((prev) => ({
                            ...prev,
                            [meal.id]: { ...prev[meal.id], calories: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-num focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-600">
                        Фото блюда
                      </label>
                      <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B1E3D] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Загрузить</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              void handleUploadImage(file, (url) =>
                                setMealForms((prev) => ({
                                  ...prev,
                                  [meal.id]: { ...prev[meal.id], imageUrl: url },
                                }))
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSaveMeal(meal.id)}
                  disabled={mealBusyId === meal.id}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{mealBusyId === meal.id ? 'Сохранение...' : 'Сохранить меню'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: GALLERY */}
      {activeTab === 'gallery' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddGalleryPhoto}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
              Добавить фотографию школы
            </h2>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Название</label>
              <input
                type="text"
                required
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                placeholder="Например: Спортивный зал TDS"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Раздел</label>
              <select
                value={photoSection}
                onChange={(e) => setPhotoSection(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0284C7]"
              >
                {GALLERY_SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">Описание</label>
              <textarea
                rows={2}
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Краткая подпись к фотографии"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Загрузить файл или указать ссылку
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="/uploads/... или https://..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0284C7]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B1E3D] cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Файл</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleUploadImage(file, setPhotoUrl);
                    }}
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={photoBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Добавить в галерею</span>
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.gallery.map((photo) => (
              <div
                key={photo.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-4/3 bg-slate-100">
                  <SafeImage
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-[#0284C7]">{photo.section}</p>
                    <p className="text-sm font-bold text-[#0B1E3D] truncate">{photo.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-2">{photo.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteGalleryPhoto(photo.id)}
                    className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 shrink-0 cursor-pointer"
                    aria-label={`Удалить фото ${photo.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CLASSES */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={editingClass ? handleUpdateClass : handleCreateClass}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                {editingClass ? 'Редактировать класс' : 'Добавить класс'}
              </h2>
              {editingClass && (
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  Отменить
                </button>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Название класса (например, 8Б)
              </label>
              <input
                type="text"
                required
                value={editingClass ? editingClass.name : newClassName}
                onChange={(e) =>
                  editingClass
                    ? setEditingClass({ ...editingClass, name: e.target.value })
                    : setNewClassName(e.target.value)
                }
                placeholder="5Б"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Параллель (1–11)
              </label>
              <input
                type="number"
                min={1}
                max={11}
                required
                value={editingClass ? editingClass.gradeLevel : newClassGrade}
                onChange={(e) =>
                  editingClass
                    ? setEditingClass({ ...editingClass, gradeLevel: Number(e.target.value) })
                    : setNewClassGrade(Number(e.target.value))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-mono-num focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Направление / профиль
              </label>
              <input
                type="text"
                required
                value={editingClass ? editingClass.profile : newClassProfile}
                onChange={(e) =>
                  editingClass
                    ? setEditingClass({ ...editingClass, profile: e.target.value })
                    : setNewClassProfile(e.target.value)
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <button
              type="submit"
              disabled={classBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B1E3D] text-white text-sm font-semibold hover:bg-[#132C54] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{editingClass ? 'Сохранить класс' : 'Создать класс'}</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
              Классы школы TDS ({data.classes.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.classes.map((cls) => (
                <div
                  key={cls.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-base font-bold text-[#0B1E3D]">
                      Класс {cls.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{cls.profile}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingClass(cls)}
                      className="p-2 rounded-lg border border-slate-200 text-[#0B1E3D] hover:bg-slate-50 cursor-pointer"
                      aria-label={`Редактировать класс ${cls.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteClass(cls.id)}
                      className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Удалить класс ${cls.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
