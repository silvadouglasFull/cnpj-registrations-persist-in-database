import type { EstablishmentRepository as IEstablishmentRepository } from "@/repositories/establishment";
import type { CsvReaderService as ICsvReaderService } from "@/services/csv-reader";
import { EstablishmentCsvRow, ImportProgressCallback } from "@/services/types/establishment-import";
import type { NewEstablishment } from "@db/schema";


export interface IEstablishmentImportService {

    importFromCsv(
        fileName: string,
        batchSize: number,
        onProgress?: ImportProgressCallback
    ): Promise<number>;
}

export class EstablishmentImportService implements IEstablishmentImportService {

    constructor(
        private readonly csvReader: ICsvReaderService,
        private readonly repository: IEstablishmentRepository
    ) { }


    public async importFromCsv(
        fileName: string,
        batchSize: number,
        onProgress?: ImportProgressCallback
    ): Promise<number> {
        let batch: NewEstablishment[] = [];
        let totalProcessed = 0;

        for await (const row of this.csvReader.streamRows<EstablishmentCsvRow>(
            fileName
        )) {
            batch.push(this.mapRowToRecord(row));

            if (batch.length >= batchSize) {
                await this.repository.insertManyIgnoreConflicts(batch);
                totalProcessed += batch.length;
                onProgress?.(totalProcessed);
                batch = [];
            }
        }

        if (batch.length > 0) {
            await this.repository.insertManyIgnoreConflicts(batch);
            totalProcessed += batch.length;
            onProgress?.(totalProcessed);
        }

        return totalProcessed;
    }

    private mapRowToRecord(row: EstablishmentCsvRow): NewEstablishment {
        return {
            cnpjBasico: Number(row.cnpj_basico),
            cnpjOrdem: Number(row.cnpj_ordem),
            cnpjDv: Number(row.cnpj_dv),
            matrizFilial: Number(row.matriz_filial),
            nomeFantasia: row.nome_fantasia,
            situacaoCadastral: Number(row.situacao_cadastral),
            cnaePrincipal: Number(row.cnae_principal),
            cnaeSecundario: row.cnae_secundario,
            tipoLogradouro: row.tipo_logradouro,
            logradouro: row.logradouro,
            numero: Number(row.numero),
            complemento: row.complemento,
            bairro: row.bairro,
            cep: Number(row.cep),
            uf: row.uf,
            municipioCodigo: Number(row.municipio_codigo),
            email: row.email,
        };
    }
}
