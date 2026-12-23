import React, { useState } from 'react';
import { WatermarkData, BackgroundOption } from '../types';
import { PRESET_TEMPLATES, generateAntiFakeCode, DEFAULT_BACKGROUNDS, getDayOfWeekChinese, QUICK_COLLAGE_PRESETS, QuickCollagePreset } from '../data/presets';
import { Clock, MapPin, Sparkles, Image as ImageIcon, ShieldCheck, RefreshCw, Layers, Palette, Calendar, Sun, Check, Zap, Hash, RotateCcw, Coffee, Sunset, Moon } from 'lucide-react';

interface ControlPanelProps {
  data: WatermarkData;
  onChange: (newData: WatermarkData) => void;
  bgUrl: string;
  onBgChange: (url: string) => void;
  onOpenCamera: () => void;
  onReset?: () => void;
  onSelectQuickCollage?: (preset: QuickCollagePreset) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  data,
  onChange,
  bgUrl,
  onBgChange,
  onOpenCamera,
  onReset,
  onSelectQuickCollage,
}) => {
  const [activeTab, setActiveTab] = useState<'time' | 'location' | 'bg' | 'style'>('time');

  // Update specific fields in data
  const updateField = <K extends keyof WatermarkData>(field: K, value: WatermarkData[K]) => {
    const nextData = { ...data, [field]: value };

    // Auto pause realtime when user updates time or date
    if (field === 'time' || field === 'date') {
      nextData.isRealtime = false;
    }

    // Auto-update weekday if date changes
    if (field === 'date' && typeof value === 'string') {
      nextData.dayOfWeek = getDayOfWeekChinese(value);
    }

    onChange(nextData);
  };

  // Reset date & time to current moment
  const resetToNow = () => {
    const now = new Date();
    const YYYY = now.getFullYear();
    const MM = String(now.getMonth() + 1).padStart(2, '0');
    const DD = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const dateStr = `${YYYY}-${MM}-${DD}`;
    const timeStr = `${hh}:${mm}`;

    onChange({
      ...data,
      date: dateStr,
      time: timeStr,
      dayOfWeek: getDayOfWeekChinese(dateStr),
    });
  };

  // Apply industry preset template
  const applyPreset = (presetId: string) => {
    const found = PRESET_TEMPLATES.find((p) => p.id === presetId);
    if (found && found.data) {
      onChange({
        ...data,
        ...found.data,
      });
    }
  };

  return (
    <div className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden flex flex-col">
      {/* Tab Header Navigation */}
      <div className="flex items-center border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 p-2 gap-1 overflow-x-auto no-scrollbar">
        {[
          { id: 'time', label: '时间与天气', icon: Clock },
          { id: 'location', label: '地点与标语', icon: MapPin },
          { id: 'bg', label: '图库与场景', icon: ImageIcon },
          { id: 'style', label: '品牌与防伪', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      <div className="p-5 flex-1 flex flex-col gap-5 overflow-y-auto max-h-[500px]">
        {/* Tab 1: Time & Weather */}
        {activeTab === 'time' && (
          <div className="space-y-4">
            {/* Realtime switch + Reset button */}
            <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 p-3 rounded-2xl border border-amber-200/60 dark:border-amber-900/40">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  {data.isRealtime ? '时间实时走动中' : '固定时间模式'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateField('isRealtime', !data.isRealtime)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-xl transition-colors cursor-pointer ${
                    data.isRealtime
                      ? 'bg-amber-500 text-white'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {data.isRealtime ? '暂停走字' : '开启走字'}
                </button>
                <button
                  onClick={resetToNow}
                  className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white dark:bg-zinc-900 text-amber-600 dark:text-amber-400 border border-amber-300/60 dark:border-amber-800 rounded-xl hover:bg-amber-100/50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>复位当前时间</span>
                </button>
              </div>
            </div>

            {/* Time & Date Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  打卡时间 (HH:mm)
                </label>
                <input
                  type="time"
                  value={data.time}
                  onFocus={() => updateField('isRealtime', false)}
                  onClick={() => updateField('isRealtime', false)}
                  onChange={(e) => updateField('time', e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  打卡日期 (YYYY-MM-DD)
                </label>
                <input
                  type="date"
                  value={data.date}
                  onFocus={() => updateField('isRealtime', false)}
                  onClick={() => updateField('isRealtime', false)}
                  onChange={(e) => updateField('date', e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>

            {/* Multi-photo interval selection */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                多图拼图连续打卡时间间隔
              </label>
              <select
                value={data.timeIntervalMinutes ?? 1}
                onChange={(e) => updateField('timeIntervalMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none cursor-pointer"
              >
                <option value={0}>0 分钟 (多图全部保持相同时间)</option>
                <option value={1}>每张递增 +1 分钟</option>
                <option value={2}>每张递增 +2 分钟</option>
                <option value={3}>每张递增 +3 分钟</option>
                <option value={5}>每张递增 +5 分钟</option>
                <option value={7}>每张递增 +7 分钟</option>
                <option value={10}>每张递增 +10 分钟</option>
                <option value={15}>每张递增 +15 分钟</option>
                <option value={30}>每张递增 +30 分钟</option>
                <option value={60}>每张递增 +1 小时</option>
              </select>
            </div>

            {/* Weekday & Weather */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  星期 (自动/自定义)
                </label>
                <input
                  type="text"
                  value={data.dayOfWeek}
                  onChange={(e) => updateField('dayOfWeek', e.target.value)}
                  placeholder="如: 星期六"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  天气状况
                </label>
                <select
                  value={data.weather}
                  onChange={(e) => updateField('weather', e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  {['晴', '多云', '阴', '小雨', '中雨', '大雨', '雷阵雨', '雪', '雾'].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  实时气温
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(data.temperature || '').replace(/[℃°C\s]/g, '')}
                    onChange={(e) => updateField('temperature', e.target.value.replace(/[℃°C\s]/g, ''))}
                    placeholder="31"
                    className="w-full pl-3 pr-8 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                  <span className="absolute right-3 text-sm font-bold text-zinc-400 dark:text-zinc-500 pointer-events-none select-none">
                    ℃
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Location & Slogan */}
        {activeTab === 'location' && (
          <div className="space-y-4">
            {/* Industry Presets Quick Selector */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                行业考勤模板一键套用
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    onClick={() => applyPreset(tmpl.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-100 dark:hover:bg-amber-950/50 hover:text-amber-600 dark:hover:text-amber-400 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>{tmpl.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Location Inputs */}
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  省/市/区县
                </label>
                <input
                  type="text"
                  value={data.cityDistrict}
                  onChange={(e) => updateField('cityDistrict', e.target.value)}
                  placeholder="如: 上海市徐汇区"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  详细打卡地点 / 商圈 / 建筑
                </label>
                <input
                  type="text"
                  value={data.placeName}
                  onChange={(e) => updateField('placeName', e.target.value)}
                  placeholder="如: 徐汇梅陇商业中心"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>

            {/* Yellow Tag & Slogan Subtitle */}
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                    黄色高亮标签文字
                  </label>
                  <input
                    type="text"
                    value={data.badgeText}
                    onChange={(e) => updateField('badgeText', e.target.value)}
                    placeholder="如: 专注地道美味"
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                    标签底色
                  </label>
                  <div className="flex items-center gap-1.5 mt-1">
                    {['#F5A623', '#3B82F6', '#10B981', '#8B5CF6', '#EF4444'].map((color) => (
                      <button
                        key={color}
                        onClick={() => updateField('badgeColor', color)}
                        className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${
                          data.badgeColor === color ? 'scale-110 ring-2 ring-amber-500' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  打卡宣传语 / 工作要求标语
                </label>
                <input
                  type="text"
                  value={data.sloganText}
                  onChange={(e) => updateField('sloganText', e.target.value)}
                  placeholder="如: 食品安全 健康饮食 流程合规"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Background & Preset Scenes */}
        {activeTab === 'bg' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                预设打卡现场照片
              </span>
              <button
                onClick={onOpenCamera}
                className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>调起相机现场实拍</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DEFAULT_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => onBgChange(bg.url)}
                  className={`group relative aspect-[4/3] rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                    bgUrl === bg.url
                      ? 'border-amber-500 ring-2 ring-amber-500/50 scale-[1.02]'
                      : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <img
                    src={bg.url}
                    alt={bg.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-white text-[11px] font-semibold text-center truncate">
                    {bg.name}
                  </div>
                  {bgUrl === bg.url && (
                    <div className="absolute top-2 right-2 bg-amber-500 text-white rounded-full p-1 shadow-md">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Quick Scene Collage Presets (assets photos) */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  一键导入场景拼图 (assets 实时图库)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_COLLAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      if (onSelectQuickCollage) {
                        onSelectQuickCollage(preset);
                      }
                    }}
                    className="flex flex-col text-left p-2.5 bg-zinc-50 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-zinc-200 dark:border-zinc-700/70 hover:border-amber-400 dark:hover:border-amber-500/50 rounded-xl transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 flex items-center gap-1">
                        {preset.id === 'cm' && <Coffee className="w-3.5 h-3.5 text-amber-500" />}
                        {preset.id === 'cm2' && <Coffee className="w-3.5 h-3.5 text-orange-500" />}
                        {preset.id === 'ydy-t' && <Sun className="w-3.5 h-3.5 text-blue-500" />}
                        {preset.id === 'ydy-b' && <Sunset className="w-3.5 h-3.5 text-emerald-500" />}
                        {preset.id === 'night3' && <Moon className="w-3.5 h-3.5 text-purple-500" />}
                        {preset.name}
                      </span>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        {preset.images.length}张
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {preset.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Brand & Anti-counterfeiting Code */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  右下角相机品牌
                </label>
                <input
                  type="text"
                  value={data.watermarkBrand}
                  onChange={(e) => updateField('watermarkBrand', e.target.value)}
                  placeholder="如: 今日水印"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  副标题标志
                </label>
                <input
                  type="text"
                  value={data.watermarkSub}
                  onChange={(e) => updateField('watermarkSub', e.target.value)}
                  placeholder="如: 相机 真实检验"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>

            {/* Anti fake code */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                真实防伪码 (可随机刷新)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={data.antiFakeCode}
                  onChange={(e) => updateField('antiFakeCode', e.target.value)}
                  className="flex-1 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 outline-none uppercase"
                />
                <button
                  onClick={() => updateField('antiFakeCode', generateAntiFakeCode())}
                  className="flex items-center gap-1 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>刷新编码</span>
                </button>
              </div>
            </div>

            {/* Text size and shadow options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  水印字号控制
                </label>
                <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
                  {(['small', 'medium', 'large'] as const).map((size) => (
                    <button
                      key={size}
                      onClick={() => updateField('textSize', size)}
                      className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                        data.textSize === size
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {size === 'small' ? '适中' : size === 'medium' ? '标准' : '放大'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                  文字外阴影增强 (抗高光背景)
                </label>
                <button
                  onClick={() => updateField('textShadow', !data.textShadow)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    data.textShadow
                      ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400'
                      : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {data.textShadow ? '阴影增强已开启' : '普通平铺文字'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
