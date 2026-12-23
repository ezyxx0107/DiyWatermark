import { WatermarkData } from '../types';

export interface PresetTemplate {
  id: string;
  name: string;
  icon: string;
  data: Partial<WatermarkData>;
}

export function formatTemperature(tempVal?: string | number): string {
  if (tempVal === undefined || tempVal === null) return '';
  const str = String(tempVal).trim();
  if (!str) return '';
  const raw = str.replace(/[℃°C\s]/g, '');
  return raw ? `${raw}℃` : '';
}

export const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    id: 'catering',
    name: '餐饮食安 (图同款)',
    icon: 'Utensils',
    data: {
      badgeText: '专注地道美味',
      badgeColor: '#F5A623',
      sloganText: '食品安全 健康饮食 流程合规',
      cityDistrict: '上海市徐汇区',
      placeName: '徐汇梅陇商业中心',
      weather: '晴',
      temperature: '10',
    }
  },
  {
    id: 'attendance',
    name: '上班考勤',
    icon: 'Clock',
    data: {
      badgeText: '上班打卡',
      badgeColor: '#3B82F6',
      sloganText: '准时到岗 态度严谨 效率优先',
      cityDistrict: '北京市朝阳区',
      placeName: '国贸大厦A座18楼',
      weather: '多云',
      temperature: '26',
    }
  },
  {
    id: 'construction',
    name: '工程巡检',
    icon: 'HardHat',
    data: {
      badgeText: '施工巡检',
      badgeColor: '#10B981',
      sloganText: '安全第一 隐患排查 质量达标',
      cityDistrict: '深圳市南山区',
      placeName: '科技园三期建筑工地',
      weather: '晴',
      temperature: '33',
    }
  },
  {
    id: 'property',
    name: '物业巡逻',
    icon: 'ShieldCheck',
    data: {
      badgeText: '秩序巡查',
      badgeColor: '#8B5CF6',
      sloganText: '设施完好 环境整洁 消防安全',
      cityDistrict: '广州市天河区',
      placeName: '珠江帝景苑三期大堂',
      weather: '阴',
      temperature: '29',
    }
  },
  {
    id: 'delivery',
    name: '快递外卖',
    icon: 'Package',
    data: {
      badgeText: '签收存照',
      badgeColor: '#EC4899',
      sloganText: '包裹完好 送货上门 实名确认',
      cityDistrict: '杭州市西湖区',
      placeName: '文三路黄龙时代广场',
      weather: '小雨',
      temperature: '24',
    }
  }
];

// Helper generator for random anti-fake code
export function generateAntiFakeCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'HAU';
  for (let i = 0; i < 13; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Convert date string to Chinese day of week
export function getDayOfWeekChinese(dateStr: string): string {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '星期六';
  const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return days[date.getDay()];
}

// Default background images (data URLs or generated high-res SVGs/Unsplash food/kitchen/office photos)
export const DEFAULT_BACKGROUNDS = [
  {
    id: 'water-dispenser',
    name: '商用饮水机 (原图同款)',
    url: 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=1200&q=80',
    category: '餐饮设备'
  },
  {
    id: 'kitchen-clean',
    name: '后厨卫生现场',
    url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80',
    category: '餐饮后厨'
  },
  {
    id: 'office-desk',
    name: '办公考勤台',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
    category: '办公室'
  },
  {
    id: 'construction-site',
    name: '工程施工现场',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=1200&q=80',
    category: '工程建筑'
  },
  {
    id: 'store-checkout',
    name: '商超便利店',
    url: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=1200&q=80',
    category: '商超零售'
  }
];

export interface QuickCollagePreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  badgeText: string;
  badgeColor: string;
  sloganText: string;
  images: string[];
  defaultTime?: string;
  sundayDefaultTime?: string;
  timeIntervalMinutes?: number;
}

