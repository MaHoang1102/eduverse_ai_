import { handleLocalApiRequest, syncAiLessonLocally } from './localBackend.ts';
import type { Lesson, Question } from '../types.ts';

let forceLocalMode = false;

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  if (forceLocalMode && url.startsWith('/api/') && !url.startsWith('/api/ai/')) {
    return handleLocalApiRequest<T>(url, options);
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options?.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();

    // Static host (e.g. Vercel without Express backend) returns 404 or HTML for /api/*
    if (
      url.startsWith('/api/') &&
      (response.status === 404 ||
        response.status === 405 ||
        (!contentType.includes('application/json') && text.trimStart().startsWith('<')))
    ) {
      if (!url.startsWith('/api/ai/')) {
        forceLocalMode = true;
      }
      return handleLocalApiRequest<T>(url, options);
    }

    let data: unknown = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (url.startsWith('/api/')) {
          return handleLocalApiRequest<T>(url, options);
        }
        if (response.ok) {
          throw new Error(`Phản hồi không hợp lệ từ máy chủ (${url})`);
        }
      }
    }

    if (!response.ok) {
      throw new Error((data as { error?: string }).error || `Yêu cầu thất bại (${response.status})`);
    }

    if (forceLocalMode && url === '/api/ai/generate-study-pack') {
      const payload = data as { lesson?: Lesson; questions?: Question[] };
      if (payload.lesson && Array.isArray(payload.questions)) {
        syncAiLessonLocally(payload.lesson, payload.questions);
        const merged = handleLocalApiRequest<{ lessons: Lesson[]; questions: Question[] }>('/api/curriculum', {
          method: 'GET',
        });
        return {
          ...payload,
          allLessons: merged.lessons,
          allQuestions: merged.questions,
        } as T;
      }
    }

    return data as T;
  } catch (err) {
    if (url.startsWith('/api/') && (err instanceof TypeError || (err instanceof Error && err.message.includes('Failed to fetch')))) {
      if (!url.startsWith('/api/ai/')) {
        forceLocalMode = true;
      }
      return handleLocalApiRequest<T>(url, options);
    }
    throw err;
  }
}
