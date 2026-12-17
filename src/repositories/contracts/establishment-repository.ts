import { NewEstablishment } from "@db/schema";

export interface IEstablishmentRepository {

    insertManyIgnoreConflicts(records: NewEstablishment[]): Promise<void>;
}
