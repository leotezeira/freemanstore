import { supabase } from "./client";

export async function createOrder(order: any) {
  const { data, error } = await supabase.from("orders").insert(order).select();
  if (error) throw error;
  return data;
}

export async function getOrder(orderId: string) {
  const { data, error } = await supabase.from("orders").select("*, items:order_items(*)").eq("id", orderId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listOrders() {
  const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
