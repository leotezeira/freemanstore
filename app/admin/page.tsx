"use client";

import React, { useEffect, useState } from "react";
import supabase from "lib/supabase/client";
import AdminDashboard from "components/admin/AdminDashboard";
import LoginForm from "components/admin/LoginForm";

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
    };

    getSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, data) => {
      setSession(data.session);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) return <div className="p-8">Cargando...</div>;

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <h1 className="text-2xl font-bold mb-4">Admin Sign In</h1>
        <LoginForm onSignIn={(s) => setSession(s)} />
      </div>
    );
  }

  return <AdminDashboard session={session} />;
}
