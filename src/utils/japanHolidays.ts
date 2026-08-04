function toYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateFromParts(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

function nthMonday(year: number, month: number, nth: number): Date {
  const first = dateFromParts(year, month, 1);
  const offset = (8 - first.getDay()) % 7;
  return dateFromParts(year, month, 1 + offset + (nth - 1) * 7);
}

function vernalEquinoxDay(year: number): number {
  if (year <= 2099) {
    return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
  }
  return 20;
}

function autumnalEquinoxDay(year: number): number {
  if (year <= 2099) {
    return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
  }
  return 23;
}

function getBaseJapaneseHolidaySet(year: number): Set<string> {
  const holidays = new Set<string>();
  const add = (month: number, day: number) => holidays.add(toYmd(dateFromParts(year, month, day)));
  const addDate = (date: Date) => holidays.add(toYmd(date));

  add(1, 1);
  addDate(nthMonday(year, 1, 2));
  add(2, 11);
  add(2, 23);
  add(3, vernalEquinoxDay(year));
  add(4, 29);
  add(5, 3);
  add(5, 4);
  add(5, 5);
  addDate(nthMonday(year, 7, 3));
  add(8, 11);
  addDate(nthMonday(year, 9, 3));
  add(9, autumnalEquinoxDay(year));
  addDate(nthMonday(year, 10, 2));
  add(11, 3);
  add(11, 23);

  return holidays;
}

export function getJapaneseHolidaySet(year: number): Set<string> {
  const holidays = getBaseJapaneseHolidaySet(year);
  const baseHolidays = Array.from(holidays).sort();

  for (const ymd of baseHolidays) {
    const holiday = new Date(`${ymd}T00:00:00`);
    if (holiday.getDay() !== 0) {
      continue;
    }
    const substitute = new Date(holiday);
    do {
      substitute.setDate(substitute.getDate() + 1);
    } while (holidays.has(toYmd(substitute)));
    holidays.add(toYmd(substitute));
  }

  const cursor = dateFromParts(year, 1, 2);
  const end = dateFromParts(year, 12, 30);
  for (let date = cursor; date < end; date.setDate(date.getDate() + 1)) {
    const ymd = toYmd(date);
    if (holidays.has(ymd)) {
      continue;
    }
    const prev = new Date(date);
    prev.setDate(prev.getDate() - 1);
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    if (holidays.has(toYmd(prev)) && holidays.has(toYmd(next))) {
      holidays.add(ymd);
    }
  }

  return holidays;
}

export function isJapaneseHoliday(date: Date): boolean {
  return getJapaneseHolidaySet(date.getFullYear()).has(toYmd(date));
}

export function isBusinessDayInJapan(date: Date): boolean {
  const day = date.getDay();
  return day !== 0 && day !== 6 && !isJapaneseHoliday(date);
}

export function addJapaneseBusinessDays(startYmd: string, effortDays: number): string {
  const effort = Math.max(1, Math.ceil(effortDays));
  const cursor = new Date(`${startYmd}T00:00:00`);
  if (Number.isNaN(cursor.getTime())) {
    return startYmd;
  }

  let counted = 0;
  while (counted < effort) {
    if (isBusinessDayInJapan(cursor)) {
      counted += 1;
      if (counted === effort) {
        return toYmd(cursor);
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return toYmd(cursor);
}
