import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";

export default async function PantryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: pantry } = await supabase.from("pantries").select("id, nombre").eq("id", id).single();

  if (!pantry) {
    notFound();
  }

  const { data: profile } = await supabase.from("profiles").select("nombre").eq("id", user.id).single();
  const userInitial = (profile?.nombre ?? user.email ?? "?").trim().charAt(0).toUpperCase();

  return (
    <AppShell pantryId={pantry.id} pantryName={pantry.nombre} userInitial={userInitial}>
      {children}
    </AppShell>
  );
}
