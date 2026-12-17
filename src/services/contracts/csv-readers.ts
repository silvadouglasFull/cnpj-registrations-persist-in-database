import { CsvStreamOptions } from "@/services/types/csv-readers";

export interface ICsvReaderService {

    streamRows<TRow extends Record<string, string>>(
        fileName: string,
        options?: CsvStreamOptions
    ): AsyncIterable<TRow>;
}