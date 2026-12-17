import { EstablishmentRepository } from "@/repositories/establishment";
import { CsvReaderService } from "@/services/csv-reader";
import { EstablishmentImportService } from "@/services/establishment-import";
import { exportClient } from "@/services/external-export-client";
import { intro, log, outro, spinner } from "@clack/prompts";
import { defineCommand, runMain } from "citty";

const BATCH_SIZE = 500;

/**
 * Contract for triggering external CSV export generation.
 */
interface IExternalExportClient {
    /**
     * Requests external generation of the CSV export file.
     */
    triggerCsvGeneration(): Promise<void>;
}

/**
 * CLI command orchestrator for CSV export and database persistence.
 */
class SyncCsvCommandRunner {
    /**
     * Creates an instance of SyncCsvCommandRunner.
     */
    constructor(
        private readonly client: IExternalExportClient,
        private readonly importService: EstablishmentImportService
    ) { }

    /**
     * Executes the synchronization workflow for the provided CLI arguments.
     */
    public async execute(fileName: string, skipApi: boolean): Promise<void> {
        intro("Sincronizador CSV -> Banco de Dados");
        const s = spinner();

        try {
            if (!skipApi) {
                s.start("Solicitando geração do CSV na API externa...");
                await this.client.triggerCsvGeneration();
                s.stop("API finalizou a geração do arquivo!");
            }

            s.start(`Lendo ${fileName} e salvando no banco...`);
            const totalInserted = await this.importService.importFromCsv(
                fileName,
                BATCH_SIZE,
                (totalProcessed) => {
                    s.message(`Processados: ${totalProcessed} registros...`);
                }
            );

            s.stop(`Sucesso! ${totalInserted} registros salvos no banco.`);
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

const syncCommand = defineCommand({
    meta: {
        name: "sync-csv",
        version: "1.0.0",
        description: "Dispara API externa, lê CSV em ./data e persiste no banco",
    },
    args: {
        file: {
            type: "string",
            description: "Nome do arquivo CSV esperado em ./data",
            default: "exportacao.csv",
        },
        skipApi: {
            type: "boolean",
            description: "Pula a chamada da API e lê um CSV já existente",
            default: false,
        },
    },
    async run({ args }) {
        const csvReader = new CsvReaderService();
        const repository = new EstablishmentRepository();
        const importService = new EstablishmentImportService(csvReader, repository);
        const runner = new SyncCsvCommandRunner(exportClient, importService);

        await runner.execute(args.file, args.skipApi);
    },
});

runMain(syncCommand);
