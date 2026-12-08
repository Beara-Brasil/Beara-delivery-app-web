"use client";

import { AdminDashboard } from "@/components/admin-dashboard";
import ProtectedRoute from "@/components/protected-route";

/** Painel da plataforma: só o papel `admin`. */
export default function AdminPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
