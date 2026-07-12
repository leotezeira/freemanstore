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

export async function POST(req: Request) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const folder = (form.get("folder") as string) || "products";
  const bucket = (form.get("bucket") as string) || "public";

  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const filename = `${folder}/${Date.now()}-${file.name}`;

  const { data, error } = await supabaseAdmin!.storage.from(bucket).upload(filename, buffer, { upsert: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const publicURL = supabaseAdmin!.storage.from(bucket).getPublicUrl(filename).publicURL;

  return NextResponse.json({ url: publicURL });
}
