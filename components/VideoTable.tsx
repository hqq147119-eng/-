
import React from 'react';
import { VideoData, Platform } from '../types';

interface VideoTableProps {
  videos: VideoData[];
  onDelete: (id: string) => void;
}

const VideoTable: React.FC<VideoTableProps> = ({ videos, onDelete }) => {
  const getPlatformStyle = (platform: Platform) => {
    switch (platform) {
      case Platform.DOUYIN: return 'bg-black text-white';
      case Platform.XIAOHONGSHU: return 'bg-red-500 text-white';
      case Platform.WECHAT: return 'bg-emerald-500 text-white';
      default: return 'bg-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">详细数据列表</h3>
        <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">共 {videos.length} 条记录</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">视频/标题</th>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">作者</th>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">平台</th>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">播放量</th>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">点赞量</th>
              <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {videos.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                  暂无追踪视频。请在上方粘贴链接。
                </td>
              </tr>
            ) : (
              videos.map((video) => (
                <tr key={video.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <img src={video.thumbnail} alt={video.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                      <div className="max-w-[200px] overflow-hidden">
                        <p className="text-sm font-medium text-slate-900 truncate" title={video.name}>{video.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{video.url}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 border border-slate-200 uppercase font-bold">
                        {video.account.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-slate-700">{video.account}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-tight ${getPlatformStyle(video.platform)}`}>
                      {video.platform}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-semibold text-slate-700">{video.views.toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-semibold text-slate-700">{video.likes.toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => onDelete(video.id)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                      title="删除"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VideoTable;
