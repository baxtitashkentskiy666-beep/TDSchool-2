import type {
  AboutInfo,
  AuthStatusResponse,
  GalleryPhoto,
  LessonItem,
  MealItem,
  NewsArticle,
  NewsCategory,
  SchoolClass,
  SchoolDatabase,
  WeekdayKey,
} from '../types/school';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'Ошибка выполнения запроса.';
    throw new Error(message);
  }
  return data as T;
}

function authHeaders(token: string | null): HeadersInit {
  return token
    ? {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      }
    : {
        'Content-Type': 'application/json',
      };
}

export async function fetchSchoolData(): Promise<SchoolDatabase> {
  return requestJson<SchoolDatabase>('/api/school-data');
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>('/api/auth/status');
}

export async function setupAdminPasscode(password: string): Promise<{ token: string }> {
  return requestJson<{ token: string }>('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

export async function loginWithPasscode(password: string): Promise<{ token: string }> {
  return requestJson<{ token: string }>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

export async function uploadImageFile(token: string, dataUrl: string): Promise<{ url: string }> {
  return requestJson<{ url: string }>('/api/admin/upload', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ dataUrl }),
  });
}

export async function createNewsArticle(
  token: string,
  payload: {
    title: string;
    category: NewsCategory;
    date: string;
    summary: string;
    content: string;
    imageUrl: string;
    featured?: boolean;
  }
): Promise<NewsArticle> {
  return requestJson<NewsArticle>('/api/admin/news', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateNewsArticle(
  token: string,
  id: string,
  payload: {
    title: string;
    category: NewsCategory;
    date: string;
    summary: string;
    content: string;
    imageUrl: string;
    featured?: boolean;
  }
): Promise<NewsArticle> {
  return requestJson<NewsArticle>(`/api/admin/news/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteNewsArticle(token: string, id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/news/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function createSchoolClass(
  token: string,
  payload: { name: string; gradeLevel: number; profile: string }
): Promise<SchoolClass> {
  return requestJson<SchoolClass>('/api/admin/classes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateSchoolClass(
  token: string,
  id: string,
  payload: { name: string; gradeLevel: number; profile: string }
): Promise<SchoolClass> {
  return requestJson<SchoolClass>(`/api/admin/classes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteSchoolClass(token: string, id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/classes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function saveDaySchedule(
  token: string,
  payload: { classId: string; day: WeekdayKey; lessons: LessonItem[] }
): Promise<{ lessons: LessonItem[] }> {
  return requestJson<{ lessons: LessonItem[] }>('/api/admin/schedule', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function updateMealItem(
  token: string,
  mealId: MealItem['id'],
  payload: {
    dishTitle: string;
    description: string;
    calories: string;
    imageUrl: string;
    components: string[];
  }
): Promise<MealItem> {
  return requestJson<MealItem>(`/api/admin/meals/${encodeURIComponent(mealId)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function addGalleryPhoto(
  token: string,
  payload: { title: string; caption: string; section: string; imageUrl: string }
): Promise<GalleryPhoto> {
  return requestJson<GalleryPhoto>('/api/admin/gallery', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function deleteGalleryPhoto(token: string, id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function updateAboutInfo(
  token: string,
  payload: { headline: string; subtitle: string; overview: string; philosophy: string }
): Promise<AboutInfo> {
  return requestJson<AboutInfo>('/api/admin/about', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}
