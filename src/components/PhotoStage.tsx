import React, { useRef, useState, useEffect } from 'react';
import { WatermarkData } from '../types';
import { WatermarkOverlay } from './WatermarkOverlay';
import { generateAntiFakeCode, getDayOfWeekChinese, getQuickCollageSchedule, QUICK_COLLAGE_PRESETS, QuickCollagePreset } from '../data/presets';
import { renderWatermarkCanvas } from '../utils/canvasExporter';
import { Upload, Camera, Download, RefreshCw, Check, Trash2, Plus, Grid2X2, Image as ImageIcon, X, ExternalLink, Share2, RotateCcw, Sparkles, Coffee, Sun, Sunset, Moon } from 'lucide-react';
import html2canvas from 'html2canvas';

// Helper to shift time and date sequentially by minutes for multi-photo grids
function addMinutesToWatermark(dateStr: string, timeStr: string, minutesToAdd: number) {
  if (!timeStr) return { time: '19:48', date: dateStr || '2026-07-25', dayOfWeek: '星期六' };
  const parts = timeStr.split(':');
  const hh = parseInt(parts[0] || '19', 10);
  const mm = parseInt(parts[1] || '48', 10);

  const baseDate = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(baseDate.getTime())) {
    baseDate.setTime(Date.now());
  }

  baseDate.setHours(hh, mm, 0, 0);
  baseDate.setMinutes(baseDate.getMinutes() + minutesToAdd);

  const newYYYY = baseDate.getFullYear();
  const newMM = String(baseDate.getMonth() + 1).padStart(2, '0');
  const newDD = String(baseDate.getDate()).padStart(2, '0');
  const newHh = String(baseDate.getHours()).padStart(2, '0');
  const newMm = String(baseDate.getMinutes()).padStart(2, '0');

  const newDateStr = `${newYYYY}-${newMM}-${newDD}`;
  const newTimeStr = `${newHh}:${newMm}`;

  return {
    time: newTimeStr,
    date: newDateStr,
    dayOfWeek: getDayOfWeekChinese(newDateStr),
  };
}

// Convert image File to a clean Data URL
async function processFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve((e.target?.result as string) || '');
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

async function ensureDataUrl(url: string): Promise<string> {
  if (!url) return url;
  if (url.startsWith('data:')) {
    return url;
  }

  // 1. Try fetching directly
  try {
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      const text = await blob.text();
      if (text.trim().startsWith('<svg')) {
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text.trim());
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string) || url);
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(blob);
      });
      if (dataUrl && dataUrl.startsWith('data:')) return dataUrl;
    }
  } catch (err) {
    console.warn('Fetch image to Data URL failed:', err);
  }

  // 2. Fallback to Image element with crossOrigin
  return new Promise((resolve) => {
    const timeoutId = setTimeout(() => resolve(url), 2000);
    const img = new Image();
    if (url.startsWith('http://') || url.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      clearTimeout(timeoutId);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 1200;
        canvas.height = img.naturalHeight || img.height || 1600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/jpeg', 0.92));
          return;
        }
      } catch (e) {
        console.warn('Canvas conversion failed, fallback to original:', e);
      }
      resolve(url);
    };
    img.onerror = () => {
      clearTimeout(timeoutId);
      resolve(url);
    };
    img.src = url;
  });
}

