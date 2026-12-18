export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export type NewsCategory =
  | 'События'
  | 'Праздники'
  | 'Олимпиады'
  | 'Спорт'
  | 'Экскурсии'
  | 'Объявления';

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: number;
  profile: string;
}

export interface LessonItem {
  id: string;
  order: number;
  subject: string;
  startTime: string;
  endTime: string;
}

export type ClassWeekSchedule = Record<WeekdayKey, LessonItem[]>;

export type SchedulesMap = Record<string, ClassWeekSchedule>;

export interface MealItem {
  id: 'breakfast' | 'lunch' | 'snack';
  typeLabel: string;
  time: string;
  endTime: string;
  dishTitle: string;
  description: string;
  components: string[];
  calories: string;
  imageUrl: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategory;
  date: string;
  summary: string;
  content: string;
  imageUrl: string;
  featured?: boolean;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  section: string;
  imageUrl: string;
  createdAt: string;
}

export interface AchievementItem {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface AboutInfo {
  headline: string;
  subtitle: string;
  overview: string;
  philosophy: string;
  highlights: { label: string; value: string; detail: string }[];
  milestones: AchievementItem[];
}

export interface DailyMilestone {
  time: string;
  endTime?: string;
  title: string;
  detail: string;
  kind: 'meal' | 'academic' | 'dismissal';
}

export interface SchoolDatabase {
  classes: SchoolClass[];
  schedules: SchedulesMap;
  meals: MealItem[];
  news: NewsArticle[];
  gallery: GalleryPhoto[];
  about: AboutInfo;
  dailyMilestones: DailyMilestone[];
}

export interface AuthStatusResponse {
  configured: boolean;
  mode: 'env' | 'local' | 'setup_required';
}
