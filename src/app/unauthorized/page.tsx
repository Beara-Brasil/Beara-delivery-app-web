"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUnauthorizedPage } from "@/hooks/use-unauthorized-page";
import { Compass, Home } from "lucide-react";

/**
 * Tela para onde o middleware e o ProtectedRoute mandam quem nao pode abrir
 * uma rota. A mensagem e generica de proposito: nao mostra o nome nem o tipo
 * de conta, nao diz que a pagina existe e nao lista os perfis do sistema
 * (ver docs/decisoes.md).
 */
export default function UnauthorizedPage() {
  const { isAuthenticated, isMounted, handleGoHome, handleLogin } =
    useUnauthorizedPage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-brand-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-20 h-20 bg-brand-100 dark:bg-brand-900 rounded-full flex items-center justify-center mb-4">
            <Compass className="w-10 h-10 text-brand-600 dark:text-brand-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">
            Não foi possível chegar ao destino
          </CardTitle>
          <CardDescription className="text-base mt-2">
            Por favor, entre em contato com o suporte.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleGoHome}
              className="flex-1 bg-gradient-to-r from-brand-500 to-brand-500 hover:from-brand-600 hover:to-brand-600 cursor-pointer"
            >
              <Home className="w-4 h-4 mr-2" />
              Voltar para Home
            </Button>
            {isMounted && !isAuthenticated && (
              <Button
                onClick={handleLogin}
                variant="outline"
                className="flex-1 cursor-pointer"
              >
                Fazer Login
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
