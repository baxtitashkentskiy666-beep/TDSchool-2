import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  getAuthStatus,
  loginAdmin,
  setupInitialAdmin,
  verifySessionToken,
} from './server/auth.ts';
import { loadDatabase, saveDatabase } from './server/db.ts';
import type {
  ClassWeekSchedule,
  GalleryPhoto,
  LessonItem,
  NewsArticle,
  NewsCategory,
  WeekdayKey,
} from './src/types/school.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const VALID_WEEKDAYS: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri'];
const VALID_CATEGORIES: NewsCategory[] = [
  'События',
  'Праздники',
  'Олимпиады',
  'Спорт',
  'Экскурсии',
  'Объявления',
];

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0) return true;
  if (trimmed.length > 500) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidTime(val: unknown): val is string {
  return typeof val === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim());
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!verifySessionToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Требуется авторизация администратора.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  ensureUploadsDir();
  loadDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public school data endpoint
  app.get('/api/school-data', (_req: Request, res: Response) => {
    const db = loadDatabase();
    res.json(db);
  });

  // Auth status & login/setup endpoints
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json(getAuthStatus());
  });

  app.get('/api/auth/verify', (req: Request, res: Response) => {
    const valid = verifySessionToken(req.headers.authorization);
    res.json({ authenticated: valid });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = setupInitialAdmin(password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = loginAdmin(password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  // Safe image upload (base64 data URI -> /uploads/<uuid>.<ext>)
  app.post('/api/admin/upload', requireAdmin, (req: Request, res: Response) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Поддерживаются только изображения PNG, JPG или WEBP.' });
      return;
    }
    const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
    const buffer = Buffer.from(match[3], 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Размер изображения должен быть до 4 МБ.' });
      return;
    }

    ensureUploadsDir();
    const filename = `tds-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Недопустимый путь сохранения.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.json({ url: `/uploads/${filename}` });
  });

  // --- News CRUD ---
  app.post('/api/admin/news', requireAdmin, (req: Request, res: Response) => {
    const title = sanitizeText(req.body?.title, 180);
    const category = req.body?.category as NewsCategory;
    const date = sanitizeText(req.body?.date, 20) || new Date().toISOString().slice(0, 10);
    const summary = sanitizeText(req.body?.summary, 400);
    const content = sanitizeText(req.body?.content, 4000);
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    const featured = Boolean(req.body?.featured);

    if (title.length < 3 || summary.length < 5 || content.length < 10) {
      res.status(400).json({ error: 'Заполните заголовок, краткое описание и текст новости.' });
      return;
    }
    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Некорректная категория новости.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Некорректный адрес изображения.' });
      return;
    }

    const db = loadDatabase();
    const newItem: NewsArticle = {
      id: `news-${crypto.randomUUID().slice(0, 8)}`,
      title,
      category,
      date,
      summary,
      content,
      imageUrl: imageUrl || '/src/assets/images/tds_campus_hero_1797584582540.jpg',
      featured,
    };

    if (featured) {
      db.news = db.news.map((item) => ({ ...item, featured: false }));
    }
    db.news.unshift(newItem);
    saveDatabase(db);
    res.status(201).json(newItem);
  });

  app.put('/api/admin/news/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const db = loadDatabase();
    const idx = db.news.findIndex((n) => n.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Новость не найдена.' });
      return;
    }

    const title = sanitizeText(req.body?.title, 180);
    const category = req.body?.category as NewsCategory;
    const date = sanitizeText(req.body?.date, 20) || db.news[idx].date;
    const summary = sanitizeText(req.body?.summary, 400);
    const content = sanitizeText(req.body?.content, 4000);
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : db.news[idx].imageUrl;
    const featured = Boolean(req.body?.featured);

    if (title.length < 3 || summary.length < 5 || content.length < 10) {
      res.status(400).json({ error: 'Заполните заголовок, краткое описание и текст новости.' });
      return;
    }
    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Некорректная категория новости.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Некорректный адрес изображения.' });
      return;
    }

    if (featured) {
      db.news = db.news.map((item) => ({ ...item, featured: false }));
    }
    db.news[idx] = {
      ...db.news[idx],
      title,
      category,
      date,
      summary,
      content,
      imageUrl: imageUrl || db.news[idx].imageUrl,
      featured,
    };
    saveDatabase(db);
    res.json(db.news[idx]);
  });

  app.delete('/api/admin/news/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const db = loadDatabase();
    const before = db.news.length;
    db.news = db.news.filter((item) => item.id !== id);
    if (db.news.length === before) {
      res.status(404).json({ error: 'Новость не найдена.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- Classes CRUD ---
  app.post('/api/admin/classes', requireAdmin, (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 24);
    const gradeLevel = Number(req.body?.gradeLevel);
    const profile = sanitizeText(req.body?.profile, 140) || 'Общеобразовательная программа';

    if (name.length < 1 || !Number.isInteger(gradeLevel) || gradeLevel < 1 || gradeLevel > 11) {
      res.status(400).json({ error: 'Укажите название класса и ступень (1–11).' });
      return;
    }

    const db = loadDatabase();
    if (db.classes.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: 'Такой класс уже существует.' });
      return;
    }

    const id = `cls-${crypto.randomUUID().slice(0, 6)}`;
    const newClass = { id, name, gradeLevel, profile };
    db.classes.push(newClass);
    db.classes.sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name, 'ru'));

    const emptyWeek: ClassWeekSchedule = {
      mon: [{ id: `l-${crypto.randomUUID().slice(0, 6)}`, order: 1, subject: 'Математика', startTime: '09:00', endTime: '09:40' }],
      tue: [{ id: `l-${crypto.randomUUID().slice(0, 6)}`, order: 1, subject: 'Русский язык', startTime: '09:00', endTime: '09:40' }],
      wed: [{ id: `l-${crypto.randomUUID().slice(0, 6)}`, order: 1, subject: 'Английский язык', startTime: '09:00', endTime: '09:40' }],
      thu: [{ id: `l-${crypto.randomUUID().slice(0, 6)}`, order: 1, subject: 'История', startTime: '09:00', endTime: '09:40' }],
      fri: [{ id: `l-${crypto.randomUUID().slice(0, 6)}`, order: 1, subject: 'Информатика', startTime: '09:00', endTime: '09:40' }],
    };
    db.schedules[id] = emptyWeek;
    saveDatabase(db);
    res.status(201).json(newClass);
  });

  app.put('/api/admin/classes/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const name = sanitizeText(req.body?.name, 24);
    const gradeLevel = Number(req.body?.gradeLevel);
    const profile = sanitizeText(req.body?.profile, 140);

    if (name.length < 1 || !Number.isInteger(gradeLevel) || gradeLevel < 1 || gradeLevel > 11) {
      res.status(400).json({ error: 'Укажите корректное название и ступень (1–11).' });
      return;
    }

    const db = loadDatabase();
    const idx = db.classes.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Класс не найден.' });
      return;
    }
    if (db.classes.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: 'Класс с таким названием уже существует.' });
      return;
    }

    db.classes[idx] = {
      ...db.classes[idx],
      name,
      gradeLevel,
      profile: profile || db.classes[idx].profile,
    };
    db.classes.sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name, 'ru'));
    saveDatabase(db);
    res.json(db.classes[idx]);
  });

  app.delete('/api/admin/classes/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const db = loadDatabase();
    if (db.classes.length <= 1) {
      res.status(400).json({ error: 'В школе должен оставаться хотя бы один класс.' });
      return;
    }
    const before = db.classes.length;
    db.classes = db.classes.filter((c) => c.id !== id);
    if (db.classes.length === before) {
      res.status(404).json({ error: 'Класс не найден.' });
      return;
    }
    delete db.schedules[id];
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- Schedule Update ---
  app.put('/api/admin/schedule', requireAdmin, (req: Request, res: Response) => {
    const classId = sanitizeText(req.body?.classId, 64);
    const day = req.body?.day as WeekdayKey;
    const rawLessons = Array.isArray(req.body?.lessons) ? req.body.lessons : null;

    if (!VALID_WEEKDAYS.includes(day) || !rawLessons) {
      res.status(400).json({ error: 'Укажите корректный день недели и список уроков.' });
      return;
    }

    const db = loadDatabase();
    if (!db.classes.some((c) => c.id === classId)) {
      res.status(404).json({ error: 'Класс не найден.' });
      return;
    }
    if (rawLessons.length > 10) {
      res.status(400).json({ error: 'Максимум 10 уроков в день.' });
      return;
    }

    const sanitizedLessons: LessonItem[] = [];
    for (let i = 0; i < rawLessons.length; i++) {
      const item = rawLessons[i];
      const subject = sanitizeText(item?.subject, 100);
      const startTime = sanitizeText(item?.startTime, 10);
      const endTime = sanitizeText(item?.endTime, 10);
      if (subject.length < 2 || !isValidTime(startTime) || !isValidTime(endTime)) {
        res.status(400).json({ error: `Проверьте название предмета и время (ЧЧ:ММ) в уроке №${i + 1}.` });
        return;
      }
      sanitizedLessons.push({
        id: sanitizeText(item?.id, 40) || `lesson-${crypto.randomUUID().slice(0, 6)}`,
        order: i + 1,
        subject,
        startTime,
        endTime,
      });
    }

    if (!db.schedules[classId]) {
      db.schedules[classId] = { mon: [], tue: [], wed: [], thu: [], fri: [] };
    }
    db.schedules[classId][day] = sanitizedLessons;
    saveDatabase(db);
    res.json({ lessons: sanitizedLessons });
  });

  // --- Meals Update ---
  app.put('/api/admin/meals/:mealId', requireAdmin, (req: Request, res: Response) => {
    const mealId = sanitizeText(req.params.mealId, 32);
    const db = loadDatabase();
    const idx = db.meals.findIndex((m) => m.id === mealId);
    if (idx === -1) {
      res.status(404).json({ error: 'Приём пищи не найден.' });
      return;
    }

    const dishTitle = sanitizeText(req.body?.dishTitle, 140);
    const description = sanitizeText(req.body?.description, 600);
    const calories = sanitizeText(req.body?.calories, 40);
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : db.meals[idx].imageUrl;
    const rawComponents = Array.isArray(req.body?.components) ? req.body.components : db.meals[idx].components;

    if (dishTitle.length < 3 || description.length < 5) {
      res.status(400).json({ error: 'Заполните название блюда и его описание.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Некорректный адрес изображения.' });
      return;
    }

    const components = rawComponents
      .map((c: unknown) => sanitizeText(c, 120))
      .filter((c: string) => c.length > 0)
      .slice(0, 8);

    db.meals[idx] = {
      ...db.meals[idx],
      dishTitle,
      description,
      calories: calories || db.meals[idx].calories,
      imageUrl: imageUrl || db.meals[idx].imageUrl,
      components,
    };
    saveDatabase(db);
    res.json(db.meals[idx]);
  });

  // --- Gallery Photos CRUD ---
  app.post('/api/admin/gallery', requireAdmin, (req: Request, res: Response) => {
    const title = sanitizeText(req.body?.title, 120);
    const caption = sanitizeText(req.body?.caption, 300);
    const section = sanitizeText(req.body?.section, 60) || 'Кампус';
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';

    if (title.length < 2 || !imageUrl || !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Укажите название и корректное изображение.' });
      return;
    }

    const db = loadDatabase();
    const photo: GalleryPhoto = {
      id: `gal-${crypto.randomUUID().slice(0, 8)}`,
      title,
      caption: caption || title,
      section,
      imageUrl,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.gallery.unshift(photo);
    saveDatabase(db);
    res.status(201).json(photo);
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const db = loadDatabase();
    const before = db.gallery.length;
    db.gallery = db.gallery.filter((g) => g.id !== id);
    if (db.gallery.length === before) {
      res.status(404).json({ error: 'Фотография не найдена.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- About Info Update ---
  app.put('/api/admin/about', requireAdmin, (req: Request, res: Response) => {
    const headline = sanitizeText(req.body?.headline, 180);
    const subtitle = sanitizeText(req.body?.subtitle, 300);
    const overview = sanitizeText(req.body?.overview, 1500);
    const philosophy = sanitizeText(req.body?.philosophy, 1500);

    if (headline.length < 5 || overview.length < 10) {
      res.status(400).json({ error: 'Заголовок и описание школы обязательны.' });
      return;
    }

    const db = loadDatabase();
    db.about = {
      ...db.about,
      headline,
      subtitle: subtitle || db.about.subtitle,
      overview,
      philosophy: philosophy || db.about.philosophy,
    };
    saveDatabase(db);
    res.json(db.about);
  });

  // Frontend serving: Vite dev middleware in development, static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TDS School server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
