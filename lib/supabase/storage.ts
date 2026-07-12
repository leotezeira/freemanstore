import { supabase } from "./client";

export async function uploadProductImage(bucket: string, filePath: string, file: File | Buffer) {
  const { data, error } = await supabase.storage.from(bucket).upload(filePath, file as any, { upsert: true });
  if (error) throw error;
  return data;
}

export function getPublicUrl(bucket: string, path: string) {
  return supabase.storage.from(bucket).getPublicUrl(path).publicURL;
}
