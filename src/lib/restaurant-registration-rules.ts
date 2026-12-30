import { getBirthDateError, onlyNumbers } from '@/utils'

/**
 * Regras do cadastro de restaurante, conferidas ANTES de qualquer envio.
 *
 * O cadastro são duas chamadas: a conta (POST /user) e, depois do código do
 * e-mail, a empresa (POST /company). Dado que só a segunda recusa deixa uma
 * conta criada sem restaurante. Por isso tudo o que o back recusa pelo valor
 * digitado é barrado aqui, com o aviso no campo.
 *
 * Os limites foram lidos no código do back (create-user.input.ts,
 * create-company.input.ts, company.validates.ts). Mudou lá, muda aqui. O que
 * depende do banco (e-mail, telefone ou CNPJ já usado) só o back sabe.
 */

// No back, os dois limites são configuração do banco (DELIVERY_RADIUS_MIN_KM
// e DELIVERY_RADIUS_MAX_KM), sem rota para ler.
export const ACTION_RADIUS_MIN_KM = 1
export const ACTION_RADIUS_MAX_KM = 50

const NAME_MIN_LENGTH = 5
const NAME_MAX_LENGTH = 125
const PHONE_DIGITS = 11
const CNPJ_DIGITS = 14

export interface RestaurantFormData {
  tradeName: string
  legalName: string
  cnpj: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  description: string
  // Raio de atuação/entrega em km (LDMF-467). Só é definido na criação. Vazio
  // usa o padrão de 10 km.
  actionRadius: string
  // Data de nascimento do dono (LDMF-422): a conta é de uma pessoa, e o back
  // exige a data e recusa menor de 18. Só usada ao criar conta nova.
  birthDate: string
}

export type RegistrationField = keyof RestaurantFormData
export type RegistrationErrors = Partial<Record<RegistrationField, string>>

/** Na ordem da tela: o primeiro com erro é o que recebe o foco. */
export const REGISTRATION_FIELDS: { field: RegistrationField; label: string }[] = [
  { field: 'tradeName', label: 'Nome fantasia' },
  { field: 'legalName', label: 'Razão social' },
  { field: 'cnpj', label: 'CNPJ' },
  { field: 'description', label: 'Descrição' },
  { field: 'actionRadius', label: 'Raio de entrega' },
  { field: 'email', label: 'E-mail' },
  { field: 'phone', label: 'Telefone' },
  { field: 'password', label: 'Senha' },
  { field: 'confirmPassword', label: 'Confirmar senha' },
  { field: 'birthDate', label: 'Data de nascimento' },
]

/** Conta como o back: emoji vale 1, e não 2. */
const countCharacters = (value: string) => Array.from(value.replace(/[\uFE0E\uFE0F]/g, '')).length

const getNameError = (value: string, label: string): string | null => {
  const name = value.trim()
  if (!name) return `Preencha ${label}.`
  const length = countCharacters(name)
  if (length < NAME_MIN_LENGTH) return `Use pelo menos ${NAME_MIN_LENGTH} letras.`
  if (length > NAME_MAX_LENGTH) return `Use no máximo ${NAME_MAX_LENGTH} letras.`
  return null
}

const cnpjCheckDigit = (digits: string): number => {
  // Pesos 2 a 9, da direita para a esquerda, recomeçando no 2.
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    sum += Number(digits[digits.length - 1 - i]) * (2 + (i % 8))
  }
  const remainder = sum % 11
  return remainder < 2 ? 0 : 11 - remainder
}

/** 14 números, não todos iguais, com os dois dígitos finais certos. */
export const hasValidCnpjDigits = (value: string): boolean => {
  const cnpj = onlyNumbers(value)
  if (cnpj.length !== CNPJ_DIGITS || /^(\d)\1+$/.test(cnpj)) return false
  return (
    cnpjCheckDigit(cnpj.slice(0, 12)) === Number(cnpj[12]) &&
    cnpjCheckDigit(cnpj.slice(0, 13)) === Number(cnpj[13])
  )
}

const getCnpjError = (value: string): string | null => {
  const cnpj = onlyNumbers(value)
  if (!cnpj) return 'Preencha o CNPJ.'
  if (cnpj.length !== CNPJ_DIGITS) return `O CNPJ tem ${CNPJ_DIGITS} números. Faltam ou sobram números.`
  if (!hasValidCnpjDigits(cnpj)) return 'CNPJ inválido. Confira os números.'
  return null
}

const getActionRadiusError = (value: string): string | null => {
  const radius = value.trim()
  if (!radius) return null
  const km = Number(radius)
  if (!/^\d{1,3}$/.test(radius) || km < ACTION_RADIUS_MIN_KM || km > ACTION_RADIUS_MAX_KM) {
    return `O raio de entrega vai de ${ACTION_RADIUS_MIN_KM} a ${ACTION_RADIUS_MAX_KM} km, sem vírgula.`
  }
  return null
}

