import type { ViewUnit } from '../types';

type Props = {
  viewUnit: ViewUnit;
  onChangeViewUnit: (value: ViewUnit) => void;
  showWeekendColumns: boolean;
  onToggleWeekendColumns: () => void;
  showTodayLine: boolean;
  onToggleTodayLine: () => void;
  periodStartWeek: string;
  periodEndWeek: string;
  onChangePeriodStartWeek: (value: string) => void;
  onChangePeriodEndWeek: (value: string) => void;
  onResetPeriod: () => void;
  onAddRow: () => void;
  onAddBlock: () => void;
  onClearAll: () => void;
  onImportCsv: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: () => void;
  onExportPng: () => void;
};

export function TopBar({
  viewUnit,
  onChangeViewUnit,
  showWeekendColumns,
  onToggleWeekendColumns,
  showTodayLine,
  onToggleTodayLine,
  periodStartWeek,
  periodEndWeek,
  onChangePeriodStartWeek,
  onChangePeriodEndWeek,
  onResetPeriod,
  onAddRow,
  onAddBlock,
  onClearAll,
  onImportCsv,
  onExportCsv,
  onExportJson,
  onImportJson,
  onExportPng
}: Props) {
  const normalizedViewUnit = viewUnit === 'custom' ? 'custom' : 'level';

  return (
    <div className="topbar">
      <button onClick={onAddRow}>行追加</button>
      <button onClick={onAddBlock}>タスク追加</button>
      <button className="danger-button" onClick={onClearAll}>全削除</button>
      <button onClick={onImportCsv}>CSVインポート</button>
      <button onClick={onExportCsv}>CSVエクスポート</button>
      <button onClick={onExportJson}>JSON保存</button>
      <button onClick={onImportJson}>JSON読み込み</button>
      <button onClick={onExportPng}>PNG出力</button>
      <button onClick={onToggleWeekendColumns}>
        土日列: {showWeekendColumns ? '表示' : '非表示'}
      </button>
      <label className="line-toggle">
        <input type="checkbox" checked={showTodayLine} onChange={onToggleTodayLine} />
        Today線を表示
      </label>

      <div className="date-range-control" aria-label="表示期間">
        <span className="date-range-label">表示期間</span>
        <label>
          開始日
          <input
            type="date"
            value={periodStartWeek}
            onChange={(e) => onChangePeriodStartWeek(e.target.value)}
          />
        </label>
        <span className="date-range-separator">〜</span>
        <label>
          終了日
          <input
            type="date"
            value={periodEndWeek}
            onChange={(e) => onChangePeriodEndWeek(e.target.value)}
          />
        </label>
        <button type="button" onClick={onResetPeriod}>
          自動
        </button>
      </div>

      <label className="unit-select">
        表示単位
        <select value={normalizedViewUnit} onChange={(e) => onChangeViewUnit(e.target.value as ViewUnit)}>
          <option value="custom">行</option>
          <option value="level">ブロック</option>
        </select>
      </label>
    </div>
  );
}