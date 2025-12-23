
import React, { useState, useMemo } from 'react';
import { Platform, VideoData, StaffAssignment, RoleAssignment } from './types';
import { parseVideoFromUrl } from './services/geminiService';

type SortKey = 'views' | 'likes' | 'uploadTime';
type SortOrder = 'asc' | 'desc';

interface MultiPlatformStats {
  views: { [key in Platform]: number };
  likes: { [key in Platform]: number };
}

const INITIAL_PEOPLE = ["张诗雨", "杨超", "陈晨", "李伟", "周杰", "孙木", "王芳", "赵敏", "时尚博主Lily", "财商小助手"];
const INITIAL_ROLES = ["摄像", "剪辑", "导演", "文案", "后期", "出镜", "灯光"];

// 辅助函数：生成模拟数据
const generateMockData = (): VideoData[] => {
  const titles = [
    "2024夏季清爽穿搭指南", "新手理财避坑 10 招", "深夜食堂：正宗麻辣烫教学", "三分钟带你看完《星际穿越》", 
    "大理洱海周末 VLOG", "2024 最值得购买的智能家居", "居家健身：30天瘦肚子挑战", "西藏纳木错绝美风光记录", 
    "程序员的真实日常：代码与咖啡", "极简生活实验：丢掉 100 件物品", "自律女生早起 5 点的晨间常规", 
    "上海探店：藏在弄堂里的天花板咖啡", "职场社交：如何得体地拒绝别人", "五分钟学会一个超美的编发", 
    "家用投影仪选购全攻略", "沉浸式收纳：拯救乱糟糟的书房", "我的 1000 万播放爆款视频复盘", 
    "如何用手机拍出电影感大片", "2024 必看的 5 本个人成长书籍", "家常红烧肉：软糯入味的独家秘方", 
    "新手如何开始学习 Python 编程", "成都美食地图：不只有火锅", "30 岁后的生活感悟：慢下来", 
    "低成本改造我的 10 平米出租房", "挑战一周不喝奶茶，皮肤变好了吗", "英文口语快速提升的 3 个习惯", 
    "猫咪日常：我家主子又拆家了", "摄影新手必学的构图法则", "高效工作的番茄钟管理法", "我的年度爱用好物清单分享"
  ];
  const accounts = ["时尚博主Lily", "财商小助手", "老王探店", "电影解说达人", "旅行者阿强", "科技宅男", "健身教练小美", "风景摄影师", "代码狂人", "极简生活家"];
  
  const allData: VideoData[] = [];
  titles.forEach((title, idx) => {
    const account = accounts[idx % accounts.length];
    const date = new Date(Date.now() - Math.floor(Math.random() * 90) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const staff: StaffAssignment[] = [
      { name: INITIAL_PEOPLE[idx % INITIAL_PEOPLE.length], roles: [{ role: "摄像", percentage: 60 }, { role: "剪辑", percentage: 40 }], commission: 50 },
      { name: INITIAL_PEOPLE[(idx + 1) % INITIAL_PEOPLE.length], roles: [{ role: "文案", percentage: 100 }], commission: 30 }
    ];

    Object.values(Platform).forEach(platform => {
      const baseViews = Math.floor(Math.random() * 100000) + 5000;
      const platformMultiplier = platform === Platform.DOUYIN ? 1.5 : (platform === Platform.WECHAT ? 1.2 : 0.8);
      allData.push({
        id: `${idx}-${platform}`,
        name: title,
        account: account,
        staff: staff,
        uploadTime: date,
        url: `https://social.media/${platform}/${idx}`,
        platform: platform,
        views: Math.floor(baseViews * platformMultiplier),
        likes: Math.floor(baseViews * platformMultiplier * (Math.random() * 0.1 + 0.02)),
        thumbnail: `https://picsum.photos/seed/${title}-${platform}/400/225`
      });
    });
  });
  return allData;
};

const App: React.FC = () => {
  const [videos, setVideos] = useState<VideoData[]>(generateMockData());
  const [activePlatform, setActivePlatform] = useState<Platform | '全部'>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStaff, setFilterStaff] = useState('');
  const [filterAccount, setFilterAccount] = useState('');
  // 日期筛选状态
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [sortKey, setSortKey] = useState<SortKey>('uploadTime');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRoleManagerOpen, setIsRoleManagerOpen] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [availableRoles, setAvailableRoles] = useState<string[]>(INITIAL_ROLES);
  const [newRoleName, setNewRoleName] = useState('');

  const [formData, setFormData] = useState({
    name: '', account: '', uploadTime: new Date().toISOString().split('T')[0], url: '',
    staff: [] as StaffAssignment[],
    stats: {
      views: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
      likes: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
    } as MultiPlatformStats
  });

  const allStaffNames = useMemo(() => {
    const names = new Set<string>();
    videos.forEach(v => v.staff.forEach(s => names.add(s.name)));
    return Array.from(names);
  }, [videos]);

  const allAccounts = useMemo(() => {
    const accounts = new Set<string>();
    videos.forEach(v => accounts.add(v.account));
    return Array.from(accounts);
  }, [videos]);

  const getAggregatedStats = (name: string) => {
    const related = videos.filter(v => v.name === name);
    const stats = {
      views: { [Platform.WECHAT]: 0, [Platform.DOUYIN]: 0, [Platform.XIAOHONGSHU]: 0, total: 0 },
      likes: { [Platform.WECHAT]: 0, [Platform.DOUYIN]: 0, [Platform.XIAOHONGSHU]: 0, total: 0 }
    };
    related.forEach(v => {
      stats.views.total += v.views;
      stats.likes.total += v.likes;
      if (v.platform in stats.views) {
        stats.views[v.platform] += v.views;
        stats.likes[v.platform] += v.likes;
      }
    });
    return stats;
  };

  const filteredVideos = useMemo(() => {
    const map = new Map<string, VideoData>();
    videos.forEach(v => {
      if (activePlatform !== '全部' && v.platform !== activePlatform) return;
      if (!map.has(v.name)) map.set(v.name, v);
    });
    let result = Array.from(map.values()).map(v => {
      const agg = getAggregatedStats(v.name);
      return { ...v, aggregatedViews: agg.views.total, aggregatedLikes: agg.likes.total };
    });
    
    // 基础信息过滤
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(v => v.name.toLowerCase().includes(q) || v.account.toLowerCase().includes(q));
    }
    if (filterStaff) {
      result = result.filter(v => v.staff.some(s => s.name === filterStaff));
    }
    if (filterAccount) {
      result = result.filter(v => v.account === filterAccount);
    }

    // 日期范围过滤
    if (startDate) {
      result = result.filter(v => v.uploadTime >= startDate);
    }
    if (endDate) {
      result = result.filter(v => v.uploadTime <= endDate);
    }

    result.sort((a, b) => {
      if (sortKey === 'uploadTime') {
        const tA = new Date(a.uploadTime).getTime();
        const tB = new Date(b.uploadTime).getTime();
        return sortOrder === 'desc' ? tB - tA : tA - tB;
      }
      const valA = sortKey === 'views' ? a.aggregatedViews : a.aggregatedLikes;
      const valB = sortKey === 'views' ? b.aggregatedViews : b.aggregatedLikes;
      return sortOrder === 'desc' ? valB - valA : valA - valB;
    });
    return result;
  }, [videos, activePlatform, searchQuery, filterStaff, filterAccount, startDate, endDate, sortKey, sortOrder]);

  const handleOpenAdd = () => {
    setEditingName(null);
    setFormData({
      name: '', account: '', uploadTime: new Date().toISOString().split('T')[0], url: '',
      staff: [],
      stats: {
        views: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
        likes: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
      }
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (video: VideoData) => {
    const related = videos.filter(v => v.name === video.name);
    const multiStats: MultiPlatformStats = {
      views: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
      likes: { [Platform.DOUYIN]: 0, [Platform.WECHAT]: 0, [Platform.XIAOHONGSHU]: 0 },
    };
    related.forEach(r => {
      multiStats.views[r.platform] = r.views;
      multiStats.likes[r.platform] = r.likes;
    });
    setEditingName(video.name);
    setFormData({
      name: video.name, account: video.account, uploadTime: video.uploadTime, url: video.url, staff: video.staff || [], stats: multiStats
    });
    setIsModalOpen(true);
  };

  const handleDelete = (name: string) => {
    if (confirm(`确定要删除 "${name}" 吗？`)) {
      setVideos(prev => prev.filter(v => v.name !== name));
    }
  };

  const handleSmartParse = async () => {
    if (!formData.url) return alert('请先输入链接');
    setIsLoading(true);
    try {
      const data = await parseVideoFromUrl(formData.url);
      if (data.platform) {
        setFormData(prev => ({
          ...prev,
          name: data.name || prev.name,
          account: data.account || prev.account,
          uploadTime: data.uploadTime || prev.uploadTime,
          stats: {
            views: { ...prev.stats.views, [data.platform as Platform]: data.views || 0 },
            likes: { ...prev.stats.likes, [data.platform as Platform]: data.likes || 0 },
          }
        }));
      }
    } catch (e) {
      alert('解析失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.account) return alert('请完善基本信息');
    const otherVideos = videos.filter(v => v.name !== (editingName || formData.name));
    const newEntries: VideoData[] = Object.values(Platform).map(p => ({
      id: `${Date.now()}-${p}`,
      name: formData.name, account: formData.account, staff: formData.staff,
      uploadTime: formData.uploadTime,
      url: formData.url, platform: p, views: formData.stats.views[p] || 0, likes: formData.stats.likes[p] || 0,
      thumbnail: `https://picsum.photos/seed/${formData.name}-${p}/400/225`
    }));
    setVideos([...otherVideos, ...newEntries]);
    setIsModalOpen(false);
  };

  const addStaffRow = () => {
    setFormData(prev => ({
      ...prev,
      staff: [...prev.staff, { name: '', roles: [], commission: 0 }]
    }));
  };

  const removeStaffRow = (index: number) => {
    setFormData(prev => ({
      ...prev,
      staff: prev.staff.filter((_, i) => i !== index)
    }));
  };

  const updateStaffName = (index: number, name: string) => {
    const newStaff = [...formData.staff];
    newStaff[index].name = name;
    setFormData({ ...formData, staff: newStaff });
  };

  const updateStaffCommission = (index: number, commission: number) => {
    const newStaff = [...formData.staff];
    newStaff[index].commission = commission;
    setFormData({ ...formData, staff: newStaff });
  };

  const updateRolePercentage = (staffIndex: number, roleIndex: number, percentage: number) => {
    const newStaff = [...formData.staff];
    newStaff[staffIndex].roles[roleIndex].percentage = percentage;
    setFormData({ ...formData, staff: newStaff });
  };

  const addRoleToStaff = (staffIndex: number, role: string) => {
    if (!role) return;
    const newStaff = [...formData.staff];
    if (newStaff[staffIndex].roles.find(r => r.role === role)) return;
    newStaff[staffIndex].roles.push({ role, percentage: 0 });
    setFormData({ ...formData, staff: newStaff });
  };

  const removeRoleFromStaff = (staffIndex: number, roleIndex: number) => {
    const newStaff = [...formData.staff];
    newStaff[staffIndex].roles = newStaff[staffIndex].roles.filter((_, i) => i !== roleIndex);
    setFormData({ ...formData, staff: newStaff });
  };

  const updateStat = (type: 'views' | 'likes', platform: Platform, value: string) => {
    const numValue = parseInt(value) || 0;
    setFormData(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        [type]: {
          ...prev.stats[type],
          [platform]: numValue
        }
      }
    }));
  };

  const addRole = () => {
    if (!newRoleName.trim()) return;
    if (availableRoles.includes(newRoleName)) return alert('角色已存在');
    setAvailableRoles([...availableRoles, newRoleName.trim()]);
    setNewRoleName('');
  };

  const removeRole = (role: string) => {
    if (confirm(`删除角色 "${role}" 将影响后续录入，确定吗？`)) {
      setAvailableRoles(availableRoles.filter(r => r !== role));
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 font-sans selection:bg-indigo-100">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-100">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">视界集 Analytics</h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Unified Data Dashboard</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <nav className="flex items-center bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50">
              {['全部', ...Object.values(Platform)].map((p) => (
                <button
                  key={p}
                  onClick={() => setActivePlatform(p as Platform | '全部')}
                  className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${
                    activePlatform === p ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </nav>

            <div className="relative">
              <input
                type="text"
                placeholder="搜索标题、账号..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 pr-4 py-3 bg-slate-100 border-none rounded-2xl text-sm w-64 focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
              />
              <svg className="w-5 h-5 absolute left-3.5 top-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <button
              onClick={handleOpenAdd}
              className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm shadow-xl hover:bg-indigo-700 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
              录入数据
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* 筛选与汇总区 */}
        <div className="flex flex-wrap items-center justify-between gap-6 mb-10 bg-white p-5 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-400 uppercase">账号:</span>
              <select 
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500"
                value={filterAccount}
                onChange={e => setFilterAccount(e.target.value)}
              >
                <option value="">全部账号</option>
                {allAccounts.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-400 uppercase">人员:</span>
              <select 
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500"
                value={filterStaff}
                onChange={e => setFilterStaff(e.target.value)}
              >
                <option value="">全部人员</option>
                {allStaffNames.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-400 uppercase">排序:</span>
              <div className="flex bg-slate-100 p-1 rounded-xl">
                {[{ key: 'views', label: '播放' }, { key: 'likes', label: '点赞' }].map(item => (
                  <button
                    key={item.key}
                    onClick={() => {
                      if (sortKey === item.key) setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
                      else { setSortKey(item.key as SortKey); setSortOrder('desc'); }
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${sortKey === item.key ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
                  >
                    {item.label}
                    {sortKey === item.key && (<span>{sortOrder === 'desc' ? '↓' : '↑'}</span>)}
                  </button>
                ))}
              </div>
            </div>

            {/* 日期范围筛选 */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-400 uppercase">发布日期:</span>
              <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-2">
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={e => setStartDate(e.target.value)}
                  className="bg-white border-none rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-slate-400 text-[10px] font-black tracking-widest uppercase">至</span>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={e => setEndDate(e.target.value)}
                  className="bg-white border-none rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-indigo-500"
                />
                {(startDate || endDate) && (
                  <button 
                    onClick={() => { setStartDate(''); setEndDate(''); }}
                    className="ml-1 px-2 text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l18 18" /></svg>
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="text-xs font-bold text-slate-400 bg-slate-100 px-4 py-2 rounded-full">
            {activePlatform} 视图下共有 {filteredVideos.length} 条记录
          </div>
        </div>

        {/* 列表区 */}
        <div className="flex flex-col gap-6">
          {filteredVideos.map(video => {
            const agg = getAggregatedStats(video.name);
            return (
              <div key={video.name} className="group bg-white rounded-[2rem] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 flex flex-col md:flex-row items-stretch">
                <div className="relative w-full md:w-[160px] aspect-video overflow-hidden flex-shrink-0 bg-slate-100 self-start mt-4 md:mt-0 md:self-stretch">
                  <img src={video.thumbnail} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={video.name} />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button onClick={() => handleOpenEdit(video)} className="p-2 bg-white/90 rounded-lg text-indigo-600 hover:bg-white transition-all shadow-md scale-90">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => handleDelete(video.name)} className="p-2 bg-white/90 rounded-lg text-rose-600 hover:bg-white transition-all shadow-md scale-90">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>

                <div className="p-6 md:px-8 md:py-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <h3 className="text-lg font-black text-slate-900 tracking-tight leading-none truncate">{video.name}</h3>
                        <div className="flex flex-wrap gap-2">
                          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[9px] font-bold rounded-lg whitespace-nowrap border border-indigo-100/50">
                            <span className="w-1 h-1 rounded-full bg-indigo-400"></span>
                            账号: {video.account}
                          </div>
                          {video.staff && video.staff.map((s, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 text-slate-700 text-[9px] font-bold rounded-lg whitespace-nowrap border border-slate-200">
                              <span className="text-slate-900 font-black">{s.name}</span>
                              <span className="text-slate-400 text-[8px] font-medium border-l border-slate-200 pl-1.5">
                                {s.roles.map(r => r.role).join('·')}
                              </span>
                              <span className="text-indigo-500 text-[8px] font-black ml-1 border-l border-slate-200 pl-1.5">提成: {s.commission}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest shrink-0">{video.uploadTime}</span>
                    </div>
                  </div>

                  {/* 数据分发 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                    <div className="space-y-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        播放量分布
                      </p>
                      <div className="flex gap-2">
                        {activePlatform === '全部' ? (
                          <>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">视频号</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.views[Platform.WECHAT].toLocaleString()}</p>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">抖音</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.views[Platform.DOUYIN].toLocaleString()}</p>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">小红书</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.views[Platform.XIAOHONGSHU].toLocaleString()}</p>
                            </div>
                          </>
                        ) : (
                          <div className="w-full bg-indigo-50/50 rounded-xl p-2 px-4 border border-indigo-100 flex items-center justify-between">
                            <span className="text-[10px] font-bold text-indigo-600">{activePlatform}</span>
                            <span className="text-sm font-black text-indigo-900">{agg.views[activePlatform as Platform].toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        点赞量分布
                      </p>
                      <div className="flex gap-2">
                        {activePlatform === '全部' ? (
                          <>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">视频号</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.likes[Platform.WECHAT].toLocaleString()}</p>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">抖音</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.likes[Platform.DOUYIN].toLocaleString()}</p>
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                              <p className="text-[7px] text-slate-400 font-bold uppercase mb-0.5">小红书</p>
                              <p className="text-xs font-black text-slate-800 tracking-tighter">{agg.likes[Platform.XIAOHONGSHU].toLocaleString()}</p>
                            </div>
                          </>
                        ) : (
                          <div className="w-full bg-rose-50/50 rounded-xl p-2 px-4 border border-rose-100 flex items-center justify-between">
                            <span className="text-[10px] font-bold text-rose-600">{activePlatform}</span>
                            <span className="text-sm font-black text-rose-900">{agg.likes[activePlatform as Platform].toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* 录入弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl transition-all duration-300" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[4rem] w-full max-w-4xl relative z-10 shadow-2xl overflow-hidden animate-in fade-in zoom-in slide-in-from-bottom-8 duration-300 border border-white/20">
            <div className="px-12 py-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{editingName ? '完善视界资料' : '开启新视界'}</h2>
                <p className="text-xs text-slate-400 font-bold mt-2 uppercase tracking-widest">Platform Sync Vision</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 flex items-center justify-center rounded-2xl hover:bg-slate-200 text-slate-400 transition-all hover:rotate-90">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l18 18" /></svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-12 space-y-8 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {!editingName && (
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">智能分析导入</label>
                  <div className="flex gap-4">
                    <input type="text" placeholder="粘贴视频链接..." className="flex-1 bg-slate-100 border-none rounded-[1.5rem] px-6 py-5 text-sm focus:ring-2 focus:ring-indigo-500 font-medium" value={formData.url} onChange={e => setFormData({ ...formData, url: e.target.value })} />
                    <button type="button" onClick={handleSmartParse} disabled={isLoading} className="px-8 py-5 bg-indigo-600 text-white rounded-[1.5rem] text-sm font-black shadow-xl hover:bg-indigo-700 transition-all">
                      {isLoading ? '解析中...' : '提取'}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-8">
                <div className="col-span-2 space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">视频主标题</label>
                  <input required className="w-full bg-slate-100 border-none rounded-[1.5rem] px-6 py-5 text-sm focus:ring-2 focus:ring-indigo-500 font-black text-slate-800" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">账号</label>
                  <input required className="w-full bg-slate-100 border-none rounded-[1.5rem] px-6 py-5 text-sm focus:ring-2 focus:ring-indigo-500 font-bold" value={formData.account} onChange={e => setFormData({ ...formData, account: e.target.value })} />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">发布日期</label>
                  <input type="date" className="w-full bg-slate-100 border-none rounded-[1.5rem] px-6 py-5 text-sm focus:ring-2 focus:ring-indigo-500 font-bold" value={formData.uploadTime} onChange={e => setFormData({ ...formData, uploadTime: e.target.value })} />
                </div>
              </div>

              {/* 人员动态配置区 */}
              <div className="pt-6 space-y-6">
                <div className="flex items-center justify-between border-l-[6px] border-indigo-600 pl-4 py-1">
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">人员分配与提成设置</h4>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setIsRoleManagerOpen(!isRoleManagerOpen)} className="text-xs font-black text-slate-500 hover:text-indigo-600 flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl transition-all">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      管理工作内容
                    </button>
                    <button type="button" onClick={addStaffRow} className="text-xs font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 bg-indigo-50 px-3 py-1.5 rounded-xl transition-all">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
                      添加人员
                    </button>
                  </div>
                </div>

                {/* 工作内容管理器 */}
                {isRoleManagerOpen && (
                  <div className="p-8 bg-slate-900 rounded-[2.5rem] text-white space-y-6 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-black uppercase tracking-widest text-slate-400">当前可用工作内容</h5>
                      <button onClick={() => setIsRoleManagerOpen(false)} className="text-xs font-bold text-slate-500 hover:text-white">关闭</button>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {availableRoles.map(role => (
                        <div key={role} className="flex items-center bg-slate-800 px-4 py-2 rounded-xl group">
                          <span className="text-sm font-bold mr-3">{role}</span>
                          <button type="button" onClick={() => removeRole(role)} className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-500 transition-all">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l18 18" /></svg>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-4 pt-4 border-t border-slate-800">
                      <input 
                        type="text" 
                        placeholder="输入新角色..." 
                        className="bg-slate-800 border-none rounded-xl px-4 py-2 text-sm flex-1 focus:ring-1 focus:ring-indigo-500"
                        value={newRoleName}
                        onChange={e => setNewRoleName(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), addRole())}
                      />
                      <button type="button" onClick={addRole} className="px-6 py-2 bg-indigo-600 rounded-xl text-sm font-black hover:bg-indigo-700 transition-all">添加角色</button>
                    </div>
                  </div>
                )}

                <div className="space-y-6">
                  {formData.staff.length === 0 && (
                    <div className="py-10 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem] text-slate-400 text-xs font-medium">
                      暂无人员分配，请点击上方“添加人员”
                    </div>
                  )}
                  {formData.staff.map((staffItem, staffIdx) => (
                    <div key={staffIdx} className="bg-slate-50/50 p-6 rounded-[2.5rem] border border-slate-200 group relative">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        {/* 姓名与提成 */}
                        <div className="md:col-span-4 space-y-4">
                          <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">人物姓名</label>
                            <select 
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 shadow-sm"
                              value={staffItem.name}
                              onChange={(e) => updateStaffName(staffIdx, e.target.value)}
                            >
                              <option value="">请选择人员</option>
                              {INITIAL_PEOPLE.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">个人提成</label>
                            <input 
                              type="number"
                              placeholder="输入提成金额"
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 shadow-sm"
                              value={staffItem.commission}
                              onChange={(e) => updateStaffCommission(staffIdx, parseInt(e.target.value) || 0)}
                            />
                          </div>
                        </div>

                        {/* 工作内容下拉 + 贡献度列表 */}
                        <div className="md:col-span-8 space-y-4">
                          <div className="flex items-center justify-between">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">工作内容分配</label>
                            <select 
                              className="text-[10px] font-black text-indigo-600 bg-indigo-50 border-none rounded-lg px-3 py-1 focus:ring-0 cursor-pointer"
                              value=""
                              onChange={(e) => addRoleToStaff(staffIdx, e.target.value)}
                            >
                              <option value="">+ 选择工作内容</option>
                              {availableRoles.map(role => (
                                <option key={role} value={role}>{role}</option>
                              ))}
                            </select>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-3">
                            {staffItem.roles.length === 0 ? (
                              <div className="text-[10px] text-slate-300 italic py-2">请从上方下拉框选择该人员的工作职责</div>
                            ) : (
                              staffItem.roles.map((roleObj, roleIdx) => (
                                <div key={roleIdx} className="flex items-center gap-4 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm animate-in fade-in slide-in-from-right-2 duration-200">
                                  <div className="flex-1 text-xs font-black text-slate-700">{roleObj.role}</div>
                                  <div className="flex items-center gap-2">
                                    <input 
                                      type="number" 
                                      className="w-20 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-black text-slate-400 focus:ring-1 focus:ring-indigo-500 text-center"
                                      placeholder="权重"
                                      value={roleObj.percentage}
                                      min="0"
                                      max="100"
                                      onChange={(e) => updateRolePercentage(staffIdx, roleIdx, parseInt(e.target.value) || 0)}
                                    />
                                    <span className="text-[10px] font-black text-slate-300">%</span>
                                  </div>
                                  <button type="button" onClick={() => removeRoleFromStaff(staffIdx, roleIdx)} className="p-2 text-slate-300 hover:text-rose-500 transition-all">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l18 18" /></svg>
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* 移除人员按钮 */}
                      <button 
                        type="button" 
                        onClick={() => removeStaffRow(staffIdx)} 
                        className="absolute -top-3 -right-3 w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-full text-slate-300 hover:text-rose-500 shadow-sm transition-all hover:scale-110"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l18 18" /></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 多端数据区 */}
              <div className="pt-6 space-y-6">
                <div className="flex items-center justify-between border-l-[6px] border-indigo-600 pl-4 py-1">
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">多端数据同步</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[Platform.WECHAT, Platform.DOUYIN, Platform.XIAOHONGSHU].map(p => (
                    <div key={p} className="bg-slate-50/80 p-6 rounded-[2.5rem] border border-slate-100 space-y-5">
                      <div className="flex items-center gap-2 font-black text-xs text-slate-800">
                        <div className={`w-2.5 h-2.5 rounded-full ${p === Platform.DOUYIN ? 'bg-black' : p === Platform.XIAOHONGSHU ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
                        {p}
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase">播放</label>
                        <input type="number" className="w-full bg-white border border-slate-100 rounded-2xl px-4 py-3 text-sm font-black focus:ring-2 focus:ring-indigo-500 shadow-sm" value={formData.stats.views[p]} onChange={e => updateStat('views', p, e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase">点赞</label>
                        <input type="number" className="w-full bg-white border border-slate-100 rounded-2xl px-4 py-3 text-sm font-black focus:ring-2 focus:ring-indigo-500 shadow-sm" value={formData.stats.likes[p]} onChange={e => updateStat('likes', p, e.target.value)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-10 flex gap-6 sticky bottom-0 bg-white py-4 border-t border-slate-50">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 bg-slate-100 text-slate-500 rounded-[2rem] font-black hover:bg-slate-200 transition-all text-sm uppercase tracking-widest">取消</button>
                <button type="submit" className="flex-[2] py-6 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl hover:bg-indigo-700 transition-all text-sm uppercase tracking-widest">保存并同步</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
