import type { EstablishmentRepository as IEstablishmentRepository } from "@/repositories/establishment";
import { ICsvFieldParser } from "@/services/contracts/csv-field-parser";
import { IEstablishmentImportService } from '@/services/contracts/establishments-import';
import type { CsvReaderService as ICsvReaderService } from "@/services/csv-reader";
import { EstablishmentCsvRow, ImportProgressCallback } from "@/services/types/establishment-import";
import type { NewEstablishment } from "@db/schema";
import { CsvFieldParser } from "./cvs-field-parser";

export class EstablishmentImportService implements IEstablishmentImportService {
    private readonly fieldParser: ICsvFieldParser;
    constructor(
        private readonly csvReader: ICsvReaderService,
        private readonly repository: IEstablishmentRepository,
        fieldParser?: ICsvFieldParser
    ) {
        this.fieldParser = fieldParser ?? new CsvFieldParser();
    }


    public async importFromCsv(
        fileName: string,
        batchSize: number,
        onProgress?: ImportProgressCallback
    ): Promise<number> {
        let batch: NewEstablishment[] = [];
        let totalProcessed = 0;
        let rowNumber = 1;

        for await (const row of this.csvReader.streamRows<EstablishmentCsvRow>(
            fileName
        )) {
            rowNumber += 1;
            batch.push(this.mapRowToRecord(row, rowNumber));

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

    private mapRowToRecord(
        row: EstablishmentCsvRow,
        rowNumber: number
    ): NewEstablishment {
        return {
            cnpjBasico: this.fieldParser.parseRequiredNumber(
                row.cnpj_basico,
                "cnpj_basico",
                rowNumber
            ),
            cnpjOrdem: this.fieldParser.parseRequiredNumber(
                row.cnpj_ordem,
                "cnpj_ordem",
                rowNumber
            ),
            cnpjDv: this.fieldParser.parseRequiredNumber(
                row.cnpj_dv,
                "cnpj_dv",
                rowNumber
            ),
            matrizFilial: this.fieldParser.parseRequiredNumber(
                row.matriz_filial,
                "matriz_filial",
                rowNumber
            ),
            nomeFantasia: row.nome_fantasia ?? "",
            situacaoCadastral: this.fieldParser.parseRequiredNumber(
                row.situacao_cadastral,
                "situacao_cadastral",
                rowNumber
            ),
            cnaePrincipal: this.fieldParser.parseRequiredNumber(
                row.cnae_principal,
                "cnae_principal",
                rowNumber
            ),
            cnaeSecundario: row.cnae_secundario ?? "",
            tipoLogradouro: row.tipo_logradouro ?? "",
            logradouro: row.logradouro ?? "",
            numero: (row.numero ?? "") as unknown as number,
            complemento: row.complemento ?? "",
            bairro: row.bairro ?? "",
            cep: this.fieldParser.parseRequiredNumber(row.cep, "cep", rowNumber),
            uf: row.uf ?? "",
            municipioCodigo: this.fieldParser.parseRequiredNumber(
                row.municipio_codigo,
                "municipio_codigo",
                rowNumber
            ),
            email: row.email ?? "",
        };
    }
}
