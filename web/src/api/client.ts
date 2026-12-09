/** 后端返回的错误体：{ error: { code, message, field? } } */
export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

interface ErrorPayload {
  error?: { code?: string; message?: string; field?: string };
}

export async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    throw new ApiRequestError('NETWORK_ERROR', '网络连接失败，请稍后再试');
  }

  if (!response.ok) {
    let payload: ErrorPayload = {};
    try {
      payload = (await response.json()) as ErrorPayload;
    } catch {
      // 响应不是 JSON（例如网关返回的 HTML），使用默认文案。
    }
    throw new ApiRequestError(
      payload.error?.code ?? 'UNKNOWN_ERROR',
      payload.error?.message ?? '出了点问题，请稍后再试',
      payload.error?.field,
    );
  }

  return (await response.json()) as T;
}
