/**
 * Достаёт понятное сообщение об ошибке из ответа API.
 *
 * Сгенерированный SDK возвращает в `error` и тело ошибки контракта, и пустой
 * объект или `Error`, если запрос не дошёл до API (например, прокси ответил
 * без тела). Пустое сообщение нельзя показывать в Alert: останется красный
 * блок без текста, и пользователь не поймёт причину.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    !(error instanceof Error) &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim() !== ''
  ) {
    return error.message;
  }

  return fallback;
}
