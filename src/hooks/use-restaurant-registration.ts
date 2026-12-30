import {
  getPasswordIssues,
  getRegistrationErrors,
  summarizeRegistrationErrors,
  type RegistrationErrors,
  type RegistrationField,
  type RestaurantFormData,
} from '@/lib/restaurant-registration-rules'
import { apiService, type RawAuthUser } from '@/services/api'
import { useAuthStore } from '@/stores'
import { normalizeAuthUser } from '@/stores/auth-store'
import { onlyNumbers } from '@/utils'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface SubmitMessage {
  type: 'success' | 'error'
  text: string
}

type RegistrationStep = 'form' | 'code'

// Recusa clara do POST /company: o back leu os dados e não gravou nada. Queda,
// timeout e erro 5xx ficam de fora, porque a empresa pode ter sido gravada.
const COMPANY_REFUSED_STATUSES = [400, 409, 422]

// O texto em volta já põe o ponto, e a mensagem do back terminada em ponto
// virava "sistema.." (LDMF-601).
const withoutFinalDot = (message: string) => message.replace(/[.!\s]+$/, '')

/**
 * Hook para gerenciar registro de restaurante
 * Inclui: validação de formulário, senha, submissão
 */
export const useRestaurantRegistration = () => {
  const router = useRouter()

  // Logado como cliente, a empresa é criada na própria conta (LDMF-295):
  // sem POST /auth/register, que criaria outra conta e hoje falha sem CPF
  // (LDMF-291). POST /company aceita client e promove a conta pra owner
  // (company.md). Outra role já é staff ou dono - não cadastra por aqui.
  const authUser = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const storeLogin = useAuthStore((state) => state.login)
  const storeLogout = useAuthStore((state) => state.logout)
  const isLoggedIn = isAuthenticated && !!authUser
  const canRegisterOnAccount = isLoggedIn && authUser?.role === 'client'
  const [isLoading, setIsLoading] = useState(false)
  const [registerData, setRegisterData] = useState<RestaurantFormData>({
    tradeName: '',
    legalName: '',
    cnpj: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    description: '',
    actionRadius: '10',
    birthDate: '',
  })

  // Etapa do código (LDMF-570): a conta nova nasce `pending` no back e só
  // entra depois do código enviado por e-mail (POST /user/complet).
  const [step, setStep] = useState<RegistrationStep>('form')
  const [verificationCode, setVerificationCode] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<string[]>([])
  const [passwordMatch, setPasswordMatch] = useState(true)
  const [submitMessage, setSubmitMessage] = useState<SubmitMessage | null>(null)
  // Campos de onde a pessoa já saiu e se ela já tentou enviar: decidem quando
  // o aviso aparece, para não acusar erro no meio da digitação.
  const [touchedFields, setTouchedFields] = useState<ReadonlySet<RegistrationField>>(new Set())
  const [submitAttempted, setSubmitAttempted] = useState(false)

  // Contato da empresa começa com o da conta - dá pra trocar, a doc só exige
  // que exista (company.md: email e phone obrigatórios).
  useEffect(() => {
    if (!canRegisterOnAccount || !authUser) return
    setRegisterData((prev) => ({
      ...prev,
      email: prev.email || (authUser.email ?? '').toLowerCase(),
      phone: prev.phone || (authUser.phone ?? ''),
    }))
  }, [canRegisterOnAccount, authUser])

  // Tudo o que o back recusaria pelo valor digitado. Com algum erro aqui,
  // nada é enviado.
  const fieldErrors = getRegistrationErrors(registerData, { newAccount: !isLoggedIn })

  const isErrorVisible = (field: RegistrationField): boolean => {
    if (submitAttempted) return true
    const value = registerData[field].trim()
    // Campo vazio só acusa depois da tentativa de envio.
    if (!value) return false
    // Raio fora do limite e CNPJ completo errado já dá para afirmar na hora.
    if (field === 'actionRadius') return true
    if (field === 'cnpj' && onlyNumbers(value).length === 14) return true
    return touchedFields.has(field)
  }

  const visibleErrors: RegistrationErrors = {}
  for (const field of Object.keys(fieldErrors) as RegistrationField[]) {
    if (isErrorVisible(field)) visibleErrors[field] = fieldErrors[field]
  }

  const handleFieldBlur = (field: RegistrationField) => {
    setTouchedFields((prev) => (prev.has(field) ? prev : new Set(prev).add(field)))
  }

  /**
   * Atualiza campo do formulário
   */
  const handleInputChange = (field: keyof RestaurantFormData, value: string) => {
    // 1. Normaliza o valor ANTES de atualizar o estado
    const normalizedValue = field === "email" ? value.toLowerCase() : value;

    setRegisterData((prev) => {
      // 2. Usa o normalizedValue aqui em vez do value bruto
      const newData = { ...prev, [field]: normalizedValue }
      
      if (field === 'password') {
        setPasswordErrors(getPasswordIssues(normalizedValue))
      }

      if (field === 'confirmPassword' || (field === 'password' && prev.confirmPassword)) {
        const passwordToCompare = field === 'password' ? normalizedValue : prev.password
        const confirmPasswordToCompare = field === 'confirmPassword' ? normalizedValue : prev.confirmPassword
        setPasswordMatch(passwordToCompare === confirmPasswordToCompare)
      }

      return newData
    })
  }

  /**
   * Processa mensagem de erro do backend
   */
  const parseErrorMessage = (message: unknown): string => {
    // Trata a mensagem de erro de forma robusta
    let errorMessage: string

    if (typeof message === 'string' && message.trim()) {
      errorMessage = message
    } else if (Array.isArray(message) && message.length > 0) {
      // Se for array, pega o primeiro elemento
      const firstMsg = message[0]
      errorMessage = typeof firstMsg === 'string' ? firstMsg : JSON.stringify(firstMsg)
    } else if (message && typeof message === 'object') {
      // Se for objeto, tenta converter para string legível
      const msgObj = message as Record<string, unknown>
      if (typeof msgObj.message === 'string') {
        errorMessage = msgObj.message
      } else {
        // Última tentativa: converte objeto para JSON legível
        try {
          const jsonStr = JSON.stringify(msgObj, null, 2)
          errorMessage = `Erro ao cadastrar: ${jsonStr}`
        } catch (_e) {
          errorMessage = 'Erro ao cadastrar restaurante. Verifique os dados e tente novamente.'
        }
      }
    } else {
      errorMessage = 'Erro ao cadastrar restaurante. Tente novamente.'
    }

    // Traduz algumas mensagens comuns do backend
    const lowerMsg = errorMessage.toLowerCase()
    if (lowerMsg.includes('a empresa já possui cadastro')) {
      // O back usa esta frase quando já existe empresa com o mesmo CNPJ ou
      // e-mail (telefone tem mensagem própria) e não diz qual dos dois
      // (company.validates.ts). LDMF-601.
      errorMessage = 'Já existe um restaurante cadastrado com este CNPJ ou e-mail.'
    } else if (lowerMsg.includes('número de telefone já existente')) {
      errorMessage = 'Já existe um cadastro com este telefone.'
    } else if (lowerMsg.includes('already exists') || lowerMsg.includes('já existe') || lowerMsg.includes('unique')) {
      errorMessage = 'Este email, CNPJ ou telefone já está cadastrado no sistema.'
    } else if (lowerMsg.includes('cnpj')) {
      // Só quando o erro é do CNPJ: antes qualquer "invalid" (telefone,
      // e-mail) virava "CNPJ inválido", e o texto citava um botão "Gerar
      // CNPJ" que não existe na tela.
      errorMessage = 'CNPJ inválido. Verifique o número digitado.'
    }

    return errorMessage
  }

  /**
   * Submete formulário de registro
   */
  const buildCompanyPayload = () => ({
    tradeName: registerData.tradeName.trim(),
    legalName: registerData.legalName.trim(),
    description: registerData.description.trim(),
    actionRadius: registerData.actionRadius.trim() || "10",
    cnpj: onlyNumbers(registerData.cnpj),
    email: registerData.email,
    phone: onlyNumbers(registerData.phone),
  })

  const createCompanyOnAccount = async () => {
    setIsLoading(true)
    try {
      const response = await apiService.companies.create(buildCompanyPayload())

      if (!response.success) {
        setSubmitMessage({ type: 'error', text: parseErrorMessage(response.message) })
        return
      }

      // O token não é renovado: a conta virou owner no banco, mas a sessão
      // ainda diz client, sem companyId (company.md). Sai e pede login de
      // novo - é o que faz o painel do restaurante aparecer.
      setSubmitMessage({
        type: 'success',
        text: 'Restaurante cadastrado! Entre de novo na sua conta para acessar o painel do restaurante.',
      })
      storeLogout()
      void apiService.logout()
      setTimeout(() => router.push('/?openAuth=true'), 2000)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao cadastrar restaurante. Tente novamente.'
      setSubmitMessage({ type: 'error', text: errorMessage })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitMessage(null)

    if (isLoggedIn) {
      if (!canRegisterOnAccount) {
        setSubmitMessage({
          type: 'error',
          text: 'Sua conta já está ligada a um restaurante. Para cadastrar outro, use uma conta de cliente.',
        })
        return
      }
    }

    // Primeira barreira: a conta é criada antes da empresa, então um dado que
    // só a empresa recusa deixaria uma conta sem restaurante.
    setSubmitAttempted(true)
    if (Object.keys(fieldErrors).length > 0) return

    if (isLoggedIn) {
      await createCompanyOnAccount()
      return
    }

    setIsLoading(true)

    try {
      const cleanPhone = onlyNumbers(registerData.phone)

      // Step 1: Register user account via POST /auth/register
      // Sem `role` de propósito: a conta nasce como 'client' (padrão do
      // backend) e POST /company (passo 2) exige exatamente client ou owner
      // - é essa chamada que promove a role pra 'owner' no banco (ver
      // company.md). Mandar 'owner' já aqui no registro não é o fluxo
      // documentado e quebra o cadastro.
      const registerResponse = await apiService.register({
        name: registerData.tradeName.trim(),
        email: registerData.email,
        phone: cleanPhone,
        password: registerData.password,
        birthDate: registerData.birthDate,
      })

      if (!registerResponse.success || !registerResponse.data) {
        const errorMessage = parseErrorMessage(registerResponse.message)
        setSubmitMessage({ type: 'error', text: errorMessage })
        return
      }

      // Conta nova sem sessão: o back cria a conta `pending`, e o login
      // dentro do /api/auth/register é recusado até a confirmação do código.
      // Sem sessão, o POST /company voltava "Token inválido ou ausente" e a
      // conta ficava de cliente, sem empresa (LDMF-570).
      if (registerResponse.data.sessionCreated !== true) {
        setVerificationCode('')
        setStep('code')
        setSubmitMessage({
          type: 'success',
          text: 'Conta criada! Enviamos um código de 6 dígitos para o seu e-mail. Digite-o abaixo para cadastrar o restaurante.',
        })
        return
      }

      await createCompanyForNewAccount(registerResponse.data.data?.user)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao cadastrar restaurante. Tente novamente.'
      setSubmitMessage({ type: 'error', text: errorMessage })
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Cria a empresa na conta recém-criada, com a sessão dela já no cookie.
   */
  const createCompanyForNewAccount = async (accountUser?: RawAuthUser) => {
    // A sessão está no cookie httpOnly (do /api/auth/register ou do login
    // depois do código): o proxy injeta o Bearer sozinho.
    const companyResponse = await apiService.companies.create(buildCompanyPayload())

    // Só o restaurante foi recusado (ex.: CNPJ de outra empresa): a conta
    // existe e é mesmo de cliente. Continua logada, com os dados na tela, e o
    // próximo envio cria só a empresa (o mesmo caminho do LDMF-295).
    const refused = !companyResponse.success && COMPANY_REFUSED_STATUSES.includes(companyResponse.status ?? 0)
    if (refused && accountUser?.id) {
      storeLogin(normalizeAuthUser(accountUser))
      setStep('form')
      setSubmitMessage({
        type: 'error',
        text: `Sua conta foi criada, mas o restaurante ainda não: ${withoutFinalDot(parseErrorMessage(companyResponse.message))}. Corrija e toque em "Cadastrar restaurante" de novo.`,
      })
      return
    }

    // Nos outros casos sai da sessão. O cookie tem token de client, e o POST
    // /company não renova (LDMF-543): sem sair, o próximo F5 entrava como
    // cliente comum, com a conta já owner no banco. Num timeout ou erro 5xx, a
    // empresa pode ter sido gravada mesmo assim.
    storeLogout()
    void apiService.logout()

    if (companyResponse.success) {
      setStep('form')
      setSubmitMessage({
        type: 'success',
        text: 'Conta de restaurante criada com sucesso! Redirecionando para login...',
      })

      setTimeout(() => {
        router.push('/?openAuth=true')
      }, 2000)
      return
    }

    // Sem trocar de página: a mensagem tem que ficar na tela para ser lida
    // (antes sumia em 3s). Cliente não tem painel: o caminho é entrar e
    // voltar aqui logado, que cria só a empresa (LDMF-295).
    const errorMessage = withoutFinalDot(parseErrorMessage(companyResponse.message))
    setStep('form')
    setSubmitMessage({
      type: 'error',
      text: `Conta criada, mas houve um erro ao cadastrar a empresa: ${errorMessage}. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.`,
    })
  }

  const handleVerificationCodeChange = (value: string) => {
    setVerificationCode(onlyNumbers(value).slice(0, 6))
  }

  /**
   * Confirma o código do e-mail, entra na conta e cria a empresa (LDMF-570).
   */
  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (verificationCode.length !== 6) return
    setSubmitMessage(null)
    setIsLoading(true)

    try {
      // POST /user/complet identifica a conta pelo e-mail do cadastro.
      const verifyResponse = await apiService.verifyOtp({
        email: registerData.email,
        code: verificationCode,
      })

      if (!verifyResponse.success) {
        setVerificationCode('')
        setSubmitMessage({
          type: 'error',
          text: verifyResponse.message ? parseErrorMessage(verifyResponse.message) : 'Código inválido. Tente novamente.',
        })
        return
      }

      // Conta ativa: o login grava o cookie de sessão da conta nova, que o
      // POST /company precisa.
      const loginResponse = await apiService.login({
        email: registerData.email,
        password: registerData.password,
      })

      if (!loginResponse.success) {
        setStep('form')
        setSubmitMessage({
          type: 'error',
          text: 'Conta confirmada, mas não foi possível entrar nela agora. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.',
        })
        return
      }

      await createCompanyForNewAccount(loginResponse.data?.data?.user)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao cadastrar restaurante. Tente novamente.'
      setSubmitMessage({ type: 'error', text: errorMessage })
    } finally {
      setIsLoading(false)
    }
  }

  const isFormValid = Object.keys(fieldErrors).length === 0 && (!isLoggedIn || canRegisterOnAccount)

  // O resumo dos erros acompanha a correção: some sozinho quando não sobra
  // nenhum. Mensagem do envio (conta criada, recusa do back) tem prioridade.
  const validationSummary = submitAttempted ? summarizeRegistrationErrors(fieldErrors) : null
  const visibleMessage: SubmitMessage | null =
    submitMessage ?? (validationSummary ? { type: 'error', text: validationSummary } : null)

  return {
    // Conta logada (LDMF-295)
    isLoggedIn,
    canRegisterOnAccount,
    accountLabel: authUser?.email || authUser?.name || '',

    // Form data
    registerData,
    handleInputChange,
    handleFieldBlur,

    // Validation
    fieldErrors,
    visibleErrors,
    passwordErrors,
    passwordMatch,
    isFormValid,

    // Submit
    isLoading,
    submitMessage: visibleMessage,
    handleSubmit,

    // Etapa do código do e-mail (LDMF-570)
    step,
    verificationCode,
    handleVerificationCodeChange,
    handleCodeSubmit,
  }
}
