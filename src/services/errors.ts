// Erros cuja mensagem foi escrita para a pessoa ler na tela

export class UserError extends Error {}

// Recusa vinda do servidor. O codigo e estavel; a mensagem ja chega em portugues
export class ApiError extends UserError {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message);
  }
}

// Mensagem segura para qualquer falha: detalhes tecnicos nunca aparecem
export function describeError(error: unknown): string {
  return error instanceof UserError ? error.message : 'Algo deu errado. Tente de novo em instantes.';
}
