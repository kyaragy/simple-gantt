import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GanttBlock, GanttRow, GanttState, ViewUnit } from '../types';

type GanttActions = {
  setViewUnit: (viewUnit: ViewUnit) => void;
  setAllData: (rows: GanttRow[], blocks: GanttBlock[]) => void;
  addRow: (row: Omit<GanttRow, 'id'>) => void;
  updateRow: (id: string, patch: Partial<GanttRow>) => void;
  deleteRow: (id: string) => void;
  reorderRows: (rows: GanttRow[]) => void;
  addBlock: (block: GanttBlock) => void;
  updateBlock: (blockId: string, patch: Partial<GanttBlock>) => void;
  deleteBlock: (blockId: string) => void;
};

type Store = GanttState & GanttActions;

const now = Date.now();

const LEGACY_COLOR_MAP: Record<string, string> = {
  '#7c3aed': '#c4b5fd',
  '#1d4ed8': '#93c5fd',
  '#0ea5e9': '#93c5fd',
  '#bfdbfe': '#93c5fd',
  '#bae6fd': '#93c5fd',
  '#22c55e': '#bef264',
  '#bbf7d0': '#bef264',
  '#99f6e4': '#5eead4',
  '#a3e635': '#bef264',
  '#92400e': '#fdba74',
  '#ec4899': '#c4b5fd',
  '#f9a8d4': '#c4b5fd',
  '#fbcfe8': '#c4b5fd',
  '#ef4444': '#fca5a5',
  '#fecaca': '#fca5a5',
  '#e9d5ff': '#c4b5fd',
  '#ddd6fe': '#c4b5fd'
};

function normalizeLegacyColors(blocks: GanttBlock[]): GanttBlock[] {
  return blocks.map((block) => {
    const replacement = block.custom_color && LEGACY_COLOR_MAP[block.custom_color.toLowerCase()];
    return replacement ? { ...block, custom_color: replacement } : block;
  });
}

const sampleRows: GanttRow[] = [
  { id: 'r1', row_title: '会員・ログイン', row_order: 1 },
  { id: 'r2', row_title: '商品検索・商品詳細', row_order: 2 },
  { id: 'r3', row_title: 'カート・購入手続き', row_order: 3 },
  { id: 'r4', row_title: '注文・配送管理', row_order: 4 },
  { id: 'r5', row_title: 'イベント', row_order: 5 }
];

const phasePlans = [
  [
    ['要件定義', '2026-06-08', '2026-06-19', 100],
    ['基本設計', '2026-06-22', '2026-07-03', 100],
    ['詳細設計', '2026-07-06', '2026-07-17', 100],
    ['実装・単体テスト', '2026-07-21', '2026-08-14', 70],
    ['結合テスト', '2026-08-17', '2026-08-28', 15]
  ],
  [
    ['要件定義', '2026-06-08', '2026-06-19', 100],
    ['基本設計', '2026-06-22', '2026-07-03', 100],
    ['詳細設計', '2026-07-06', '2026-07-24', 100],
    ['実装・単体テスト', '2026-07-27', '2026-08-28', 55],
    ['結合テスト', '2026-08-31', '2026-09-11', 0]
  ],
  [
    ['要件定義', '2026-06-22', '2026-07-03', 100],
    ['基本設計', '2026-07-06', '2026-07-17', 100],
    ['詳細設計', '2026-07-21', '2026-08-07', 85],
    ['実装・単体テスト', '2026-08-17', '2026-09-18', 35],
    ['結合テスト', '2026-09-21', '2026-10-02', 0]
  ],
  [
    ['要件定義', '2026-07-13', '2026-07-24', 100],
    ['基本設計', '2026-07-27', '2026-08-07', 100],
    ['詳細設計', '2026-08-17', '2026-08-28', 70],
    ['実装・単体テスト', '2026-08-31', '2026-10-02', 25],
    ['結合テスト', '2026-10-05', '2026-10-16', 0]
  ]
] as const;

const featureSamples = [
  { row_title: '会員・ログイン', level: '会員登録', plan: 0 },
  { row_title: '会員・ログイン', level: 'ログイン・会員情報', plan: 1 },
  { row_title: '商品検索・商品詳細', level: '商品検索', plan: 0 },
  { row_title: '商品検索・商品詳細', level: '商品詳細・在庫表示', plan: 1 },
  { row_title: 'カート・購入手続き', level: 'カート', plan: 1 },
  { row_title: 'カート・購入手続き', level: '購入手続き・決済', plan: 2 },
  { row_title: '注文・配送管理', level: '注文管理', plan: 2 },
  { row_title: '注文・配送管理', level: '配送管理', plan: 3 }
] as const;

