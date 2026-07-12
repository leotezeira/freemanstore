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

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = params.id;
  const { error } = await supabaseAdmin!.from("products").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = params.id;
  const body = await req.json();
  const { data, error } = await supabaseAdmin!.from("products").update(body).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const user = await verifyAdmin(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = params.id;
  const { data, error } = await supabaseAdmin!.from("products").select("*").eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
