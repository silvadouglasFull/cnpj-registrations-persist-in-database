import { ImportProgressCallback } from "../types/establishment-import";

export interface IEstablishmentImportService {
    importFromCsv(
        fileName: string,
        batchSize: number,
        onProgress?: ImportProgressCallback
    ): Promise<number>;
}
