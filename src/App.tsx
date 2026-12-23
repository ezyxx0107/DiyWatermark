import React, { useState, useEffect } from 'react';
import { WatermarkData } from './types';
import { DEFAULT_BACKGROUNDS, generateAntiFakeCode, getDayOfWeekChinese, QuickCollagePreset } from './data/presets';
import { PhotoStage } from './components/PhotoStage';
import { ControlPanel } from './components/ControlPanel';
import { CameraModal } from './components/CameraModal';
import { Camera, Sparkles, Clock, MapPin, RefreshCw, Layers, Info, ShieldCheck } from 'lucide-react';

export default function App() {
  // Helper to get initial current date and time
  const getInitialTimeState = () => {
    const now = new Date();
    const YYYY = now.getFullYear();
    const MM = String(now.getMonth() + 1).padStart(2, '0');
    const DD = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const dateStr = `${YYYY}-${MM}-${DD}`;

    return {
      date: dateStr,
      time: `${hh}:${mm}`,
      dayOfWeek: getDayOfWeekChinese(dateStr),
    };
  };

  const initialTime = getInitialTimeState();

  // Watermark state initialized to match the user's reference image exactly
  const [watermarkData, setWatermarkData] = useState<WatermarkData>({
    time: initialTime.time,
    date: initialTime.date,
    dayOfWeek: initialTime.dayOfWeek,
    weather: '晴',
    temperature: '10',
    cityDistrict: '上海市徐汇区',
    placeName: '徐汇梅陇商业中心',
    badgeText: '专注地道美味',
    badgeColor: '#F5A623',
    sloganText: '食品安全 健康饮食 流程合规',
    watermarkBrand: '今日水印',
    watermarkSub: '相机 真实检验',
    antiFakeCode: 'HAUKA2ULMYXRDC',
    isRealtime: false,
    timeIntervalMinutes: 1,
    textSize: 'medium',
    textShadow: true,
    position: 'bottom-left',
  });

  // Background image state (default to empty for "请上传" initial state)
  const [bgUrl, setBgUrl] = useState<string>('');

  // Camera modal state
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);

  // Quick collage preset state with timestamp trigger
  const [quickPresetTrigger, setQuickPresetTrigger] = useState<{ preset: QuickCollagePreset; timestamp: number } | null>(null);

  const handleSelectQuickCollage = (preset: QuickCollagePreset) => {
    setQuickPresetTrigger({ preset, timestamp: Date.now() });
  };

  // Reset all parameters & photo stage
  const handleReset = () => {
    setQuickPresetTrigger(null);
    const newTime = getInitialTimeState();
    setWatermarkData({
      time: newTime.time,
      date: newTime.date,
      dayOfWeek: newTime.dayOfWeek,
      weather: '晴',
      temperature: '10',
      cityDistrict: '上海市徐汇区',
      placeName: '徐汇梅陇商业中心',
      badgeText: '专注地道美味',
      badgeColor: '#F5A623',
      sloganText: '食品安全 健康饮食 流程合规',
      watermarkBrand: '今日水印',
      watermarkSub: '相机 真实检验',
      antiFakeCode: generateAntiFakeCode(),
      isRealtime: false,
      timeIntervalMinutes: 1,
      textSize: 'medium',
      textShadow: true,
      position: 'bottom-left',
    });
    setBgUrl('');
  };

  // Realtime clock interval ticker
  useEffect(() => {
    if (!watermarkData.isRealtime) return;

    const interval = setInterval(() => {
      const now = new Date();
      const YYYY = now.getFullYear();
      const MM = String(now.getMonth() + 1).padStart(2, '0');
      const DD = String(now.getDate()).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const dateStr = `${YYYY}-${MM}-${DD}`;

      setWatermarkData((prev) => ({
        ...prev,
        time: `${hh}:${mm}`,
        date: dateStr,
        dayOfWeek: getDayOfWeekChinese(dateStr),
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [watermarkData.isRealtime]);

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-3.5 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-lg font-black tracking-tight flex items-center gap-1.5 sm:gap-2">
              <span>今日水印相机模拟器</span>
            </h1>
          </div>
        </div>
      </header>

      {/* Main App Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left Column: Photo Stage & Watermark Preview (7 cols on lg) */}
        <div className="lg:col-span-7 flex flex-col items-center gap-4 lg:sticky lg:top-20 z-10">
          <PhotoStage
            data={watermarkData}
            onDataChange={setWatermarkData}
            bgUrl={bgUrl}
            onBgChange={setBgUrl}
            onOpenCamera={() => setIsCameraOpen(true)}
            onReset={handleReset}
            quickPresetTrigger={quickPresetTrigger}
          />
        </div>

        {/* Right Column: Customization Controls (5 cols on lg) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <ControlPanel
            data={watermarkData}
            onChange={setWatermarkData}
            bgUrl={bgUrl}
            onBgChange={setBgUrl}
            onOpenCamera={() => setIsCameraOpen(true)}
            onReset={handleReset}
            onSelectQuickCollage={handleSelectQuickCollage}
          />

          {/* Quick instructions card */}
          <div className="bg-white dark:bg-zinc-900/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200">
              <Info className="w-4 h-4 text-amber-500" />
              <span>使用提示</span>
            </div>
            <p>1. 默认同步当前系统实时时间与日期，可切换至固定时间模式并自由修改。</p>
            <p>2. 可随意修改打卡省市区、详细地标名称以及黄底高亮宣传标语。</p>
            <p>3. 支持拖拽或点击上传自定义背景照片，或直接调起本机摄像头实拍。</p>
            <p>4. 点击“保存图片”可直接导出高清 PNG 带水印图。</p>
          </div>
        </div>
      </main>

      {/* Camera Modal */}
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        data={watermarkData}
        onCapture={(img) => setBgUrl(img)}
      />
    </div>
  );
}
