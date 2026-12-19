import type { ReactNode } from 'react';
import type { ErrorMessage } from '../lib/errors';

interface ErrorBoxProps {
  message: ErrorMessage;
  action?: ReactNode;
}

export function ErrorBox({ message, action }: ErrorBoxProps) {
  return (
    <div className="empty-state empty-state--error" role="alert">
      <p className="empty-state__title">{message.title}</p>
      <p>{message.text}</p>
      {action ? <p className="form__actions form__actions--center">{action}</p> : null}
    </div>
  );
}
