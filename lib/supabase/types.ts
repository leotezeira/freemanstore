export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  position: number;
}

export interface Variant {
  id: string;
  product_id: string;
  color?: string | null;
  size?: string | null;
  sku?: string | null;
  stock: number;
  price: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  price: number;
  compare_price?: number | null;
  active: boolean;
  featured?: boolean | null;
  brand?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  images?: ProductImage[];
  variants?: Variant[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface OrderItem {
  order_id: string;
  variant_id: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'pending' | 'paid' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  status: OrderStatus;
  total: number;
  created_at?: string | null;
  items?: OrderItem[];
}

export interface Admin {
  id: string;
  email: string;
  role?: string | null;
}

export interface Discount {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  expires_at?: string | null;
  active: boolean;
}

export interface CartItem {
  variant_id: string;
  quantity: number;
}

export interface Cart {
  id?: string;
  items: CartItem[];
  updated_at?: string | null;
}

// Compatibility aliases for previous `lib/shopify/types`
export type Image = {
  url: string;
  altText?: string;
  width?: number;
  height?: number;
};

export type ProductOption = {
  id: string;
  name: string;
  values: string[];
};

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
  price: { amount: string; currencyCode: string };
};

export type Menu = { title: string; path: string };

export type CartItemLegacy = any;

export type CartLegacy = any;

