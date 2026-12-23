import { WatermarkData } from '../types';
import { generateAntiFakeCode, getDayOfWeekChinese, formatTemperature } from '../data/presets';

// Helper to shift time and date sequentially by minutes for multi-photo grids
function addMinutesToWatermark(dateStr: string, timeStr: string, minutesToAdd: number) {
  if (minutesToAdd === 0) {
    return {
      time: timeStr,
      date: dateStr,
      dayOfWeek: getDayOfWeekChinese(dateStr),
    };
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);

  const d = new Date(year, month - 1, day, hours, minutes);
  d.setMinutes(d.getMinutes() + minutesToAdd);

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const newDateStr = `${yyyy}-${mm}-${dd}`;

  const newHh = String(d.getHours()).padStart(2, '0');
  const newMm = String(d.getMinutes()).padStart(2, '0');
  const newTimeStr = `${newHh}:${newMm}`;

  return {
    time: newTimeStr,
    date: newDateStr,
    dayOfWeek: getDayOfWeekChinese(newDateStr),
  };
}

export async function renderWatermarkCanvas(
  images: string[],
  data: WatermarkData,
  antiFakeCodes: string[],
  aspectRatio: '3:4' | '4:3' | '9:16' | '1:1' = '3:4'
): Promise<string> {
  let cellW = 1080;
  let cellH = 1440;

  if (aspectRatio === '4:3') {
    cellW = 1440;
    cellH = 1080;
  } else if (aspectRatio === '9:16') {
    cellW = 1080;
    cellH = 1920;
  } else if (aspectRatio === '1:1') {
    cellW = 1080;
    cellH = 1080;
  }

  const isMulti = images.length > 1;
  if (isMulti) {
    // Scale down cell size for multi-image grid to preserve canvas memory on iOS Safari
    cellW = Math.round(cellW * 0.65);
    cellH = Math.round(cellH * 0.65);
  }

  const cols = isMulti ? 2 : 1;
  const rows = isMulti ? Math.ceil(images.length / 2) : 1;

  const canvas = document.createElement('canvas');
  canvas.width = cellW * cols;
  canvas.height = cellH * rows;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2d canvas context');

  // Background white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve) => {
      const img = new Image();
      if (src.startsWith('http://') || src.startsWith('https://')) {
        img.crossOrigin = 'anonymous';
      }
      const timer = setTimeout(() => {
        console.warn('Image load timeout, proceeding with element');
        resolve(img);
      }, 15000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        console.warn('Image load error for src');
        resolve(img);
      };
      img.src = src;
    });
  };

  const loadedImgs = await Promise.all(images.map((url) => loadImage(url)));

  for (let index = 0; index < loadedImgs.length; index++) {
    const img = loadedImgs[index];
    const col = isMulti ? index % 2 : 0;
    const row = isMulti ? Math.floor(index / 2) : 0;

    const cellX = col * cellW;
    const cellY = row * cellH;

    // Draw object-cover
    const imgWidth = img.naturalWidth || img.width || cellW;
    const imgHeight = img.naturalHeight || img.height || cellH;
    const imgRatio = (imgWidth && imgHeight) ? imgWidth / imgHeight : cellW / cellH;
    const targetRatio = cellW / cellH;

    let renderW = cellW;
    let renderH = cellH;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > targetRatio) {
      renderW = cellH * imgRatio;
      offsetX = (cellW - renderW) / 2;
    } else {
      renderH = cellW / imgRatio;
      offsetY = (cellH - renderH) / 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(cellX, cellY, cellW, cellH);
    ctx.clip();

    ctx.drawImage(img, cellX + offsetX, cellY + offsetY, renderW, renderH);

    // Dark bottom gradient for contrast
    const grad = ctx.createLinearGradient(cellX, cellY + cellH * 0.4, cellX, cellY + cellH);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.45)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(cellX, cellY + cellH * 0.4, cellW, cellH * 0.6);

    // Item watermark data
    const itemCode = index === 0 ? data.antiFakeCode : (antiFakeCodes[index] || generateAntiFakeCode());
    const intervalMins = data.timeIntervalMinutes ?? 1;
    const shifted = addMinutesToWatermark(data.date, data.time, index * intervalMins);
    const itemData: WatermarkData = {
      ...data,
      time: shifted.time,
      date: shifted.date,
      dayOfWeek: shifted.dayOfWeek,
      antiFakeCode: itemCode,
    };

    drawWatermarkOnCtx(ctx, cellX, cellY, cellW, cellH, itemData);

    ctx.restore();
  }

  try {
    return canvas.toDataURL('image/jpeg', 0.92);
  } catch (err) {
    console.warn('Canvas toDataURL JPEG failed, fallback to PNG:', err);
    return canvas.toDataURL('image/png');
  }
}

