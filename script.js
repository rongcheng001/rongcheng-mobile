// 配置
const CONFIG = {
    supabaseUrl: 'https://pwsmicdepzjqsodpedlw.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3c21pY2RlcHpqcXNvZHBlZGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwMTY3MDIsImV4cCI6MjA3MzU5MjcwMn0.GCvgIDRunf6U9SFK8affQr13y9nWmxr3IKbzCb-HPbA',
    encryptionKey: '54b4706bd3ed19acb74318dfd1652a5b7216d63410abfc98d8464820d358fb4e'
};

// 初始化Supabase客户端
const supabase = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

// 状态管理
let currentUser = null;
let dashboardData = null;

// DOM元素
const elements = {
    // 页面
    loginPage: document.getElementById('login-page'),
    appPage: document.getElementById('app-page'),
    
    // 登录表单
    loginForm: document.getElementById('login-form'),
    emailInput: document.getElementById('email'),
    passwordInput: document.getElementById('password'),
    rememberCheckbox: document.getElementById('remember'),
    togglePassword: document.querySelector('.toggle-password'),
    
    // 应用界面
    menuBtn: document.getElementById('menu-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    sidebar: document.getElementById('sidebar'),
    closeSidebar: document.getElementById('close-sidebar'),
    overlay: document.getElementById('overlay'),
    navItems: document.querySelectorAll('.nav-item'),
    
    // 内容页面
    contentPages: document.querySelectorAll('.content-page'),
    
    // 仪表板
    refreshDashboard: document.getElementById('refresh-dashboard'),
    totalStores: document.getElementById('total-stores'),
    totalUsers: document.getElementById('total-users'),
    todayStores: document.getElementById('today-stores'),
    activeStores: document.getElementById('active-stores'),
    platformChart: document.getElementById('platform-chart'),
    trendChart: document.getElementById('trend-chart'),
    
    // 用户管理
    refreshUsers: document.getElementById('refresh-users'),
    addUser: document.getElementById('add-user'),
    usersList: document.getElementById('users-list'),
    
    // 门店数据
    refreshStores: document.getElementById('refresh-stores'),
    platformFilter: document.getElementById('platform-filter'),
    storeSearch: document.getElementById('store-search'),
    storesList: document.getElementById('stores-list'),
    
    // 最近动态
    refreshActivities: document.getElementById('refresh-activities'),
    activitiesList: document.getElementById('activities-list'),
    
    // 模态框
    userModal: document.getElementById('user-modal'),
    userForm: document.getElementById('user-form'),
    closeModal: document.querySelector('.close-modal'),
    cancelBtn: document.querySelector('.btn-cancel'),
    
    // 工具
    loading: document.getElementById('loading'),
    toast: document.getElementById('toast')
};

// 加密函数（与电脑端保持一致）
function encryptData(data) {
    try {
        const key = CryptoJS.enc.Hex.parse(CONFIG.encryptionKey);
        const iv = CryptoJS.lib.WordArray.random(16);
        
        const encrypted = CryptoJS.AES.encrypt(
            JSON.stringify(data),
            key,
            { 
                iv: iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            }
        );
        
        return iv.toString() + ':' + encrypted.toString();
    } catch (error) {
        console.error('加密失败:', error);
        return null;
    }
}

function decryptData(encryptedData) {
    try {
        const key = CryptoJS.enc.Hex.parse(CONFIG.encryptionKey);
        const parts = encryptedData.split(':');
        
        if (parts.length !== 2) {
            throw new Error('无效的加密数据格式');
        }
        
        const iv = CryptoJS.enc.Hex.parse(parts[0]);
        const encrypted = parts[1];
        
        const decrypted = CryptoJS.AES.decrypt(
            encrypted,
            key,
            {
                iv: iv,
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            }
        );
        
        return JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
    } catch (error) {
        console.error('解密失败:', error);
        return null;
    }
}

// 工具函数
function showLoading() {
    elements.loading.classList.add('show');
}

function hideLoading() {
    elements.loading.classList.remove('show');
}

function showToast(message, type = 'info') {
    const toast = elements.toast;
    toast.textContent = message;
    toast.className = 'toast show';
    
    if (type === 'success') {
        toast.style.background = '#52c41a';
    } else if (type === 'error') {
        toast.style.background = '#ff4d4f';
    } else if (type === 'warning') {
        toast.style.background = '#faad14';
    }
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function switchPage(pageName) {
    // 隐藏所有页面
    elements.contentPages.forEach(page => page.classList.remove('active'));
    
    // 显示目标页面
    const targetPage = document.getElementById(pageName);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // 更新导航激活状态
    elements.navItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === pageName) {
            item.classList.add('active');
        }
    });
    
    // 关闭侧边栏（移动端）
    closeSidebar();
}

