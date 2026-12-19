import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../features/auth/useAuth';
import { Button } from '../shared/ui/Button';
import { fieldA11y } from '../shared/ui/fieldA11y';
import { FieldMessage } from '../shared/ui/FieldMessage';

const loginSchema = z.object({
  name: z.string().trim().min(2, 'Имя: не короче 2 символов').max(40, 'Имя: не длиннее 40 символов'),
});

type LoginValues = z.infer<typeof loginSchema>;

function redirectTarget(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string') {
    return state.from.startsWith('/') ? state.from : '/books';
  }
  return '/books';
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), mode: 'onBlur', defaultValues: { name: '' } });

  const onSubmit = (values: LoginValues) => {
    login(values.name);
    void navigate(redirectTarget(location.state), { replace: true });
  };

  return (
    <main className="page__main narrow" id="content">
      <title>Вход — BookNest</title>
      <h1>Вход</h1>
      <p>Это заглушка: пароль не нужен, настоящая авторизация появится в ЛР 9.</p>
      <form className="form" noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <p className="field">
          <label htmlFor="name">Имя читателя</label>
          <input type="text" autoComplete="name" {...fieldA11y('name', errors.name?.message)} {...register('name')} />
          <FieldMessage id="name-error" message={errors.name?.message} />
        </p>
        <p className="form__actions">
          <Button type="submit">Войти</Button>
        </p>
      </form>
    </main>
  );
}
