import { pagingMessages } from './paging';

export const auditMessages = {
  ...pagingMessages,
  title: 'Auditoría',
  date: 'Fecha',
  user: 'Usuario',
  action: 'Acción',
  quantity: 'Cantidad',
  balance: 'Saldo',
  reason: 'Motivo',
  noReason: '—',
  noEntries: 'Todavía no hay movimientos registrados.',
  loading: 'Cargando auditoría…',
  error: 'No pudimos cargar la auditoría. Intenta de nuevo.',
  'action.stock.sale': 'Venta',
  'action.stock.waste': 'Merma',
  'action.stock.adjustment': 'Ajuste',
  'action.stock.entry': 'Entrada',
};
