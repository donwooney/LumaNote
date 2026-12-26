import type { BeginRuleToken, ReferenceDefinitionToken } from '../model/types';
import type { IBlockProfile } from './profiles';
import type { IInlineFeatures } from './types';
export type PrefixMatch = Omit<BeginRuleToken, 'parent' | 'range'> | Omit<ReferenceDefinitionToken, 'parent' | 'range'>;
export declare function matchPrefix(source: string, profile: IBlockProfile, features: IInlineFeatures): PrefixMatch | null;
