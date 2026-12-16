import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateAdjustmentRequest, StockItem, StockMovement } from '@licoreria/contracts/inventory';
import { browserClient } from '@licoreria/core/http/browser-client';

export const useStock = (lowOnly: boolean) =>
  useQuery({
    queryKey: ['inventory', 'stock', { lowOnly }],
    queryFn: async () =>
      (await browserClient.get<StockItem[]>('/inventory/stock', { params: lowOnly ? { lowOnly: true } : {} })).data,
  });

/** Kardex of one product. Disabled until a product is chosen. */
export const useMovements = (productId: string | null) =>
  useQuery({
    queryKey: ['inventory', 'movements', productId],
    queryFn: async () =>
      (await browserClient.get<StockMovement[]>('/inventory/movements', { params: { productId } })).data,
    enabled: productId !== null,
  });

export const useCreateAdjustment = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateAdjustmentRequest) =>
      (await browserClient.post<StockItem>('/inventory/adjustments', body)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['inventory'] }),
  });
};
