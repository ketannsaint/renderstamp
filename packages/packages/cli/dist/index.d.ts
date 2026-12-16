#!/usr/bin/env node
export interface CliConfig {
    apiKey?: string;
    baseUrl?: string;
}
export declare function getConfigPath(homeDir?: string): string;
export declare function loadConfig(configPath?: string): Promise<CliConfig>;
export declare function saveConfig(config: CliConfig, configPath?: string): Promise<void>;
export declare function resolveCredentials(flags: {
    apiKey?: string | undefined;
    baseUrl?: string | undefined;
}, config: CliConfig, env?: NodeJS.ProcessEnv): {
    apiKey: string;
    baseUrl: string;
};
export declare function runCli(argv: string[]): Promise<number>;
//# sourceMappingURL=index.d.ts.map