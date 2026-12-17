import { EstablishmentRepository } from "@/repositories/establishment";
import { CsvReaderService } from "@/services/csv-reader";
import { EstablishmentImportService } from "@/services/establishment-import";
import { exportClient } from "@/services/external-export-client";
import { SyncCsvCommandRunner } from "@/sync-csv-command-runner";
import { defineCommand, runMain } from "citty";
const syncCommand = defineCommand({
    meta: {
        name: "sync-csv",
        version: "1.0.0",
        description: "Dispara API externa, lê CSV em ./data e persiste no banco",
    },
    args: {
        arquivo: {
            type: "string",
            description: "Nome do arquivo CSV esperado em ./data",
            default: "exportacao.csv",
        },
        pularApi: {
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
        await runner.execute(args.arquivo, args.pularApi);
    },
});

runMain(syncCommand);
