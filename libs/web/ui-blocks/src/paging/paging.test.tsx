import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { pagingMessages } from '@licoreria/core/i18n/paging';
import { usePagedRows } from '@licoreria/hooks/paging/use-paged-rows';
import { Paging } from './paging';

const List = ({ total }: { total: number }) => {
  const { rows, ...paging } = usePagedRows(Array.from({ length: total }, (_, index) => `fila ${index + 1}`));
  return (
    <>
      <ul>
        {rows.map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
      <Paging t={createTranslate(pagingMessages)} {...paging} />
    </>
  );
};

describe('Paging', () => {
  it('shows ten rows per page and moves to the next ones', async () => {
    render(<List total={12} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['fila 11', 'fila 12']);
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('goes back to a valid page when the list gets shorter', async () => {
    const { rerender } = render(<List total={12} />);
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    rerender(<List total={3} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('is hidden when everything fits in one page', () => {
    render(<List total={10} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
