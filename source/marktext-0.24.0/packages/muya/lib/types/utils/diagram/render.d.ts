export declare function finalizeRenderedDiagram(target: HTMLElement, fallbackLabel: string): () => void;
export declare function withMermaidInit(code: string, config: Record<string, unknown>): string;
export interface IRenderOptions {
    type: string;
    code: string;
    target: HTMLElement;
    vegaTheme: string;
    mermaidTheme: string;
    plantumlServer: string;
    sequenceTheme: 'hand' | 'simple';
}
export interface IExportRenderOptions extends IRenderOptions {
    htmlLabels: boolean;
}
export declare function renderDiagramForExport({ htmlLabels, ...options }: IExportRenderOptions): Promise<void>;
export declare function renderDiagram({ type, code, target, vegaTheme, mermaidTheme, plantumlServer, sequenceTheme, }: IRenderOptions): Promise<void>;
