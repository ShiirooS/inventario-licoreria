export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: Category;
  volumeMl: number;
  /** Alcohol by volume, 0-100. 0 means non-alcoholic: no age confirmation needed. */
  abv: number;
  priceCents: number;
  /** ITBMS percentage: 0, 7, 10 or 15. */
  taxRate: number;
  unitsPerCase: number;
  minStock: number;
  active: boolean;
}

export interface CreateProductRequest {
  barcode: string;
  name: string;
  categoryId: string;
  volumeMl: number;
  abv: number;
  priceCents: number;
  taxRate: number;
  unitsPerCase: number;
  minStock: number;
}

export type UpdateProductRequest = Partial<CreateProductRequest> & { active?: boolean };

export interface ProductQuery {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
}
