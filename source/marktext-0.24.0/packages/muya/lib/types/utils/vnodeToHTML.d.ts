import type { VNode } from 'snabbdom';
/** Inline VNodes are materialized; reuse serializer policy without recursive descendant calls. */
export declare function vnodeToHTML(root: VNode): string;
