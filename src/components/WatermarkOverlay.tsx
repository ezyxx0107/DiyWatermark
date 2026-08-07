import React from 'react';
import { WatermarkData } from '../types';
import { formatTemperature } from '../data/presets';

interface WatermarkOverlayProps {
  data: WatermarkData;
  scale?: number;
}

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({ data }) => {
  const sizeMult = {
    small: 0.85,
    medium: 1.0,
    large: 1.15,
  }[data.textSize || 'medium'];

  const shadowClass = data.textShadow
    ? '[text-shadow:_0_2px_6px_rgba(0,0,0,0.85)]'
    : '';

  return (
    <div
      className={`absolute inset-x-0 bottom-0 p-[3.5cqw] flex flex-row justify-between items-end gap-[2cqw] pointer-events-none select-none text-white ${shadowClass}`}
      id="watermark-overlay-container"
    >
      {/* Left Bottom Section - Main Timestamp, Location & Slogan */}
      <div className="flex flex-col gap-[1cqw] min-w-0 flex-1">
        {/* Row 1: Time | Date & Weekday & Weather */}
        <div className="flex items-center gap-[1.8cqw] flex-wrap">
          {/* Main Time */}
          <span
            className="font-bold tracking-tight font-mono text-white leading-none"
            style={{ fontSize: `${8.5 * sizeMult}cqw` }}
          >
            {data.time || '19:48'}
          </span>

          {/* Yellow Divider Line (Sharp sharp bar, no rounded corners) */}
          <div
            className="bg-[#F5A623] rounded-none shrink-0 shadow-sm"
            style={{ width: `${0.5 * sizeMult}cqw`, height: `${6.5 * sizeMult}cqw`, minWidth: '2px' }}
          />

          {/* Date & Day + Weather */}
          <div className="flex flex-col justify-center leading-tight">
            <div
              className="font-bold tracking-wide text-white"
              style={{ fontSize: `${3.2 * sizeMult}cqw` }}
            >
              {data.date || '2026-07-25'}
            </div>
            <div
              className="font-medium text-white/95 whitespace-nowrap"
              style={{ fontSize: `${2.5 * sizeMult}cqw`, marginTop: `${0.2 * sizeMult}cqw` }}
            >
              {data.dayOfWeek || '星期六'} {data.weather || '晴'} {formatTemperature(data.temperature) || '31℃'}
            </div>
          </div>
        </div>

        {/* Row 2: Location */}
        <div
          className="font-medium text-white/95 tracking-wide flex items-center gap-[1cqw]"
          style={{ fontSize: `${2.6 * sizeMult}cqw` }}
        >
          <span className="line-clamp-2">
            {data.cityDistrict || '上海市徐汇区'} · {data.placeName || '徐汇梅陇商业中心'}
          </span>
        </div>

        {/* Row 3: Badge Tag + Slogan Line */}
        <div className="flex items-center gap-[1.5cqw] flex-wrap" style={{ marginTop: `${0.5 * sizeMult}cqw` }}>
          {/* Yellow Badge */}
          {data.badgeText && (
            <span
              className="rounded-none font-bold text-white shadow-sm shrink-0 whitespace-nowrap inline-flex items-center justify-center leading-none"
              style={{
                backgroundColor: data.badgeColor || '#F5A623',
                fontSize: `${2.2 * sizeMult}cqw`,
                paddingLeft: `${1.2 * sizeMult}cqw`,
                paddingRight: `${1.2 * sizeMult}cqw`,
                paddingTop: `${0.4 * sizeMult}cqw`,
                paddingBottom: `${0.4 * sizeMult}cqw`,
              }}
            >
              {data.badgeText}
            </span>
          )}

          {/* Slogan Text */}
          {data.sloganText && (
            <span
              className="font-bold text-white tracking-wide"
              style={{ fontSize: `${2.4 * sizeMult}cqw` }}
            >
              {data.sloganText}
            </span>
          )}
        </div>
      </div>

      {/* Right Bottom Section - Stamp Logo & Verification Code */}
      <div className="flex flex-col items-end text-right shrink-0">
        <div
          className="font-extrabold text-white tracking-wider leading-tight whitespace-nowrap"
          style={{ fontSize: `${3.6 * sizeMult}cqw` }}
        >
          {data.watermarkBrand || '今日水印'}
        </div>
        <div className="flex items-center gap-[0.5cqw]" style={{ marginTop: `${0.4 * sizeMult}cqw` }}>
          <span
            className="bg-white/20 backdrop-blur-xs border border-white/40 rounded-none font-medium text-white whitespace-nowrap inline-flex items-center justify-center leading-none"
            style={{
              fontSize: `${2.1 * sizeMult}cqw`,
              paddingLeft: `${1.2 * sizeMult}cqw`,
              paddingRight: `${1.2 * sizeMult}cqw`,
              paddingTop: `${0.3 * sizeMult}cqw`,
              paddingBottom: `${0.3 * sizeMult}cqw`,
            }}
          >
            {data.watermarkSub || '相机 真实检验'}
          </span>
        </div>
        <div
          className="font-mono text-white/80 tracking-widest uppercase whitespace-nowrap"
          style={{ fontSize: `${1.8 * sizeMult}cqw`, marginTop: `${0.4 * sizeMult}cqw` }}
        >
          防伪 {data.antiFakeCode || 'HAUKA2ULMYXRDC'}
        </div>
      </div>
    </div>
  );
};

