import { NextResponse } from "next/server";
import { supabaseAdmin } from "lib/supabase/client";

async function verifyAdmin(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.split(" ")[1] : null;
  if (!token) return null;

  if (!supabaseAdmin) return null;

  const { data: userResult, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userResult?.user) return null;

  const email = userResult.user.email;
  const { data: admin } = await supabaseAdmin.from("admins").select("*").eq("email", email).maybeSingle();
  if (!admin) return null;

  return userResult.user;
}

export async function GET(req: Request) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabaseAdmin!.from("products").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, slug, price, description, active = true, brand = null, images = [] } = body;

  const { data, error } = await supabaseAdmin!.from("products").insert([{ name, slug, price, description, active, brand }]).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Insert images if any
  if (images && images.length && data?.id) {
    const imgs = images.map((url: string, i: number) => ({ product_id: data.id, url, position: i }));
    await supabaseAdmin!.from("product_images").insert(imgs);
  }

  return NextResponse.json(data);
}