function drawWatermarkOnCtx(
  ctx: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number,
  itemData: WatermarkData
) {
  const sizeMult = {
    small: 0.85,
    medium: 1.0,
    large: 1.15,
  }[itemData.textSize || 'medium'];

  const unit = cellW / 100;
  const p = 3.5 * unit;

  ctx.save();

  if (itemData.textShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
  }

  // RIGHT BOTTOM SECTION
  const rightMargin = cellX + cellW - p;
  let currentYRight = cellY + cellH - p;

  // Anti-fake code
  const antiFakeFontSize = Math.round(1.8 * unit * sizeMult);
  ctx.font = `500 ${antiFakeFontSize}px monospace, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const antiFakeText = `防伪 ${itemData.antiFakeCode || 'HAUKA2ULMYXRDC'}`;
  ctx.fillText(antiFakeText, rightMargin, currentYRight);

  currentYRight -= antiFakeFontSize + Math.round(0.8 * unit * sizeMult);

  // Sub Badge
  const subText = itemData.watermarkSub || '相机 真实检验';
  const subFontSize = Math.round(2.1 * unit * sizeMult);
  ctx.font = `500 ${subFontSize}px system-ui, -apple-system, sans-serif`;
  const subMetrics = ctx.measureText(subText);
  const subPaddingH = Math.round(1.2 * unit * sizeMult);
  const subPaddingV = Math.round(0.4 * unit * sizeMult);
  const subBoxWidth = subMetrics.width + subPaddingH * 2;
  const subBoxHeight = Math.round(subFontSize * 1.25) + subPaddingV * 2;

  const subBoxX = rightMargin - subBoxWidth;
  const subBoxY = currentYRight - subBoxHeight;

  // Turn off shadow for box background
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(subBoxX, subBoxY, subBoxWidth, subBoxHeight);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = Math.max(1, Math.round(0.1 * unit));
  ctx.strokeRect(subBoxX, subBoxY, subBoxWidth, subBoxHeight);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(subText, subBoxX + subPaddingH, subBoxY + subBoxHeight / 2 - Math.round(0.06 * subFontSize));

  currentYRight = subBoxY - Math.round(0.8 * unit * sizeMult);

  // Brand Name
  const brandText = itemData.watermarkBrand || '今日水印';
  const brandFontSize = Math.round(3.6 * unit * sizeMult);
  ctx.font = `800 ${brandFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(brandText, rightMargin, currentYRight);


  // LEFT BOTTOM SECTION
  const leftX = cellX + p;
  let currentYLeft = cellY + cellH - p;

  // Row 3: Badge Tag + Slogan
  let row3Height = 0;
  const badgeText = itemData.badgeText;
  const sloganText = itemData.sloganText;

  if (badgeText || sloganText) {
    let currX = leftX;

    if (badgeText) {
      const badgeFontSize = Math.round(2.2 * unit * sizeMult);
      ctx.font = `700 ${badgeFontSize}px system-ui, -apple-system, sans-serif`;
      const badgeMetrics = ctx.measureText(badgeText);
      const bPadH = Math.round(1.2 * unit * sizeMult);
      const bPadV = Math.round(0.4 * unit * sizeMult);
      const bWidth = badgeMetrics.width + bPadH * 2;
      const bHeight = Math.round(badgeFontSize * 1.25) + bPadV * 2;

      const bY = currentYLeft - bHeight;

      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = itemData.badgeColor || '#F5A623';
      ctx.fillRect(currX, bY, bWidth, bHeight);
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, currX + bPadH, bY + bHeight / 2 - Math.round(0.06 * badgeFontSize));

      currX += bWidth + Math.round(1.5 * unit * sizeMult);
      row3Height = Math.max(row3Height, bHeight);

      if (sloganText) {
        const sloganFontSize = Math.round(2.4 * unit * sizeMult);
        ctx.font = `700 ${sloganFontSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(sloganText, currX, bY + bHeight / 2);
        row3Height = Math.max(row3Height, sloganFontSize);
      }
    } else if (sloganText) {
      const sloganFontSize = Math.round(2.4 * unit * sizeMult);
      ctx.font = `700 ${sloganFontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(sloganText, currX, currentYLeft);
      row3Height = Math.max(row3Height, sloganFontSize);
    }

    currentYLeft -= row3Height + Math.round(1.0 * unit * sizeMult);
  }

  // Row 2: Location
  const locText = `${itemData.cityDistrict || '上海市徐汇区'} · ${itemData.placeName || '徐汇梅陇商业中心'}`;
  const locFontSize = Math.round(2.6 * unit * sizeMult);
  ctx.font = `500 ${locFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(locText, leftX, currentYLeft);

  currentYLeft -= locFontSize + Math.round(1.2 * unit * sizeMult);

  // Row 1: Time | Date & Weekday & Weather
  const timeText = itemData.time || '19:48';
  const timeFontSize = Math.round(8.5 * unit * sizeMult);
  ctx.font = `700 ${timeFontSize}px monospace, system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';

  const timeMetrics = ctx.measureText(timeText);
  const timeWidth = timeMetrics.width;

  ctx.fillText(timeText, leftX, currentYLeft);

  // Yellow Bar
  const barWidth = Math.max(3, Math.round(0.5 * unit * sizeMult));
  const barHeight = Math.round(6.5 * unit * sizeMult);
  const barX = leftX + timeWidth + Math.round(1.8 * unit * sizeMult);
  const barY = currentYLeft - barHeight + Math.round(0.5 * unit * sizeMult);

  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#F5A623';
  ctx.fillRect(barX, barY, barWidth, barHeight);
  ctx.restore();

  // Date & Day + Weather
  const dateX = barX + barWidth + Math.round(1.8 * unit * sizeMult);

  const dateText = itemData.date || '2026-07-25';
  const dateFontSize = Math.round(3.2 * unit * sizeMult);

  const dayWeatherText = `${itemData.dayOfWeek || '星期六'} ${itemData.weather || '晴'} ${formatTemperature(itemData.temperature) || '10℃'}`;
  const dayWeatherFontSize = Math.round(2.5 * unit * sizeMult);

  ctx.font = `700 ${dateFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(dateText, dateX, currentYLeft - dayWeatherFontSize - Math.round(0.4 * unit * sizeMult));

  ctx.font = `500 ${dayWeatherFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fillText(dayWeatherText, dateX, currentYLeft);

  ctx.restore();
}
