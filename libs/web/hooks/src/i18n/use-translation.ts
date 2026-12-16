import { useMemo } from 'react';
import { createTranslate, type Messages, type Translate } from '@licoreria/core/i18n/translate';

export const useTranslation = (messages: Messages): { t: Translate } =>
  useMemo(() => ({ t: createTranslate(messages) }), [messages]);
