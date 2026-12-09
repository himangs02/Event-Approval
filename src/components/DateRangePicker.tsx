'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowLeft, IconArrowRight, IconCalendar } from './Icons';

interface DateRangePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputClassName?: string;
  mode?: 'range' | 'datetime';
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function formatDmy(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function stripTime(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export default function DateRangePicker({
  value,
  onChange,
  placeholder = 'e.g., 22-12-2026 to 23-12-2026',
  inputClassName = '',
  mode = 'range',
}: DateRangePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [rangeStart, setRangeStart] = useState<Date | null>(null);
  const [rangeEnd, setRangeEnd] = useState<Date | null>(null);
  const [hour, setHour] = useState('09');
  const [minute, setMinute] = useState('00');
  const [meridiem, setMeridiem] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<Date | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = viewMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const formatDateTime = (d: Date, h: string, m: string, mer: 'AM' | 'PM') =>
    `${formatDmy(d)} ${h}:${m} ${mer}`;

  const handleDayClick = (clicked: Date) => {
    const day = stripTime(clicked);

    if (mode === 'datetime') {
      setRangeStart(day);
      setRangeEnd(null);
      onChange(formatDateTime(day, hour, minute, meridiem));
      return;
    }

    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(day);
      setRangeEnd(null);
      onChange(formatDmy(day));
      return;
    }

    if (day.getTime() < rangeStart.getTime()) {
      setRangeStart(day);
      setRangeEnd(null);
      onChange(formatDmy(day));
      return;
    }

    if (sameDay(day, rangeStart)) {
      setRangeEnd(day);
      onChange(formatDmy(day));
      setOpen(false);
      return;
    }

    setRangeEnd(day);
    onChange(`${formatDmy(rangeStart)} to ${formatDmy(day)}`);
    setOpen(false);
  };

  const updateTime = (h: string, m: string, mer: 'AM' | 'PM') => {
    setHour(h);
    setMinute(m);
    setMeridiem(mer);
    if (rangeStart) {
      onChange(formatDateTime(rangeStart, h, m, mer));
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClassName} pr-9`}
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={() => setOpen((prev) => !prev)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787774] hover:text-[#111111] p-1 cursor-pointer transition-colors"
      >
        <IconCalendar className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-30 w-72 rounded-[8px] bg-[#FFFFFF] border border-[#EAEAEA] shadow-[0_6px_20px_rgba(17,17,17,0.06)] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() =>
                setViewMonth(
                  (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                )
              }
              className="p-1.5 rounded-[6px] border border-[#EAEAEA] text-[#2F3437] hover:bg-[#F7F6F3] cursor-pointer"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-semibold text-[#111111]">
              {monthLabel}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() =>
                setViewMonth(
                  (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                )
              }
              className="p-1.5 rounded-[6px] border border-[#EAEAEA] text-[#2F3437] hover:bg-[#F7F6F3] cursor-pointer"
            >
              <IconArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="text-[10px] font-medium text-[#787774] py-1"
              >
                {w}
              </div>
            ))}

            {calendarDays.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} />;
              }

              const isStart = rangeStart && sameDay(day, rangeStart);
              const isEnd = rangeEnd && sameDay(day, rangeEnd);
              const inRange =
                mode === 'range' &&
                rangeStart &&
                rangeEnd &&
                day.getTime() > rangeStart.getTime() &&
                day.getTime() < rangeEnd.getTime();

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  className={`h-8 rounded-[6px] font-mono text-xs transition-colors cursor-pointer ${
                    isStart || isEnd
                      ? 'bg-[#111111] text-[#FFFFFF] font-semibold'
                      : inRange
                      ? 'bg-[#F7F6F3] text-[#111111]'
                      : 'text-[#2F3437] hover:bg-[#F7F6F3]'
                  }`}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          {mode === 'datetime' && (
            <div className="pt-2 border-t border-[#EAEAEA] flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#787774]">Time</span>
              <div className="flex items-center gap-1">
                <select
                  value={hour}
                  onChange={(e) => updateTime(e.target.value, minute, meridiem)}
                  className="rounded-[6px] border border-[#EAEAEA] bg-[#FFFFFF] px-1.5 py-1 font-mono text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  {Array.from({ length: 12 }, (_, i) =>
                    String(i + 1).padStart(2, '0')
                  ).map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[#787774]">:</span>
                <select
                  value={minute}
                  onChange={(e) => updateTime(hour, e.target.value, meridiem)}
                  className="rounded-[6px] border border-[#EAEAEA] bg-[#FFFFFF] px-1.5 py-1 font-mono text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  {['00', '15', '30', '45'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={meridiem}
                  onChange={(e) =>
                    updateTime(hour, minute, e.target.value as 'AM' | 'PM')
                  }
                  className="rounded-[6px] border border-[#EAEAEA] bg-[#FFFFFF] px-1.5 py-1 font-mono text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#EAEAEA] text-[11px]">
            <button
              type="button"
              onClick={() => {
                setRangeStart(null);
                setRangeEnd(null);
                onChange('');
              }}
              className="text-[#787774] hover:text-[#111111] cursor-pointer"
            >
              Clear
            </button>
            <span className="text-[#787774]">
              {mode === 'datetime'
                ? 'Pick date & time'
                : rangeStart && !rangeEnd
                ? 'Select end date'
                : 'Pick single or range'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-medium text-[#111111] hover:underline cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
