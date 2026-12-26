import type Parent from '../block/base/parent';
import type { Muya } from '../muya';
export interface ITocItem {
    content: string;
    contentHtml: string;
    lvl: number;
    slug: string;
    githubSlug: string;
}
export declare function stableSlug(block: Parent): string;
export declare function getTOC(muya: Muya): ITocItem[];
