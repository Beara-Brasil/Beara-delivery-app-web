"use client";

import { BirthDateInput } from "@/components/birth-date-input";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRestaurantRegistration } from "@/hooks/use-restaurant-registration";
import {
  ACTION_RADIUS_MAX_KM,
  ACTION_RADIUS_MIN_KM,
  REGISTRATION_FIELDS,
  type RegistrationErrors,
  type RegistrationField,
} from "@/lib/restaurant-registration-rules";
import { formatCnpj, formatPhoneDisplay } from "@/utils";
import { CheckCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

// Campos no tom da identidade Beara Delivery (variáveis --bd-* do theme.css).
const fieldClass =
  "h-12 rounded-xl border-2 border-(--bd-field-line) bg-(--bd-surface) text-(--bd-ink) placeholder:text-(--bd-faint) focus-visible:border-(--bd-accent) focus-visible:ring-0 transition-colors";
const labelClass = "text-sm font-semibold text-(--bd-ink) cursor-pointer";
const hintClass = "text-xs text-(--bd-muted)";
const okClass = "flex items-center gap-1 text-xs font-semibold text-(--bd-ready-text)";
const errorClass = "text-xs text-red-700 dark:text-red-300";
const invalidClass = "aria-invalid:border-red-600 aria-invalid:focus-visible:border-red-600";

function FieldError({ field, errors }: { field: RegistrationField; errors: RegistrationErrors }) {
  if (!errors[field]) return null;
  return (
    <p id={`${field}-error`} className={`${errorClass} font-semibold`}>
      {errors[field]}
    </p>
  );
}

/** Leva ao primeiro campo com erro, no meio da tela (o topo é fixo). */
function focusFirstInvalidField(errors: RegistrationErrors) {
  const first = REGISTRATION_FIELDS.find(({ field }) => errors[field]);
  const input = first && document.getElementById(first.field);
  input?.scrollIntoView?.({ block: "center" });
  input?.focus({ preventScroll: true });
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    // O <legend> nativo quebra a borda e abre um vão: fica só para leitor de
    // tela, e o título visível é um texto comum.
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 border-t border-(--bd-line) p-0 pt-6 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <p className="bd-mono m-0 text-[13px] text-(--bd-accent) uppercase" aria-hidden>
        {title}
      </p>
      {children}
    </fieldset>
  );
}

