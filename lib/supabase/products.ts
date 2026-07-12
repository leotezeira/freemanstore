import { supabase } from "./client";
import type { Product } from "./types";

type GetProductsOptions = { limit?: number; offset?: number };

export async function getProducts({ limit = 12, offset = 0 }: GetProductsOptions = {}): Promise<Product[]> {
  const start = offset;
  const end = offset + limit - 1;

  const { data, error } = await supabase
    .from("products")
    .select(`*, product_images(*), variants(*)`)
    .eq("active", true)
    .range(start, end);

  if (error) {
    throw error;
  }

  return (data as unknown) as Product[];
}

export async function getProduct(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select(`*, product_images(*), variants(*)`)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;

  return (data as unknown) as Product | null;
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(`*, product_images(*), variants(*)`)
    .eq("active", true)
    .eq("featured", true)
    .limit(limit);

  if (error) throw error;

  return (data as unknown) as Product[];
}

export async function searchProducts(query: string, limit = 12): Promise<Product[]> {
  if (!query) return [];

  const ilike = `%${query}%`;

  const { data, error } = await supabase
    .from("products")
    .select(`*, product_images(*), variants(*)`)
    .or(`name.ilike.${ilike},description.ilike.${ilike}`)
    .eq("active", true)
    .limit(limit);

  if (error) throw error;

  return (data as unknown) as Product[];
}

export async function getProductRecommendations(productId: string, limit = 4): Promise<Product[]> {
  // Simple recommendation: same brand
  const { data: productData, error: pErr } = await supabase
    .from("products")
    .select("brand")
    .eq("id", productId)
    .maybeSingle();

  if (pErr) throw pErr;
  if (!productData?.brand) return [];

  const { data, error } = await supabase
    .from("products")
    .select(`*, product_images(*), variants(*)`)
    .eq("brand", productData.brand)
    .neq("id", productId)
    .limit(limit);

  if (error) throw error;

  return (data as unknown) as Product[];
}
