import { toPng } from 'html-to-image';
import { useRef, useState } from 'react';
import { BlockModal } from './components/BlockModal';
import { GanttChart } from './components/GanttChart';
import { RowModal } from './components/RowModal';
import { TopBar } from './components/TopBar';
import { useGanttStore } from './store/useGanttStore';
import type { GanttBlock, GanttRow } from './types';
import { exportStateToCsv, exportStateToTsv, parseCsvToState } from './utils/csv';

function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

export default function App() {
  const {
    viewUnit,
    rows,
    blocks,
    setViewUnit,
    setAllData,
    addRow,
    updateRow,
    deleteRow,
    reorderRows,
    addBlock,
    updateBlock,
    deleteBlock
  } = useGanttStore();

  const [error, setError] = useState<string>('');
  const [showWeekendColumns, setShowWeekendColumns] = useState(false);
  const [showTodayLine, setShowTodayLine] = useState(true);
  const [periodStartWeek, setPeriodStartWeek] = useState('');
  const [periodEndWeek, setPeriodEndWeek] = useState('');
  const [editingRow, setEditingRow] = useState<GanttRow | null>(null);
  const [showRowModal, setShowRowModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<GanttBlock | null>(null);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedWbs, setPastedWbs] = useState('');

  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);

  const closeRowModal = () => {
    setShowRowModal(false);
    setEditingRow(null);
  };

  const closeBlockModal = () => {
    setShowBlockModal(false);
    setEditingBlock(null);
  };

  return (
    <div className="app">
      <h1>簡易ガントチャート作成アプリ</h1>

      <TopBar
        viewUnit={viewUnit}
        onChangeViewUnit={setViewUnit}
        showWeekendColumns={showWeekendColumns}
        onToggleWeekendColumns={() => setShowWeekendColumns((prev) => !prev)}
        showTodayLine={showTodayLine}
        onToggleTodayLine={() => setShowTodayLine((prev) => !prev)}
        periodStartWeek={periodStartWeek}
        periodEndWeek={periodEndWeek}
        onChangePeriodStartWeek={setPeriodStartWeek}
        onChangePeriodEndWeek={setPeriodEndWeek}
        onResetPeriod={() => {
          setPeriodStartWeek('');
          setPeriodEndWeek('');
        }}
        onAddRow={() => {
          setError('');
          setEditingRow(null);
          setShowRowModal(true);
        }}
        onAddBlock={() => {
          setError('');
          if (rows.length === 0) {
            setError('先に行を追加してください');
            return;
          }
          setEditingBlock(null);
          setShowBlockModal(true);
        }}
        onClearAll={() => {
          setError('');
          if (!confirm('すべての行とタスクを削除して、空の状態から作成しますか？')) {
            return;
          }
          setAllData([], []);
          setPeriodStartWeek('');
          setPeriodEndWeek('');
          closeRowModal();
          closeBlockModal();
        }}
        onImportCsv={() => csvInputRef.current?.click()}
        onExportCsv={() => {
          const csv = exportStateToCsv(rows, blocks);
          downloadText('gantt-export.csv', `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
        }}
        onPasteWbs={() => {
          setError('');
          setPastedWbs('');
          setShowPasteModal(true);
        }}
        onCopyWbs={async () => {
          try {
            await copyText(exportStateToTsv(rows, blocks));
            setError('');
            alert('Excel貼り付け用の表をコピーしました。Excelで貼り付けてください。');
          } catch {
            setError('クリップボードへのコピーに失敗しました');
          }
        }}
        onExportPng={async () => {
          if (!chartRef.current) {
            return;
          }
          try {
            const chartElement = chartRef.current;
            const chartRect = chartElement.getBoundingClientRect();
            const overflowRight = Array.from(
              chartElement.querySelectorAll<HTMLElement>('.gantt-block span, .hierarchy-band-label')
            ).reduce((right, element) => {
              const rect = element.getBoundingClientRect();
              return Math.max(right, rect.right - chartRect.left);
            }, chartRect.width);
            const exportWidth = Math.ceil(Math.max(chartRect.width, overflowRight + 24));
            const exportHeight = Math.ceil(chartElement.scrollHeight + 12);
            const dataUrl = await toPng(chartElement, {
              pixelRatio: 2,
              cacheBust: true,
              backgroundColor: '#ffffff',
              width: exportWidth,
              height: exportHeight
            });
            const link = document.createElement('a');
            link.download = 'gantt.png';
            link.href = dataUrl;
            link.click();
          } catch {
            setError('PNG出力に失敗しました');
          }
        }}
      />

      {error && <div className="error-box">{error}</div>}

      <div className="chart-scroll">
        <GanttChart
          chartRef={chartRef}
          viewUnit={viewUnit}
          showWeekendColumns={showWeekendColumns}
          showTodayLine={showTodayLine}
          periodStartWeek={periodStartWeek}
          periodEndWeek={periodEndWeek}
          rows={rows}
          blocks={blocks}
          onReorderRows={reorderRows}
          onEditRow={(row) => {
            setEditingRow(row);
            setShowRowModal(true);
          }}
          onEditBlock={(block) => {
            setEditingBlock(block);
            setShowBlockModal(true);
          }}
        />
      </div>

      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        style={{ display: 'none' }}
        onChange={async (e) => {
          setError('');
          const file = e.target.files?.[0];
          e.currentTarget.value = '';
          if (!file) {
            return;
          }
          try {
            const text = await file.text();
            const state = parseCsvToState(text);
            setAllData(state.rows, state.blocks);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'CSVインポートに失敗しました');
          }
        }}
      />

      {showRowModal && (
        <RowModal
          initial={editingRow}
          onClose={closeRowModal}
          onDelete={() => {
            if (!editingRow) {
              return;
            }
            if (!confirm(`行「${editingRow.row_title}」を削除します。関連タスクも削除されます。`)) {
              return;
            }
            deleteRow(editingRow.id);
            closeRowModal();
          }}
          onSubmit={(payload) => {
            setError('');
            const duplicate = rows.some(
              (row) =>
                row.row_title === payload.row_title &&
                (!editingRow || row.id !== editingRow.id)
            );
            if (duplicate) {
              setError('同じ行タイトル1/2の行が既に存在します');
              return;
            }
            if (editingRow) {
              updateRow(editingRow.id, payload);
            } else {
              const maxOrder = rows.reduce((max, row) => Math.max(max, row.row_order), 0);
              addRow({ ...payload, row_order: maxOrder + 1 });
            }
            closeRowModal();
          }}
        />
      )}

      {showBlockModal && (
        <BlockModal
          rows={rows}
          initial={editingBlock}
          onClose={closeBlockModal}
          onAddRow={(rowTitle) => {
            setError('');
            if (rows.some((row) => row.row_title === rowTitle)) {
              setError('同じ行名が既に存在します');
              return false;
            }
            const maxOrder = rows.reduce((max, row) => Math.max(max, row.row_order), 0);
            addRow({ row_title: rowTitle, row_order: maxOrder + 1 });
            return true;
          }}
          onDelete={() => {
            if (!editingBlock) {
              return;
            }
            deleteBlock(editingBlock.block_id);
            closeBlockModal();
          }}
          onSubmit={(payload, options) => {
            setError('');
            if (editingBlock) {
              updateBlock(editingBlock.block_id, payload);
              closeBlockModal();
              return;
            }

            addBlock({
              ...payload,
              block_id: payload.block_id || 'blk-' + Date.now()
            });
            if (!options?.continueAdding) {
              closeBlockModal();
            }
          }}
        />
      )}

      {showPasteModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="paste-wbs-title">
          <div className="modal wide">
            <h3 id="paste-wbs-title">Excel WBSを貼り付け</h3>
            <p className="paste-help">
              Excelで見出しを含む範囲をコピーして、ここに貼り付けてください。タブ区切り（TSV）として読み込みます。読み込むと現在の行とタスクは置き換わります。
            </p>
            <p className="paste-help">
              対応見出し: 行タイトル、グループ、タスク名、開始日、終了日、工数(日)、タスクID、色、備考、進捗(%)、行順（英語のCSV見出しも可）
            </p>
            <textarea
              className="paste-textarea"
              autoFocus
              value={pastedWbs}
              onChange={(e) => setPastedWbs(e.target.value)}
              placeholder={'行タイトル1\tタスク名\t開始日\t終了日\n設計\t基本設計\t2026-08-01\t2026-08-08'}
            />
            <div className="modal-actions">
              <button onClick={() => setShowPasteModal(false)}>キャンセル</button>
              <button
                className="primary"
                onClick={() => {
                  try {
                    const state = parseCsvToState(pastedWbs);
                    setAllData(state.rows, state.blocks);
                    setShowPasteModal(false);
                    setError('');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : '貼り付けたWBSを読み込めませんでした');
                  }
                }}
              >
                ガントに反映
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
