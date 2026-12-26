/** Scanner-local indexes and public token offsets both count UTF-16 code units. */
export declare class SourceWindow {
    readonly source: string;
    readonly offset: number;
    constructor(source: string, offset?: number);
    get end(): number;
    local(blockOffset: number): number;
    absolute(localOffset: number): number;
}
