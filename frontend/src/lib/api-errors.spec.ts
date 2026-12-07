import { describe, expect, it } from 'vitest';
import { ApiClientError, translateApiError } from './api-errors';

describe('api-errors', () => {
  const codeCases: Array<[string, number, string]> = [
    ['INVALID_CREDENTIALS', 401, 'E-mail ou senha inválidos, ou usuário inativo.'],
    ['SESSION_EXPIRED', 401, 'Sua sessão expirou. Entre novamente.'],
    ['UNAUTHORIZED', 401, 'Sua sessão expirou. Entre novamente.'],
    ['EMAIL_ALREADY_EXISTS', 409, 'Este endereço de e-mail já está em uso.'],
    ['EMAIL_ALREADY_IN_USE', 409, 'Este endereço de e-mail já está em uso.'],
    [
      'MATERIAL_HAS_MOVEMENTS',
      409,
      'Não é possível excluir este material pois já existem movimentações vinculadas.',
    ],
    [
      'MATERIAL_UNIT_LOCKED',
      409,
      'Não é possível alterar a unidade pois este material já possui movimentações registradas.',
    ],
    ['PRODUCT_ALREADY_EXISTS', 409, 'Já existe um produto cadastrado com este nome.'],
    [
      'INSUFFICIENT_MATERIAL_STOCK',
      400,
      'Saldo em estoque insuficiente para realizar esta baixa.',
    ],
    [
      'NEGATIVE_STOCK_NOT_ALLOWED',
      400,
      'Operação bloqueada: deixaria o saldo do material negativo.',
    ],
    [
      'DISCOUNT_EXCEEDS_GROSS_TOTAL',
      400,
      'O desconto não pode ser maior que o valor bruto da venda.',
    ],
    [
      'INVALID_BACKUP_PAYLOAD',
      400,
      'O arquivo selecionado não é um backup JSON válido.',
    ],
    [
      'INVALID_BACKUP_REFERENCE',
      400,
      'O backup contém registros apontando para um material inexistente.',
    ],
    [
      'INVALID_CONFIRMATION',
      400,
      'Confirmação de segurança inválida para apagar os dados.',
    ],
  ];

  it.each(codeCases)(
    'translates domain error code %s to exact pt-BR message',
    (code, status, expectedMessage) => {
      const error = new ApiClientError(status, 'English backend message', code);
      expect(translateApiError(error)).toBe(expectedMessage);
    },
  );

  it('translates HTTP 400 without a known code', () => {
    const error = new ApiClientError(400, 'Bad Request', 'BAD_REQUEST');
    expect(translateApiError(error)).toBe(
      'Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente.',
    );
  });

  it('translates HTTP 404 not found errors', () => {
    const error = new ApiClientError(404, 'Material not found.', 'MATERIAL_NOT_FOUND');
    expect(translateApiError(error)).toBe(
      'Registro não encontrado. Ele pode ter sido excluído recentemente.',
    );
  });

  it('translates HTTP 429 rate limit error', () => {
    const error = new ApiClientError(429, 'Too Many Requests');
    expect(translateApiError(error)).toBe(
      'Muitas tentativas de acesso. Aguarde um instante e tente novamente.',
    );
  });

  it('translates HTTP 401 without a known code as session expired', () => {
    const error = new ApiClientError(401, 'Unauthorized');
    expect(translateApiError(error)).toBe('Sua sessão expirou. Entre novamente.');
  });

  it('returns fallback pt-BR message for HTTP 500, network errors, and unknown values', () => {
    const fallback =
      'Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente.';
    expect(translateApiError(new ApiClientError(500, 'Internal error'))).toBe(fallback);
    expect(translateApiError(new ApiClientError(500, 'err', 'constructor'))).toBe(fallback);
    expect(translateApiError(new TypeError('Failed to fetch'))).toBe(fallback);
    expect(translateApiError('unexpected string')).toBe(fallback);
    expect(translateApiError(null)).toBe(fallback);
  });
});
