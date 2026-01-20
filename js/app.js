const DOM = {};
const AppState = { destination: '', days: '5', budget: 'mid', travelers: 'couple', style: 'culture', requirements: '', currentPlan: '', plans: [] };
function initDOM() { DOM.destination = document.getElementById('destination'); DOM.days = document.getElementById('days'); DOM.budget = document.getElementById('budget'); DOM.travelers = document.getElementById('travelers'); DOM.style = document.getElementById('style'); DOM.requirements = document.getElementById('requirements'); DOM.btnGenerate = document.getElementById('btn-generate'); DOM.resultArea = document.getElementById('result-area'); DOM.planContent = document.getElementById('plan-content'); DOM.savedPanel = document.getElementById('saved-panel'); DOM.savedList = document.getElementById('saved-list'); DOM.savedOverlay = document.getElementById('saved-overlay'); DOM.settingsModal = document.getElementById('settings-modal'); DOM.toast = document.getElementById('toast'); }
function initEvents() {
    DOM.destination.addEventListener('input', () => AppState.destination = DOM.destination.value);
    DOM.days.addEventListener('change', () => AppState.days = DOM.days.value);
    DOM.budget.addEventListener('change', () => AppState.budget = DOM.budget.value);
    DOM.travelers.addEventListener('change', () => AppState.travelers = DOM.travelers.value);
    DOM.style.addEventListener('change', () => AppState.style = DOM.style.value);
    DOM.requirements.addEventListener('input', () => AppState.requirements = DOM.requirements.value);
    DOM.btnGenerate.addEventListener('click', generate);
    document.getElementById('btn-save').addEventListener('click', savePlan);
    document.getElementById('btn-saved').addEventListener('click', () => { DOM.savedPanel.classList.add('open'); DOM.savedOverlay.classList.remove('hidden'); });
    document.getElementById('btn-close-saved').addEventListener('click', closeSaved); DOM.savedOverlay.addEventListener('click', closeSaved);
    document.getElementById('btn-settings').addEventListener('click', () => { DOM.settingsModal.classList.add('show'); loadSettings(); });
    document.getElementById('btn-close-settings').addEventListener('click', () => DOM.settingsModal.classList.remove('show'));
    document.getElementById('btn-cancel-settings').addEventListener('click', () => DOM.settingsModal.classList.remove('show'));
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);
    document.querySelectorAll('.example-btn').forEach(btn => btn.addEventListener('click', () => loadExample(btn.dataset.example)));
}
const EXAMPLES = { japan: { destination: '日本东京', days: '7', style: 'culture' }, yunnan: { destination: '云南大理+丽江', days: '5', style: 'nature' }, thailand: { destination: '泰国曼谷+清迈', days: '7', style: 'food' }, europe: { destination: '法国巴黎', days: '10', style: 'culture' } };
function loadExample(key) { const ex = EXAMPLES[key]; if (!ex) return; DOM.destination.value = ex.destination; AppState.destination = ex.destination; DOM.days.value = ex.days; AppState.days = ex.days; DOM.style.value = ex.style; AppState.style = ex.style; showToast('info', '已选择目的地', '点击生成攻略'); }
async function generate() { if (!AppState.destination.trim()) { showToast('warning', '请输入目的地', ''); return; } DOM.resultArea.classList.remove('hidden'); DOM.planContent.innerHTML = ''; AppState.currentPlan = ''; await AIService.generatePlan(AppState, (t) => { AppState.currentPlan += t; DOM.planContent.innerHTML = formatContent(AppState.currentPlan); }, () => showToast('success', '攻略生成完成', ''), (e) => showToast('error', '生成失败', e.message)); }
function formatContent(text) { return text.replace(/^### (.+)$/gm, '<div class="day-card"><h3 class="text-lg font-bold text-sky-700">$1</h3>').replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-gray-800 mt-6 mb-3">$1</h2>').replace(/\*\*(.+?)\*\*/g, '<strong class="text-sky-600">$1</strong>').replace(/\n(?=###)/g, '</div>\n').replace(/\n/g, '<br>'); }
async function savePlan() { if (!AppState.currentPlan) { showToast('warning', '无内容保存', ''); return; } const plan = { destination: AppState.destination, days: AppState.days, content: AppState.currentPlan }; const result = await StorageService.savePlan(plan); if (result.success) { showToast('success', '已保存', result.cloudSync ? '已同步云端' : '本地保存'); loadSaved(); } }
async function loadSaved() { AppState.plans = await StorageService.getPlans(); renderSaved(); }
function renderSaved() { if (AppState.plans.length === 0) { DOM.savedList.innerHTML = '<p class="text-gray-400 text-sm text-center">暂无保存</p>'; return; } DOM.savedList.innerHTML = AppState.plans.map(p => `<div class="p-3 bg-sky-50 rounded-xl" data-id="${p.id}"><div class="font-medium text-gray-700">🌍 ${p.destination}</div><div class="text-xs text-gray-400 mt-1">${p.days}天 • ${new Date(p.createdAt).toLocaleDateString()}</div></div>`).join(''); }
function closeSaved() { DOM.savedPanel.classList.remove('open'); DOM.savedOverlay.classList.add('hidden'); }
function loadSettings() { const c = AIService.getModelConfig() || {}; document.getElementById('api-url').value = c.apiUrl || ''; document.getElementById('api-key').value = c.apiKey || ''; document.getElementById('model-name').value = c.modelName || ''; }
function saveSettings() { const c = { apiUrl: document.getElementById('api-url').value.trim(), apiKey: document.getElementById('api-key').value.trim(), modelName: document.getElementById('model-name').value.trim() || 'GLM-4-Flash' }; if (!c.apiUrl || !c.apiKey) { showToast('warning', '请填写完整', ''); return; } AIService.saveModelConfig(c); DOM.settingsModal.classList.remove('show'); showToast('success', '配置已保存', ''); }
function showToast(type, title, message) { const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' }; const colors = { success: 'bg-green-500', error: 'bg-red-500', warning: 'bg-yellow-500', info: 'bg-sky-500' }; document.getElementById('toast-icon').className = `w-8 h-8 rounded-full flex items-center justify-center ${colors[type]}`; document.getElementById('toast-icon').textContent = icons[type]; document.getElementById('toast-title').textContent = title; document.getElementById('toast-message').textContent = message; DOM.toast.classList.remove('hidden'); setTimeout(() => DOM.toast.classList.add('hidden'), 3000); }
async function init() { initDOM(); initEvents(); await loadSaved(); const config = await AIService.initConfig(); if (!config) setTimeout(() => { DOM.settingsModal.classList.add('show'); showToast('info', '欢迎使用', '请配置 AI 模型'); }, 500); }
document.addEventListener('DOMContentLoaded', init);