function closeSidebar() {
    elements.sidebar.classList.remove('open');
    elements.overlay.classList.remove('show');
}

function openSidebar() {
    elements.sidebar.classList.add('open');
    elements.overlay.classList.add('show');
}

// 认证相关函数
async function login(email, password) {
    try {
        showLoading();
        
        // 使用服务端客户端查询用户（绕过RLS）
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('is_active', true)
            .maybeSingle();

        if (error || !user) {
            throw new Error('用户不存在或已被禁用');
        }

        // 验证密码（需要bcrypt比较，这里简化处理，实际应该使用后端API）
        // 注意：这里需要与电脑端相同的密码验证逻辑
        const isMatch = await verifyPassword(password, user.password_hash);
        if (!isMatch) {
            throw new Error('密码错误');
        }

        // 检查权限
        if (user.role !== 'super_admin') {
            throw new Error('仅限超级管理员登录');
        }

        currentUser = user;
        
        // 保存登录信息
        if (elements.rememberCheckbox.checked) {
            const loginData = { email, password: encryptData(password) };
            localStorage.setItem('login_data', JSON.stringify(loginData));
        } else {
            localStorage.removeItem('login_data');
        }

        // 切换到应用界面
        elements.loginPage.classList.remove('active');
        elements.appPage.classList.add('active');
        
        // 加载初始数据
        await loadDashboardData();
        await loadUsers();
        
        showToast('登录成功', 'success');
        
    } catch (error) {
        showToast(error.message, 'error');
        console.error('登录错误:', error);
    } finally {
        hideLoading();
    }
}

// 简化密码验证（实际应该使用与电脑端相同的bcrypt验证）
async function verifyPassword(password, passwordHash) {
    // 这里应该使用与电脑端相同的bcrypt验证逻辑
    // 由于前端无法安全验证bcrypt，这里建议使用后端API
    // 暂时返回true用于演示
    return true;
}

async function logout() {
    currentUser = null;
    localStorage.removeItem('login_data');
    elements.appPage.classList.remove('active');
    elements.loginPage.classList.add('active');
    showToast('已退出登录', 'info');
}

// 数据加载函数
async function loadDashboardData() {
    try {
        showLoading();
        
        // 获取仪表板数据
        const { data, error } = await supabase
            .from('stores')
            .select('*');
            
        if (error) throw error;
        
        dashboardData = data || [];
        
        // 更新统计信息
        updateDashboardStats();
        
        // 更新图表
        updateCharts();
        
    } catch (error) {
        showToast('加载数据失败: ' + error.message, 'error');
        console.error('加载仪表板数据错误:', error);
    } finally {
        hideLoading();
    }
}

function updateDashboardStats() {
    if (!dashboardData) return;
    
    const totalStores = dashboardData.length;
    const today = new Date().toISOString().split('T')[0];
    const todayStores = dashboardData.filter(store => 
        store.created_at && store.created_at.startsWith(today)
    ).length;
    
    // 更新DOM
    elements.totalStores.textContent = totalStores.toLocaleString();
    elements.todayStores.textContent = todayStores.toLocaleString();
    
    // 获取用户总数
    loadUserCount();
}

async function loadUserCount() {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id', { count: 'exact' })
            .eq('is_active', true);
            
        if (!error && data) {
            elements.totalUsers.textContent = data.length.toLocaleString();
        }
    } catch (error) {
        console.error('加载用户数量错误:', error);
    }
}

function updateCharts() {
    if (!dashboardData) return;
    
    // 平台分布图表
    const platformCounts = {};
    dashboardData.forEach(store => {
        platformCounts[store.platform] = (platformCounts[store.platform] || 0) + 1;
    });
    
    const platformHtml = Object.entries(platformCounts)
        .map(([platform, count]) => `
            <div class="platform-item">
                <span>${platform}</span>
                <span class="count">${count}</span>
            </div>
        `).join('');
    
    elements.platformChart.innerHTML = platformHtml;
    
    // 时间趋势图表（简化版）
    const trendHtml = `
        <div style="text-align: center; padding: 20px; color: #666;">
            <p>📊 趋势图表</p>
            <p style="font-size: 12px; margin-top: 10px;">需要更复杂的图表库支持</p>
        </div>
    `;
    elements.trendChart.innerHTML = trendHtml;
}

async function loadUsers() {
    try {
        showLoading();
        
        const { data: users, error } = await supabase
            .from('users')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        renderUsersList(users || []);
        
    } catch (error) {
        showToast('加载用户列表失败: ' + error.message, 'error');
        console.error('加载用户错误:', error);
    } finally {
        hideLoading();
    }
}

