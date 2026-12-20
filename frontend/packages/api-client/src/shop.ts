/**
 * Do'kon API'si: turlar va so'rovlar. React'ga bog'liq emas,
 * shuning uchun keyin mobil ilovada ham shu faylning o'zi ishlaydi.
 */
import { type ApiClient, createClient, newRequestId } from "./index";

export interface Page<T> {
  results: T[];
  next_page: number | null;
}

export interface Category {
  id: number;
  name: string;
  name_ru: string;
  name_en: string;
  position: number;
}

export interface User {
  id: number;
  phone: string;
  first_name: string;
  last_name: string;
  is_seller: boolean;
}

/** `init_data` - Telegram ichida ochilganda beriladi: keyingi safar parolsiz kiriladi. */
export interface Credentials {
  phone: string;
  password: string;
  init_data: string;
}

export type ProductStatus = "draft" | "active" | "archived";

export interface ProductCard {
  id: number;
  title: string;
  category: number;
  status: ProductStatus;
  min_price: number;
  old_price: number | null;
  in_stock: boolean;
  thumb: string | null;
}

export interface SellerProductCard extends ProductCard {
  stock: number;
}

export interface Variant {
  id: number;
  size: string;
  color: string;
  price: number;
  old_price: number | null;
  stock: number;
}

export interface ProductImage {
  id: number;
  image: string;
  thumb: string;
  position: number;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  category: number;
  status: ProductStatus;
  min_price: number;
  in_stock: boolean;
  images: ProductImage[];
  variants: Variant[];
  created_at: string;
}

export interface CartVariant extends Variant {
  product_id: number;
  title: string;
  available: boolean;
  thumb: string | null;
}

export type OrderStatus = "new" | "confirmed" | "shipped" | "delivered" | "cancelled";

export interface OrderItem {
  id: number;
  product: number;
  variant: number | null;
  title: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  thumb: string | null;
}

export interface Order {
  id: number;
  number: string;
  status: OrderStatus;
  total: number;
  name: string;
  phone: string;
  address: string;
  comment: string;
  items: OrderItem[];
  created_at: string;
}

export interface Summary {
  new_orders: number;
  today_orders: number;
  today_revenue: number;
  active_products: number;
  low_stock: number;
}

export interface Checkout {
  name: string;
  phone: string;
  address: string;
  comment: string;
  items: { variant_id: number; quantity: number }[];
  expected_total: number;
}

/** Yangi variantda `id` yo'q; `stock` yuborilmasa qoldiq o'zgarmaydi. */
export interface VariantInput {
  id?: number;
  size: string;
  color: string;
  price: number;
  old_price: number | null;
  stock?: number;
}

export interface ProductInput {
  title: string;
  description: string;
  category: number;
  variants: VariantInput[];
}

/** Tasodifiy UUID. `crypto.randomUUID` faqat HTTPS'da bor, shuning uchun o'zimiz yasaymiz. */
export function newUuid(): string {
  const id = newRequestId();
  return [id.slice(0, 8), id.slice(8, 12), id.slice(12, 16), id.slice(16, 20), id.slice(20)].join("-");
}

const V1 = "/api/v1";

function query(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

function json(method: string, body?: unknown, headers: Record<string, string> = {}): RequestInit {
  return { method, headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body ?? {}) };
}

/** Kirish ikkala panel uchun bitta: sotuvchi - `is_seller` huquqi bor akkaunt. */
export function createAuthApi(client: ApiClient = createClient()) {
  const { request } = client;
  const base = `${V1}/auth`;
  return {
    me: () => request<User>(`${base}/me/`),
    login: (body: Credentials) => request<User>(`${base}/login/`, json("POST", body)),
    register: (body: Credentials & { first_name: string; last_name: string }) =>
      request<User>(`${base}/register/`, json("POST", body)),
    telegram: (init_data: string) => request<User>(`${base}/telegram/`, json("POST", { init_data })),
    logout: (init_data: string) => request<null>(`${base}/logout/`, json("POST", { init_data })),
  };
}

export type Ordering = "new" | "cheap" | "expensive";

export function createBuyerApi(client: ApiClient = createClient()) {
  const { request } = client;
  return {
    categories: () => request<Category[]>(`${V1}/categories/`),
    products: (params: { search?: string; category?: number | null; ordering?: Ordering; page?: number }) =>
      request<Page<ProductCard>>(`${V1}/products/${query(params)}`),
    product: (id: number | string) => request<Product>(`${V1}/products/${id}/`),
    cartVariants: (ids: number[]) => request<CartVariant[]>(`${V1}/cart-variants/${query({ ids: ids.join(",") })}`),
    orders: (page = 1) => request<Page<Order>>(`${V1}/orders/${query({ page })}`),
    order: (id: number | string) => request<Order>(`${V1}/orders/${id}/`),
    checkout: (body: Checkout, key: string) =>
      request<Order>(`${V1}/orders/`, json("POST", body, { "Idempotency-Key": key })),
    cancelOrder: (id: number) => request<Order>(`${V1}/orders/${id}/cancel/`, json("POST")),
  };
}

export function createSellerApi(client: ApiClient = createClient()) {
  const { request } = client;
  const base = `${V1}/seller`;
  return {
    summary: () => request<Summary>(`${base}/summary/`),
    categories: () => request<Category[]>(`${base}/categories/`),
    addCategory: (body: Omit<Category, "id">) => request<Category>(`${base}/categories/`, json("POST", body)),
    updateCategory: (id: number, body: Partial<Omit<Category, "id">>) =>
      request<Category>(`${base}/categories/${id}/`, json("PATCH", body)),
    deleteCategory: (id: number) => request<null>(`${base}/categories/${id}/`, { method: "DELETE" }),
    products: (params: { status?: ProductStatus | ""; search?: string; page?: number }) =>
      request<Page<SellerProductCard>>(`${base}/products/${query(params)}`),
    product: (id: number | string) => request<Product>(`${base}/products/${id}/`),
    createProduct: (body: ProductInput) => request<Product>(`${base}/products/`, json("POST", body)),
    updateProduct: (id: number, body: ProductInput) =>
      request<Product>(`${base}/products/${id}/`, json("PATCH", body)),
    setProductStatus: (id: number, status: ProductStatus) =>
      request<Product>(`${base}/products/${id}/status/`, json("POST", { status })),
    deleteProduct: (id: number) => request<null>(`${base}/products/${id}/`, { method: "DELETE" }),
    addImage: (id: number, file: File) => {
      const form = new FormData();
      form.append("images", file);
      return request<Product>(`${base}/products/${id}/images/`, { method: "POST", body: form });
    },
    deleteImage: (id: number) => request<null>(`${base}/images/${id}/`, { method: "DELETE" }),
    makeMainImage: (id: number) => request<null>(`${base}/images/${id}/main/`, { method: "POST" }),
    orders: (params: { status?: OrderStatus | ""; page?: number }) =>
      request<Page<Order>>(`${base}/orders/${query(params)}`),
    order: (id: number | string) => request<Order>(`${base}/orders/${id}/`),
    setOrderStatus: (id: number, status: OrderStatus) =>
      request<Order>(`${base}/orders/${id}/status/`, json("POST", { status })),
  };
}
