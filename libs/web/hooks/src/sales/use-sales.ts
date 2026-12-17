import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Product } from '@licoreria/contracts/catalog';
import type { CreateSaleRequest, Sale } from '@licoreria/contracts/sales';
import type { Page } from '@licoreria/contracts/common';
import { browserClient } from '@licoreria/core/http/browser-client';

export const useProductSearch = (search: string) =>
  useQuery({
    queryKey: ['catalog', 'products', search],
    queryFn: async () =>
      (await browserClient.get<Page<Product>>('/catalog/products', { params: { search, pageSize: 50 } })).data,
  });

export const useCreateSale = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateSaleRequest) => (await browserClient.post<Sale>('/sales', body)).data,
    onSuccess: async () => {
      await Promise.all(['sales', 'inventory', 'reports'].map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
  });
};
