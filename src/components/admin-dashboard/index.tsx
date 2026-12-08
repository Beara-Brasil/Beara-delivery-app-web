"use client";

import { LogOut, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth-provider";
import { useAdminCompanies, useAdminOverview } from "@/hooks/use-admin-dashboard";
import { useDebounce } from "@/hooks/use-debounce";
import { formatCurrency } from "@/utils/format-currency";

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  active: "Ativa",
  blocked: "Bloqueada",
  inactive: "Inativa",
  deleted: "Excluída",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });

/** Painel da plataforma: comissão recebida e empresas cadastradas. */
export function AdminDashboard() {
  const { logout } = useAuth();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim(), 400);

  const period = {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  };
  const overview = useAdminOverview(period);
  const companies = useAdminCompanies({
    ...period,
    search: debouncedSearch || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const cards = [
    {
      label: "Seu lucro (comissão)",
      value: overview.data && formatCurrency(overview.data.commission),
    },
    {
      label: "Volume pago online",
      value: overview.data && formatCurrency(overview.data.onlineVolume),
    },
    { label: "Pedidos pagos online", value: overview.data?.onlineOrders },
    { label: "Empresas cadastradas", value: overview.data?.totalCompanies },
  ];

  const items = companies.data?.items ?? [];
  const totalPages = Math.max(companies.data?.meta.totalPages ?? 1, 1);
  const error = overview.error ?? companies.error;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-6 p-4 pb-24 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Painel admin</h1>
          <p className="text-sm text-muted-foreground">
            Comissão cobrada nos pagamentos online e empresas cadastradas.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              void overview.refetch();
              void companies.refetch();
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </Button>
          <Button variant="outline" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </header>

      <section aria-label="Período" className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="admin-start">De</Label>
          <Input
            id="admin-start"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) => {
              setStartDate(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="admin-end">Até</Label>
          <Input
            id="admin-end"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => {
              setEndDate(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      <section aria-label="Resumo" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="gap-1 p-4">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="text-2xl font-bold">{card.value ?? "-"}</p>
          </Card>
        ))}
      </section>

      <section aria-label="Empresas" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Empresas</h2>
          <Input
            aria-label="Buscar empresa"
            placeholder="Buscar por nome ou CNPJ"
            className="max-w-xs"
            maxLength={100}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Empresa</th>
                <th className="p-3 font-medium">Dono</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Cadastro</th>
                <th className="p-3 text-right font-medium">Volume online</th>
                <th className="p-3 text-right font-medium">Comissão</th>
              </tr>
            </thead>
            <tbody>
              {items.map((company) => (
                <tr key={company.id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{company.tradeName}</p>
                    <p className="text-xs text-muted-foreground">{company.cnpj}</p>
                  </td>
                  <td className="p-3">
                    <p>{company.owner?.name ?? "-"}</p>
                    <p className="text-xs text-muted-foreground">{company.owner?.email}</p>
                  </td>
                  <td className="p-3">
                    <Badge variant="outline">
                      {STATUS_LABELS[company.status] ?? company.status}
                    </Badge>
                  </td>
                  <td className="p-3">{formatDate(company.created_at)}</td>
                  <td className="p-3 text-right">{formatCurrency(company.onlineVolume)}</td>
                  <td className="p-3 text-right font-medium">
                    {formatCurrency(company.commission)}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    {companies.isLoading ? "Carregando..." : "Nenhuma empresa encontrada."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <div className="flex items-center justify-end gap-3 text-sm">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <span>
            Página {page} de {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </div>
      </section>
    </main>
  );
}