const EMAIL_LOCAL_PART = /^[a-z\d!#$%&'*+\-/=?^_`{|}~\u00A1-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]+$/i
const EMAIL_DOMAIN_PART = /^[a-z\d\u00A1-\uFF00](?:[a-z\d\u00A1-\uFF00-]*[a-z\d\u00A1-\uFF00])?$/i
const EMAIL_TLD = /^(?:[a-z\u00A1-\u00A8\u00AA-\uD7FF\uF900-\uFDCF\uFDF0-\uFF00]{2,}|xn[a-z\d-]{2,})$/i
const byteLength = (value: string) => new TextEncoder().encode(value).length

/**
 * Mesma regra de e-mail do back (isEmail do pacote validator). O navegador
 * sozinho aceita "nome@loja", sem o ".com", e o back recusa.
 */
export const isAcceptedEmail = (value: string): boolean => {
  if (value.length > 254) return false
  const at = value.lastIndexOf('@')
  if (at < 1) return false
  const user = value.slice(0, at)
  const domain = value.slice(at + 1)
  if (byteLength(user) > 64 || byteLength(domain) > 254) return false
  const domainParts = domain.split('.')
  return (
    domainParts.length >= 2 &&
    EMAIL_TLD.test(domainParts[domainParts.length - 1]) &&
    domainParts.every((part) => part.length <= 63 && EMAIL_DOMAIN_PART.test(part)) &&
    user.split('.').every((part) => EMAIL_LOCAL_PART.test(part))
  )
}

const getEmailError = (value: string): string | null => {
  const email = value.trim()
  if (!email) return 'Preencha o e-mail.'
  if (!isAcceptedEmail(email)) return 'E-mail inválido. Use o formato nome@email.com.'
  return null
}

const getPhoneError = (value: string): string | null => {
  const phone = onlyNumbers(value)
  if (!phone) return 'Preencha o telefone.'
  if (phone.length !== PHONE_DIGITS) {
    return `Use um celular com DDD: são ${PHONE_DIGITS} números. Ex.: (27) 99999-9999.`
  }
  return null
}

// Só estes contam como símbolo no back. "ç", "é" e "€" não contam.
const PASSWORD_SYMBOL = /[-#!$@£%^&*()_+|~=`{}[\]:";'<>?,./\\ ]/

/** Requisitos que faltam na senha, para a lista embaixo do campo. */
export const getPasswordIssues = (password: string): string[] => {
  const issues: string[] = []
  if (password.length < 6) issues.push('mínimo 6 caracteres')
  if (!/[A-Z]/.test(password)) issues.push('1 letra maiúscula')
  if (!/[a-z]/.test(password)) issues.push('1 letra minúscula')
  if (!/\d/.test(password)) issues.push('1 número')
  if (!PASSWORD_SYMBOL.test(password)) issues.push('1 símbolo (ex.: ! @ #)')
  return issues
}

const getPasswordError = (password: string): string | null => {
  if (!password) return 'Crie uma senha.'
  if (getPasswordIssues(password).length > 0) return 'Por favor, atenda todos os requisitos de senha.'
  return null
}

const getConfirmPasswordError = (password: string, confirmPassword: string): string | null => {
  if (!confirmPassword) return 'Repita a senha.'
  return password === confirmPassword ? null : 'As senhas não coincidem.'
}

/**
 * Todos os erros do formulário, por campo. `newAccount: false` é quem já está
 * logado: sem senha nem data de nascimento, porque a conta já existe.
 */
export const getRegistrationErrors = (
  data: RestaurantFormData,
  { newAccount }: { newAccount: boolean },
): RegistrationErrors => {
  const checks: [RegistrationField, string | null][] = [
    ['tradeName', getNameError(data.tradeName, 'o nome fantasia')],
    ['legalName', getNameError(data.legalName, 'a razão social')],
    ['cnpj', getCnpjError(data.cnpj)],
    ['description', data.description.trim() ? null : 'Escreva uma descrição curta do restaurante.'],
    ['actionRadius', getActionRadiusError(data.actionRadius)],
    ['email', getEmailError(data.email)],
    ['phone', getPhoneError(data.phone)],
  ]
  if (newAccount) {
    checks.push(
      ['password', getPasswordError(data.password)],
      ['confirmPassword', getConfirmPasswordError(data.password, data.confirmPassword)],
      ['birthDate', getBirthDateError(data.birthDate)],
    )
  }

  const errors: RegistrationErrors = {}
  for (const [field, error] of checks) {
    if (error) errors[field] = error
  }
  return errors
}

/** Um erro: o próprio texto dele. Vários: a lista dos campos. */
export const summarizeRegistrationErrors = (errors: RegistrationErrors): string | null => {
  const wrong = REGISTRATION_FIELDS.filter(({ field }) => errors[field])
  if (wrong.length === 0) return null
  if (wrong.length === 1) return errors[wrong[0].field] ?? null
  return `Confira estes campos antes de enviar: ${wrong.map(({ label }) => label).join(', ')}.`
}
