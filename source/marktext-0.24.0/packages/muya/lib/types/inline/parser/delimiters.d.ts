import type { IDelimiterSpan } from '../../utils/delimiters';
import type { Labels } from '../model/types';
import type { ICodeSpanReader } from './codeSpan';
import type { InlineRules } from './rules';
import type { IInlineFeatures } from './types';
import { BracketScanner } from './brackets';
export declare function scanDelimiterSpans(src: string, offset: number, rules: InlineRules, labels: Labels, options: IInlineFeatures, allowAutolinks: boolean, codeSpans?: ICodeSpanReader | undefined, brackets?: BracketScanner): Map<number, IDelimiterSpan>;
