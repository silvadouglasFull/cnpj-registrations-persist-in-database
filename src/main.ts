import { intro, log, outro, spinner } from "@clack/prompts";
import { establishments } from "@db/schemas";
import { db } from "@db/sqllite";
import { defineCommand, runMain } from "citty";
import { parse } from "csv-parse";
import fs from "node:fs";
import path from "node:path";

const BATCH_SIZE = 500; // Insere de 500 em 500 linhas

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
        intro("Sincronizador CSV -> Banco de Dados");
        const s = spinner();

        // 1. Chamar a API externa (se não foi passada a flag --pularApi)
        if (!args.pularApi) {
            s.start("Solicitando geração do CSV na API externa...");
            const response = await fetch(`${process.env.API_URL}/gerar-csv`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.API_TOKEN}`,
                },
            });

            if (!response.ok) {
                s.stop("Erro ao chamar a API externa.");
                log.error(`Status: ${response.status} - ${await response.text()}`);
                process.exit(1);
            }
            s.stop("API finalizou a geração do arquivo!");
        }

        // 2. Localizar e validar o arquivo no host
        const filePath = path.resolve(process.cwd(), "data", args.arquivo);

        if (!fs.existsSync(filePath)) {
            log.error(`Arquivo não encontrado em: ${filePath}`);
            process.exit(1);
        }

        // 3. Ler CSV em stream e inserir em lotes no Drizzle
        s.start(`Lendo ${args.arquivo} e salvando no banco...`);

        const parser = fs.createReadStream(filePath).pipe(
            parse({
                columns: true, // Usa a 1ª linha do CSV como chaves do objeto
                delimiter: ";", // Ajuste para ',' se o CSV usar vírgula
                skip_empty_lines: true,
                trim: true,
            })
        );

        let lote: any = [];
        let totalInserido = 0;

        for await (const linha of parser) {
            // Mapeia as colunas do CSV para o schema do Drizzle
            lote.push({
                nome: linha.nome,
                documento: linha.cnpj_cpf,
                status: linha.situacao,
            });

            if (lote.length >= BATCH_SIZE) {
                await db.insert(establishments).values(lote).onConflictDoNothing();
                totalInserido += lote.length;
                s.message(`Processados: ${totalInserido} registros...`);
                lote = [];
            }
        }

        // Insere o restante que não completou um lote inteiro
        if (lote.length > 0) {
            await db.insert(establishments).values(lote).onConflictDoNothing();
            totalInserido += lote.length;
        }

        s.stop(`Sucesso! ${totalInserido} registros salvos no banco.`);
        outro("Processo finalizado.");
    },
});

runMain(syncCommand);