export function getQuickCollageSchedule(
  preset: QuickCollagePreset,
  dateStr?: string
): { defaultTime?: string; timeIntervalMinutes?: number } {
  let day = new Date().getDay();
  if (dateStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (match) {
      const localDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
      if (!isNaN(localDate.getTime())) {
        day = localDate.getDay();
      }
    } else {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        day = parsed.getDay();
      }
    }
  }
  const isSunday = day === 0;
  return {
    defaultTime: isSunday && preset.sundayDefaultTime ? preset.sundayDefaultTime : preset.defaultTime,
    timeIntervalMinutes: preset.timeIntervalMinutes,
  };
}

export function createSceneSvgDataUrl(title: string, subtitle: string, detail: string, c1: string, c2: string, idx: number, total: number): string {
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1600;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Gradient background
        const grad = ctx.createLinearGradient(0, 0, 1200, 1600);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1200, 1600);

        // Grid lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2;
        for (let x = 0; x <= 1200; x += 60) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1600); ctx.stroke();
        }
        for (let y = 0; y <= 1600; y += 60) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1200, y); ctx.stroke();
        }

        // Dark card container frame
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 4;
        const fX = 80, fY = 200, fW = 1040, fH = 1120, r = 36;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(fX, fY, fW, fH, r);
        } else {
          ctx.rect(fX, fY, fW, fH);
        }
        ctx.fill();
        ctx.stroke();

        // Viewfinder aperture circle in background
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(600, 520, 180, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 6;
        ctx.setLineDash([20, 12]);
        ctx.beginPath(); ctx.arc(600, 520, 120, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        // Viewfinder yellow corner brackets
        ctx.strokeStyle = '#F5A623';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(120, 300); ctx.lineTo(120, 240); ctx.lineTo(180, 240); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1080, 300); ctx.lineTo(1080, 240); ctx.lineTo(1020, 240); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(120, 1220); ctx.lineTo(120, 1280); ctx.lineTo(180, 1280); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1080, 1220); ctx.lineTo(1080, 1280); ctx.lineTo(1020, 1280); ctx.stroke();

        // Photo Badge
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(120, 240, 200, 56, 14);
        } else {
          ctx.rect(120, 240, 200, 56);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F5A623';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`照片 ${idx + 1}/${total}`, 220, 268);

        // Title
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 54px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 600, 490);

        // Subtitle
        ctx.fillStyle = '#F5A623';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(subtitle, 600, 580);

        // Inspection standard box
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(160, 720, 880, 180, 24);
        } else {
          ctx.rect(160, 720, 880, 180);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 32px sans-serif';
        ctx.fillText('【现场检查标准】', 600, 775);

        ctx.fillStyle = '#E4E4E7';
        ctx.font = '500 28px sans-serif';
        ctx.fillText(detail, 600, 840);

        return canvas.toDataURL('image/jpeg', 0.92);
      }
    } catch (e) {
      console.warn('Canvas scene generation failed, falling back to SVG:', e);
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1.5"/>
      </pattern>
    </defs>
    <rect width="1200" height="1600" fill="url(#bg)"/>
    <rect width="1200" height="1600" fill="url(#grid)"/>
    
    <rect x="80" y="200" width="1040" height="1120" rx="36" fill="#000000" fill-opacity="0.35" stroke="#ffffff" stroke-opacity="0.25" stroke-width="4"/>
    
    <text x="600" y="500" font-family="sans-serif" font-weight="900" font-size="60" fill="#ffffff" text-anchor="middle">${title}</text>
    <text x="600" y="590" font-family="sans-serif" font-weight="700" font-size="36" fill="#F5A623" text-anchor="middle">${subtitle}</text>

    <rect x="160" y="720" width="880" height="180" rx="24" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.2" stroke-width="2"/>
    <text x="600" y="790" font-family="sans-serif" font-weight="600" font-size="32" fill="#ffffff" text-anchor="middle">【现场检查标准】</text>
    <text x="600" y="850" font-family="sans-serif" font-weight="500" font-size="28" fill="#e4e4e7" text-anchor="middle">${detail}</text>

    <rect x="120" y="240" width="200" height="56" rx="14" fill="#000000" fill-opacity="0.75" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2"/>
    <text x="220" y="277" font-family="sans-serif" font-weight="800" font-size="28" fill="#F5A623" text-anchor="middle">照片 ${idx + 1}/${total}</text>
  </svg>`;
  if (typeof btoa !== 'undefined') {
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
  }
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const QUICK_COLLAGE_PRESETS: QuickCollagePreset[] = [
  {
    id: 'cm',
    name: '咖啡机',
    description: '咖啡机设备与日常清洁归位检查',
    icon: 'Coffee',
    badgeText: '咖啡机清洁检查',
    badgeColor: '#F5A623',
    sloganText: '设备保养 管道清洗 卫生达标',
    defaultTime: '20:02',
    sundayDefaultTime: '20:00',
    timeIntervalMinutes: 2,
    images: [
      '/assets/cm/IMG_0971.JPG',
      '/assets/cm/IMG_0972.JPG',
      '/assets/cm2/65_1798003205.JPG',
      '/assets/cm/73_1798003255.JPG',
      '/assets/cm/IMG_0973.JPG',
      '/assets/cm/IMG_0974.JPG',
      '/assets/cm/IMG_0975.JPG',
      '/assets/cm/IMG_0977.JPG',
      '/assets/cm/IMG_0978.JPG',
      '/assets/cm/IMG_0980.JPG',
    ],
  },
  {
    id: 'cm2',
    name: '咖啡机2',
    description: '咖啡机设备与日常清洁归位检查 (组2)',
    icon: 'Coffee',
    badgeText: '咖啡机清洁检查',
    badgeColor: '#F5A623',
    sloganText: '设备保养 管道清洗 卫生达标',
    defaultTime: '21:00',
    sundayDefaultTime: '20:00',
    timeIntervalMinutes: 2,
    images: [
      '/assets/cm2/66_1798003205.JPG',
      '/assets/cm2/67_1798003205.JPG',
      '/assets/cm2/68_1798003251.JPG',
      '/assets/cm2/69_1798003252.JPG',
      '/assets/cm2/70_1798003253.JPG',
      '/assets/cm2/71_1798003253.JPG',
      '/assets/cm2/72_1798003254.JPG',
    ],
  },
  {
    id: 'ydy-t',
    name: '预打烊上',
    description: '打烊前物料清点与桌面归位',
    icon: 'Sun',
    badgeText: '预打烊准备',
    badgeColor: '#3B82F6',
    sloganText: '物料清点 桌面清理 设施归位',
    defaultTime: '10:48',
    timeIntervalMinutes: 5,
    images: [
      '/assets/ydy-t/IMG_2329.JPG',
      '/assets/ydy-t/IMG_0997.JPG',
    ],
  },
  {
    id: 'ydy-b',
    name: '预打烊下',
    description: '后厨与地面卫生冲洗检查',
    icon: 'Sunset',
    badgeText: '预打烊检查',
    badgeColor: '#10B981',
    sloganText: '地面冲洗 垃圾清理 卫生合格',
    defaultTime: '09:58',
    timeIntervalMinutes: 7,
    images: [
      '/assets/ydy-b/IMG_0998.JPG',
      '/assets/ydy-b/IMG_0999.JPG',
    ],
  },
  {
    id: 'night3',
    name: '晚打烊',
    description: '离店水电气与消防安全确认',
    icon: 'Moon',
    badgeText: '晚打烊离店检查',
    badgeColor: '#8B5CF6',
    sloganText: '电源关闭 水阀锁紧 门窗巡查',
    defaultTime: '21:05',
    timeIntervalMinutes: 3,
    images: [
      '/assets/night3/IMG_0981.JPG',
      '/assets/night3/IMG_0984.JPG',
      '/assets/night3/IMG_0985.JPG',
      '/assets/night3/IMG_0986.JPG',
    ],
  },
];

