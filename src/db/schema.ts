import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/**
 * Represents an establishment record from Brazilian CNPJ registration data in SQLite.
 */
export const establishments = sqliteTable(
    "establishments",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        cnpjBasico: integer("cnpj_basico").notNull(),
        cnpjOrdem: integer("cnpj_ordem").notNull(),
        cnpjDv: integer("cnpj_dv").notNull(),
        matrizFilial: integer("matriz_filial").notNull(),
        nomeFantasia: text("nome_fantasia").notNull(),
        situacaoCadastral: integer("situacao_cadastral").notNull(),
        cnaePrincipal: integer("cnae_principal").notNull(),
        cnaeSecundario: text("cnae_secundario").notNull(),
        tipoLogradouro: text("tipo_logradouro").notNull(),
        logradouro: text("logradouro").notNull(),
        numero: integer("numero").notNull(),
        complemento: text("complemento").notNull(),
        bairro: text("bairro").notNull(),
        cep: integer("cep").notNull(),
        uf: text("uf").notNull(),
        municipioCodigo: integer("municipio_codigo").notNull(),
        email: text("email").notNull(),
        createdAt: integer("created_at", { mode: "timestamp" })
            .notNull()
            .default(sql`(unixepoch())`),
        updatedAt: integer("updated_at", { mode: "timestamp" })
            .notNull()
            .default(sql`(unixepoch())`)
            .$onUpdate(() => new Date()),
    },
    (table) => [
        uniqueIndex("establishments_cnpj_unique_idx").on(
            table.cnpjBasico,
            table.cnpjOrdem,
            table.cnpjDv
        ),
    ]
);

/**
 * Inferred row type returned when selecting from the establishments table.
 */
export type Establishment = typeof establishments.$inferSelect;

/**
 * Inferred payload type required when inserting into the establishments table.
 */
export type NewEstablishment = typeof establishments.$inferInsert;
