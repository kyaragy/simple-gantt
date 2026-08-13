import type { GanttBlock } from '../types';

export const COLOR_PALETTE = [
  '#7c3aed',
  '#1d4ed8',
  '#0ea5e9',
  '#22c55e',
  '#a3e635',
  '#fde68a',
  '#92400e',
  '#fdba74',
  '#ec4899',
  '#ef4444'
];

export function resolveBlockColor(block: GanttBlock): string {
  if (block.custom_color && block.custom_color.trim()) {
    return block.custom_color;
  }
  return COLOR_PALETTE[0];
}
