import { config } from "dotenv";
/**
 * Contract for loading environment variables into the runtime process.
 */
export interface IEnvLoader {
    /**
     * Loads environment variables from the .env file, overriding existing values.
     */
    load(): void;
}

/**
 * Dotenv implementation that forces loading values from the .env file.
 */
export class DotenvForceLoader implements IEnvLoader {
    /**
     * Forces loading variables from .env and overrides pre-existing process.env keys.
     */
    public load(): void {
        config({ override: true });
    }
}