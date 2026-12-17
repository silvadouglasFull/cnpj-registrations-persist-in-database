import { IExternalExportClient } from "@/services/contracts/external-export-client";
import { EstablishmentImportService } from "@/services/establishment-import";
import { intro, log, outro, spinner } from "@clack/prompts";
const BATCH_SIZE = 500;

export class SyncCsvCommandRunner {
    constructor(
        private readonly exportClient: IExternalExportClient,
        private readonly importService: EstablishmentImportService
    ) { }

    public async execute(fileName: string, skipApi: boolean): Promise<void> {
        intro("CSV Synchronizer -> Database");
        const s = spinner();

        try {
            if (!skipApi) {
                s.start("Solicitando geração do CSV na API externa...");
                await this.exportClient.triggerCsvGeneration();
                s.stop("API finalizou a geração do file!");
            }

            s.start(`Lendo ${fileName} e salvando no banco...`);
            const totalInserted = await this.importService.importFromCsv(
                fileName,
                BATCH_SIZE,
                (totalProcessed) => {
                    s.message(`Processados: ${totalProcessed} registros...`);
                }
            );

            s.stop(`Success! ${totalInserted} records saved in the database.`);
            outro("Processo finalizado.");
        } catch (error) {
            s.stop("Falha na sincronização.");
            const message =
                error instanceof Error ? error.message : "Erro desconhecido.";
            log.error(message);
            process.exit(1);
        }
    }
}
