import { supabase } from "./client";

export async function getAdminByEmail(email: string) {
  const { data, error } = await supabase.from("admins").select("*").eq("email", email).maybeSingle();
  if (error) throw error;
  return data;
}
