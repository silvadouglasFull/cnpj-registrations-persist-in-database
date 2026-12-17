export interface IExternalExportClient {
    triggerCsvGeneration(): Promise<void>;
}