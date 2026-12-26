export type InlineProfile = 'paragraph' | 'atx-heading' | 'setext-heading' | 'table-cell' | 'thematic-break' | 'inline';
export interface IBlockProfile {
    readonly prefixRules: readonly ('header' | 'hr' | 'code_fence' | 'multiple_math')[];
    readonly referenceDefinitions: boolean;
}
export declare const BLOCK_PROFILES: Readonly<Record<InlineProfile, IBlockProfile>>;
export declare function profileForBlock(blockName: string): InlineProfile;
