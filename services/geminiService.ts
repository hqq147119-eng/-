
import { GoogleGenAI, Type } from "@google/genai";
import { Platform, VideoData } from "../types";

// Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const parseVideoFromUrl = async (url: string): Promise<Partial<VideoData>> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `分析此社交媒体链接：${url}。
    请提取以下信息并以 JSON 格式返回：
    1. 平台 (抖音, 小红书, 视频号)
    2. 视频名称 (name)
    3. 账号名称 (account)
    4. 剪辑师 (editor, 如果视频描述中提到则提取，否则生成一个可能的名称或留空)
    5. 摄像 (cameraman, 如果视频描述中提到则提取，否则生成一个可能的名称或留空)
    6. 播放量 (views, 整数数字)
    7. 点赞量 (likes, 整数数字)
    8. 上传时间 (uploadTime, 格式 YYYY-MM-DD)
    
    如果无法获取真实数据，请根据链接风格生成合理的模拟数据。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          platform: { type: Type.STRING, enum: Object.values(Platform) },
          name: { type: Type.STRING },
          account: { type: Type.STRING },
          editor: { type: Type.STRING },
          cameraman: { type: Type.STRING },
          views: { type: Type.INTEGER },
          likes: { type: Type.INTEGER },
          uploadTime: { type: Type.STRING }
        },
        required: ["platform", "name", "account", "views", "likes", "uploadTime"]
      }
    }
  });

  const raw = JSON.parse(response.text);
  return {
    ...raw,
    url,
    thumbnail: `https://picsum.photos/seed/${Math.random()}/400/225`
  };
};
