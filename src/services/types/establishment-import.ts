export interface EstablishmentCsvRow extends Record<string, string> {
    cnpj_basico: string;
    cnpj_ordem: string;
    cnpj_dv: string;
    matriz_filial: string;
    nome_fantasia: string;
    situacao_cadastral: string;
    cnae_principal: string;
    cnae_secundario: string;
    tipo_logradouro: string;
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cep: string;
    uf: string;
    municipio_codigo: string;
    email: string;
}


export type ImportProgressCallback = (totalProcessed: number) => void;
