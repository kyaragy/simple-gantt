import Papa from 'papaparse';
import type { GanttBlock, GanttRow } from '../types';
import { isValidYmd } from './date';

export type CsvImportResult = {
  rows: GanttRow[];
  blocks: GanttBlock[];
};

const REQUIRED_FIELDS = [
  'row_title',
  'block_label',
  'start_date',
  'end_date'
] as const;

const CSV_EXPORT_COLUMNS = [
  'row_title',
  'block_group',
  'block_label',
  'start_date',
  'end_date',
  'effort_days',
  'assignee',
  'block_id',
  'custom_color',
  'note',
  'progress',
  'row_order'
] as const;

const TSV_EXPORT_COLUMNS = [
  '行タイトル',
  'グループ',
  'タスク名',
  '開始日',
  '終了日',
  '工数(日)',
  '担当者',
  'タスクID',
  '色',
  '備考',
  '進捗(%)',
  '行順'
] as const;

const HEADER_ALIASES: Record<string, string> = {
  '行タイトル': 'row_title',
  'グループ': 'block_group',
  'タスク名': 'block_label',
  '開始日': 'start_date',
  '終了日': 'end_date',
  '工数(日)': 'effort_days',
  '工数': 'effort_days',
  '担当者': 'assignee',
  'タスクID': 'block_id',
  '色': 'custom_color',
  '備考': 'note',
  '進捗(%)': 'progress',
  '進捗': 'progress',
  '行順': 'row_order'
};

export function parseCsvToState(text: string): CsvImportResult {
  let parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true
  });

  if (parsed.errors.length > 0) {
    throw new Error(`CSV解析エラー: ${parsed.errors[0]?.message ?? '不明なエラー'}`);
  }

  const normalizeRecord = (record: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(record).map(([key, value]) => {
        const header = key.replace(/^\uFEFF/, '').trim();
        return [HEADER_ALIASES[header] ?? header, value];
      })
    ) as Record<string, string>;

  let normalizedData = parsed.data.map(normalizeRecord);
  // Excel から見出しを含めずにコピーした場合も、Excel用コピーと同じ列順なら読み込める。
  if (!normalizedData[0]?.row_title && text.includes('\t')) {
    const noHeaderParsed = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: true,
      delimiter: '\t'
    });
    if (noHeaderParsed.errors.length > 0) {
      throw new Error(`TSV解析エラー: ${noHeaderParsed.errors[0]?.message ?? '不明なエラー'}`);
    }
    normalizedData = noHeaderParsed.data.map((values) =>
      normalizeRecord(
        Object.fromEntries(TSV_EXPORT_COLUMNS.map((column, index) => [column, values[index] ?? '']))
      )
    );
  }

  const rowsMap = new Map<string, GanttRow>();

  const blocks = normalizedData.map((record, idx) => {
    for (const field of REQUIRED_FIELDS) {
      if (!record[field] || !record[field].trim()) {
        throw new Error(`${idx + 2}行目: 必須項目 ${field} が不足しています`);
      }
    }

    const start = record.start_date.trim();
    const end = record.end_date.trim();

    if (!isValidYmd(start) || !isValidYmd(end)) {
      throw new Error(`${idx + 2}行目: 日付形式は YYYY-MM-DD で入力してください`);
    }

    if (end < start) {
      throw new Error(`${idx + 2}行目: end_date が start_date より前です`);
    }

    const row_title = record.row_title.trim();
    const row_order = Number(record.row_order || Number.MAX_SAFE_INTEGER);

    if (!rowsMap.has(row_title)) {
      rowsMap.set(row_title, {
        id: `r-${row_title}-${idx}`,
        row_title,
        row_order: Number.isFinite(row_order) ? row_order : Number.MAX_SAFE_INTEGER
      });
    }

    const progressNum = record.progress ? Number(record.progress) : undefined;
    const effortDaysNum = record.effort_days ? Number(record.effort_days) : undefined;

    return {
      block_id: record.block_id?.trim() || `blk-${Date.now()}-${idx + 1}`,
      block_label: record.block_label.trim(),
      level:
        record.block_group?.trim() ||
        record.level?.trim() ||
        record.level1?.trim() ||
        record.level2?.trim() ||
        record.level3?.trim() ||
        undefined,
      level1: record.level1?.trim() || undefined,
      level2: record.level2?.trim() || undefined,
      level3: record.level3?.trim() || undefined,
      row_title,
      start_date: start,
      end_date: end,
      effort_days: Number.isFinite(effortDaysNum as number) ? effortDaysNum : undefined,
      assignee: record.assignee?.trim() || undefined,
      custom_color: record.custom_color?.trim() || undefined,
      note: record.note?.trim() || undefined,
      progress: Number.isFinite(progressNum as number) ? progressNum : undefined
    } satisfies GanttBlock;
  });

  const rows = Array.from(rowsMap.values())
    .sort((a, b) => a.row_order - b.row_order)
    .map((row, index) => ({ ...row, row_order: index + 1 }));

  return { rows, blocks };
}

export function exportStateToCsv(rows: GanttRow[], blocks: GanttBlock[]): string {
  const rowOrderMap = new Map(rows.map((row) => [row.row_title, row.row_order]));

  const data = blocks.map((block) => {
    const rec: Record<string, string | number> = {};
    for (const column of CSV_EXPORT_COLUMNS) {
      if (column === 'row_order') {
        rec.row_order = rowOrderMap.get(block.row_title) ?? '';
      } else if (column === 'block_group') {
        rec.block_group = block.level ?? '';
      } else {
        rec[column] = (block[column as keyof GanttBlock] as string | number | undefined) ?? '';
      }
    }
    return rec;
  });

  return Papa.unparse(data, { columns: [...CSV_EXPORT_COLUMNS] });
}

/** Excel にそのまま貼り付けられる、日本語見出し付きの TSV。 */
export function exportStateToTsv(rows: GanttRow[], blocks: GanttBlock[]): string {
  const rowOrderMap = new Map(rows.map((row) => [row.row_title, row.row_order]));
  const data = blocks.map((block) => ({
    '行タイトル': block.row_title,
    'グループ': block.level ?? '',
    'タスク名': block.block_label,
    '開始日': block.start_date,
    '終了日': block.end_date,
    '工数(日)': block.effort_days ?? '',
    '担当者': block.assignee ?? '',
    'タスクID': block.block_id,
    '色': block.custom_color ?? '',
    '備考': block.note ?? '',
    '進捗(%)': block.progress ?? '',
    '行順': rowOrderMap.get(block.row_title) ?? ''
  }));

  return Papa.unparse(data, { columns: [...TSV_EXPORT_COLUMNS], delimiter: '\t', newline: '\r\n' });
}
