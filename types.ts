
export enum Platform {
  DOUYIN = '抖音',
  XIAOHONGSHU = '小红书',
  WECHAT = '视频号',
}

export interface RoleAssignment {
  role: string;
  percentage: number;
}

export interface StaffAssignment {
  name: string;
  roles: RoleAssignment[];
  commission: number; // 新增：提成金额
}

export interface VideoData {
  id: string;
  name: string;
  account: string;
  staff: StaffAssignment[];
  thumbnail: string;
  platform: Platform;
  views: number;
  likes: number;
  uploadTime: string;
  url: string;
}

export interface GlobalStats {
  platformViews: number;
  totalViews: number;
  platformLikes: number;
  videoCount: number;
}