// Convert Data URL to Blob for reliable browser file downloading
function dataURLtoBlob(dataurl: string) {
  const arr = dataurl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bstr = atob(arr[1] || '');
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

interface PhotoStageProps {
  data: WatermarkData;
  onDataChange?: (newData: WatermarkData) => void;
  bgUrl: string;
  onBgChange: (newUrl: string) => void;
  onOpenCamera: () => void;
  onReset?: () => void;
  quickPresetTrigger?: { preset: QuickCollagePreset; timestamp: number } | null;
}

export const PhotoStage: React.FC<PhotoStageProps> = ({
  data,
  onDataChange,
  bgUrl,
  onBgChange,
  onOpenCamera,
  onReset,
  quickPresetTrigger,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Multi-image list (max 10)
  const [images, setImages] = useState<string[]>(bgUrl ? [bgUrl] : []);
  const [antiFakeCodes, setAntiFakeCodes] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedImageUrl, setExportedImageUrl] = useState<string | null>(null);
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);

  // Handle selecting a quick collage preset (loads images from assets)
  const handleSelectQuickCollage = async (preset: QuickCollagePreset) => {
    setIsQuickModalOpen(false);
    setIsExporting(true);
    setExportedImageUrl(null); // Reset any existing exported preview modal

    try {
      const loadedUrls = await Promise.all(
        preset.images.map((url) => ensureDataUrl(url))
      );
      setImages(loadedUrls);

      // Generate BRAND-NEW anti-fake code for main watermark and each photo in collage
      const newMainCode = generateAntiFakeCode();
      const newCodes = loadedUrls.map((_, i) => (i === 0 ? newMainCode : generateAntiFakeCode()));
      setAntiFakeCodes(newCodes);

      if (loadedUrls.length > 0) {
        onBgChange(loadedUrls[0]);
      }

      if (onDataChange) {
        const schedule = getQuickCollageSchedule(preset, data.date);
        onDataChange({
          ...data,
          antiFakeCode: newMainCode,
          badgeText: preset.badgeText || data.badgeText,
          badgeColor: preset.badgeColor || data.badgeColor,
          sloganText: preset.sloganText || data.sloganText,
          ...(schedule.defaultTime ? { time: schedule.defaultTime, isRealtime: false } : {}),
          ...(schedule.timeIntervalMinutes !== undefined
            ? { timeIntervalMinutes: schedule.timeIntervalMinutes }
            : {}),
        });
      }
    } catch (err) {
      console.error('Failed to load preset images:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Respond to quickPresetTrigger prop changes
  useEffect(() => {
    if (!quickPresetTrigger) return;
    handleSelectQuickCollage(quickPresetTrigger.preset);
  }, [quickPresetTrigger]);

  // Sync with single bgUrl prop when changed from presets & convert to Data URL for cross-origin safety
  useEffect(() => {
    if (!bgUrl) return;
    ensureDataUrl(bgUrl).then((dataUrl) => {
      setImages((prev) => {
        if (prev.includes(dataUrl) || prev.includes(bgUrl)) {
          return prev;
        }
        return [dataUrl];
      });
    });
  }, [bgUrl]);

  // Maintain unique anti-fake code for each image in grid
  useEffect(() => {
    setAntiFakeCodes((prev) => {
      const next = [...prev];
      if (next.length === 0 && data.antiFakeCode) {
        next[0] = data.antiFakeCode;
      }
      while (next.length < images.length) {
        next.push(generateAntiFakeCode());
      }
      return next.slice(0, images.length);
    });
  }, [images, data.antiFakeCode]);

  // Handle file select (supports multiple files, up to 10 max)
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 10 - images.length;
    if (remainingSlots <= 0) {
      alert('最多只能上传 10 张图片');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    const readPromises = filesToProcess.map((file: File) => processFileToDataUrl(file));

    Promise.all(readPromises).then((newImageUrls) => {
      const validUrls = newImageUrls.filter(Boolean);
      const updated = [...images, ...validUrls].slice(0, 10);
      setImages(updated);
      if (updated.length > 0) {
        onBgChange(updated[0]);
      }
    });

    // Reset input value so same files can be chosen again
    e.target.value = '';
  };

  // Drag and drop handlers
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;

    const remainingSlots = 10 - images.length;
    if (remainingSlots <= 0) {
      alert('最多只能上传 10 张图片');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    const readPromises = filesToProcess.map((file: File) => processFileToDataUrl(file));

    Promise.all(readPromises).then((newImageUrls) => {
      const validUrls = newImageUrls.filter(Boolean);
      const updated = [...images, ...validUrls].slice(0, 10);
      setImages(updated);
      if (updated.length > 0) {
        onBgChange(updated[0]);
      }
    });
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  // Remove a single image from the list
  const handleRemoveImage = (indexToRemove: number) => {
    const updated = images.filter((_, idx) => idx !== indexToRemove);
    setImages(updated);
    if (updated.length > 0) {
      onBgChange(updated[0]);
    } else {
      onBgChange('');
    }
  };

  // Export high resolution PNG image with watermark (supports multi-image grid stitching)
  const handleExportImage = async () => {
    if (images.length === 0) {
      fileInputRef.current?.click();
      return;
    }
    setIsExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 80));

    try {
      // 1. Ensure all images are converted to Data URLs to prevent CORS issues
      const convertedImages = await Promise.all(images.map((img) => ensureDataUrl(img)));
      setImages(convertedImages);

      let dataUrl = '';
      try {
        // High quality, fast, native 2D Canvas rendering (never fails on mobile or taints canvas)
        dataUrl = await renderWatermarkCanvas(convertedImages, data, antiFakeCodes);
      } catch (canvasErr) {
        console.warn('Canvas 2D render failed, fallback to html2canvas:', canvasErr);
        if (stageRef.current) {
          const canvas = await html2canvas(stageRef.current, {
            scale: 2,
            useCORS: true,
            allowTaint: false,
            backgroundColor: '#000000',
            logging: false,
          });
          dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        }
      }

      if (!dataUrl) {
        throw new Error('Export failed to generate data URL');
      }

      // 2. Keep pure Base64 Data URL so iOS Safari WebKit long press menu ("保存图片" / "添加到照片") works natively
      setExportedImageUrl(dataUrl);

      // 3. Try automatic download link for desktop or mobile browsers that support direct download
      // try {
      //   const link = document.createElement('a');
      //   const suffix = images.length > 1 ? `_拼接${images.length}图` : '';
      //   link.download = `今日水印相机_${data.date || '2026-07-25'}_${(data.time || '19:48').replace(':', '')}${suffix}.jpg`;
      //   link.href = dataUrl;
      //   document.body.appendChild(link);
      //   link.click();
      //   document.body.removeChild(link);
      // } catch (dlErr) {
      //   console.warn('Direct download link skipped, modal open for user save:', dlErr);
      // }
    } catch (err) {
      console.error('Export image failed:', err);
      alert('导出图片失败，请尝试刷新页面重试');
    } finally {
      setIsExporting(false);
    }
  };

  // Helper for native share / open image for iPhone save
  const handleShareOrSaveImage = async () => {
    if (!exportedImageUrl) return;

    try {
      const blob = dataURLtoBlob(exportedImageUrl);
      const file = new File([blob], `今日水印_${Date.now()}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: '今日水印图片',
        });
        return;
      }
    } catch (err) {
      console.warn('Native share skipped or cancelled:', err);
    }

    // Fallback: Open pure image in a clean tab
    try {
      const win = window.open();
      if (win) {
        win.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>今日水印照片</title>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body { margin:0; background:#111; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; font-family:sans-serif; }
                img { max-width:100%; height:auto; display:block; border-radius:8px; }
                p { font-size:14px; color:#f5a623; margin:16px; text-align:center; font-weight:bold; }
              </style>
            </head>
            <body>
              <p>👇 长按图片选择“保存图片”或“添加到照片”</p>
              <img src="${exportedImageUrl}" alt="水印照片" />
            </body>
          </html>
        `);
      } else {
        window.location.href = exportedImageUrl;
      }
    } catch (e) {
      window.open(exportedImageUrl, '_blank');
    }
  };

  const handleResetClick = () => {
    setImages([]);
    if (onReset) {
      onReset();
    }
  };

  const isMultiMode = images.length > 1;

  return (
    <div className="flex flex-col items-center w-full gap-4">
      {/* Action Toolbar above stage */}
      <div className="flex flex-row items-center justify-between gap-2.5 w-full max-w-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2 w-full overflow-x-auto no-scrollbar">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-95 rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[38px]"
            title="上传多张照片（最多10张）"
          >
            <Upload className="w-3.5 h-3.5 text-amber-500" />
            <span>{isMultiMode ? `加图(${images.length}/10)` : '传图(多选)'}</span>
          </button>

          <button
            onClick={onOpenCamera}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-95 rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[38px]"
            title="调起相机拍摄"
          >
            <Camera className="w-3.5 h-3.5 text-blue-500" />
            <span>拍照</span>
          </button>

          <button
            onClick={handleResetClick}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 active:scale-95 rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[38px]"
            title="重置照片与全套水印数据"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
            <span>重置</span>
          </button>

          <button
            onClick={handleExportImage}
            disabled={isExporting}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? '生成中...' : isMultiMode ? '保存/长按拼图' : '保存/长按图片'}</span>
          </button>

          <button
            onClick={() => setIsQuickModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 active:scale-95 rounded-xl border border-amber-500/30 transition-all cursor-pointer whitespace-nowrap min-h-[38px]"
            title="快捷生成组图拼图 (咖啡机/打烊场景)"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </button>
        </div>

        {/* Hidden file input with multiple selection */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>

      {/* Multi-photo mode badge header */}
      {isMultiMode && (
        <div className="w-full max-w-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-1 text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold">
            <Grid2X2 className="w-4 h-4" />
            <span>一行2张拼接模式 (共 {images.length} 张，每张均有水印)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-zinc-600 dark:text-zinc-400 font-bold shrink-0">间隔时间:</span>
            <select
              value={data.timeIntervalMinutes ?? 1}
              onChange={(e) => {
                if (onDataChange) {
                  onDataChange({ ...data, timeIntervalMinutes: Number(e.target.value) });
                }
              }}
              className="bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold rounded-lg px-2 py-0.5 text-xs outline-none cursor-pointer focus:ring-2 focus:ring-amber-500 shadow-xs"
            >
              <option value={0}>0 分钟 (相同时间)</option>
              <option value={1}>+1 分钟/张</option>
              <option value={2}>+2 分钟/张</option>
              <option value={3}>+3 分钟/张</option>
              <option value={5}>+5 分钟/张</option>
              <option value={7}>+7 分钟/张</option>
              <option value={10}>+10 分钟/张</option>
              <option value={15}>+15 分钟/张</option>
              <option value={30}>+30 分钟/张</option>
              <option value={60}>+1 小时/张</option>
            </select>
          </div>
        </div>
      )}

      {/* Main Stage Area: Single Image or 2-Column Grid */}
      <div className="relative w-full max-w-2xl flex justify-center">
        {/* Export Container element with seamless white layout */}
        <div
          ref={stageRef}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className={`w-full bg-white p-0 rounded-none shadow-xl transition-all duration-300 ${
            isMultiMode ? 'grid grid-cols-2 gap-0' : 'flex flex-col items-center'
          }`}
        >
          {images.length === 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative w-full aspect-[3/4] overflow-hidden rounded-none bg-zinc-900 border-2 border-dashed border-zinc-700 hover:border-amber-500 transition-all flex flex-col items-center justify-center p-6 text-center cursor-pointer group select-none [container-type:inline-size]"
            >
              <div className="w-16 h-16 rounded-full bg-amber-500/10 dark:bg-amber-500/20 group-hover:scale-110 flex items-center justify-center mb-3 transition-all border border-amber-500/30">
                <Upload className="w-8 h-8 text-amber-500" />
              </div>
              <span className="text-base font-bold text-white mb-1">请上传打卡照片</span>
              <span className="text-xs text-zinc-400 mb-4 max-w-xs">
                点击或拖拽照片至此处上传（支持上传多张照片自动组图加水印）
              </span>
              <div className="flex items-center gap-2 z-10">
                <span className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  选择照片上传
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCamera();
                  }}
                  className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs rounded-xl border border-zinc-700 transition-all flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4 text-blue-400" />
                  拍照
                </button>
              </div>

              {/* Watermark overlay preview on empty state */}
              <div className="absolute inset-x-0 bottom-0 pointer-events-none p-2 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                <WatermarkOverlay data={data} />
              </div>
            </div>
          )}

          {images.map((imgUrl, index) => {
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

            return (
              <div
                key={`${imgUrl}-${index}`}
                className="relative w-full aspect-[3/4] overflow-hidden rounded-none bg-white group select-none transition-all duration-200 [container-type:inline-size]"
              >
                {/* Background Image */}
                <img
                  src={imgUrl}
                  alt={`Watermark background ${index + 1}`}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  crossOrigin={imgUrl.startsWith('http://') || imgUrl.startsWith('https://') ? 'anonymous' : undefined}
                />

                {/* Gradient overlay for text contrast */}
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />

                {/* Watermark UI over each photo */}
                <WatermarkOverlay data={itemData} />

                {/* Photo controls (Delete / Index tag) */}
                {!isExporting && (
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-20">
                    {isMultiMode ? (
                      <span className="bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-white/20 shadow-sm">
                        #{index + 1}
                      </span>
                    ) : (
                      <div />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(index);
                      }}
                      className="p-1.5 bg-red-500/90 hover:bg-red-600 active:scale-95 text-white rounded-lg backdrop-blur-xs transition-all shadow-md cursor-pointer flex items-center justify-center z-20"
                      title="删除此照片"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add photo slot card when in multi-mode and < 10 images */}
          {isMultiMode && images.length < 10 && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`relative w-full aspect-[3/4] rounded-none flex flex-col items-center justify-center transition-all p-4 text-center group ${
                isExporting
                  ? 'bg-white border-0 cursor-default pointer-events-none'
                  : 'bg-zinc-100 dark:bg-zinc-800/60 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-amber-500 cursor-pointer'
              }`}
            >
              {!isExporting && (
                <>
                  <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 group-hover:bg-amber-500/20 flex items-center justify-center mb-2 transition-colors">
                    <Plus className="w-5 h-5 text-zinc-500 group-hover:text-amber-500" />
                  </div>
                  <span className="text-xs font-bold">添加图片 ({images.length}/10)</span>
                  <span className="text-[10px] text-zinc-400 mt-0.5">一行2个自动对齐</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Long-press Save Image Preview Modal */}
      {exportedImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-auto"
          style={{ userSelect: 'auto', WebkitUserSelect: 'auto' }}
        >
          <div className="bg-zinc-900 border border-zinc-800 text-white rounded-2xl max-w-lg w-full max-h-[95vh] flex flex-col overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between p-3.5 border-b border-zinc-800 bg-zinc-950/80">
              <div>
                <h3 className="font-bold text-sm text-amber-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-400" />
                  水印图片生成成功
                </h3>
              </div>
              <button
                onClick={() => setExportedImageUrl(null)}
                className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 flex-1 overflow-auto flex flex-col items-center justify-center bg-zinc-950/60 min-h-[260px]">
              <div className="relative max-w-full w-full flex flex-col items-center justify-center">
                <img
                  src={exportedImageUrl}
                  alt="水印生成结果"
                  draggable={true}
                  style={{
                    WebkitTouchCallout: 'default',
                    WebkitUserSelect: 'auto',
                    userSelect: 'auto',
                    pointerEvents: 'auto',
                  }}
                  className="max-w-full max-h-[60vh] w-auto h-auto block object-contain rounded-lg border border-zinc-800 shadow-2xl cursor-pointer select-auto touch-auto min-h-[120px]"
                />
              </div>
            </div>

            <div className="p-3 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between gap-2">
              <button
                onClick={() => setExportedImageUrl(null)}
                className="py-2.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium rounded-xl transition-colors cursor-pointer"
              >
                关闭
              </button>
              <button
                onClick={handleShareOrSaveImage}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Share2 className="w-4 h-4" />
                保存到相册 / 分享
              </button>
              <button
                onClick={() => {
                  if (exportedImageUrl) {
                    window.open(exportedImageUrl, '_blank');
                  }
                }}
                className="py-2.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                全屏
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Scene Collage Presets Modal */}
      {isQuickModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 w-full max-w-md shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500/10 rounded-xl">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    快捷生成拼图 (预设场景)
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    自动导入 assets 照片库并排序加水印
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickModalOpen(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_COLLAGE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleSelectQuickCollage(preset)}
                  className="flex flex-col text-left p-3.5 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-zinc-200 dark:border-zinc-700/60 hover:border-amber-400 dark:hover:border-amber-500/50 rounded-2xl transition-all cursor-pointer group shadow-xs hover:shadow-md"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 flex items-center gap-1.5">
                      {preset.id === 'cm' && <Coffee className="w-4 h-4 text-amber-500" />}
                      {preset.id === 'cm2' && <Coffee className="w-4 h-4 text-orange-500" />}
                      {preset.id === 'ydy-t' && <Sun className="w-4 h-4 text-blue-500" />}
                      {preset.id === 'ydy-b' && <Sunset className="w-4 h-4 text-emerald-500" />}
                      {preset.id === 'night3' && <Moon className="w-4 h-4 text-purple-500" />}
                      {preset.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                      {preset.images.length} 张图
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug line-clamp-2">
                    {preset.description}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2 text-[11px] text-zinc-400 text-center border-t border-zinc-100 dark:border-zinc-800/60">
              💡 自动加载对应 assets 目录照片并加注防伪水印
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

