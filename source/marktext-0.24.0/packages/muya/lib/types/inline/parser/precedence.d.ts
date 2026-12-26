import type { Rules } from '../model/types';
import type { ICodeSpanReader } from './codeSpan';
export declare function lowerPriority(src: string, offset: number, rules: Rules, start?: number, codeSpans?: ICodeSpanReader): boolean;
