import { CsvReaderService } from "@/services/csv-reader";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";

/**
 * Contract for managing temporary CSV test fixtures.
 */
interface ICsvTestFixture {
    /**
     * Creates a temporary directory for test files.
     */
    createTempDir(): string;

    /**
     * Writes CSV content to a file inside the temporary directory.
     */
    writeCsvFile(fileName: string, content: string): string;

    /**
     * Removes the temporary directory and its contents.
     */
    cleanup(): void;
}

/**
 * Manages temporary files on disk for isolating CsvReaderService tests.
 */
class TempCsvFixture implements ICsvTestFixture {
    private tempDir: string | null = null;

    /**
     * Creates a temporary directory for test files.
     */
    public createTempDir(): string {
        this.tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "csv-reader-test-"));
        return this.tempDir;
    }

    /**
     * Writes CSV content to a file inside the temporary directory.
     */
    public writeCsvFile(fileName: string, content: string): string {
        if (!this.tempDir) {
            this.createTempDir();
        }

        const fullPath = path.join(this.tempDir!, fileName);
        fs.writeFileSync(fullPath, content, "utf-8");
        return fullPath;
    }

    /**
     * Removes the temporary directory and its contents.
     */
    public cleanup(): void {
        if (this.tempDir && fs.existsSync(this.tempDir)) {
            fs.rmSync(this.tempDir, { recursive: true, force: true });
            this.tempDir = null;
        }
    }
}

describe("CsvReaderService", () => {
    let fixture: ICsvTestFixture;
    let tempDir: string;
    let service: CsvReaderService;

    beforeEach(() => {
        fixture = new TempCsvFixture();
        tempDir = fixture.createTempDir();
        service = new CsvReaderService();
    });

    afterEach(() => {
        fixture.cleanup();
    });

    it("streams parsed rows using default semicolon delimiter and trimmed values", async () => {
        fixture.writeCsvFile(
            "establishments.csv",
            [
                "cnpj_basico;nome_fantasia;uf",
                "12345678;  Loja Centro  ;SP",
                "87654321; Filial Sul ; RJ ",
                "",
            ].join("\n")
        );

        const rows: Array<Record<string, string>> = [];
        for await (const row of service.streamRows("establishments.csv", {
            dataDir: tempDir,
        })) {
            rows.push(row);
        }

        assert.deepEqual(rows, [
            { cnpj_basico: "12345678", nome_fantasia: "Loja Centro", uf: "SP" },
            { cnpj_basico: "87654321", nome_fantasia: "Filial Sul", uf: "RJ" },
        ]);
    });

    it("supports custom delimiters", async () => {
        fixture.writeCsvFile(
            "comma.csv",
            ["cnpj_basico,uf", "11223344,MG"].join("\n")
        );

        const rows: Array<Record<string, string>> = [];
        for await (const row of service.streamRows("comma.csv", {
            dataDir: tempDir,
            delimiter: ",",
        })) {
            rows.push(row);
        }

        assert.deepEqual(rows, [{ cnpj_basico: "11223344", uf: "MG" }]);
    });

    it("throws an error when the target file does not exist", async () => {
        await assert.rejects(
            async () => {
                for await (const _row of service.streamRows("missing.csv", {
                    dataDir: tempDir,
                })) {
                    // Consumes generator to trigger execution
                }
            },
            {
                message: /File not found at path:/,
            }
        );
    });
});
