import { useEffect, useMemo, useRef, useState } from 'react';
import type { GanttBlock, GanttRow } from '../types';
import { COLOR_PALETTE } from '../utils/color';
import { addJapaneseBusinessDays } from '../utils/japanHolidays';

type Props = {
  initial?: GanttBlock | null;
  rows: GanttRow[];
  onClose: () => void;
  onSubmit: (payload: GanttBlock, options?: { continueAdding?: boolean }) => void;
  onAddRow?: (rowTitle: string) => boolean;
  onDelete?: () => void;
};


function normalizeInitialBlock(initial: GanttBlock): GanttBlock {
  return {
    ...initial,
    effort_days: initial.effort_days ?? 1,
    level:
      initial.level ??
      initial.level1?.trim() ??
      initial.level2?.trim() ??
      initial.level3?.trim() ??
      ''
  };
}

function emptyBlock(rows: GanttRow[]): GanttBlock {
  const fallback = rows[0];
  const today = new Date().toISOString().slice(0, 10);
  return {
    block_id: `blk-${Date.now()}`,
    block_label: '',
    row_title: fallback?.row_title ?? '新規行',
    start_date: today,
    end_date: today,
    effort_days: 1,
    assignee: '',
    level: '',
    custom_color: COLOR_PALETTE[0],
    note: '',
    progress: 0
  };
}

