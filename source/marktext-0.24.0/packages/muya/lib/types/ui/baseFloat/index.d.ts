import type { Middleware, ReferenceElement } from '@floating-ui/dom';
import type { Muya } from '../../index';
import type { IBaseOptions } from '../types';
import './index.css';
declare abstract class BaseFloat {
    muya: Muya;
    name: string;
    protected options: IBaseOptions;
    status: boolean;
    capturesContentKeydown: boolean;
    floatBox: HTMLElement | null;
    container: HTMLElement | null;
    private _lastScrollTop;
    protected cb: (...args: unknown[]) => void;
    private _cleanup;
    private _resizeObserver;
    constructor(muya: Muya, name: string, options?: {});
    init(): void;
    listen(): void;
    hide(): void;
    protected getPositionMiddleware(): Middleware[];
    show(reference: ReferenceElement, cb?: (...args: never[]) => void): void;
    destroy(): void;
}
export default BaseFloat;
