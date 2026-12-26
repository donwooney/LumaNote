export declare const beginRules: {
    hr: RegExp;
    code_fence: RegExp;
    header: RegExp;
    reference_definition: RegExp;
    multiple_math: RegExp;
};
export declare const endRules: {
    tail_header: RegExp;
};
export type BeginRules = typeof beginRules;
export declare const commonMarkRules: {
    html_tag: RegExp;
    html_escape: RegExp;
    soft_line_break: RegExp;
    hard_line_break: RegExp;
    backlash: RegExp;
};
export type CommonMarkRules = typeof commonMarkRules;
export declare const gfmRules: {
    emoji: RegExp;
    auto_link: RegExp;
    auto_link_extension: RegExp;
};
export type GfmRules = typeof gfmRules;
export declare const inlineExtensionRules: {
    inline_math: RegExp;
    inline_math_gfm: RegExp;
    inline_math_single_backslash: RegExp;
    display_math_single_backslash: RegExp;
    inline_math_double_backslash: RegExp;
    display_math_double_backslash: RegExp;
    superscript: RegExp;
    subscript: RegExp;
    mark: RegExp;
    inline_diff: RegExp[];
    footnote_identifier: RegExp;
};
export type InlineExtensionRules = typeof inlineExtensionRules;
export declare const BACKSLASH_MATH_RULES: readonly [readonly ["inline_math_double_backslash", "texMathDoubleBackslash"], readonly ["display_math_double_backslash", "texMathDoubleBackslash"], readonly ["inline_math_single_backslash", "texMathSingleBackslash"], readonly ["display_math_single_backslash", "texMathSingleBackslash"]];
export declare const inlineRules: {
    inline_math: RegExp;
    inline_math_gfm: RegExp;
    inline_math_single_backslash: RegExp;
    display_math_single_backslash: RegExp;
    inline_math_double_backslash: RegExp;
    display_math_double_backslash: RegExp;
    superscript: RegExp;
    subscript: RegExp;
    mark: RegExp;
    inline_diff: RegExp[];
    footnote_identifier: RegExp;
    emoji: RegExp;
    auto_link: RegExp;
    auto_link_extension: RegExp;
    html_tag: RegExp;
    html_escape: RegExp;
    soft_line_break: RegExp;
    hard_line_break: RegExp;
    backlash: RegExp;
    tail_header: RegExp;
};
export type InlineRules = typeof inlineRules;
declare const EXCLUDE_KEYS: readonly ["tail_header", "backlash", "superscript", "subscript", "footnote_identifier", "inline_diff"];
type InlineRuleKeys = keyof InlineRules;
type EmojiValidateRules = {
    [keys in Exclude<InlineRuleKeys, typeof EXCLUDE_KEYS[number]>]: RegExp;
};
export declare const emojiValidateRules: EmojiValidateRules;
export declare const linkValidateRules: Pick<InlineRules, 'html_tag' | 'auto_link'>;
export {};
