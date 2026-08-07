export interface WatermarkData {
  time: string; // HH:mm
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // 星期六
  weather: string; // 晴
  temperature: string; // 31℃
  cityDistrict: string; // 上海市徐汇区
  placeName: string; // 徐汇梅陇商业中心
  badgeText: string; // 专注地道美味
  badgeColor: string; // #F5A623 or amber
  sloganText: string; // 食品安全 健康饮食 流程合规
  watermarkBrand: string; // 今日水印
  watermarkSub: string; // 相机 真实检验
  antiFakeCode: string; // HAUKA2ULMYXRDC
  isRealtime: boolean; // whether to update time live
  timeIntervalMinutes?: number; // interval between multi-photo timestamps
  textSize: 'small' | 'medium' | 'large';
  textShadow: boolean;
  position: 'bottom-left' | 'bottom-center' | 'top-left';
}

export interface BackgroundOption {
  id: string;
  name: string;
  category: string;
  url: string;
  thumbnailUrl?: string;
}
