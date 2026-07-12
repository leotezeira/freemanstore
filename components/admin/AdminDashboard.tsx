"use client";

import React, { useEffect, useState } from "react";

export default function AdminDashboard({ session }: { session: any }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", slug: "", price: "0", description: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  const token = session?.access_token;

  const fetchProducts = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/products", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...form, price: Number(form.price), images: uploadedImages }),
    });
    setForm({ name: "", slug: "", price: "0", description: "" });
    await fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar producto?")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    await fetchProducts();
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>

      <section className="mb-8">
        <h2 className="font-semibold mb-2">Crear producto</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <input className="w-full rounded border px-2 py-1" placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="w-full rounded border px-2 py-1" placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <input className="w-full rounded border px-2 py-1" placeholder="Precio" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <textarea className="w-full rounded border px-2 py-1" placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div>
            <label className="block mb-1">Imágenes</label>
            <input type="file" accept="image/*" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              const fd = new FormData();
              fd.append('file', file);
              fd.append('bucket', 'public');
              fd.append('folder', 'products');
              const res = await fetch('/api/admin/upload', { method: 'POST', body: fd, headers: { Authorization: `Bearer ${token}` } });
              const json = await res.json();
              if (json?.url) setUploadedImages((s) => [...s, json.url]);
              setUploading(false);
            }} />
            <div className="mt-2 flex gap-2">
              {uploadedImages.map((u) => (
                <img key={u} src={u} alt="uploaded" className="h-16 w-16 object-cover" />
              ))}
            </div>
          </div>
          <div>
            <button className="rounded bg-green-600 px-4 py-2 text-white">Crear</button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-semibold mb-2">Productos</h2>
        {loading ? (
          <div>Cargando...</div>
        ) : (
          <ul className="space-y-2">
            {products.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded border p-2">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-sm text-neutral-500">{p.slug} — ${p.price}</div>
                </div>
                <div>
                  <button className="mr-2 rounded bg-yellow-500 px-3 py-1 text-white">Editar</button>
                  <button onClick={() => handleDelete(p.id)} className="rounded bg-red-600 px-3 py-1 text-white">Eliminar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
