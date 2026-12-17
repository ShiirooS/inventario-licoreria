import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiFailure } from '@licoreria/core/http/api-failure';
import { browserClient } from '@licoreria/core/http/browser-client';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { loginMessages } from '@licoreria/core/i18n/login';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { LoginScreen } from './login-screen';

const renderLogin = (onSuccess = jest.fn()) => {
  render(
    <QueryProvider>
      <LoginScreen.Provider t={createTranslate(loginMessages)} onSuccess={onSuccess}>
        <LoginScreen.Root>
          <LoginScreen.Christmas />
          <LoginScreen.Welcome />
          <LoginScreen.Panel>
            <LoginScreen.Header />
            <LoginScreen.Credentials />
          </LoginScreen.Panel>
        </LoginScreen.Root>
      </LoginScreen.Provider>
    </QueryProvider>,
  );
  return onSuccess;
};

const signIn = async () => {
  await userEvent.type(screen.getByLabelText('Usuario'), ' cajero ');
  await userEvent.type(screen.getByLabelText('Contraseña'), 'secret');
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
};

describe('LoginScreen', () => {
  it('sends the credentials and reports success', async () => {
    const post = jest.spyOn(browserClient, 'post').mockResolvedValue({ data: { id: '1' } });
    const onSuccess = renderLogin();
    await signIn();
    expect(post).toHaveBeenCalledWith('/auth/login', { username: 'cajero', password: 'secret' });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('explains wrong credentials', async () => {
    jest.spyOn(browserClient, 'post').mockRejectedValue(new ApiFailure(401, 'x'));
    const onSuccess = renderLogin();
    await signIn();
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario o contraseña incorrectos');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
