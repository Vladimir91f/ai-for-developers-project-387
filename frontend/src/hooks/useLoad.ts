import { useCallback, useEffect, useState } from 'react';

/** Ответ сгенерированного SDK: данные есть только при успехе, ошибка — при сбое. */
type LoadResult<T> = { data?: T; error?: unknown };

/** Состояние загрузки данных экрана. */
type LoadState<T> =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'ready'; data: T }
  | { status: 'error' };

/** Загрузка данных экрана и повторный запрос после изменения. */
type UseLoadResult<T> = {
  state: LoadState<T>;
  /** Перезапрашивает данные; `false` — запрос не удался. */
  reload: () => Promise<boolean>;
};

/**
 * Превращает ответ SDK в состояние экрана.
 *
 * Отсутствие данных без ошибки — это пустое состояние, а не сбой; ошибкой
 * считается только явная ошибка SDK или исключение запроса.
 */
function stateFromResult<T>(result: LoadResult<T>): LoadState<T> {
  if (result.data !== undefined) {
    return { status: 'ready', data: result.data };
  }

  return result.error === undefined ? { status: 'empty' } : { status: 'error' };
}

/**
 * Загружает данные при монтировании и умеет перезапросить их.
 *
 * `load` должен быть стабильным (`useCallback`): эффект перезапускается при
 * смене функции.
 */
export function useLoad<T>(load: () => Promise<LoadResult<T>>): UseLoadResult<T> {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    load()
      .then((result) => {
        if (active) {
          setState(stateFromResult(result));
        }
      })
      .catch(() => {
        if (active) {
          setState({ status: 'error' });
        }
      });

    return () => {
      active = false;
    };
  }, [load]);

  const reload = useCallback(async (): Promise<boolean> => {
    try {
      const next = stateFromResult(await load());

      setState(next);

      return next.status !== 'error';
    } catch {
      setState({ status: 'error' });

      return false;
    }
  }, [load]);

  return { state, reload };
}
