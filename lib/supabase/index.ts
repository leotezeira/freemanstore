import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "./client";
import * as productsModule from "./products";
import * as collectionsModule from "./collections";
import * as categoriesModule from "./categories";
import * as cartModule from "./cart";
import * as ordersModule from "./orders";
import type { Product as SBProduct } from "./types";

type Money = { amount: string; currencyCode: string };

function mapImage(image: any, productTitle?: string) {
  const filename = image?.url?.match(/.*\/(.*)\..*/)?.[1] || "";
  return {
    url: image.url,
    altText: image.altText || `${productTitle || ""} - ${filename}`,
    width: image.width || 0,
    height: image.height || 0,
  };
}

function mapProductToShopify(p: SBProduct) {
  const images = (p.images || []).map((img) => mapImage(img, p.name));
  const featured = images[0] || null;
  const variants = (p.variants || []).map((v) => ({
    id: v.id,
    title: v.sku || `${v.color || ""} ${v.size || ""}`.trim() || "Default",
    availableForSale: (v.stock ?? 0) > 0,
    selectedOptions: [
      ...(v.color ? [{ name: "Color", value: v.color }] : []),
      ...(v.size ? [{ name: "Size", value: v.size }] : []),
    ],
    price: { amount: String(v.price), currencyCode: "USD" } as Money,
  }));

  const prices = variants.length
    ? variants.map((v) => Number(v.price.amount))
    : [p.price];

  const min = Math.min(...prices);
  const max = Math.max(...prices);

  return {
    id: p.id,
    handle: p.slug,
    availableForSale: variants.some((v) => v.availableForSale) || true,
    title: p.name,
    description: p.description || "",
    descriptionHtml: p.description || "",
    options: [],
    priceRange: {
      maxVariantPrice: { amount: String(max), currencyCode: "USD" },
      minVariantPrice: { amount: String(min), currencyCode: "USD" },
    },
    variants: { edges: variants.map((node) => ({ node })) },
    featuredImage: featured,
    images: { edges: images.map((node) => ({ node })) },
    seo: { title: p.name, description: p.description || "" },
    tags: [],
    updatedAt: p.updated_at || p.created_at || new Date().toISOString(),
  };
}

export async function getProducts({ query, reverse, sortKey }: { query?: string; reverse?: boolean; sortKey?: string } = {}) {
  if (query) {
    const res = await productsModule.searchProducts(query);
    return res.map(mapProductToShopify);
  }

  const res = await productsModule.getProducts({ limit: 24, offset: 0 });
  return res.map(mapProductToShopify);
}

export async function getProduct(handle: string) {
  const res = await productsModule.getProduct(handle);
  if (!res) return undefined;
  return mapProductToShopify(res as SBProduct);
}

export async function getProductRecommendations(productId: string) {
  const res = await productsModule.getProductRecommendations(productId);
  return res.map(mapProductToShopify);
}

export async function getCollection(handle: string) {
  const col = await collectionsModule.getCollection(handle);
  if (!col) return undefined;
  return {
    handle: col.slug || col.id,
    title: col.name,
    description: col.description || "",
    seo: { title: col.name, description: col.description || "" },
    path: `/search/${col.slug || col.id}`,
    updatedAt: new Date().toISOString(),
  };
}

export async function getCollectionProducts({ collection, reverse, sortKey }: { collection: string; reverse?: boolean; sortKey?: string }) {
  const products = await collectionsModule.getCollectionProducts(collection);
  return products.map(mapProductToShopify);
}

export async function getCollections() {
  const cols = await collectionsModule.getCollections();
  const base = [
    {
      handle: "",
      title: "All",
      description: "All products",
      seo: { title: "All", description: "All products" },
      path: "/search",
      updatedAt: new Date().toISOString(),
    },
  ];

  const mapped = cols.map((c: any) => ({
    handle: c.slug || c.id,
    title: c.name,
    description: c.description || "",
    seo: { title: c.name, description: c.description || "" },
    path: `/search/${c.slug || c.id}`,
    updatedAt: new Date().toISOString(),
  }));

  return [...base, ...mapped];
}

export async function getMenu(handle: string) {
  // simple menu from collections
  const cols = await collectionsModule.getCollections();
  return cols.map((c: any) => ({ title: c.name, path: `/search/${c.slug || c.id}` }));
}

