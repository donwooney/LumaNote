import type { Token } from './model/types';
export declare enum SourceGenerationMode {
    PreserveSource = "preserve-source",
    RebuildWrappers = "rebuild-wrappers"
}
export declare function generator(tokens: Token[], mode?: SourceGenerationMode): string;
