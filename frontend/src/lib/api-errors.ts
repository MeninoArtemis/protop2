const ERROR_CODE_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'E-mail ou senha inválidos, ou usuário inativo.',
  SESSION_EXPIRED: 'Sua sessão expirou. Entre novamente.',
  UNAUTHORIZED: 'Sua sessão expirou. Entre novamente.',
  EMAIL_ALREADY_EXISTS: 'Este endereço de e-mail já está em uso.',
  EMAIL_ALREADY_IN_USE: 'Este endereço de e-mail já está em uso.',
  MATERIAL_HAS_MOVEMENTS:
    'Não é possível excluir este material pois já existem movimentações vinculadas.',
  MATERIAL_UNIT_LOCKED:
    'Não é possível alterar a unidade pois este material já possui movimentações registradas.',
  PRODUCT_ALREADY_EXISTS: 'Já existe um produto cadastrado com este nome.',
  INSUFFICIENT_MATERIAL_STOCK:
    'Saldo em estoque insuficiente para realizar esta baixa.',
  NEGATIVE_STOCK_NOT_ALLOWED:
    'Operação bloqueada: deixaria o saldo do material negativo.',
  DISCOUNT_EXCEEDS_GROSS_TOTAL:
    'O desconto não pode ser maior que o valor bruto da venda.',
  INVALID_BACKUP_PAYLOAD:
    'O arquivo selecionado não é um backup JSON válido.',
  INVALID_BACKUP_REFERENCE:
    'O backup contém registros apontando para um material inexistente.',
  INVALID_CONFIRMATION:
    'Confirmação de segurança inválida para apagar os dados.',
};

const HTTP_400_MESSAGE =
  'Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente.';

const HTTP_404_MESSAGE =
  'Registro não encontrado. Ele pode ter sido excluído recentemente.';

const HTTP_429_MESSAGE =
  'Muitas tentativas de acesso. Aguarde um instante e tente novamente.';

const FALLBACK_MESSAGE =
  'Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente.';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export function translateApiError(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.code && Object.hasOwn(ERROR_CODE_MESSAGES, err.code)) {
      return ERROR_CODE_MESSAGES[err.code];
    }
    if (err.status === 401) {
      return ERROR_CODE_MESSAGES.UNAUTHORIZED;
    }
    if (err.status === 400) {
      return HTTP_400_MESSAGE;
    }
    if (err.status === 404) {
      return HTTP_404_MESSAGE;
    }
    if (err.status === 429) {
      return HTTP_429_MESSAGE;
    }
    return FALLBACK_MESSAGE;
  }

  return FALLBACK_MESSAGE;
}
