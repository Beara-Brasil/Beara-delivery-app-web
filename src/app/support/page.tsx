"use client";

import ProtectedRoute from "@/components/protected-route";
import { SupportDesk } from "@/components/support-desk";

/** Atendimento do chat de suporte: só o papel `support`. */
export default function SupportPage() {
  return (
    <ProtectedRoute allowedRoles={["support"]}>
      <SupportDesk />
    </ProtectedRoute>
  );
}
