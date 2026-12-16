import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Page } from '@licoreria/contracts/common';
import type { Product } from '@licoreria/contracts/catalog';
import type { CreateReceiptRequest, Receipt, Supplier } from '@licoreria/contracts/purchases';
import { browserClient } from '@licoreria/core/http/browser-client';

export const useSuppliers = () =>
  useQuery({
    queryKey: ['purchases', 'suppliers'],
    queryFn: async () => (await browserClient.get<Supplier[]>('/purchases/suppliers')).data,
  });

export const useActiveProducts = () =>
  useQuery({
    queryKey: ['purchases', 'products'],
    queryFn: async () => (await browserClient.get<Page<Product>>('/catalog/products?pageSize=100')).data.items,
  });

export const useReceipts = () =>
  useQuery({
    queryKey: ['purchases', 'receipts'],
    queryFn: async () => (await browserClient.get<Receipt[]>('/purchases/receipts')).data,
  });

/** A receipt moves stock and money, so every view that shows them is refreshed. */
export const useCreateReceipt = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateReceiptRequest) =>
      (await browserClient.post<Receipt>('/purchases/receipts', body)).data,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['purchases'] }),
        client.invalidateQueries({ queryKey: ['inventory'] }),
        client.invalidateQueries({ queryKey: ['reports'] }),
      ]),
  });
};
