import { handleLocalApiRequest, syncAiLessonLocally } from './localBackend.ts';
import type { Lesson, Question } from '../types.ts';

const SESSION_TOKEN_KEY = 'eduverse_session_token';
let forceLocalMode = false;

export function getSessionToken(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (token) {
      window.localStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getSessionToken();
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    baseHeaders['x-session-token'] = token;
  }

  const mergedHeaders = {
    ...baseHeaders,
    ...(options?.headers as Record<string, string> | undefined),
  };

  if (forceLocalMode && url.startsWith('/api/') && !url.startsWith('/api/ai/')) {
    return handleLocalApiRequest<T>(url, { ...options, headers: mergedHeaders });
  }

  try {
    const response = await fetch(url, { ...options, headers: mergedHeaders });
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();

    // Static host or unavailable backend returns 404, 405, 5xx, or HTML for /api/*
    if (
      url.startsWith('/api/') &&
      !url.startsWith('/api/ai/') &&
      (response.status === 404 ||
        response.status === 405 ||
        response.status >= 500 ||
        (!contentType.includes('application/json') && text.trimStart().startsWith('<')))
    ) {
      forceLocalMode = true;
      return handleLocalApiRequest<T>(url, { ...options, headers: mergedHeaders });
    }

    if (
      url.startsWith('/api/ai/') &&
      (response.status === 404 ||
        response.status === 405 ||
        (!contentType.includes('application/json') && text.trimStart().startsWith('<')))
    ) {
      return handleLocalApiRequest<T>(url, { ...options, headers: mergedHeaders });
    }

    let data: unknown = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (url.startsWith('/api/')) {
          if (!url.startsWith('/api/ai/')) forceLocalMode = true;
          return handleLocalApiRequest<T>(url, { ...options, headers: mergedHeaders });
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
    if (url.startsWith('/api/')) {
      const isNetworkOrParse =
        err instanceof TypeError ||
        (err instanceof Error &&
          (err.message.includes('Failed to fetch') ||
            err.message.includes('NetworkError') ||
            err.message.includes('Load failed')));
      if (isNetworkOrParse) {
        if (!url.startsWith('/api/ai/')) {
          forceLocalMode = true;
        }
        return handleLocalApiRequest<T>(url, { ...options, headers: mergedHeaders });
      }
    }
    throw err;
  }
}
