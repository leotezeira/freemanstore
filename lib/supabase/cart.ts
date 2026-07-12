import { supabase, supabaseAdmin } from "./client";
import type { Cart } from "./types";

export async function getCartForUser(userId: string): Promise<Cart | null> {
  if (!supabaseAdmin) throw new Error("Admin client not configured");

  const { data, error } = await supabaseAdmin
    .from("carts")
    .select("*, items:cart_items(*)")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Cart | null;
}

export async function saveCartForUser(userId: string, cart: Cart) {
  if (!supabaseAdmin) throw new Error("Admin client not configured");

  const { data, error } = await supabaseAdmin.from("carts").upsert({ user_id: userId, items: cart.items });
  if (error) throw error;
  return data;
}
