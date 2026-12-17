import { ICsvFieldParser } from "@/services/contracts/csv-field-parser";
import { EstablishmentCsvRow } from "@/services/types/establishment-import";

export class CsvFieldParser implements ICsvFieldParser {

    public parseRequiredNumber(
        value: string | undefined,
        fieldName: keyof EstablishmentCsvRow,
        rowNumber: number
    ): number {
        if (value === undefined || value.trim() === "") {
            throw new Error(
                `Missing or empty numeric column "${String(fieldName)}" at row ${rowNumber}.`
            );
        }

        const parsed = Number(value);
        if (!Number.isFinite(parsed)) {
            throw new Error(
                `Invalid numeric value "${value}" for column "${String(fieldName)}" at row ${rowNumber}.`
            );
        }

        return parsed;
    }
}