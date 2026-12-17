import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Category, CreateProductRequest, Product, ProductQuery, UpdateProductRequest } from '@licoreria/contracts/catalog';
import type { Page } from '@licoreria/contracts/common';
import { browserClient } from '@licoreria/core/http/browser-client';

const get = async <T>(url: string, params?: object): Promise<T> => (await browserClient.get<T>(url, { params })).data;

export const useProducts = (query: ProductQuery) =>
  useQuery<Page<Product>>({
    queryKey: ['catalog', 'products', query],
    queryFn: () => get<Page<Product>>('/catalog/products', query),
    placeholderData: keepPreviousData,
  });

export const useCategories = () =>
  useQuery<Category[]>({
    queryKey: ['catalog', 'categories'],
    queryFn: () => get<Category[]>('/catalog/categories'),
  });

/** Every catalog change invalidates the whole catalog so lists and categories refresh. */
const useCatalogMutation = <TVars, TResult>(mutationFn: (vars: TVars) => Promise<TResult>) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['catalog'] }),
  });
};

export const useCreateProduct = () =>
  useCatalogMutation((body: CreateProductRequest) =>
    browserClient.post<Product>('/catalog/products', body).then((response) => response.data),
  );

export const useUpdateProduct = () =>
  useCatalogMutation(({ id, body }: { id: string; body: UpdateProductRequest }) =>
    browserClient.patch<Product>(`/catalog/products/${id}`, body).then((response) => response.data),
  );

export const useDeactivateProduct = () =>
  useCatalogMutation((id: string) => browserClient.delete(`/catalog/products/${id}`));
