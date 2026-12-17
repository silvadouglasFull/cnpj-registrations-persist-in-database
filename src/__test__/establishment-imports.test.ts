import { EstablishmentImportService } from "@/services/establishment-import";
import type { EstablishmentCsvRow } from "@/services/types/establishment-import";
import type { NewEstablishment } from "@db/schema";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * Contract for stubbing CSV row streaming in unit tests.
 */
interface IStubCsvReader {
    /**
     * Yields predefined CSV rows for testing.
     */
    streamRows<TRow extends Record<string, string>>(
        fileName: string
    ): AsyncIterable<TRow>;
}

/**
 * Contract for spying on batch persistence calls in unit tests.
 */
interface ISpyEstablishmentRepository {
    /**
     * Recorded batches passed to insertManyIgnoreConflicts.
     */
    readonly insertedBatches: NewEstablishment[][];

    /**
     * Captures inserted batches without hitting a database.
     */
    insertManyIgnoreConflicts(records: NewEstablishment[]): Promise<void>;
}

/**
 * In-memory stub implementing CSV streaming for tests.
 */
class StubCsvReader implements IStubCsvReader {
    /**
     * Creates an instance of StubCsvReader.
     */
    constructor(private readonly rows: EstablishmentCsvRow[]) { }

    /**
     * Yields predefined CSV rows for testing.
     */
    public async *streamRows<TRow extends Record<string, string>>(
        _fileName: string
    ): AsyncIterable<TRow> {
        for (const row of this.rows) {
            yield row as unknown as TRow;
        }
    }
}

/**
 * Spy repository recording batches sent for persistence.
 */
class SpyEstablishmentRepository implements ISpyEstablishmentRepository {
    public readonly insertedBatches: NewEstablishment[][] = [];

    /**
     * Captures inserted batches without hitting a database.
     */
    public async insertManyIgnoreConflicts(
        records: NewEstablishment[]
    ): Promise<void> {
        this.insertedBatches.push(records);
    }
}

/**
 * Builds a sample raw CSV row for an establishment.
 */
function createCsvRow(
    overrides: Partial<EstablishmentCsvRow> = {}
): EstablishmentCsvRow {
    return {
        cnpj_basico: "12345678",
        cnpj_ordem: "0001",
        cnpj_dv: "90",
        matriz_filial: "1",
        nome_fantasia: "Loja Teste",
        situacao_cadastral: "2",
        cnae_principal: "4711302",
        cnae_secundario: "4729699",
        tipo_logradouro: "RUA",
        logradouro: "Paulista",
        numero: "1000",
        complemento: "Sala 1",
        bairro: "Bela Vista",
        cep: "01310100",
        uf: "SP",
        municipio_codigo: "7107",
        email: "contato@example.com",
        ...overrides,
    };
}

describe("EstablishmentImportService", () => {
    it("maps CSV fields and persists rows in batches with progress callbacks", async () => {
        const rows = [
            createCsvRow({ cnpj_basico: "11111111", nome_fantasia: "Unidade 1" }),
            createCsvRow({ cnpj_basico: "22222222", nome_fantasia: "Unidade 2" }),
            createCsvRow({ cnpj_basico: "33333333", nome_fantasia: "Unidade 3" }),
        ];
        const reader = new StubCsvReader(rows);
        const repository = new SpyEstablishmentRepository();
        const service = new EstablishmentImportService(
            reader as never,
            repository as never
        );
        const progressUpdates: number[] = [];

        const total = await service.importFromCsv("test.csv", 2, (processed) => {
            progressUpdates.push(processed);
        });

        const [firstBatch, secondBatch] = repository.insertedBatches;

        assert.equal(total, 3);
        assert.equal(repository.insertedBatches.length, 2);
        assert.equal(firstBatch?.length, 2);
        assert.equal(secondBatch?.length, 1);
        assert.deepEqual(progressUpdates, [2, 3]);
        assert.deepEqual(firstBatch?.[0], {
            cnpjBasico: 11111111,
            cnpjOrdem: 1,
            cnpjDv: 90,
            matrizFilial: 1,
            nomeFantasia: "Unidade 1",
            situacaoCadastral: 2,
            cnaePrincipal: 4711302,
            cnaeSecundario: "4729699",
            tipoLogradouro: "RUA",
            logradouro: "Paulista",
            numero: "1000",
            complemento: "Sala 1",
            bairro: "Bela Vista",
            cep: 1310100,
            uf: "SP",
            municipioCodigo: 7107,
            email: "contato@example.com",
        });
    });

    it("returns zero and does not insert when CSV is empty", async () => {
        const reader = new StubCsvReader([]);
        const repository = new SpyEstablishmentRepository();
        const service = new EstablishmentImportService(
            reader as never,
            repository as never
        );

        const total = await service.importFromCsv("empty.csv", 10);

        assert.equal(total, 0);
        assert.equal(repository.insertedBatches.length, 0);
    });

    it("throws when a required numeric column is missing or empty", async () => {
        const reader = new StubCsvReader([createCsvRow({ cnpj_basico: "" })]);
        const repository = new SpyEstablishmentRepository();
        const service = new EstablishmentImportService(
            reader as never,
            repository as never
        );

        await assert.rejects(
            () => service.importFromCsv("invalid-missing.csv", 10),
            {
                message: /Missing or empty numeric column "cnpj_basico" at row 2/,
            }
        );
        assert.equal(repository.insertedBatches.length, 0);
    });

    it("throws when a required numeric column is not a finite number", async () => {
        const reader = new StubCsvReader([createCsvRow({ cep: "abc" })]);
        const repository = new SpyEstablishmentRepository();
        const service = new EstablishmentImportService(
            reader as never,
            repository as never
        );

        await assert.rejects(
            () => service.importFromCsv("invalid-number.csv", 10),
            {
                message: /Invalid numeric value "abc" for column "cep" at row 2/,
            }
        );
        assert.equal(repository.insertedBatches.length, 0);
    });
});
