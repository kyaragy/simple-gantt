import { useEffect, useMemo, useRef, useState } from 'react';
import type { GanttBlock, GanttRow } from '../types';
import { COLOR_PALETTE } from '../utils/color';

type Props = {
  initial?: GanttBlock | null;
  rows: GanttRow[];
  onClose: () => void;
  onSubmit: (payload: GanttBlock, options?: { continueAdding?: boolean }) => void;
  onDelete?: () => void;
};

function emptyBlock(rows: GanttRow[]): GanttBlock {
  const fallback = rows[0];
  const today = new Date().toISOString().slice(0, 10);
  return {
    block_id: `blk-${Date.now()}`,
    block_label: '',
    row_title: fallback?.row_title ?? '新規行',
    start_date: today,
    end_date: today,
    level: '',
    custom_color: COLOR_PALETTE[0],
    note: '',
    progress: 0
  };
}

export function BlockModal({ initial, rows, onClose, onSubmit, onDelete }: Props) {
  const [draft, setDraft] = useState<GanttBlock>(emptyBlock(rows));
  const taskNameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initial) {
      setDraft(emptyBlock(rows));
      return;
    }
    setDraft({
      ...initial,
      level:
        initial.level ??
        initial.level1?.trim() ??
        initial.level2?.trim() ??
        initial.level3?.trim() ??
        ''
    });
  }, [initial, rows]);

  const rowTitles = useMemo(() => rows.map((row) => row.row_title), [rows]);

  const submitDraft = (continueAdding = false) => {
    if (!draft.block_label.trim()) {
      alert('タスク名は必須です');
      return;
    }
    if (draft.end_date < draft.start_date) {
      alert('終了日は開始日以降にしてください');
      return;
    }

    onSubmit(
      {
        ...draft,
        block_label: draft.block_label.trim(),
        level: draft.level?.trim() || undefined,
        level1: undefined,
        level2: undefined,
        level3: undefined,
        row_title2: undefined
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
            <select
              value={draft.row_title}
              onChange={(e) => setDraft({ ...draft, row_title: e.target.value })}
            >
              {rowTitles.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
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
            終了日
            <input
              type="date"
              value={draft.end_date}
              onChange={(e) => setDraft({ ...draft, end_date: e.target.value })}
            />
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