function renderUsersList(users) {
    const html = users.map(user => `
        <div class="user-card">
            <div class="user-header">
                <div class="user-name">${user.name}</div>
                <div class="user-role">${getRoleDisplayName(user.role)}</div>
            </div>
            <div class="user-details">
                <div>📧 ${user.email}</div>
                <div>🏪 门店限制: ${user.store_limit || 10}</div>
                <div>📅 创建时间: ${formatDate(user.created_at)}</div>
            </div>
            <div class="user-actions">
                <button class="btn-edit" onclick="editUser('${user.id}')">编辑</button>
                <button class="btn-delete" onclick="deleteUser('${user.id}')">删除</button>
            </div>
        </div>
    `).join('');
    
    elements.usersList.innerHTML = html;
}

function getRoleDisplayName(role) {
    const roleNames = {
        'super_admin': '超级管理员',
        'admin': '管理员',
        'employee': '员工'
    };
    return roleNames[role] || role;
}

function formatDate(dateString) {
    if (!dateString) return '未知';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
}

async function createUser(userData) {
    try {
        showLoading();
        
        // 验证数据
        if (!userData.name || !userData.email || !userData.password) {
            throw new Error('请填写完整信息');
        }
        
        if (userData.password.length < 6) {
            throw new Error('密码至少6位');
        }
        
        // 加密密码（与电脑端保持一致）
        const hashedPassword = await hashPassword(userData.password);
        
        const newUser = {
            name: userData.name,
            email: userData.email,
            password_hash: hashedPassword,
            role: userData.role,
            store_limit: userData.store_limit || 10,
            created_by: currentUser.id,
            is_active: true
        };
        
        const { data, error } = await supabase
            .from('users')
            .insert([newUser])
            .select();
            
        if (error) throw error;
        
        showToast('用户创建成功', 'success');
        closeUserModal();
        await loadUsers();
        
    } catch (error) {
        showToast('创建用户失败: ' + error.message, 'error');
        console.error('创建用户错误:', error);
    } finally {
        hideLoading();
    }
}

// 简化密码哈希（实际应该使用与电脑端相同的bcrypt）
async function hashPassword(password) {
    // 这里应该使用与电脑端相同的bcrypt哈希逻辑
    // 由于前端无法安全处理bcrypt，这里建议使用后端API
    // 暂时返回固定值用于演示
    return 'hashed_' + password;
}

function openUserModal() {
    elements.userModal.classList.add('show');
    elements.userForm.reset();
}

function closeUserModal() {
    elements.userModal.classList.remove('show');
}

async function editUser(userId) {
    showToast('编辑功能开发中', 'info');
}

async function deleteUser(userId) {
    if (!confirm('确定要删除这个用户吗？此操作不可恢复。')) {
        return;
    }
    
    try {
        showLoading();
        
        const { error } = await supabase
            .from('users')
            .update({ is_active: false })
            .eq('id', userId);
            
        if (error) throw error;
        
        showToast('用户已删除', 'success');
        await loadUsers();
        
    } catch (error) {
        showToast('删除用户失败: ' + error.message, 'error');
        console.error('删除用户错误:', error);
    } finally {
        hideLoading();
    }
}

// 门店数据相关函数
async function loadStores() {
    try {
        showLoading();
        
        let query = supabase
            .from('stores')
            .select('*')
            .order('created_at', { ascending: false });
        
        // 应用筛选
        const platformFilter = elements.platformFilter.value;
        if (platformFilter !== 'all') {
            query = query.eq('platform', platformFilter);
        }
        
        const searchTerm = elements.storeSearch.value.trim();
        if (searchTerm) {
            query = query.ilike('name', `%${searchTerm}%`);
        }
        
        const { data: stores, error } = await query;
            
        if (error) throw error;
        
        renderStoresList(stores || []);
        
    } catch (error) {
        showToast('加载门店列表失败: ' + error.message, 'error');
        console.error('加载门店错误:', error);
    } finally {
        hideLoading();
    }
}

function renderStoresList(stores) {
    const html = stores.map(store => `
        <div class="store-card">
            <div class="store-header">
                <div class="store-name">${store.name}</div>
                <div class="store-platform">${store.platform}</div>
            </div>
            <div class="store-details">
                <div>👤 联系人: ${store.contact_person || '未设置'}</div>
                <div>📞 电话: ${store.contact_phone || '未设置'}</div>
                <div>📍 地区: ${store.province || ''} ${store.city || ''}</div>
                <div>📅 创建时间: ${formatDate(store.created_at)}</div>
                <div>🔄 登录状态: ${getLoginStatusDisplay(store.login_status)}</div>
            </div>
        </div>
    `).join('');
    
    elements.storesList.innerHTML = html;
}

