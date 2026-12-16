import type { Translate } from '@licoreria/core/i18n/translate';
import { SecondaryButton } from '@licoreria/ui-primitives/buttons';

interface PagingProps {
  t: Translate;
  page: number;
  pageCount: number;
  previous: () => void;
  next: () => void;
}

/** Renders nothing when everything fits in one page. */
export const Paging = ({ t, page, pageCount, previous, next }: PagingProps) => {
  if (pageCount <= 1) return null;
  return (
    <nav className="pagination" aria-label={t('paging')}>
      <SecondaryButton disabled={page <= 1} onClick={previous}>
        {t('previous')}
      </SecondaryButton>
      <span>{`${t('page')} ${page} ${t('of')} ${pageCount}`}</span>
      <SecondaryButton disabled={page >= pageCount} onClick={next}>
        {t('next')}
      </SecondaryButton>
    </nav>
  );
};
