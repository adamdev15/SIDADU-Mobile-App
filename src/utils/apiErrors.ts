import type { AxiosError } from 'axios';

export function getApiErrorMessage(error: unknown): string {
  const err = error as AxiosError<any>;

  if (err?.response?.data) {
    const data = err.response.data;

    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }

    // Laravel validation errors: { errors: { field: [msg] } }
    if (data.errors && typeof data.errors === 'object') {
      const firstKey = Object.keys(data.errors)[0];
      const first = firstKey ? data.errors[firstKey]?.[0] : null;
      if (typeof first === 'string' && first.trim()) return first;
    }
  }

  if (err?.message) return err.message;
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