function Field({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2">{children}</div>;
}

export function RegisterForm() {
  const {
    isLoggedIn,
    canRegisterOnAccount,
    accountLabel,
    registerData,
    handleInputChange,
    handleFieldBlur,
    fieldErrors,
    visibleErrors,
    passwordErrors,
    passwordMatch,
    isLoading,
    submitMessage,
    handleSubmit,
    step,
    verificationCode,
    handleVerificationCodeChange,
    handleCodeSubmit,
  } = useRestaurantRegistration();

  // Aceite dos termos e da política (LDMF-281). Só trava o envio na tela: o
  // backend não tem campo pra guardar o aceite, então não vai no corpo.
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // O formulário é longo e o cartão do código é curto: sem rolar, a tela
  // ficava no fim da página, com o título escondido atrás do cabeçalho.
  const codeCardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step === "code") codeCardRef.current?.scrollIntoView?.({ block: "start" });
  }, [step]);

  // Do código de volta ao formulário só acontece com recusa: sem rolar, a
  // mensagem ficava no fim do formulário, fora da tela.
  const messageRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === "code" && step === "form") {
      messageRef.current?.scrollIntoView?.({ block: "center" });
    }
    previousStep.current = step;
  }, [step]);

  // Aviso, borda vermelha e leitura em voz alta do erro, iguais em todo campo.
  const errorProps = (field: RegistrationField, hintId?: string) => ({
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      // Saindo do campo pelo toque no botão, quem mostra os erros é o envio: o
      // aviso entrando agora empurraria o botão e o toque se perdia.
      if ((event.relatedTarget as HTMLButtonElement | null)?.type === "submit") return;
      handleFieldBlur(field);
    },
    "aria-invalid": visibleErrors[field] ? true : undefined,
    "aria-describedby":
      [hintId, visibleErrors[field] && `${field}-error`].filter(Boolean).join(" ") || undefined,
  });

  const messageBox = submitMessage && (
    <div
      ref={messageRef}
      role={submitMessage.type === "error" ? "alert" : "status"}
      className={`rounded-xl border-2 p-4 text-sm ${
        submitMessage.type === "success"
          ? "border-(--bd-ready-line) bg-(--bd-ready-bg) text-(--bd-ready-text)"
          : "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
      }`}
    >
      {submitMessage.text}
    </div>
  );

  // Etapa do código (LDMF-570): a conta nova nasce pendente no back e só
  // entra depois do código enviado por e-mail.
  if (step === "code") {
    return (
      <div
        ref={codeCardRef}
        className="flex scroll-mt-24 flex-col gap-6 rounded-[24px] border border-(--bd-line) bg-(--bd-surface) p-5 shadow-[0_40px_80px_-40px_var(--bd-shadow)] sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <h2 className="bd-display m-0 text-[28px] leading-tight font-extrabold tracking-[-.02em]">
            Confirme seu e-mail
          </h2>
          <p className="m-0 text-[15px] leading-normal text-(--bd-muted)">
            Enviamos um código de 6 dígitos para{" "}
            <strong className="break-all text-(--bd-ink)">{registerData.email}</strong>. Digite-o
            para terminar o cadastro do restaurante.
          </p>
        </div>

        <form onSubmit={(event) => void handleCodeSubmit(event)} className="flex flex-col gap-6">
          <Field>
            <Label htmlFor="verificationCode" className={labelClass}>
              Código de verificação
            </Label>
            <Input
              id="verificationCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={verificationCode}
              onChange={(e) => handleVerificationCodeChange(e.target.value)}
              maxLength={6}
              aria-describedby="verificationCode-hint"
              className={`${fieldClass} bd-mono text-center text-lg tracking-[.4em]`}
              required
            />
            <p id="verificationCode-hint" className={hintClass}>
              Não achou? Confira a caixa de spam. Se sair desta página, entre com
              seu e-mail e senha: o login pede o código, e depois é só voltar
              aqui para cadastrar o restaurante.
            </p>
          </Field>

          {messageBox}

          <button
            type="submit"
            disabled={verificationCode.length !== 6 || isLoading}
            className="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-(--bd-cta-bg) px-6 text-lg font-semibold text-(--bd-cta-fg) transition-colors hover:bg-(--bd-cta-hover) disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                Confirmando...
              </>
            ) : (
              "Confirmar e cadastrar restaurante"
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 rounded-[24px] border border-(--bd-line) bg-(--bd-surface) p-5 shadow-[0_40px_80px_-40px_var(--bd-shadow)] sm:p-8">
      <div className="flex flex-col gap-2">
        <h2 className="bd-display m-0 text-[28px] leading-tight font-extrabold tracking-[-.02em]">
          Dados do cadastro
        </h2>
        <p className="m-0 text-[15px] leading-normal text-(--bd-muted)">
          {isLoggedIn
            ? "Preencha os dados do restaurante. Ele será cadastrado na sua conta, sem criar outra."
            : "Preencha os dados abaixo para criar sua conta e cadastrar seu restaurante. Depois, é só entrar para acessar o painel."}
        </p>
      </div>

      {/* Logado: a empresa vai pra conta atual (LDMF-295). Staff ou dono já
          têm restaurante - aí só explica, sem formulário útil. */}
      {isLoggedIn && (
        <div
          className={
            canRegisterOnAccount
              ? "rounded-xl border border-(--bd-line) bg-(--bd-bg) px-4 py-3 text-sm"
              : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
          }
        >
          {canRegisterOnAccount ? (
            <>
              Cadastrando o restaurante na conta{" "}
              <strong className="break-all">{accountLabel}</strong>. Depois do
              cadastro, você vai entrar de novo para acessar o painel.
            </>
          ) : (
            "Sua conta já está ligada a um restaurante. Para cadastrar outro, use uma conta de cliente."
          )}
        </div>
      )}

      {/* noValidate: o aviso do navegador mostra um campo por vez e não conhece
          as regras do back. Quem confere é o hook, todos os campos juntos. */}
      <form
        noValidate
        onSubmit={(event) => {
          if (!acceptedTerms) {
            event.preventDefault();
            return;
          }
          void handleSubmit(event);
          focusFirstInvalidField(fieldErrors);
        }}
        className="flex flex-col gap-6"
      >
        <FormSection title="Restaurante">
          <Field>
            <Label htmlFor="tradeName" className={labelClass}>
              Nome fantasia
            </Label>
            <Input
              id="tradeName"
              type="text"
              placeholder="Ex: Pizzaria do João"
              value={registerData.tradeName}
              onChange={(e) => handleInputChange("tradeName", e.target.value)}
              {...errorProps("tradeName")}
              className={`${fieldClass} ${invalidClass}`}
              required
            />
            <FieldError field="tradeName" errors={visibleErrors} />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field>
              <Label htmlFor="legalName" className={labelClass}>
                Razão social
              </Label>
              <Input
                id="legalName"
                type="text"
                placeholder="Ex: Pizzaria do João LTDA"
                value={registerData.legalName}
                onChange={(e) => handleInputChange("legalName", e.target.value)}
                {...errorProps("legalName")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              <FieldError field="legalName" errors={visibleErrors} />
            </Field>

            <Field>
              <Label htmlFor="cnpj" className={labelClass}>
                CNPJ
              </Label>
              <Input
                id="cnpj"
                type="text"
                inputMode="numeric"
                placeholder="00.000.000/0000-00"
                value={registerData.cnpj}
                onChange={(e) => handleInputChange("cnpj", formatCnpj(e.target.value))}
                maxLength={18}
                {...errorProps("cnpj")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              <FieldError field="cnpj" errors={visibleErrors} />
            </Field>
          </div>

          <Field>
            <Label htmlFor="description" className={labelClass}>
              Descrição do restaurante
            </Label>
            <Input
              id="description"
              type="text"
              placeholder="Ex: Pizzaria especializada em massas artesanais"
              value={registerData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              {...errorProps("description")}
              className={`${fieldClass} ${invalidClass}`}
              required
            />
            <FieldError field="description" errors={visibleErrors} />
          </Field>

          <Field>
            <Label htmlFor="actionRadius" className={labelClass}>
              Raio de entrega (km)
            </Label>
            <Input
              id="actionRadius"
              type="text"
              inputMode="numeric"
              placeholder="Ex: 10"
              value={registerData.actionRadius}
              onChange={(e) =>
                handleInputChange("actionRadius", e.target.value.replace(/\D/g, "").slice(0, 3))
              }
              {...errorProps("actionRadius", "actionRadius-hint")}
              className={`${fieldClass} ${invalidClass}`}
            />
            <FieldError field="actionRadius" errors={visibleErrors} />
            <p id="actionRadius-hint" className={hintClass}>
              Distância máxima de entrega: de {ACTION_RADIUS_MIN_KM} a {ACTION_RADIUS_MAX_KM} km. Em
              branco, fica 10 km.
            </p>
          </Field>
        </FormSection>

        <FormSection title="Contato">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field>
              <Label htmlFor="email" className={labelClass}>
                E-mail
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="restaurante@email.com"
                value={registerData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                {...errorProps("email")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              <FieldError field="email" errors={visibleErrors} />
            </Field>

            <Field>
              <Label htmlFor="phone" className={labelClass}>
                Telefone
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="(00) 00000-0000"
                value={registerData.phone}
                onChange={(e) => handleInputChange("phone", formatPhoneDisplay(e.target.value))}
                maxLength={15}
                {...errorProps("phone")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              <FieldError field="phone" errors={visibleErrors} />
            </Field>
          </div>
        </FormSection>

        {!isLoggedIn && (
          <FormSection title="Acesso do responsável">
            <Field>
              <Label htmlFor="password" className={labelClass}>
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Digite uma senha forte"
                value={registerData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                isPasswordVisible={showPassword}
                onTogglePasswordVisibility={() => setShowPassword((prev) => !prev)}
                {...errorProps("password")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              {!registerData.password && <FieldError field="password" errors={visibleErrors} />}
              {registerData.password && (
                <div id="password-error" className="flex flex-col gap-1">
                  {passwordErrors.length === 0 ? (
                    <p className={okClass}>
                      <CheckCircle className="size-3.5" aria-hidden />
                      Senha forte
                    </p>
                  ) : (
                    passwordErrors.map((error) => (
                      <p key={error} className={errorClass}>
                        {error}
                      </p>
                    ))
                  )}
                </div>
              )}
            </Field>

            <Field>
              <Label htmlFor="confirmPassword" className={labelClass}>
                Confirmar senha
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Digite a senha novamente"
                value={registerData.confirmPassword}
                onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                isPasswordVisible={showPassword}
                showPasswordToggle={false}
                {...errorProps("confirmPassword")}
                className={`${fieldClass} ${invalidClass}`}
                required
              />
              {!registerData.confirmPassword && <FieldError field="confirmPassword" errors={visibleErrors} />}
              {registerData.confirmPassword &&
                (passwordMatch ? (
                  <p className={okClass}>
                    <CheckCircle className="size-3.5" aria-hidden />
                    Senhas coincidem
                  </p>
                ) : (
                  <p id="confirmPassword-error" className={errorClass}>
                    Senhas não coincidem
                  </p>
                ))}
            </Field>

            <Field>
              <Label htmlFor="birthDate" className={labelClass}>
                Data de nascimento do responsável
              </Label>
              <BirthDateInput
                id="birthDate"
                value={registerData.birthDate}
                onChange={(value) => handleInputChange("birthDate", value)}
                error={fieldErrors.birthDate}
                showIncompleteError={Boolean(visibleErrors.birthDate)}
                className={fieldClass}
              />
            </Field>
          </FormSection>
        )}

        <div className="flex items-start gap-3">
          <Checkbox
            id="acceptTerms"
            checked={acceptedTerms}
            onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
            className="mt-0.5 size-5 rounded-md border-2 border-(--bd-accent) data-[state=checked]:bg-(--bd-accent) data-[state=checked]:text-(--bd-surface)"
          />
          <Label htmlFor="acceptTerms" className="text-sm leading-snug font-medium text-(--bd-ink)">
            <span>
              {isLoggedIn ? "Li" : "Tenho 18 anos ou mais e li"} e aceito os{" "}
              <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-(--bd-accent) underline">
                Termos de uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-(--bd-accent) underline">
                Política de privacidade
              </Link>
              .
            </span>
          </Label>
        </div>

        {messageBox}

        <button
          type="submit"
          disabled={!acceptedTerms || isLoading || (isLoggedIn && !canRegisterOnAccount)}
          className="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-(--bd-cta-bg) px-6 text-lg font-semibold text-(--bd-cta-fg) transition-colors hover:bg-(--bd-cta-hover) disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              Cadastrando...
            </>
          ) : (
            "Cadastrar restaurante"
          )}
        </button>

        <p className="m-0 text-center text-sm text-(--bd-muted)">
          Já possui cadastro?{" "}
          <Link href="/?openAuth=true" className="font-semibold text-(--bd-accent) hover:underline">
            Fazer login
          </Link>
        </p>
      </form>
    </div>
  );
}
