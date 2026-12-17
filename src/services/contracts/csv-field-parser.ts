import { EstablishmentCsvRow } from "@/services/types/establishment-import";

export interface ICsvFieldParser {
    parseRequiredNumber(
        value: string | undefined,
        fieldName: keyof EstablishmentCsvRow,
        rowNumber: number
    ): number;
}