import { ICsvReaderService } from "@/services/contracts/csv-readers";
import { CsvStreamOptions } from "@/services/types/csv-readers";
import { parse } from "csv-parse";
import fs from "node:fs";
import path from "node:path";



export class CsvReaderService implements ICsvReaderService {
    public async *streamRows<TRow extends Record<string, string>>(
        fileName: string,
        options: CsvStreamOptions = {}
    ): AsyncIterable<TRow> {
        const baseDir = options.dataDir ?? path.resolve(process.cwd(), "data");
        const filePath = path.resolve(baseDir, fileName);

        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found at path: ${filePath}`);
        }

        const parser = fs.createReadStream(filePath).pipe(
            parse({
                columns: true,
                delimiter: options.delimiter ?? ";",
                skip_empty_lines: true,
                trim: true,
            })
        );

        for await (const row of parser) {
            yield row as TRow;
        }
    }
}
