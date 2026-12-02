export interface CleanPasteOptions {
  /** Default: plain. Code mode preserves the input exactly. */
  mode?: 'plain' | 'code';
  /** Join single newlines; a heuristic for PDF prose. Default: false. */
  pdf?: boolean;
}
export type ChangeType = 'line-endings' | 'control-characters' |
  'nonbreaking-spaces' | 'pdf-line-wraps' | 'horizontal-whitespace' |
  'line-edge-whitespace' | 'extra-blank-lines' | 'outer-whitespace';
export interface CleanPasteResult {
  text: string;
  /** Counts changed matches per step, not characters or original offsets. */
  changes: Array<{ type: ChangeType; count: number }>;
}
export declare function cleanPaste(text: string, options?: CleanPasteOptions): CleanPasteResult;