const sampleBlocks: GanttBlock[] = [
  ...featureSamples.flatMap((feature, featureIndex) =>
    phasePlans[feature.plan].map(([block_label, start_date, end_date, progress], phaseIndex) => ({
      block_id: `b-${now}-${featureIndex + 1}-${phaseIndex + 1}`,
      block_label,
      level: feature.level,
      row_title: feature.row_title,
      start_date,
      end_date,
      progress
    }))
  ),
  {
    block_id: `b-${now}-21`,
    block_label: '着手承認',
    row_title: 'イベント',
    start_date: '2026-06-01',
    end_date: '2026-06-01',
    custom_color: '#bfdbfe',
    progress: 100
  },
  {
    block_id: `b-${now}-22`,
    block_label: '資料作成',
    level: '中間報告',
    row_title: 'イベント',
    start_date: '2026-08-24',
    end_date: '2026-08-28',
    custom_color: '#bfdbfe',
    progress: 40
  },
  {
    block_id: `b-${now}-23`,
    block_label: 'キックオフ',
    row_title: 'イベント',
    start_date: '2026-06-05',
    end_date: '2026-06-05',
    custom_color: '#bfdbfe',
    progress: 100
  },
  {
    block_id: `b-${now}-24`,
    block_label: '報告会議',
    level: '中間報告',
    row_title: 'イベント',
    start_date: '2026-08-31',
    end_date: '2026-08-31',
    custom_color: '#bfdbfe',
    progress: 0
  },
  {
    block_id: `b-${now}-25`,
    block_label: '資料作成',
    level: 'リリース承認',
    row_title: 'イベント',
    start_date: '2026-10-19',
    end_date: '2026-10-23',
    custom_color: '#bfdbfe',
    progress: 0
  },
  {
    block_id: `b-${now}-26`,
    block_label: '報告会議',
    level: 'リリース承認',
    row_title: 'イベント',
    start_date: '2026-10-30',
    end_date: '2026-10-30',
    custom_color: '#bfdbfe',
    progress: 0
  }
];

export const useGanttStore = create<Store>()(
  persist(
    (set) => ({
      viewUnit: 'custom',
      rows: sampleRows,
      blocks: sampleBlocks,

      setViewUnit: (viewUnit) => set({ viewUnit }),

      setAllData: (rows, blocks) => set({ rows, blocks }),

      addRow: (row) =>
        set((state) => ({
          rows: [
            ...state.rows,
            {
              ...row,
              id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
            }
          ]
        })),

      updateRow: (id, patch) =>
        set((state) => ({
          rows: state.rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
          blocks:
            patch.row_title
              ? state.blocks.map((block) => {
                  const target = state.rows.find((row) => row.id === id);
                  if (!target || block.row_title !== target.row_title) {
                    return block;
                  }
                  return {
                    ...block,
                    row_title: patch.row_title ?? block.row_title
                  };
                })
              : state.blocks
        })),

      deleteRow: (id) =>
        set((state) => {
          const target = state.rows.find((row) => row.id === id);
          if (!target) {
            return state;
          }
          return {
            rows: state.rows.filter((row) => row.id !== id),
            blocks: state.blocks.filter((block) => block.row_title !== target.row_title)
          };
        }),

      reorderRows: (rows) =>
        set({
          rows: rows.map((row, index) => ({ ...row, row_order: index + 1 }))
        }),

      addBlock: (block) =>
        set((state) => ({
          blocks: [...state.blocks, block]
        })),

      updateBlock: (blockId, patch) =>
        set((state) => ({
          blocks: state.blocks.map((block) =>
            block.block_id === blockId ? { ...block, ...patch } : block
          )
        })),

      deleteBlock: (blockId) =>
        set((state) => ({
          blocks: state.blocks.filter((block) => block.block_id !== blockId)
        }))
    }),
    {
      name: 'simple-gantt-store-v1',
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<GanttState>;
        return {
          ...currentState,
          ...persisted,
          blocks: Array.isArray(persisted.blocks)
            ? normalizeLegacyColors(persisted.blocks)
            : currentState.blocks
        };
      },
      partialize: (state) => ({
        viewUnit: state.viewUnit,
        rows: state.rows,
        blocks: state.blocks
      })
    }
  )
);
