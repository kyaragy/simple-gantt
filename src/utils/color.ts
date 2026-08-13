import type { GanttBlock } from '../types';

export const COLOR_PALETTE = [
  '#93c5fd', // 青
  '#5eead4', // 青緑
  '#bef264', // 黄緑
  '#fde047', // 黄
  '#fdba74', // 橙
  '#fca5a5', // 赤
  '#c4b5fd' // 紫
];

export function resolveBlockColor(block: GanttBlock): string {
  if (block.custom_color && block.custom_color.trim()) {
    return block.custom_color;
  }
  return COLOR_PALETTE[0];
}