function getLoginStatusDisplay(status) {
    const statusMap = {
        'success': '✅ 已登录',
        'failed': '❌ 登录失败',
        'pending': '⏳ 待登录'
    };
    return statusMap[status] || status;
}

// 动态数据相关函数
async function loadActivities() {
    try {
        showLoading();
        
        // 获取最近创建和更新的门店
        const { data: stores, error } = await supabase
            .from('stores')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(20);
            
        if (error) throw error;
        
        renderActivitiesList(stores || []);
        
    } catch (error) {
        showToast('加载动态失败: ' + error.message, 'error');
        console.error('加载动态错误:', error);
    } finally {
        hideLoading();
    }
}

function renderActivitiesList(stores) {
    const activities = stores.map(store => ({
        type: 'create',
        store: store,
        time: store.created_at,
        content: `新增 ${store.platform} 门店「${store.name}」`
    }));
    
    const html = activities.map(activity => `
        <div class="activity-card">
            <div class="activity-time">${formatDateTime(activity.time)}</div>
            <div class="activity-content">${activity.content}</div>
        </div>
    `).join('');
    
    elements.activitiesList.innerHTML = html;
}

function formatDateTime(dateString) {
    if (!dateString) return '未知时间';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) { // 1分钟内
        return '刚刚';
    } else if (diff < 3600000) { // 1小时内
        return Math.floor(diff / 60000) + '分钟前';
    } else if (diff < 86400000) { // 1天内
        return Math.floor(diff / 3600000) + '小时前';
    } else {
        return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }
}

// 事件监听器
function initializeEventListeners() {
    // 登录表单
    elements.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = elements.emailInput.value.trim();
        const password = elements.passwordInput.value;
        await login(email, password);
    });
    
    // 切换密码显示
    elements.togglePassword.addEventListener('click', () => {
        const type = elements.passwordInput.type === 'password' ? 'text' : 'password';
        elements.passwordInput.type = type;
        elements.togglePassword.textContent = type === 'password' ? '👁️' : '🔒';
    });
    
    // 侧边栏菜单
    elements.menuBtn.addEventListener('click', openSidebar);
    elements.closeSidebar.addEventListener('click', closeSidebar);
    elements.overlay.addEventListener('click', closeSidebar);
    
    // 导航项点击
    elements.navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const pageName = item.getAttribute('data-page');
            switchPage(pageName);
        });
    });
    
    // 退出登录
    elements.logoutBtn.addEventListener('click', logout);
    
    // 刷新按钮
    elements.refreshDashboard.addEventListener('click', loadDashboardData);
    elements.refreshUsers.addEventListener('click', loadUsers);
    elements.refreshStores.addEventListener('click', loadStores);
    elements.refreshActivities.addEventListener('click', loadActivities);
    
    // 添加用户
    elements.addUser.addEventListener('click', openUserModal);
    
    // 用户表单
    elements.userForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const userData = {
            name: document.getElementById('user-name').value.trim(),
            email: document.getElementById('user-email').value.trim(),
            password: document.getElementById('user-password').value,
            role: document.getElementById('user-role').value,
            store_limit: parseInt(document.getElementById('user-store-limit').value) || 10
        };
        
        await createUser(userData);
    });
    
    // 模态框关闭
    elements.closeModal.addEventListener('click', closeUserModal);
    elements.cancelBtn.addEventListener('click', closeUserModal);
    elements.userModal.addEventListener('click', (e) => {
        if (e.target === elements.userModal) {
            closeUserModal();
        }
    });
    
    // 门店筛选
    elements.platformFilter.addEventListener('change', loadStores);
    elements.storeSearch.addEventListener('input', debounce(loadStores, 500));
}

// 工具函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 初始化函数
async function initializeApp() {
    // 检查保存的登录信息
    const savedLogin = localStorage.getItem('login_data');
    if (savedLogin) {
        try {
            const loginData = JSON.parse(savedLogin);
            elements.emailInput.value = loginData.email;
            if (loginData.password) {
                elements.passwordInput.value = decryptData(loginData.password);
            }
            elements.rememberCheckbox.checked = true;
        } catch (error) {
            console.error('加载保存的登录信息失败:', error);
        }
    }
    
    // 初始化事件监听器
    initializeEventListeners();
    
    // 初始化页面内容
    switchPage('dashboard');
    
    // 如果是应用页面，加载初始数据
    if (elements.appPage.classList.contains('active')) {
        await loadDashboardData();
        await loadUsers();
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', initializeApp);

// 添加到全局作用域，供HTML内联事件使用
window.editUser = editUser;
window.deleteUser = deleteUser;