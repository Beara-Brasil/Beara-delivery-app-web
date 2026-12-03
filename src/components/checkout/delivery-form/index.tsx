"use client";

import { type Dispatch, type ReactNode, type SetStateAction } from "react";

import { toast } from "sonner";

import { DeliveryInfo } from "@/hooks/use-checkout-process";
import { cn } from "@/lib/utils";

import {
  Check,
  Clock,
  CreditCard,
  Info,
  LocateFixed,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Store,
  Truck,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { CheckoutSection } from "@/components/checkout/checkout-ui";
import { AddressCoreFields } from "@/components/profile/delivery-form/address-core-fields";
import type { useAddressEditor } from "@/hooks/use-address-editor";
import type { CoordinateSource } from "@/lib/address-coordinates";
import {
  CHECKOUT_ADDRESS_FIELDS,
  CHECKOUT_FIELD_LABELS,
  type CheckoutField,
  type CheckoutFieldErrors,
} from "@/lib/checkout-validation";
import { Address } from "@/services/api";
import { Restaurant } from "@/stores/cart-store";
import { Coords } from "@/types/restaurant";

type Props = {
  handleInputChange: (field: string, value: string | number) => void;
  applyCoords: (coords: Coords | null, source: CoordinateSource) => void;
  setSelectedAddressId: Dispatch<SetStateAction<string | null>>;
  setAddressMode: Dispatch<SetStateAction<"select" | "new">>;
  handleAddressSelect: (addressId: string) => void;
  setSaveAddress: Dispatch<SetStateAction<boolean>>;
  addressMode: "select" | "new";
  deliveryInfo: DeliveryInfo;
  loadingAddresses: boolean;
  saveAddress: boolean;
  /** Sem endereço padrão, o novo fica salvo como padrão (LDMF-262). */
  newAddressBecomesDefault?: boolean;
  userAddresses: Address[];
  selectedAddressId: string | null;
  orderType: "delivery" | "pickup";
  setOrderType: Dispatch<SetStateAction<"delivery" | "pickup">>;
  restaurant: Restaurant | null;
  hasCpf?: boolean;
  /** Campos que travaram o avanço, com a mensagem de cada um. */
  fieldErrors?: CheckoutFieldErrors;
  /** Núcleo de endereço do endereço novo (LDMF-260). */
  addressEditor: ReturnType<typeof useAddressEditor>;
};

type FieldProps = {
  htmlFor: string;
  label: string;
  optional?: boolean;
  className?: string;
  error?: string;
  children: ReactNode;
};

const fieldLabelClass = "text-sm font-bold text-foreground";
const inputClass =
  "h-11 rounded-xl border-border bg-card text-sm shadow-none focus-visible:border-brand-400 focus-visible:ring-brand-200 sm:text-base";
const inputIconClass =
  "absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground";
const inputErrorClass =
  "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-200 dark:border-red-500";

/** Props do Input de um campo que pode estar faltando. */
function errorProps(field: CheckoutField, error?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${field}-error` : undefined,
  };
}

function Field({
  htmlFor,
  label,
  optional,
  className,
  error,
  children,
}: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={htmlFor} className={fieldLabelClass}>
        {label}{" "}
        {optional && (
          <span className="font-semibold text-muted-foreground">(opcional)</span>
        )}
      </Label>
      {children}
      {error && (
        <p
          id={`${htmlFor}-error`}
          className="text-xs font-semibold text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function DeliveryForm({
  handleInputChange,
  applyCoords,
  setSelectedAddressId,
  setAddressMode,
  handleAddressSelect,
  setSaveAddress,
  addressMode,
  deliveryInfo,
  loadingAddresses,
  userAddresses,
  saveAddress,
  newAddressBecomesDefault = false,
  selectedAddressId,
  orderType,
  setOrderType,
  restaurant,
  hasCpf,
  fieldErrors = {},
  addressEditor,
}: Props) {
  const handleNewAddress = () => {
    setAddressMode((prev) => (prev === "select" ? "new" : "select"));

    if (addressMode === "select") {
      setSelectedAddressId(null);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Localização indisponível neste dispositivo.");
      return;
    }

    // Só aqui, no toque do cliente. O GPS diz onde ele está agora, que nem
    // sempre é o endereço que ele está cadastrando - por isso nunca roda
    // sozinho, e quando roda vale como gesto explícito (prioridade máxima).
    navigator.geolocation.getCurrentPosition(
      (position) => {
        applyCoords(
          {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          "manual",
        );
        toast.success("Localização capturada.");
      },
      () => {
        toast.error("Nao foi possivel capturar sua localização .");
      },
    );
  };

  const shouldShowNewAddress =
    !loadingAddresses && (addressMode === "new" || userAddresses.length === 0);

  // Endereço salvo selecionado, mas incompleto: os campos dele não aparecem
  // na tela, então o aviso tem de dizer o que falta e como sair dali.
  const missingInSavedAddress = CHECKOUT_ADDRESS_FIELDS.filter(
    (field) => fieldErrors[field],
  ).map((field) => CHECKOUT_FIELD_LABELS[field]);
  const showSavedAddressWarning =
    orderType === "delivery" &&
    !shouldShowNewAddress &&
    !loadingAddresses &&
    missingInSavedAddress.length > 0;

  return (
    <form className="space-y-4">
      <div
        role="group"
        aria-label="Como receber o pedido"
        className="grid grid-cols-2 gap-1 rounded-2xl border border-border/70 bg-card p-1.5 shadow-[0_8px_30px_rgba(16,18,22,.05)]"
      >
        {(
          [
            { value: "delivery", label: "Entrega", icon: Truck },
            { value: "pickup", label: "Retirar no local", icon: Store },
          ] as const
        ).map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setOrderType(value)}
            aria-pressed={orderType === value}
            className={cn(
              "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors",
              orderType === value
                ? "bg-brand-50 text-brand-700 ring-1 ring-brand-500 dark:bg-brand-950/40 dark:text-brand-300"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <CheckoutSection
        icon={orderType === "pickup" ? User : Truck}
        title={`Dados de ${orderType === "pickup" ? "contato" : "entrega"}`}
        subtitle="Confirme suas informações"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field htmlFor="name" label="Nome completo" error={fieldErrors.name}>
            <div className="relative">
              <User className={inputIconClass} />
              <Input
                id="name"
                placeholder="Seu nome completo"
                value={deliveryInfo.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                className={cn(
                  inputClass,
                  "pl-11",
                  fieldErrors.name && inputErrorClass,
                )}
                {...errorProps("name", fieldErrors.name)}
              />
            </div>
          </Field>

          <Field htmlFor="phone" label="Telefone" error={fieldErrors.phone}>
            <div className="relative">
              <Phone className={inputIconClass} />
              <Input
                id="phone"
                placeholder="(11) 99999-9999"
                value={deliveryInfo.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                className={cn(
                  inputClass,
                  "pl-11",
                  fieldErrors.phone && inputErrorClass,
                )}
                {...errorProps("phone", fieldErrors.phone)}
              />
            </div>
          </Field>

          {!hasCpf && (
            <Field
              htmlFor="cpf"
              label="CPF (opcional)"
              className="md:col-span-2"
              error={fieldErrors.cpf}
            >
              <div className="relative">
                <CreditCard className={inputIconClass} />
                <Input
                  id="cpf"
                  placeholder="000.000.000-00"
                  value={deliveryInfo.cpf || ""}
                  onChange={(e) => handleInputChange("cpf", e.target.value)}
                  maxLength={14}
                  className={cn(
                    inputClass,
                    "pl-11",
                    fieldErrors.cpf && inputErrorClass,
                  )}
                  {...errorProps("cpf", fieldErrors.cpf)}
                />
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Opcional. Se informar, ele fica salvo na sua conta.
              </p>
            </Field>
          )}

          {hasCpf && (
            <p
              role="status"
              className="md:col-span-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              CPF já validado na sua conta. Pode prosseguir com o pedido.
            </p>
          )}
        </div>
      </CheckoutSection>

      {orderType === "delivery" && (
        <CheckoutSection
          icon={MapPin}
          title="Endereço de entrega"
          actions={
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleUseLocation}
                className="h-9 rounded-xl px-2.5 text-sm font-bold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:text-brand-700 dark:hover:text-brand-400"
              >
                <LocateFixed className="h-4 w-4" />
                Usar localização
              </Button>

              {!loadingAddresses && userAddresses.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleNewAddress}
                  className="h-9 rounded-xl border-border px-3 text-sm font-bold text-foreground hover:border-brand-300 dark:hover:border-brand-700 hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:text-brand-700 dark:hover:text-brand-400"
                >
                  <Plus className="h-4 w-4" />
                  {addressMode === "select"
                    ? "Novo endereço"
                    : "Meus endereços"}
                </Button>
              )}
            </>
          }
        >
          {loadingAddresses && (
            <div className="grid gap-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          )}

          {!loadingAddresses &&
            addressMode === "select" &&
            userAddresses.length > 0 && (
              <div className="grid gap-3">
                {userAddresses.map((address) => {
                  const isSelected = selectedAddressId === address.id;

                  return (
                    <button
                      key={address.id}
                      type="button"
                      onClick={() => handleAddressSelect(address.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-colors",
                        isSelected
                          ? "border-brand-500 bg-brand-50 shadow-[0_4px_14px_var(--tw-shadow-color)] shadow-brand-500/10 dark:bg-brand-950/40"
                          : "border-border bg-card hover:border-brand-300 dark:hover:border-brand-700 hover:bg-muted/50",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          isSelected
                            ? "border-brand-500 bg-brand-500 text-white"
                            : "border-border bg-card text-transparent",
                        )}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-bold text-foreground">
                          {address.street}, {address.number}
                        </span>
                        <span className="mt-1 block text-sm font-medium text-muted-foreground">
                          {address.neighborhood} - {address.city}/
                          {address.state}
                        </span>
                        <span className="mt-0.5 block text-xs font-medium text-muted-foreground">
                          CEP {address.zipCode}
                          {address.complement ? ` · ${address.complement}` : ""}
                        </span>
                      </span>

                      {address.isDefault && (
                        <span className="shrink-0 rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
                          Padrão
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

          {showSavedAddressWarning && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
            >
              Este endereço está incompleto (falta{" "}
              {missingInSavedAddress.join(", ")}). Escolha outro ou toque em
              &quot;Novo endereço&quot;.
            </div>
          )}

          {shouldShowNewAddress && (
            <div className="space-y-3">
              {userAddresses.length === 0 && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Preencha os dados abaixo para entregar este pedido.
                </div>
              )}

              {/* Mesmos campos do perfil: CEP → Estado → Cidade → Bairro →
                  Rua → Número, complemento, referência e o pino. */}
              <AddressCoreFields
                addressForm={addressEditor.addressForm}
                applyCoords={addressEditor.applyCoords}
                addressCoords={addressEditor.addressCoords}
                isLoadingCep={addressEditor.isLoadingCep}
                zipCodeHint={addressEditor.zipCodeHint}
                neighborhoodOptions={addressEditor.neighborhoodOptions}
                isLocatingPin={addressEditor.isLocatingPin}
                stateOptions={addressEditor.stateOptions}
                cityOptions={addressEditor.cityOptions}
                isLoadingCities={addressEditor.isLoadingCities}
                citiesError={addressEditor.citiesError}
                fieldLocks={addressEditor.fieldLocks}
                onStateChange={addressEditor.changeState}
                onCityChange={addressEditor.changeCity}
                onNeighborhoodChange={addressEditor.changeNeighborhood}
                isOtherNeighborhood={addressEditor.isOtherNeighborhood}
                isLoadingNeighborhoods={addressEditor.isLoadingNeighborhoods}
                onSelectOtherNeighborhood={addressEditor.selectOtherNeighborhood}
                onOtherNeighborhoodChange={addressEditor.changeOtherNeighborhood}
                isSearchingAddress={addressEditor.isSearchingAddress}
                addressNotFound={addressEditor.addressNotFound}
                streetSuggestion={addressEditor.streetSuggestion}
                onAcceptStreetSuggestion={addressEditor.acceptStreetSuggestion}
                onDismissStreetSuggestion={addressEditor.dismissStreetSuggestion}
                pinZoom={addressEditor.pinZoom}
                pinRecenterKey={addressEditor.pinRecenterKey}
                showReference
                collapseOptionalFields
                showDefaultOption={false}
              />

              {newAddressBecomesDefault ? (
                <p className="pt-1 text-xs text-muted-foreground">
                  Este endereço fica salvo como o seu endereço padrão.
                </p>
              ) : (
                <div className="flex items-center gap-2 pt-1">
                  <Checkbox
                    id="saveAddress"
                    checked={saveAddress}
                    onCheckedChange={(checked) =>
                      setSaveAddress(Boolean(checked))
                    }
                    className="rounded-md border-border data-[state=checked]:bg-brand-500"
                  />
                  <Label
                    htmlFor="saveAddress"
                    className="cursor-pointer text-xs font-semibold text-foreground"
                  >
                    Salvar este endereço para pedidos futuros
                  </Label>
                </div>
              )}
            </div>
          )}
        </CheckoutSection>
      )}

      {orderType === "pickup" && (
        <CheckoutSection
          icon={Store}
          title="Retirada no local"
          subtitle="Você busca o pedido no restaurante"
        >
          <div className="flex items-start gap-3 rounded-xl bg-brand-50 dark:bg-brand-950/40 p-4">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-brand-900 dark:text-brand-300">
                {restaurant?.name || "Restaurante"}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-brand-700 dark:text-brand-400">
                {restaurant?.address || "Endereço disponível apos confirmação"}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                <Clock className="h-3.5 w-3.5" />
                Pronto em cerca de 20-30 min
              </p>
            </div>
          </div>
        </CheckoutSection>
      )}
    </form>
  );
}
