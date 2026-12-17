import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Translate } from '@licoreria/core/i18n/translate';
import { useLogin } from '@licoreria/hooks/session/use-session';
import { Card } from '@licoreria/ui-compounds/card';
import { Form } from '@licoreria/ui-compounds/form';
import { PrimaryButton } from '@licoreria/ui-primitives/buttons';
import { TextField } from '@licoreria/ui-primitives/fields';
import { Snowfall, StringLights } from '@licoreria/ui-primitives/festive';
import { ErrorMessage } from '@licoreria/ui-primitives/messages';

interface LoginContextValue {
  t: Translate;
  username: string;
  password: string;
  setUsername: (value: string) => void;
  setPassword: (value: string) => void;
  submit: () => void;
  pending: boolean;
  errorKey: string | null;
}

const LoginContext = createContext<LoginContextValue | null>(null);

const useLoginScreen = (): LoginContextValue => {
  const value = useContext(LoginContext);
  if (!value) throw new Error('LoginScreen pieces must be inside LoginScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  onSuccess: () => void;
  children: ReactNode;
}

const Provider = ({ t, onSuccess, children }: ProviderProps) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { mutate, isPending, error } = useLogin();
  const submit = () => mutate({ username: username.trim(), password }, { onSuccess });
  const errorKey = error && (error.status === 401 ? 'invalid' : 'unavailable');

  return (
    <LoginContext.Provider
      value={{ t, username, password, setUsername, setPassword, submit, pending: isPending, errorKey }}
    >
      {children}
    </LoginContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => (
  <main className="login">{children}</main>
);

const Panel = ({ children }: { children: ReactNode }) => (
  <div className="login-panel">
    <Card.Root>{children}</Card.Root>
  </div>
);

const Welcome = () => {
  const { t } = useLoginScreen();
  return (
    <section className="login-welcome">
      <p className="login-season">{t('season')}</p>
      <p className="login-brand">{t('brand')}</p>
      <p>{t('tagline')}</p>
      <a href="https://commons.wikimedia.org/wiki/File:Backbar_with_various_bottles.jpg">{t('photoCredit')}</a>
    </section>
  );
};

/** Seasonal decoration: remove it from the feature when the holidays end. */
const Christmas = () => (
  <>
    <Snowfall />
    <StringLights />
  </>
);

const Header = () => {
  const { t } = useLoginScreen();
  return (
    <>
      <h1>{t('title')}</h1>
      <p>{t('subtitle')}</p>
    </>
  );
};

const Credentials = () => {
  const { t, username, password, setUsername, setPassword, submit, pending, errorKey } = useLoginScreen();
  return (
    <Form.Root label={t('subtitle')} onSubmit={submit}>
      <TextField
        label={t('username')}
        autoComplete="username"
        required
        value={username}
        onChange={(event) => setUsername(event.target.value)}
      />
      <TextField
        label={t('password')}
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      {errorKey && <ErrorMessage>{t(errorKey)}</ErrorMessage>}
      <Form.Actions>
        <PrimaryButton type="submit" disabled={pending}>
          {t(pending ? 'submitting' : 'submit')}
        </PrimaryButton>
      </Form.Actions>
    </Form.Root>
  );
};

export const LoginScreen = { Provider, Root, Christmas, Welcome, Panel, Header, Credentials };
