import { cookies } from "next/headers";

import { BearDeliveryAppPage } from "@/components/home-page/home-page-wrapper";

export default async function BearDeliveryApp() {
  const cookieStore = await cookies();
  const raw = cookieStore.get("userLocation")?.value;

  let userLocation = null;

  try {
    userLocation = raw ? JSON.parse(raw) : null;
  } catch {
    // Cookie inválido: a home abre sem localização. Não loga o erro, que traz
    // trecho do endereço digitado pelo cliente (LDMF-554).
  }

  return <BearDeliveryAppPage initialLocation={userLocation} />;
}
