import { IEstablishmentRepository } from "@/repositories/contracts/establishment-repository";
import { db } from "@db//sqllite";
import { establishments, type NewEstablishment } from "@db/schema";


export class EstablishmentRepository implements IEstablishmentRepository {
    constructor(private readonly database: typeof db = db) { }
    public async insertManyIgnoreConflicts(
        records: NewEstablishment[]
    ): Promise<void> {
        if (records.length === 0) {
            return;
        }
        await this.database
            .insert(establishments)
            .values(records)
            .onConflictDoNothing();
    }
}