export function BlockModal({ initial, rows, onClose, onSubmit, onAddRow, onDelete }: Props) {
  const [draft, setDraft] = useState<GanttBlock>(() =>
    initial ? normalizeInitialBlock(initial) : emptyBlock(rows)
  );
  const [autoEndDate, setAutoEndDate] = useState(!initial);
  const [isAddingRow, setIsAddingRow] = useState(false);
  const [newRowTitle, setNewRowTitle] = useState('');
  const taskNameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initial) {
      setAutoEndDate(false);
      setDraft(normalizeInitialBlock(initial));
      return;
    }
    setDraft(emptyBlock(rows));
    setAutoEndDate(true);
  }, [initial, rows]);

  const rowTitles = useMemo(() => rows.map((row) => row.row_title), [rows]);

  useEffect(() => {
    if (initial || !autoEndDate || !draft.start_date || !draft.effort_days) {
      return;
    }
    const calculatedEndDate = addJapaneseBusinessDays(draft.start_date, draft.effort_days);
    setDraft((current) =>
      current.end_date === calculatedEndDate ? current : { ...current, end_date: calculatedEndDate }
    );
  }, [autoEndDate, draft.start_date, draft.effort_days, initial]);

  const handleAddRow = () => {
    const normalizedTitle = newRowTitle.trim();
    if (!normalizedTitle) {
      alert('追加する行名を入力してください');
      return;
    }
    if (!onAddRow?.(normalizedTitle)) {
      return;
    }
    setDraft({ ...draft, row_title: normalizedTitle });
    setNewRowTitle('');
    setIsAddingRow(false);
  };

  const submitDraft = (continueAdding = false) => {
    if (!draft.block_label.trim()) {
      alert('タスク名は必須です');
      return;
    }
    if (!draft.effort_days || draft.effort_days < 1) {
      alert('工数は1以上で入力してください');
      return;
    }
    if (draft.end_date < draft.start_date) {
      alert('終了予定日は開始日以降にしてください');
      return;
    }

    onSubmit(
      {
        ...draft,
        block_label: draft.block_label.trim(),
        level: draft.level?.trim() || undefined,
        level1: undefined,
        level2: undefined,
        level3: undefined
      },
      { continueAdding }
    );

    if (continueAdding) {
      setDraft({
        ...emptyBlock(rows),
        row_title: draft.row_title,
        level: draft.level ?? ''
      });
      window.setTimeout(() => taskNameInputRef.current?.focus(), 0);
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal wide">
        <h3>{initial ? 'タスクを編集' : 'タスクを追加'}</h3>

        <div className="grid-2 block-form">
          <label>
            行名
            {isAddingRow ? (
              <div className="inline-add-row">
                <input
                  value={newRowTitle}
                  onChange={(e) => setNewRowTitle(e.target.value)}
                  placeholder="新しい行名"
                  autoFocus
                />
                <button type="button" onClick={handleAddRow}>追加</button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingRow(false);
                    setNewRowTitle('');
                  }}
                >
                  戻る
                </button>
              </div>
            ) : (
              <select
                value={draft.row_title}
                onChange={(e) => {
                  if (e.target.value === '__add-row__') {
                    setIsAddingRow(true);
                    return;
                  }
                  setDraft({ ...draft, row_title: e.target.value });
                }}
              >
                {rowTitles.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
                {!initial && <option value="__add-row__">新しい行を追加...</option>}
              </select>
            )}
          </label>

          <label>
            <span className="field-label-row">
              ブロック名
              <span
                className="info-badge"
                tabIndex={0}
                aria-label="ブロック名は任意です。同じ行のタスクをカテゴリや工程などで囲いたい場合に使用"
              >
                i
              </span>
            </span>
            <input value={draft.level ?? ''} onChange={(e) => setDraft({ ...draft, level: e.target.value })} />
          </label>

          <label>
            タスク名
            <input
              ref={taskNameInputRef}
              value={draft.block_label}
              onChange={(e) => setDraft({ ...draft, block_label: e.target.value })}
            />
          </label>

          <label>
            タスク色
            <div className="palette palette-only">
              {COLOR_PALETTE.map((c) => {
                const selectedColor = draft.custom_color || COLOR_PALETTE[0];
                return (
                  <button
                    key={c}
                    type="button"
                    className={`swatch${selectedColor === c ? ' swatch-selected' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setDraft({ ...draft, custom_color: c })}
                    aria-label={c}
                    aria-pressed={selectedColor === c}
                  />
                );
              })}
            </div>
          </label>

          <label>
            開始日
            <input
              type="date"
              value={draft.start_date}
              onChange={(e) => setDraft({ ...draft, start_date: e.target.value })}
            />
          </label>

          <label>
            工数（人日）
            <input
              type="number"
              min={1}
              step={1}
              value={draft.effort_days ?? 1}
              onChange={(e) => setDraft({ ...draft, effort_days: Number(e.target.value) })}
            />
          </label>

          <label>
            <span className="field-label-row">
              終了予定日
              <span
                className="info-badge"
                tabIndex={0}
                aria-label="開始日と工数から、土日と日本の祝日を除いた営業日で自動設定"
              >
                i
              </span>
            </span>
            <input
              type="date"
              value={draft.end_date}
              onChange={(e) => {
                setAutoEndDate(false);
                setDraft({ ...draft, end_date: e.target.value });
              }}
            />
          </label>

          <label className="auto-end-toggle-label">
            自動計算
            <div className="checkbox-field">
              <input
                type="checkbox"
                checked={autoEndDate}
                onChange={(e) => setAutoEndDate(e.target.checked)}
              />
              営業日で終了予定日を設定
            </div>
          </label>

          <label>
            進捗率 (0-100)
            <input
              type="number"
              min={0}
              max={100}
              value={draft.progress ?? 0}
              onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value) })}
            />
          </label>

          <label>
            担当者
            <input
              value={draft.assignee ?? ''}
              onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
              placeholder="例: 山田 太郎"
            />
          </label>
        </div>

        <label>
          メモ
          <textarea value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} rows={3} />
        </label>

        <div className="modal-actions">
          {initial && onDelete && (
            <button
              className="danger"
              onClick={() => {
                if (confirm('このタスクを削除しますか？')) {
                  onDelete();
                }
              }}
            >
              削除
            </button>
          )}
          <button onClick={onClose}>キャンセル</button>
          {!initial && (
            <button onClick={() => submitDraft(true)}>続けて追加</button>
          )}
          <button className="primary" onClick={() => submitDraft(false)}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