export async function getPage(handle: string) {
  return null;
}

export async function getPages() {
  return [];
}

export async function getCart() {
  // Server-side: check for client cookie cartId
  try {
    const c = cookies();
    const cartId = c.get("cartId")?.value;
    if (!cartId) return undefined;

    const { data, error } = await supabase.from("carts").select(`*, cart_items(*)`).eq("id", cartId).maybeSingle();
    if (error) throw error;
    if (!data) return undefined;

    // Map to ShopifyCart shape
    const lines = (data.cart_items || []).map((item: any) => ({
      id: item.id,
      quantity: item.quantity,
      cost: { totalAmount: { amount: String(item.price * item.quantity), currencyCode: "USD" } },
      merchandise: {
        id: item.variant_id,
        title: item.title || "",
        selectedOptions: item.selected_options || [],
        product: {
          id: item.product_id,
          handle: item.product_handle,
          title: item.product_title,
          featuredImage: item.product_image ? mapImage({ url: item.product_image }, item.product_title) : null,
        },
      },
    }));

    const totalQuantity = lines.reduce((s: number, l: any) => s + l.quantity, 0);
    const totalAmount = lines.reduce((s: number, l: any) => s + Number(l.cost.totalAmount.amount), 0);

    const cart = {
      id: data.id,
      checkoutUrl: "",
      cost: {
        subtotalAmount: { amount: String(totalAmount), currencyCode: "USD" },
        totalAmount: { amount: String(totalAmount), currencyCode: "USD" },
        totalTaxAmount: { amount: "0", currencyCode: "USD" },
      },
      lines: lines,
      totalQuantity,
    };

    return cart;
  } catch (e) {
    console.error(e);
    return undefined;
  }
}

export async function createCart() {
  const client = supabaseAdmin ?? supabase;
  const { data, error } = await client.from("carts").insert({}).select().single();
  if (error) throw error;

  return {
    id: data.id,
    checkoutUrl: "",
    cost: {
      subtotalAmount: { amount: "0", currencyCode: "USD" },
      totalAmount: { amount: "0", currencyCode: "USD" },
      totalTaxAmount: { amount: "0", currencyCode: "USD" },
    },
    lines: [],
    totalQuantity: 0,
  };
}

export async function addToCart(lines: { merchandiseId: string; quantity: number }[]) {
  const client = supabaseAdmin ?? supabase;
  const c = cookies();
  let cartId = c.get("cartId")?.value;

  if (!cartId) {
    const cart = await createCart();
    cartId = cart.id;
    cookies().set("cartId", String(cartId));
  }

  for (const line of lines) {
    const { merchandiseId, quantity } = line;

    // Fetch variant and product info
    const { data: variantData, error: vErr } = await client.from("variants").select("*, product:products(*)").eq("id", merchandiseId).maybeSingle();
    if (vErr) throw vErr;
    if (!variantData) continue;

    const price = variantData.price ?? 0;
    const product = variantData.product || {};

    // Upsert cart item
    const { data: existing } = await client.from("cart_items").select("*").eq("cart_id", cartId).eq("variant_id", merchandiseId).maybeSingle();

    if (existing) {
      await client.from("cart_items").update({ quantity: existing.quantity + quantity }).eq("id", existing.id);
    } else {
      await client.from("cart_items").insert({
        cart_id: cartId,
        variant_id: merchandiseId,
        product_id: product.id,
        quantity,
        price,
        title: product.name,
        product_handle: product.slug,
        product_title: product.name,
        product_image: (product.images && product.images[0]?.url) || null,
      });
    }
  }

  return await getCart();
}

export async function removeFromCart(lineIds: string[]) {
  const client = supabaseAdmin ?? supabase;
  await client.from("cart_items").delete().in("id", lineIds);
  return await getCart();
}

export async function updateCart(lines: { id: string; merchandiseId: string; quantity: number }[]) {
  const client = supabaseAdmin ?? supabase;

  for (const line of lines) {
    if (line.quantity <= 0) {
      await client.from("cart_items").delete().eq("id", line.id);
    } else {
      await client.from("cart_items").update({ quantity: line.quantity }).eq("id", line.id);
    }
  }

  return await getCart();
}

export async function revalidate(req: NextRequest): Promise<NextResponse> {
  // For now, accept and return 200
  return NextResponse.json({ status: 200 });
}
