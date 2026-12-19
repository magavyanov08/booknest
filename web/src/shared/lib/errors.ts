import type { ErrorInfo } from '../api/client';

export interface ErrorMessage {
  title: string;
  text: string;
}

export function describeError(error: ErrorInfo, online: boolean): ErrorMessage {
  if (error.kind === 'network' || !online) {
    return { title: 'Нет соединения', text: 'Проверьте подключение к интернету и попробуйте ещё раз.' };
  }
  if (error.status === 404) return { title: 'Не найдено', text: 'Запрошенная запись не существует или была удалена.' };
  if (error.status >= 500) {
    return { title: 'Сервер недоступен', text: `Сервер ответил ошибкой ${error.status}. Мы уже повторили запрос один раз.` };
  }
  if (error.status >= 400) return { title: 'Некорректный запрос', text: `Сервер отклонил запрос (код ${error.status}).` };
  return { title: 'Что-то пошло не так', text: 'Сервер вернул неожиданный ответ.' };
}
