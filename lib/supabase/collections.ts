import { supabase } from "./client";

export async function getCollections() {
  const { data, error } = await supabase.from("collections").select("*");
  if (error) throw error;
  return data;
}

export async function getCollection(collectionId: string) {
  const { data, error } = await supabase.from("collections").select("*").eq("id", collectionId).maybeSingle();
  if (error) throw error;
  return data;
}
