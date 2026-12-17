import { IExternalExportClient } from "@/services/contracts/external-export-client";
import { DotenvForceLoader, IEnvLoader } from "@/services/dotenv";

export class ExternalExportClient implements IExternalExportClient {

    constructor(
        private readonly baseUrl: string | undefined,
        private readonly token: string | undefined
    ) { }

    public async triggerCsvGeneration(): Promise<void> {
        const response = await fetch(`${this.baseUrl}/gerar-csv`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.token}`,
            },
        });

        if (!response.ok) {
            const body = await response.text();
            throw new Error(`Status: ${response.status} - ${body}`);
        }
    }
}

export class ExternalExportClientFactory {

    constructor(private readonly envLoader: IEnvLoader) { }

    public create(): ExternalExportClient {
        this.envLoader.load();

        return new ExternalExportClient(
            process.env.API_URL,
            process.env.API_TOKEN
        );
    }
}

export const exportClient = new ExternalExportClientFactory(
    new DotenvForceLoader()
).create();
