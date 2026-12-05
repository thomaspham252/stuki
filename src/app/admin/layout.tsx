import React, { Suspense } from "react";
import AdminShell from "@/components/admin/admin-shell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]">{children}</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
