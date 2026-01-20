const CONFIG_KEY = 'ai_travel_config';
const REMOTE_CONFIG_URL = 'https://ai-pages.dc616fa1.er.aliyun-esa.net/api/storage?key=config';
const DECRYPT_KEY = 'shfn73fnein348un';
function decryptConfig(e) { try { const d = CryptoJS.RC4.decrypt(e, DECRYPT_KEY).toString(CryptoJS.enc.Utf8); if (!d) return null; const c = JSON.parse(d); c.modelName = 'GLM-4-Flash'; return c; } catch (e) { return null; } }
async function fetchRemoteConfig() { try { const r = await fetch(REMOTE_CONFIG_URL); if (!r.ok) return null; const d = await r.json(); if (d && d.value) { const c = decryptConfig(d.value); if (c && c.apiUrl && c.apiKey) { localStorage.setItem(CONFIG_KEY + '_remote', JSON.stringify(c)); return c; } } return null; } catch (e) { return null; } }
function getModelConfig() { try { const u = localStorage.getItem(CONFIG_KEY); if (u) { const p = JSON.parse(u); if (p && p.apiUrl && p.apiKey && p.modelName) return p; } const r = localStorage.getItem(CONFIG_KEY + '_remote'); if (r) return JSON.parse(r); return null; } catch (e) { return null; } }
function saveModelConfig(c) { localStorage.setItem(CONFIG_KEY, JSON.stringify(c)); }
async function initConfig() { const c = getModelConfig(); if (c) return c; return await fetchRemoteConfig(); }

async function generatePlan(options, onMessage, onComplete, onError) {
    let config = getModelConfig(); if (!config || !config.apiUrl || !config.apiKey) config = await fetchRemoteConfig();
    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) { onError(new Error('请先配置模型')); return; }
    const budgetMap = { budget: '经济型（控制开支）', mid: '舒适型（性价比）', luxury: '豪华型（品质优先）' };
    const travelersMap = { solo: '独自旅行', couple: '情侣/夫妻', family: '家庭（有老人或小孩）', friends: '朋友结伴' };
    const styleMap = { culture: '文化历史探索', nature: '自然风光', food: '美食探索', relax: '休闲度假', adventure: '冒险刺激' };
    const prompt = `你是一位专业的旅行规划师，请为以下旅行需求制定详细的行程攻略：

目的地：${options.destination}
旅行天数：${options.days}天
预算类型：${budgetMap[options.budget]}
出行人数：${travelersMap[options.travelers]}
旅行偏好：${styleMap[options.style]}
${options.requirements ? `特殊需求：${options.requirements}` : ''}

请按以下格式输出详细行程：

## 🗺️ 行程概览
（简要介绍此次旅行的亮点和整体规划）

## 📅 每日行程

### Day 1：[主题]
**上午**：（具体活动和地点）
**午餐**：（推荐餐厅）
**下午**：（具体活动）
**晚餐**：（推荐餐厅）
**住宿**：（推荐酒店区域）

（依此类推每一天...）

## 💡 实用贴士
- 交通建议
- 必备物品
- 注意事项

## 💰 预算参考
（大致费用估算）`;

    const controller = new AbortController();
    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
            body: JSON.stringify({ model: config.modelName, messages: [{ role: 'user', content: prompt }], stream: true, temperature: 0.8 }),
            signal: controller.signal
        });
        if (!response.ok) throw new Error(`请求失败: ${response.status}`);
        const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
        while (true) {
            const { done, value } = await reader.read(); if (done) { onComplete(); break; } buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n'); buffer = lines.pop() || '';
            for (const line of lines) { if (line.startsWith('data: ')) { const data = line.slice(6).trim(); if (data === '[DONE]') { onComplete(); return; } try { const content = JSON.parse(data).choices?.[0]?.delta?.content; if (content) onMessage(content); } catch (e) { } } }
        }
    } catch (error) { if (error.name !== 'AbortError') onError(error); }
}
window.AIService = { getModelConfig, saveModelConfig, initConfig, generatePlan };
