// Enhanced Application State with multi-company support
class ApplicationState {
    constructor() {
        this.currentModule = 'dashboard';
        this.currentCompanyId = null;
        this.companies = [];
        this.companyData = {}; // Structure: { companyId: { workpapers: [], assets: [], findings: [], auditTrail: [], cedulas: [], analiticas: [] } }
        this.globalSettings = {
            auditor: {
                name: '',
                registration: '',
                firm: ''
            },
            reports: {
                dateFormat: 'dd/mm/yyyy',
                logo: null
            }
        };
        this.loadFromStorage();
        this.initializeDefaultCompany();
    }

    get workpapers() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.workpapers || []) : [];
    }

    get assets() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.assets || []) : [];
    }

    get findings() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.findings || []) : [];
    }

    get auditTrail() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.auditTrail || []) : [];
    }

    get cedulas() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.cedulas || []) : [];
    }

    get analiticas() {
        return this.currentCompanyId ? (this.companyData[this.currentCompanyId]?.analiticas || []) : [];
    }

    get settings() {
        return {
            company: this.getCurrentCompany() || { name: '', nit: '', address: '' },
            auditor: this.globalSettings.auditor,
            reports: this.globalSettings.reports
        };
    }

    getCurrentCompany() {
        return this.companies.find(c => c.id === this.currentCompanyId) || null;
    }

    initializeDefaultCompany() {
        if (this.companies.length === 0) {
            this.createCompany({
                name: 'Empresa Demo',
                nit: '123456789',
                address: 'La Paz, Bolivia',
                active: true
            });
        }
        
        if (!this.currentCompanyId && this.companies.length > 0) {
            this.currentCompanyId = this.companies[0].id;
        }
    }

    createCompany(companyData) {
        const company = {
            id: Date.now(),
            name: companyData.name,
            nit: companyData.nit,
            address: companyData.address,
            active: companyData.active !== false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.companies.push(company);
        this.companyData[company.id] = {
            workpapers: [],
            assets: [],
            findings: [],
            auditTrail: [],
            cedulas: [],
            analiticas: []
        };

        this.saveToStorage();
        this.addGlobalAuditTrail('COMPANY_CREATED', `Company created: ${company.name}`);
        return company;
    }

    updateCompany(companyId, companyData) {
        const companyIndex = this.companies.findIndex(c => c.id === companyId);
        if (companyIndex !== -1) {
            this.companies[companyIndex] = {
                ...this.companies[companyIndex],
                ...companyData,
                updatedAt: new Date().toISOString()
            };
            this.saveToStorage();
            this.addGlobalAuditTrail('COMPANY_UPDATED', `Company updated: ${companyData.name}`);
            return true;
        }
        return false;
    }

    deleteCompany(companyId) {
        if (this.companies.length <= 1) {
            throw new Error('No se puede eliminar la única empresa');
        }

        const companyIndex = this.companies.findIndex(c => c.id === companyId);
        if (companyIndex !== -1) {
            const company = this.companies[companyIndex];
            this.companies.splice(companyIndex, 1);
            delete this.companyData[companyId];

            // Switch to first available company if current was deleted
            if (this.currentCompanyId === companyId) {
                this.currentCompanyId = this.companies[0].id;
            }

            this.saveToStorage();
            this.addGlobalAuditTrail('COMPANY_DELETED', `Company deleted: ${company.name}`);
            return true;
        }
        return false;
    }

    switchToCompany(companyId) {
        const company = this.companies.find(c => c.id === companyId);
        if (company) {
            this.currentCompanyId = companyId;
            this.saveToStorage();
            this.addGlobalAuditTrail('COMPANY_SWITCHED', `Switched to: ${company.name}`);
            return true;
        }
        return false;
    }

    addToCurrentCompany(dataType, item) {
        if (!this.currentCompanyId) return false;
        
        if (!this.companyData[this.currentCompanyId]) {
            this.companyData[this.currentCompanyId] = {
                workpapers: [],
                assets: [],
                findings: [],
                auditTrail: [],
                cedulas: [],
                analiticas: []
            };
        }

        if (this.companyData[this.currentCompanyId][dataType]) {
            this.companyData[this.currentCompanyId][dataType].push(item);
            this.saveToStorage();
            return true;
        }
        return false;
    }

    updateInCurrentCompany(dataType, id, updatedItem) {
        if (!this.currentCompanyId || !this.companyData[this.currentCompanyId]) return false;

        const items = this.companyData[this.currentCompanyId][dataType];
        const index = items.findIndex(item => item.id === id);
        if (index !== -1) {
            items[index] = updatedItem;
            this.saveToStorage();
            return true;
        }
        return false;
    }

    removeFromCurrentCompany(dataType, id) {
        if (!this.currentCompanyId || !this.companyData[this.currentCompanyId]) return false;

        const items = this.companyData[this.currentCompanyId][dataType];
        const index = items.findIndex(item => item.id === id);
        if (index !== -1) {
            items.splice(index, 1);
            this.saveToStorage();
            return true;
        }
        return false;
    }

    saveToStorage() {
        try {
            localStorage.setItem('auditSystemState', JSON.stringify({
                companies: this.companies,
                companyData: this.companyData,
                currentCompanyId: this.currentCompanyId,
                globalSettings: this.globalSettings
            }));
        } catch (error) {
            console.error('Error saving to storage:', error);
            showNotification('Error al guardar datos', 'error');
        }
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem('auditSystemState');
            if (saved) {
                const data = JSON.parse(saved);
                
                // Handle migration from old format
                if (data.workpapers && !data.companies) {
                    this.migrateFromOldFormat(data);
                } else {
                    this.companies = data.companies || [];
                    this.companyData = data.companyData || {};
                    this.currentCompanyId = data.currentCompanyId || null;
                    if (data.globalSettings) {
                        this.globalSettings = { ...this.globalSettings, ...data.globalSettings };
                    }
                }
            }
        } catch (error) {
            console.error('Error loading from storage:', error);
            showNotification('Error al cargar datos guardados', 'error');
        }
    }

    migrateFromOldFormat(oldData) {
        // Create default company from old data
        const defaultCompany = {
            id: Date.now(),
            name: oldData.settings?.company?.name || 'Empresa Migrada',
            nit: oldData.settings?.company?.nit || '',
            address: oldData.settings?.company?.address || '',
            active: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.companies = [defaultCompany];
        this.currentCompanyId = defaultCompany.id;
        this.companyData[defaultCompany.id] = {
            workpapers: oldData.workpapers || [],
            assets: oldData.assets || [],
            findings: oldData.findings || [],
            auditTrail: oldData.auditTrail || [],
            cedulas: [],
            analiticas: []
        };

        if (oldData.settings) {
            this.globalSettings.auditor = oldData.settings.auditor || this.globalSettings.auditor;
            this.globalSettings.reports = oldData.settings.reports || this.globalSettings.reports;
        }

        this.saveToStorage();
        showNotification('Datos migrados al formato multi-empresa', 'success');
    }

    addAuditTrail(action, details, userId = null) {
        if (!this.currentCompanyId) return;
        
        const trailItem = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            action,
            details,
            userId: userId || this.globalSettings.auditor.name,
            module: this.currentModule,
            companyId: this.currentCompanyId
        };

        if (!this.companyData[this.currentCompanyId]) {
            this.companyData[this.currentCompanyId] = {
                workpapers: [],
                assets: [],
                findings: [],
                auditTrail: [],
                cedulas: [],
                analiticas: []
            };
        }

        this.companyData[this.currentCompanyId].auditTrail.push(trailItem);
        this.saveToStorage();
    }

    addGlobalAuditTrail(action, details, userId = null) {
        // For company management actions that affect the global state
        console.log(`Global Audit Trail: ${action} - ${details}`);
    }

    exportData() {
        return {
            exportDate: new Date().toISOString(),
            version: '1.0',
            data: {
                workpapers: this.workpapers,
                assets: this.assets,
                findings: this.findings,
                auditTrail: this.auditTrail,
                cedulas: this.cedulas,
                analiticas: this.analiticas,
                settings: this.settings
            }
        };
    }

    importData(importData) {
        try {
            if (importData.version && importData.data) {
                this.workpapers = importData.data.workpapers || [];
                this.assets = importData.data.assets || [];
                this.findings = importData.data.findings || [];
                this.auditTrail = importData.data.auditTrail || [];
                this.cedulas = importData.data.cedulas || [];
                this.analiticas = importData.data.analiticas || [];
                if (importData.data.settings) {
                    this.settings = { ...this.settings, ...importData.data.settings };
                }
                this.saveToStorage();
                return true;
            }
            return false;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    clearAllData() {
        this.workpapers = [];
        this.assets = [];
        this.findings = [];
        this.auditTrail = [];
        this.cedulas = [];
        this.analiticas = [];
        this.saveToStorage();
        this.addAuditTrail('SYSTEM_RESET', 'All data cleared');
    }
}

// Enhanced Validation System
class ValidationSystem {
    static validateWorkpaper(data) {
        const errors = [];
        
        if (!data.title || data.title.trim().length < 5) {
            errors.push('El título debe tener al menos 5 caracteres');
        }
        
        if (!data.area) {
            errors.push('Debe seleccionar un área de auditoría');
        }
        
        if (!data.date) {
            errors.push('Debe especificar una fecha');
        } else if (new Date(data.date) > new Date()) {
            errors.push('La fecha no puede ser futura');
        }
        
        return errors;
    }

    static validateAsset(data) {
        const errors = [];
        
        if (!data.code || data.code.trim().length < 3) {
            errors.push('El código debe tener al menos 3 caracteres');
        }
        
        if (!data.description || data.description.trim().length < 5) {
            errors.push('La descripción debe tener al menos 5 caracteres');
        }
        
        if (!data.category) {
            errors.push('Debe seleccionar una categoría');
        }
        
        if (!data.value || data.value <= 0) {
            errors.push('El valor debe ser mayor a cero');
        }
        
        if (!data.date) {
            errors.push('Debe especificar una fecha de adquisición');
        } else if (new Date(data.date) > new Date()) {
            errors.push('La fecha de adquisición no puede ser futura');
        }
        
        return errors;
    }

    static validateSettings(data) {
        const errors = [];
        
        if (!data.company.name || data.company.name.trim().length < 3) {
            errors.push('El nombre de la empresa debe tener al menos 3 caracteres');
        }
        
        if (!data.auditor.name || data.auditor.name.trim().length < 3) {
            errors.push('El nombre del auditor debe tener al menos 3 caracteres');
        }
        
        return errors;
    }
}

// Enhanced Search and Filter System
class SearchSystem {
    static searchWorkpapers(query, workpapers) {
        if (!query || !Array.isArray(workpapers)) return workpapers;
        
        const searchFields = ['title', 'description', 'area', 'auditor'];
        const lowerQuery = query.toLowerCase();
        
        return workpapers.filter(workpaper => {
            return searchFields.some(field => {
                const value = workpaper[field];
                return value && value.toString().toLowerCase().includes(lowerQuery);
            });
        });
    }

    static searchAssets(query, assets) {
        if (!query || !Array.isArray(assets)) return assets;
        
        const searchFields = ['code', 'description', 'brand', 'model', 'serialNumber', 'location'];
        const lowerQuery = query.toLowerCase();
        
        return assets.filter(asset => {
            return searchFields.some(field => {
                const value = asset[field];
                return value && value.toString().toLowerCase().includes(lowerQuery);
            });
        });
    }

    static filterAssets(assets, filters) {
        if (!Array.isArray(assets) || !filters) return assets;
        
        let filtered = [...assets];
        
        if (filters.category) {
            filtered = filtered.filter(asset => asset.category === filters.category);
        }
        
        if (filters.status) {
            filtered = filtered.filter(asset => asset.status === filters.status);
        }
        
        if (filters.location) {
            filtered = filtered.filter(asset => asset.location === filters.location);
        }
        
        if (filters.dateFrom) {
            filtered = filtered.filter(asset => {
                const assetDate = new Date(asset.date);
                const filterDate = new Date(filters.dateFrom);
                return assetDate >= filterDate;
            });
        }
        
        if (filters.dateTo) {
            filtered = filtered.filter(asset => {
                const assetDate = new Date(asset.date);
                const filterDate = new Date(filters.dateTo);
                return assetDate <= filterDate;
            });
        }
        
        if (filters.valueMin && !isNaN(filters.valueMin)) {
            filtered = filtered.filter(asset => (asset.value || 0) >= filters.valueMin);
        }
        
        if (filters.valueMax && !isNaN(filters.valueMax)) {
            filtered = filtered.filter(asset => (asset.value || 0) <= filters.valueMax);
        }
        
        return filtered;
    }
}

// Enhanced Error Handling
class ErrorHandler {
    static handle(error, context = '') {
        console.error(`Error in ${context}:`, error);
        
        let message = 'Ha ocurrido un error inesperado';
        
        if (error.name === 'ValidationError') {
            message = error.message;
        } else if (error.name === 'NetworkError') {
            message = 'Error de conexión. Verifique su conexión a internet.';
        } else if (error.name === 'StorageError') {
            message = 'Error al acceder al almacenamiento local.';
        }
        
        showNotification(message, 'error');
        
        // Log to audit trail
        if (window.appState) {
            window.appState.addAuditTrail('ERROR', {
                context,
                error: error.message,
                stack: error.stack
            });
        }
    }
}

// Initialize Enhanced Application State
const appState = new ApplicationState();
window.appState = appState; // Expose to global scope

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeLoginSystem();
    setupEventListeners();
    // Don't initialize app automatically - wait for login
});

function initializeLoginSystem() {
    // Check if user is already logged in
    const rememberedUser = localStorage.getItem('rememberedUser');
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    
    if (isLoggedIn === 'true' && rememberedUser) {
        // Auto-login if session is active
        showMainApp();
        initializeApp();
        loadDashboard();
    } else {
        // Show login panel
        showLoginPanel();
    }
    
    setupLoginEventListeners();
    setupRegistrationEventListeners();
}

function setupRegistrationEventListeners() {
    const showRegisterBtn = document.getElementById('show-register');
    const showLoginBtn = document.getElementById('show-login');
    const registerForm = document.getElementById('register-form');
    
    if (showRegisterBtn) {
        showRegisterBtn.addEventListener('click', showRegistrationModal);
    }
    
    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', showLoginForm);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegistration);
    }
}

function showRegistrationModal() {
    document.getElementById('login-panel').style.display = 'none';
    openModal('register-modal');
}

function showLoginForm() {
    closeModal();
    document.getElementById('login-panel').style.display = 'flex';
}

function handleRegistration(event) {
    event.preventDefault();
    
    const formData = {
        name: document.getElementById('register-name').value.trim(),
        username: document.getElementById('register-user').value.trim(),
        email: document.getElementById('register-email').value.trim(),
        password: document.getElementById('register-password').value,
        passwordConfirm: document.getElementById('register-password-confirm').value,
        firm: document.getElementById('register-firm').value.trim(),
        registration: document.getElementById('register-registration').value.trim()
    };
    
    // Validation
    const errors = validateRegistrationData(formData);
    if (errors.length > 0) {
        showNotification(errors.join(', '), 'error');
        return;
    }
    
    // Check if user already exists
    const existingUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    const userExists = existingUsers.some(user => 
        user.username === formData.username || user.email === formData.email
    );
    
    if (userExists) {
        showNotification('El usuario o email ya está registrado', 'error');
        return;
    }
    
    // Create new user
    const newUser = {
        id: Date.now(),
        name: formData.name,
        username: formData.username,
        email: formData.email,
        password: formData.password, // In production, this should be hashed
        firm: formData.firm,
        registration: formData.registration,
        createdAt: new Date().toISOString(),
        active: true
    };
    
    // Save user
    existingUsers.push(newUser);
    localStorage.setItem('registeredUsers', JSON.stringify(existingUsers));
    
    // Add to audit trail
    appState.addAuditTrail('USER_REGISTERED', `New user registered: ${formData.username}`);
    
    showNotification('Usuario registrado exitosamente', 'success');
    
    // Pre-fill login form and show it
    setTimeout(() => {
        closeModal();
        document.getElementById('login-panel').style.display = 'flex';
        document.getElementById('login-user').value = formData.username;
        document.getElementById('register-form').reset();
        
        showNotification('Ahora puede iniciar sesión con sus credenciales', 'info');
    }, 1500);
}

function validateRegistrationData(data) {
    const errors = [];
    
    if (!data.name || data.name.length < 3) {
        errors.push('El nombre debe tener al menos 3 caracteres');
    }
    
    if (!data.username || data.username.length < 3) {
        errors.push('El usuario debe tener al menos 3 caracteres');
    }
    
    if (!data.email || !isValidEmail(data.email)) {
        errors.push('Ingrese un email válido');
    }
    
    if (!data.password || data.password.length < 6) {
        errors.push('La contraseña debe tener al menos 6 caracteres');
    }
    
    if (data.password !== data.passwordConfirm) {
        errors.push('Las contraseñas no coinciden');
    }
    
    // Username validation (no special characters except underscore)
    if (!/^[a-zA-Z0-9_]+$/.test(data.username)) {
        errors.push('El usuario solo puede contener letras, números y guiones bajos');
    }
    
    return errors;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function setupLoginEventListeners() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Add credentials modal functionality
    const showCredentialsBtn = document.getElementById('show-credentials');
    if (showCredentialsBtn) {
        showCredentialsBtn.addEventListener('click', showCredentialsModal);
    }
    
    // Add click to copy functionality for credentials
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('credential-user') || e.target.classList.contains('credential-pass')) {
            copyToClipboard(e.target.textContent);
            showNotification('Copiado al portapapeles', 'success');
        }
    });
}

function showCredentialsModal() {
    openModal('credentials-modal');
}

function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text);
    } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
    }
}

function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('login-user').value.trim();
    const password = document.getElementById('login-password').value;
    const rememberMe = document.getElementById('remember-me').checked;
    const loginBtn = event.target.querySelector('.btn-login');
    
    // Basic validation
    if (!username || !password) {
        showNotification('Por favor complete todos los campos', 'error');
        return;
    }
    
    // Add loading state
    loginBtn.classList.add('loading');
    
    // Simulate loading delay
    setTimeout(() => {
        if (authenticateUser(username, password)) {
            // Store login state
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('currentUser', username);
            
            // Store user info in app state
            if (!appState.globalSettings.auditor.name) {
                appState.globalSettings.auditor.name = username;
            }
            
            if (rememberMe) {
                localStorage.setItem('rememberedUser', username);
            } else {
                localStorage.removeItem('rememberedUser');
            }
            
            // Add to audit trail
            appState.addAuditTrail('USER_LOGIN', `User ${username} logged in`);
            
            showNotification('Acceso concedido', 'success');
            
            // Transition to main app
            setTimeout(() => {
                loginBtn.classList.remove('loading');
                showMainApp();
                initializeApp();
                loadDashboard();
            }, 1000);
            
        } else {
            loginBtn.classList.remove('loading');
            showNotification('Credenciales inválidas', 'error');
            
            // Add failed login attempt to audit trail
            appState.addAuditTrail('LOGIN_FAILED', `Failed login attempt for user: ${username}`);
        }
    }, 1500);
}

function authenticateUser(username, password) {
    // Check default credentials
    const defaultCredentials = [
        { username: 'admin', password: 'admin123' },
        { username: 'auditor', password: 'auditor2024' },
        { username: 'bolivia', password: 'bolivia2024' }
    ];
    
    const defaultMatch = defaultCredentials.find(cred => 
        cred.username === username && cred.password === password
    );
    
    if (defaultMatch) {
        return true;
    }
    
    // Check registered users
    const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    const registeredUser = registeredUsers.find(user => 
        user.username === username && user.password === password && user.active
    );
    
    if (registeredUser) {
        // Update app state with registered user info
        appState.globalSettings.auditor.name = registeredUser.name;
        appState.globalSettings.auditor.firm = registeredUser.firm || '';
        appState.globalSettings.auditor.registration = registeredUser.registration || '';
        return true;
    }
    
    return false;
}

function showLoginPanel() {
    const loginPanel = document.getElementById('login-panel');
    const appContainer = document.getElementById('app-container');
    
    if (loginPanel) {
        loginPanel.classList.remove('hidden');
        loginPanel.classList.add('login-transition');
    }
    
    if (appContainer) {
        appContainer.classList.add('hidden');
    }
}

function showMainApp() {
    const loginPanel = document.getElementById('login-panel');
    const appContainer = document.getElementById('app-container');
    
    if (loginPanel) {
        loginPanel.classList.add('hidden');
        loginPanel.classList.remove('login-transition');
    }
    
    if (appContainer) {
        appContainer.classList.remove('hidden');
        appContainer.classList.add('login-transition');
    }
}

function initializeApp() {
    // Set current date for date inputs
    const today = new Date().toISOString().split('T')[0];
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        if (!input.value) {
            input.value = today;
        }
    });

    // Load user info
    const currentUser = sessionStorage.getItem('currentUser');
    if (currentUser) {
        document.getElementById('current-user').textContent = currentUser;
        if (!appState.globalSettings.auditor.name) {
            appState.globalSettings.auditor.name = currentUser;
        }
    }

    // Initialize company selector
    initializeCompanySelector();
    
    // Add system info
    addSystemInfo();
}

function addSystemInfo() {
    // Find a suitable location to add system info
    const mainContent = document.querySelector('.main-content');
    if (!mainContent) return;
    
    // Check if system info already exists
    let systemInfoDiv = document.querySelector('.system-info');
    if (!systemInfoDiv) {
        systemInfoDiv = document.createElement('div');
        systemInfoDiv.className = 'system-info';
        systemInfoDiv.innerHTML = `
            <div class="stats-summary">
                <span>Papeles: ${appState.workpapers.length}</span>
                <span>Cédulas: ${appState.cedulas.length}</span>
                <span>Analíticas: ${appState.analiticas.length}</span>
                <span>Activos: ${appState.assets.length}</span>
                <span>Hallazgos: ${appState.findings.length}</span>
            </div>
        `;
        
        // Add to a suitable location - try dashboard first
        const dashboardModule = document.getElementById('dashboard-module');
        if (dashboardModule) {
            const moduleHeader = dashboardModule.querySelector('.module-header');
            if (moduleHeader) {
                moduleHeader.appendChild(systemInfoDiv);
            }
        }
    }
}

function initializeCompanySelector() {
    const headerContent = document.querySelector('.header-content');
    const userInfo = headerContent.querySelector('.user-info');
    
    // Create company selector
    const companySelector = document.createElement('div');
    companySelector.className = 'company-selector';
    companySelector.innerHTML = `
        <div class="company-info">
            <i class="fas fa-building"></i>
            <select id="company-select" class="company-select">
                ${appState.companies.map(company => 
                    `<option value="${company.id}" ${company.id === appState.currentCompanyId ? 'selected' : ''}>
                        ${company.name}
                    </option>`
                ).join('')}
            </select>
            <button class="btn-manage-companies" id="manage-companies-btn" title="Gestionar Empresas">
                <i class="fas fa-cog"></i>
            </button>
        </div>
    `;
    
    headerContent.insertBefore(companySelector, userInfo);
    
    // Add event listeners
    document.getElementById('company-select').addEventListener('change', function() {
        const companyId = parseInt(this.value);
        switchCompany(companyId);
    });
    
    document.getElementById('manage-companies-btn').addEventListener('click', function() {
        openModal('companies-modal');
        loadCompaniesManagement();
    });
}

function switchCompany(companyId) {
    try {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-module="${appState.currentModule}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.module').forEach(mod => {
            mod.classList.remove('active');
        });
        document.getElementById(`${appState.currentModule}-module`).classList.add('active');

        // Load module-specific content
        switch(appState.currentModule) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'audit':
                loadAuditModule();
                break;
            case 'cedula-sumaria':
                loadCedulaSumariaModule();
                break;
            case 'cedula-analitica':
                loadCedulaAnaliticaModule();
                break;
            case 'assets':
                loadAssetsModule();
                break;
            case 'depreciation':
                loadDepreciationModule();
                break;
            case 'reports':
                loadReportsModule();
                break;
            case 'normativa':
                loadNormativaModule();
                break;
            case 'settings':
                loadSettingsModule();
                break;
        }

        appState.currentModule = appState.currentModule;
        appState.addAuditTrail('MODULE_SWITCH', `Switched to ${appState.currentModule}`);
    } catch (error) {
        ErrorHandler.handle(error, 'switchCompany');
    }
}

function loadDashboard() {
    try {
        // Destroy existing chart if it exists
        if (window.currentChart) {
            window.currentChart.destroy();
            window.currentChart = null;
        }
        
        updateDashboardStats();
        updateRecentActivity();
    } catch (error) {
        ErrorHandler.handle(error, 'loadDashboard');
    }
}

function updateDashboardStats() {
    const stats = {
        workpapers: appState.workpapers.length,
        findings: appState.findings.length,
        assets: appState.assets.length,
        progress: calculateAuditProgress()
    };

    document.querySelector('.stat-card:nth-child(1) .stat-number').textContent = stats.workpapers;
    document.querySelector('.stat-card:nth-child(2) .stat-number').textContent = stats.findings;
    document.querySelector('.stat-card:nth-child(3) .stat-number').textContent = stats.assets;
    document.querySelector('.stat-card:nth-child(4) .stat-number').textContent = `${stats.progress}%`;
}

function calculateAuditProgress() {
    if (appState.workpapers.length === 0) return 0;
    
    const completedWorkpapers = appState.workpapers.filter(wp => wp.status === 'completed').length;
    return Math.round((completedWorkpapers / appState.workpapers.length) * 100);
}

function updateRecentActivity() {
    const activityList = document.querySelector('.activity-list');
    activityList.innerHTML = '';

    const recentActivities = appState.auditTrail
        .slice(-5)
        .reverse()
        .map(activity => {
            const timeAgo = getTimeAgo(new Date(activity.timestamp));
            return `
                <div class="activity-item">
                    <i class="fas fa-info-circle"></i>
                    <span>${activity.action}: ${activity.details}</span>
                    <time>${timeAgo}</time>
                </div>
            `;
        }).join('');

    activityList.innerHTML = recentActivities || `
        <div class="activity-item">
            <i class="fas fa-info-circle"></i>
            <span>Sistema iniciado - Comience creando papeles de trabajo</span>
            <time>Ahora</time>
        </div>
    `;
}

function getTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Hace menos de 1 minuto';
    if (diffInSeconds < 3600) return `Hace ${Math.floor(diffInSeconds / 60)} minutos`;
    if (diffInSeconds < 86400) return `Hace ${Math.floor(diffInSeconds / 3600)} horas`;
    return `Hace ${Math.floor(diffInSeconds / 86400)} días`;
}

function loadAuditModule() {
    try {
        const grid = document.querySelector('.workpaper-grid');
        grid.innerHTML = '';

        appState.workpapers.forEach(workpaper => {
            const card = createWorkpaperCard(workpaper);
            grid.appendChild(card);
        });

        if (appState.workpapers.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-check"></i>
                    <h3>No hay papeles de trabajo</h3>
                    <p>Comience creando su primer papel de trabajo</p>
                    <button class="btn btn-primary" onclick="document.getElementById('new-workpaper-btn').click()">
                        <i class="fas fa-plus"></i> Crear Papel de Trabajo
                    </button>
                </div>
            `;
        }
    } catch (error) {
        ErrorHandler.handle(error, 'loadAuditModule');
    }
}

function createWorkpaperCard(workpaper) {
    const card = document.createElement('div');
    card.className = 'workpaper-card';
    
    const statusClass = `status-${workpaper.status.replace('-', '')}`;
    const statusText = {
        'completed': 'Completado',
        'in-progress': 'En Progreso',
        'pending': 'Pendiente'
    }[workpaper.status];

    card.innerHTML = `
        <div class="workpaper-header">
            <h3 class="workpaper-title">${workpaper.title}</h3>
            <span class="workpaper-status ${statusClass}">${statusText}</span>
        </div>
        <div class="workpaper-meta">
            <p><strong>Área:</strong> ${workpaper.area}</p>
            <p><strong>Fecha:</strong> ${formatDate(workpaper.date)}</p>
            <p><strong>Auditor:</strong> ${workpaper.auditor}</p>
        </div>
        <p>${workpaper.description}</p>
        <div class="workpaper-actions">
            <button class="btn btn-primary" onclick="editWorkpaper(${workpaper.id})">
                <i class="fas fa-edit"></i> Editar
            </button>
            <button class="btn btn-secondary" onclick="viewWorkpaper(${workpaper.id})">
                <i class="fas fa-eye"></i> Ver
            </button>
            <button class="btn btn-danger" onclick="deleteWorkpaper(${workpaper.id})">
                <i class="fas fa-trash"></i> Eliminar
            </button>
        </div>
    `;

    return card;
}

function createWorkpaper() {
    try {
        const workpaperData = {
            title: document.getElementById('workpaper-title').value,
            area: document.getElementById('audit-area').value,
            description: document.getElementById('workpaper-description').value,
            date: document.getElementById('workpaper-date').value,
            auditor: appState.globalSettings.auditor.name || 'Usuario'
        };

        const errors = ValidationSystem.validateWorkpaper(workpaperData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const workpaper = {
            id: Date.now(),
            ...workpaperData,
            status: 'pending',
            companyId: appState.currentCompanyId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        appState.addToCurrentCompany('workpapers', workpaper);
        appState.addAuditTrail('WORKPAPER_CREATED', `Created: ${workpaper.title}`);
        
        closeModal();
        document.getElementById('workpaper-form').reset();
        loadAuditModule();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Papel de trabajo creado exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'createWorkpaper');
    }
}

function updateWorkpaper(id) {
    try {
        const workpaperData = {
            title: document.getElementById('workpaper-title').value,
            area: document.getElementById('audit-area').value,
            description: document.getElementById('workpaper-description').value,
            date: document.getElementById('workpaper-date').value,
            auditor: appState.globalSettings.auditor.name || 'Usuario'
        };

        const errors = ValidationSystem.validateWorkpaper(workpaperData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const workpapers = appState.workpapers;
        const workpaperIndex = workpapers.findIndex(w => w.id === id);
        if (workpaperIndex === -1) {
            showNotification('Papel de trabajo no encontrado', 'error');
            return;
        }

        const updatedWorkpaper = {
            ...workpapers[workpaperIndex],
            ...workpaperData,
            updatedAt: new Date().toISOString()
        };

        appState.updateInCurrentCompany('workpapers', id, updatedWorkpaper);
        appState.addAuditTrail('WORKPAPER_UPDATED', `Updated: ${workpaperData.title}`);
        
        closeModal();
        document.getElementById('workpaper-form').reset();
        delete document.getElementById('workpaper-form').dataset.editId;
        loadAuditModule();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Papel de trabajo actualizado exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'updateWorkpaper');
    }
}

function loadAssetsModule() {
    try {
        renderAssetsTable();
        updateAssetSummary();
    } catch (error) {
        ErrorHandler.handle(error, 'loadAssetsModule');
    }
}

function updateAssetSummary() {
    const totalValue = appState.assets.reduce((sum, asset) => sum + (asset.value || 0), 0);
    const activeAssets = appState.assets.filter(asset => asset.status === 'activo').length;
    
    const summaryDiv = document.querySelector('.assets-summary') || createAssetSummary();
    summaryDiv.innerHTML = `
        <div class="summary-item">
            <label>Total Activos:</label>
            <span>${appState.assets.length}</span>
        </div>
        <div class="summary-item">
            <label>Activos Activos:</label>
            <span>${activeAssets}</span>
        </div>
        <div class="summary-item">
            <label>Valor Total:</label>
            <span>Bs ${totalValue.toLocaleString()}</span>
        </div>
    `;
}

function createAssetSummary() {
    const summaryDiv = document.createElement('div');
    summaryDiv.className = 'assets-summary';
    summaryDiv.style.cssText = `
        display: flex;
        gap: 2rem;
        margin-bottom: 1rem;
        padding: 1rem;
        background: rgba(52, 152, 219, 0.1);
        border-radius: 8px;
        border-left: 4px solid #3498db;
    `;
    
    const filtersDiv = document.querySelector('.assets-filters');
    filtersDiv.parentNode.insertBefore(summaryDiv, filtersDiv);
    return summaryDiv;
}

function loadDepreciationModule() {
    try {
        // Populate asset selects
        populateAssetSelects();
        
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('calculation-date').value = today;
        document.getElementById('batch-calculation-date').value = today;
        
        // Populate location filter
        populateLocationFilter();
        
        // Set default tab
        switchTab('individual');
    } catch (error) {
        ErrorHandler.handle(error, 'loadDepreciationModule');
    }
}

function populateAssetSelects() {
    const assetSelect = document.getElementById('asset-select');
    const scheduleAssetSelect = document.getElementById('schedule-asset-select');
    
    // Clear existing options
    assetSelect.innerHTML = '<option value="">Seleccione activo</option>';
    scheduleAssetSelect.innerHTML = '<option value="">Seleccione activo</option>';
    
    // Add active assets
    appState.assets.filter(asset => asset.status === 'activo').forEach(asset => {
        const option = document.createElement('option');
        option.value = asset.id;
        option.textContent = `${asset.code} - ${asset.description}`;
        
        assetSelect.appendChild(option);
        scheduleAssetSelect.appendChild(option.cloneNode(true));
    });
}

function populateLocationFilter() {
    const locationFilter = document.getElementById('batch-location-filter');
    const locations = [...new Set(appState.assets.map(asset => asset.location))].filter(Boolean);
    
    locationFilter.innerHTML = '<option value="">Todas las ubicaciones</option>';
    locations.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
}

function switchTab(tabId) {
    // Update tab buttons
    document.querySelectorAll('.tab-button').forEach(button => {
        button.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabId}-tab`).classList.add('active');
}

function calculateIndividualDepreciation() {
    try {
        const assetSelect = document.getElementById('asset-select');
        const calculationDateInput = document.getElementById('calculation-date');
        
        if (!assetSelect || !calculationDateInput) {
            showNotification('Elementos del formulario no encontrados', 'error');
            return;
        }
        
        const assetId = parseInt(assetSelect.value);
        const calculationDate = new Date(calculationDateInput.value);
        
        if (!assetId || !calculationDate || isNaN(calculationDate.getTime())) {
            showNotification('Por favor seleccione un activo y una fecha válida', 'error');
            return;
        }
        
        const asset = appState.assets.find(a => a.id === assetId);
        if (!asset) {
            showNotification('Activo no encontrado', 'error');
            return;
        }
        
        const result = calculateAssetDepreciation(asset, calculationDate);
        displayIndividualResult(asset, result);
        
        appState.addAuditTrail('DEPRECIATION_CALCULATED', `Individual calculation for ${asset.code}`);
    } catch (error) {
        ErrorHandler.handle(error, 'calculateIndividualDepreciation');
    }
}

function calculateAssetDepreciation(asset, asOfDate = new Date()) {
    // Use the enhanced depreciation calculator if available
    if (window.DepreciationCalculator) {
        const result = window.DepreciationCalculator.calculateStraightLine(asset, asOfDate);
        return {
            acquisitionValue: asset.value,
            residualValue: asset.value * 0.1, // 10% residual value
            usefulLife: result.annualRate ? (100 / result.annualRate) : 10,
            monthsElapsed: result.monthsElapsed || 0,
            accumulatedDepreciation: result.accumulatedDepreciation || 0,
            bookValue: result.bookValue || asset.value,
            percentageDepreciated: result.percentageDepreciated || 0
        };
    }
    
    // Fallback to original calculation
    const acquisitionDate = new Date(asset.date);
    const monthsElapsed = getMonthsElapsed(acquisitionDate, asOfDate);
    
    const usefulLifeYears = {
        'equipos-computo': 4,
        'muebles': 10,
        'vehiculos': 5,
        'maquinaria': 8,
        'construcciones': 40
    };
    
    const usefulLife = usefulLifeYears[asset.category] || 10;
    const totalMonths = usefulLife * 12;
    const residualValue = asset.residualValue || (asset.value * 0.1);
    const depreciableValue = asset.value - residualValue;
    
    const monthlyDepreciation = depreciableValue / totalMonths;
    const accumulatedDepreciation = Math.min(monthlyDepreciation * monthsElapsed, depreciableValue);
    const bookValue = Math.max(asset.value - accumulatedDepreciation, residualValue);
    const percentageDepreciated = (accumulatedDepreciation / depreciableValue) * 100;
    
    return {
        acquisitionValue: asset.value,
        residualValue,
        usefulLife,
        monthsElapsed,
        accumulatedDepreciation,
        bookValue,
        percentageDepreciated: Math.min(percentageDepreciated, 100)
    };
}

function getMonthsElapsed(fromDate, toDate) {
    const years = toDate.getFullYear() - fromDate.getFullYear();
    const months = toDate.getMonth() - fromDate.getMonth();
    return Math.max(0, years * 12 + months);
}

function displayIndividualResult(asset, result) {
    const resultDiv = document.getElementById('individual-result');
    if (!resultDiv) return;
    
    const elements = {
        'result-acquisition-value': `Bs ${(result.acquisitionValue || 0).toLocaleString()}`,
        'result-residual-value': `Bs ${(result.residualValue || 0).toLocaleString()}`,
        'result-useful-life': `${result.usefulLife || 0} años`,
        'result-elapsed-time': `${result.monthsElapsed || 0} meses`,
        'result-accumulated-depreciation': `Bs ${(result.accumulatedDepreciation || 0).toLocaleString()}`,
        'result-book-value': `Bs ${(result.bookValue || 0).toLocaleString()}`
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });
    
    resultDiv.style.display = 'block';
    showNotification('Cálculo de depreciación completado', 'success');
}

function calculateBatchDepreciation() {
    try {
        const category = document.getElementById('batch-category-filter').value;
        const location = document.getElementById('batch-location-filter').value;
        const calculationDate = new Date(document.getElementById('batch-calculation-date').value);
        
        if (!calculationDate) {
            showNotification('Por favor seleccione una fecha de cálculo', 'error');
            return;
        }
        
        // Filter assets
        let filteredAssets = appState.assets.filter(asset => asset.status === 'activo');
        
        if (category) {
            filteredAssets = filteredAssets.filter(asset => asset.category === category);
        }
        
        if (location) {
            filteredAssets = filteredAssets.filter(asset => asset.location === location);
        }
        
        if (filteredAssets.length === 0) {
            showNotification('No se encontraron activos que coincidan con los filtros', 'warning');
            return;
        }
        
        // Calculate depreciation for each asset
        const results = filteredAssets.map(asset => {
            const depreciation = calculateAssetDepreciation(asset, calculationDate);
            return {
                asset,
                ...depreciation
            };
        });
        
        displayBatchResults(results);
        
        appState.addAuditTrail('BATCH_DEPRECIATION_CALCULATED', `Calculated for ${results.length} assets`);
    } catch (error) {
        ErrorHandler.handle(error, 'calculateBatchDepreciation');
    }
}

function displayBatchResults(results) {
    if (!Array.isArray(results) || results.length === 0) {
        showNotification('No hay resultados para mostrar', 'warning');
        return;
    }
    
    try {
        const totalAssets = results.length;
        const totalValue = results.reduce((sum, r) => sum + (r.acquisitionValue || 0), 0);
        const totalDepreciation = results.reduce((sum, r) => sum + (r.accumulatedDepreciation || 0), 0);
        const totalBookValue = results.reduce((sum, r) => sum + (r.bookValue || 0), 0);
        
        // Update summary cards safely
        const summaryElements = {
            'batch-total-assets': totalAssets.toString(),
            'batch-total-value': `Bs ${totalValue.toLocaleString()}`,
            'batch-total-depreciation': `Bs ${totalDepreciation.toLocaleString()}`,
            'batch-book-value': `Bs ${totalBookValue.toLocaleString()}`
        };
        
        Object.entries(summaryElements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
        
        // Populate table
        const tbody = document.getElementById('batch-table-body');
        if (tbody) {
            tbody.innerHTML = '';
            
            results.forEach(result => {
                if (result.asset) {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${result.asset.code || ''}</td>
                        <td>${result.asset.description || ''}</td>
                        <td>${getCategoryLabel(result.asset.category)}</td>
                        <td>Bs ${(result.asset.value || 0).toLocaleString()}</td>
                        <td>${formatDate(result.asset.date)}</td>
                        <td>
                            <span class="workpaper-status status-${result.asset.status}">
                                ${getStatusLabel(result.asset.status)}
                            </span>
                        </td>
                        <td>
                            <button class="btn btn-primary" onclick="editAsset(${result.asset.id})" title="Editar" style="margin-right: 0.5rem;">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger" onclick="deleteAsset(${result.asset.id})" title="Eliminar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(row);
                }
            });
        }
        
        const batchResults = document.getElementById('batch-results');
        if (batchResults) {
            batchResults.style.display = 'block';
        }
        
        showNotification(`Cálculo completado para ${totalAssets} activos`, 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'displayBatchResults');
    }
}

function generateDepreciationSchedule() {
    try {
        const assetId = parseInt(document.getElementById('schedule-asset-select').value);
        const years = parseInt(document.getElementById('schedule-years').value);
        
        if (!assetId || !years) {
            showNotification('Por favor seleccione un activo y especifique los años', 'error');
            return;
        }
        
        const asset = appState.assets.find(a => a.id === assetId);
        if (!asset) {
            showNotification('Activo no encontrado', 'error');
            return;
        }
        
        const schedule = generateAssetSchedule(asset, years);
        displayScheduleResult(schedule);
        
        appState.addAuditTrail('DEPRECIATION_SCHEDULE_GENERATED', `Schedule for ${asset.code} - ${years} years`);
    } catch (error) {
        ErrorHandler.handle(error, 'generateDepreciationSchedule');
    }
}

function generateAssetSchedule(asset, years) {
    try {
        const schedule = [];
        const acquisitionDate = new Date(asset.date);
        
        for (let year = 0; year <= years; year++) {
            const asOfDate = new Date(acquisitionDate);
            asOfDate.setFullYear(acquisitionDate.getFullYear() + year);
            
            const result = calculateAssetDepreciation(asset, asOfDate);
            const previousYear = year > 0 ? schedule[year - 1] : null;
            const annualDepreciation = previousYear ? 
                result.accumulatedDepreciation - previousYear.accumulatedDepreciation : 0;
            
            schedule.push({
                year,
                date: asOfDate,
                beginningBookValue: year === 0 ? asset.value : (previousYear ? previousYear.bookValue : asset.value),
                annualDepreciation,
                accumulatedDepreciation: result.accumulatedDepreciation,
                bookValue: result.bookValue
            });
        }
        
        return schedule;
    } catch (error) {
        ErrorHandler.handle(error, 'generateAssetSchedule');
        return [];
    }
}

function displayScheduleResult(schedule) {
    try {
        const tbody = document.getElementById('schedule-table-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        schedule.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.year}</td>
                <td>Bs ${(item.beginningBookValue || 0).toLocaleString()}</td>
                <td>Bs ${(item.annualDepreciation || 0).toLocaleString()}</td>
                <td>Bs ${(item.accumulatedDepreciation || 0).toLocaleString()}</td>
                <td>Bs ${(item.bookValue || 0).toLocaleString()}</td>
            `;
            tbody.appendChild(row);
        });
        
        const scheduleResult = document.getElementById('schedule-result');
        if (scheduleResult) {
            scheduleResult.style.display = 'block';
        }
        
        showNotification('Cronograma de depreciación generado', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'displayScheduleResult');
    }
}

function calculateAllDepreciation() {
    try {
        const calculationDate = new Date();
        const activeAssets = appState.assets.filter(asset => asset.status === 'activo');
        
        if (activeAssets.length === 0) {
            showNotification('No hay activos activos para calcular', 'warning');
            return;
        }
        
        const results = activeAssets.map(asset => {
            const depreciation = calculateAssetDepreciation(asset, calculationDate);
            return {
                asset,
                ...depreciation
            };
        });
        
        // Switch to batch tab and display results
        switchTab('batch');
        displayBatchResults(results);
        
        appState.addAuditTrail('ALL_DEPRECIATION_CALCULATED', `Calculated for all ${activeAssets.length} active assets`);
    } catch (error) {
        ErrorHandler.handle(error, 'calculateAllDepreciation');
    }
}

function generateDepreciationReport() {
    try {
        const calculationDate = new Date();
        const activeAssets = appState.assets.filter(asset => asset.status === 'activo');
        
        if (activeAssets.length === 0) {
            showNotification('No hay activos activos para generar reporte', 'warning');
            return;
        }

        // Prepare report data
        const reportData = {
            title: 'Informe de Depreciación',
            company: appState.getCurrentCompany(),
            auditor: appState.globalSettings.auditor,
            date: new Date(),
            assets: activeAssets,
            summary: {
                totalAssets: activeAssets.length,
                totalValue: activeAssets.reduce((sum, asset) => sum + (asset.value || 0), 0),
                totalDepreciation: activeAssets.reduce((sum, asset) => {
                    const depreciation = calculateAssetDepreciation(asset, calculationDate);
                    return sum + (depreciation.accumulatedDepreciation || 0);
                }, 0),
                totalBookValue: activeAssets.reduce((sum, asset) => {
                    const depreciation = calculateAssetDepreciation(asset, calculationDate);
                    return sum + (depreciation.bookValue || 0);
                }, 0)
            }
        };

        // This would generate a PDF report
        showNotification('Generando reporte de depreciación...', 'info');
        
        // For now, just show the batch results
        switchTab('batch');
        displayBatchResults(activeAssets.map(asset => {
            const depreciation = calculateAssetDepreciation(asset, calculationDate);
            return {
                asset,
                ...depreciation
            };
        }));
        
        appState.addAuditTrail('DEPRECIATION_REPORT_GENERATED', `Report generated for ${activeAssets.length} assets`);
    } catch (error) {
        ErrorHandler.handle(error, 'generateDepreciationReport');
    }
}

function loadReportsModule() {
    // Reports module is loaded via reports.js
}

function loadSettingsModule() {
    try {
        // Load current settings
        document.getElementById('company-name').value = appState.settings.company.name;
        document.getElementById('company-nit').value = appState.settings.company.nit;
        document.getElementById('company-address').value = appState.settings.company.address;
        document.getElementById('auditor-name').value = appState.settings.auditor.name;
        document.getElementById('auditor-registration').value = appState.settings.auditor.registration;
        document.getElementById('audit-firm').value = appState.settings.auditor.firm;
        document.getElementById('date-format').value = appState.settings.reports.dateFormat;
        
        // Add data management section
        addDataManagementSection();
    } catch (error) {
        ErrorHandler.handle(error, 'loadSettingsModule');
    }
}

function addDataManagementSection() {
    const settingsModule = document.getElementById('settings-module');
    let dataSection = document.querySelector('.data-management-section');
    
    if (!dataSection) {
        dataSection = document.createElement('div');
        dataSection.className = 'setting-section data-management-section';
        dataSection.innerHTML = `
            <h3>Gestión de Datos</h3>
            <div class="data-actions">
                <button class="btn btn-primary" onclick="exportSystemData()">
                    <i class="fas fa-download"></i> Exportar Datos
                </button>
                <button class="btn btn-secondary" onclick="importSystemData()">
                    <i class="fas fa-upload"></i> Importar Datos
                </button>
                <button class="btn btn-danger" onclick="clearAllData()">
                    <i class="fas fa-trash"></i> Limpiar Todos los Datos
                </button>
            </div>
            <input type="file" id="import-file" style="display: none;" accept=".json">
        `;
        
        const saveButton = document.getElementById('save-settings-btn');
        saveButton.parentNode.insertBefore(dataSection, saveButton);
    }
}

function saveSettings() {
    try {
        const settingsData = {
            company: {
                name: document.getElementById('company-name').value,
                nit: document.getElementById('company-nit').value,
                address: document.getElementById('company-address').value
            },
            auditor: {
                name: document.getElementById('auditor-name').value,
                registration: document.getElementById('auditor-registration').value,
                firm: document.getElementById('audit-firm').value
            },
            reports: {
                dateFormat: document.getElementById('date-format').value
            }
        };

        const errors = ValidationSystem.validateSettings(settingsData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        // Update company data
        if (appState.currentCompanyId) {
            appState.updateCompany(appState.currentCompanyId, settingsData.company);
        }

        // Update global auditor settings
        appState.globalSettings.auditor = settingsData.auditor;
        appState.globalSettings.reports = settingsData.reports;

        appState.saveToStorage();
        appState.addAuditTrail('SETTINGS_UPDATED', 'System settings updated');

        // Update current user display
        document.getElementById('current-user').textContent = appState.globalSettings.auditor.name || 'Usuario';

        // Update company selector
        updateCompanySelector();

        showNotification('Configuración guardada exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'saveSettings');
    }
}

function updateCompanySelector() {
    const companySelect = document.getElementById('company-select');
    if (companySelect) {
        companySelect.innerHTML = appState.companies.map(company => 
            `<option value="${company.id}" ${company.id === appState.currentCompanyId ? 'selected' : ''}>
                ${company.name}
            </option>`
        ).join('');
    }
}

function createAsset() {
    try {
        const assetData = {
            code: document.getElementById('asset-code').value,
            description: document.getElementById('asset-description').value,
            category: document.getElementById('asset-category').value,
            value: parseFloat(document.getElementById('asset-value').value),
            date: document.getElementById('asset-date').value,
            supplier: document.getElementById('asset-supplier').value,
            location: document.getElementById('asset-location').value,
            status: document.getElementById('asset-status').value,
            notes: document.getElementById('asset-notes').value
        };

        const errors = ValidationSystem.validateAsset(assetData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        // Check for duplicate code within current company
        const existingAsset = appState.assets.find(a => a.code === assetData.code);
        if (existingAsset) {
            showNotification('Ya existe un activo con este código en esta empresa', 'error');
            return;
        }

        const asset = {
            id: Date.now(),
            ...assetData,
            companyId: appState.currentCompanyId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        appState.addToCurrentCompany('assets', asset);
        appState.addAuditTrail('ASSET_CREATED', `Created: ${asset.code} - ${asset.description}`);
        
        closeModal();
        clearAssetForm();
        renderAssetsTable();
        updateAssetSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Activo fijo registrado exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'createAsset');
    }
}

function updateAsset(id) {
    try {
        const assetData = {
            code: document.getElementById('asset-code').value,
            description: document.getElementById('asset-description').value,
            category: document.getElementById('asset-category').value,
            value: parseFloat(document.getElementById('asset-value').value),
            date: document.getElementById('asset-date').value,
            supplier: document.getElementById('asset-supplier').value,
            location: document.getElementById('asset-location').value,
            status: document.getElementById('asset-status').value,
            notes: document.getElementById('asset-notes').value
        };

        const errors = ValidationSystem.validateAsset(assetData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        // Check for duplicate code (excluding current asset)
        const existingAsset = appState.assets.find(a => a.code === assetData.code && a.id !== id);
        if (existingAsset) {
            showNotification('Ya existe otro activo con este código en esta empresa', 'error');
            return;
        }

        const assets = appState.assets;
        const assetIndex = assets.findIndex(a => a.id === id);
        if (assetIndex === -1) {
            showNotification('Activo no encontrado', 'error');
            return;
        }

        const updatedAsset = {
            ...assets[assetIndex],
            ...assetData,
            updatedAt: new Date().toISOString()
        };

        appState.updateInCurrentCompany('assets', id, updatedAsset);
        appState.addAuditTrail('ASSET_UPDATED', `Updated: ${assetData.code} - ${assetData.description}`);
        
        closeModal();
        clearAssetForm();
        renderAssetsTable();
        updateAssetSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Activo fijo actualizado exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'updateAsset');
    }
}

function clearAssetForm() {
    document.getElementById('asset-form').reset();
    document.querySelector('.modal-header h3').textContent = 'Registro de Activo Fijo';
    document.querySelector('.btn[type="submit"]').textContent = 'Registrar Activo';
}

function filterAssets() {
    renderAssetsTable();
}

function renderAssetsTable() {
    try {
        const tbody = document.getElementById('assets-table-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';

        let filteredAssets = [...appState.assets];

        // Apply filters safely
        const categoryFilter = document.getElementById('asset-category-filter')?.value || '';
        const statusFilter = document.getElementById('asset-status-filter')?.value || '';
        const searchFilter = document.getElementById('asset-search')?.value.toLowerCase() || '';

        if (categoryFilter) {
            filteredAssets = filteredAssets.filter(asset => asset.category === categoryFilter);
        }

        if (statusFilter) {
            filteredAssets = filteredAssets.filter(asset => asset.status === statusFilter);
        }

        if (searchFilter) {
            filteredAssets = SearchSystem.searchAssets(searchFilter, filteredAssets);
        }

        if (filteredAssets.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2rem;">
                        <i class="fas fa-search"></i>
                        <p>No se encontraron activos que coincidan con los filtros</p>
                    </td>
                </tr>
            `;
            return;
        }

        filteredAssets.forEach(asset => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${asset.code || ''}</td>
                <td>${asset.description || ''}</td>
                <td>${getCategoryLabel(asset.category)}</td>
                <td>Bs ${(asset.value || 0).toLocaleString()}</td>
                <td>${formatDate(asset.date)}</td>
                <td>
                    <span class="workpaper-status status-${asset.status}">
                        ${getStatusLabel(asset.status)}
                    </span>
                </td>
                <td>
                    <button class="btn btn-primary" onclick="editAsset(${asset.id})" title="Editar" style="margin-right: 0.5rem;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger" onclick="deleteAsset(${asset.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        ErrorHandler.handle(error, 'renderAssetsTable');
    }
}

function editAsset(id) {
    try {
        const asset = appState.assets.find(a => a.id === id);
        if (asset) {
            // Populate form
            document.getElementById('asset-code').value = asset.code;
            document.getElementById('asset-description').value = asset.description;
            document.getElementById('asset-category').value = asset.category;
            document.getElementById('asset-value').value = asset.value;
            document.getElementById('asset-date').value = asset.date;
            document.getElementById('asset-supplier').value = asset.supplier;
            document.getElementById('asset-location').value = asset.location;
            document.getElementById('asset-status').value = asset.status;
            document.getElementById('asset-notes').value = asset.notes;
            
            // Update modal title
            const modalHeader = document.querySelector('#asset-modal .modal-header h3');
            if (modalHeader) {
                modalHeader.textContent = 'Editar Activo Fijo';
            }
            
            // Store the asset ID for updating
            document.getElementById('asset-form').dataset.editId = id;
            
            openModal('asset-modal');
        }
    } catch (error) {
        ErrorHandler.handle(error, 'editAsset');
    }
}

function deleteAsset(id) {
    try {
        const asset = appState.assets.find(a => a.id === id);
        if (asset && confirm(`¿Está seguro de eliminar el activo "${asset.description}"?`)) {
            appState.removeFromCurrentCompany('assets', id);
            appState.addAuditTrail('ASSET_DELETED', `Deleted: ${asset.code} - ${asset.description}`);
            
            renderAssetsTable();
            updateAssetSummary();
            updateDashboardStats();
            updateCompanyDisplay();
            showNotification('Activo eliminado exitosamente', 'success');
        }
    } catch (error) {
        ErrorHandler.handle(error, 'deleteAsset');
    }
}

// Enhanced system functions
window.exportSystemData = function() {
    try {
        const data = appState.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `audit-system-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        appState.addAuditTrail('DATA_EXPORTED', 'System data exported');
        showNotification('Datos exportados exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'exportSystemData');
    }
};

window.importSystemData = function() {
    try {
        let fileInput = document.getElementById('import-file');
        if (!fileInput) {
            // Create file input if it doesn't exist
            const input = document.createElement('input');
            input.type = 'file';
            input.id = 'import-file';
            input.style.display = 'none';
            input.accept = '.json';
            document.body.appendChild(input);
            
            fileInput = input;
        }
        
        fileInput.onchange = function(event) {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        const importData = JSON.parse(e.target.result);
                        if (appState.importData(importData)) {
                            appState.addAuditTrail('DATA_IMPORTED', 'System data imported');
                            showNotification('Datos importados exitosamente', 'success');
                            
                            // Refresh current module
                            switchModule(appState.currentModule);
                        } else {
                            showNotification('Error: Formato de archivo inválido', 'error');
                        }
                    } catch (error) {
                        ErrorHandler.handle(error, 'importSystemData');
                    }
                };
                reader.readAsText(file);
            }
        };
        fileInput.click();
    } catch (error) {
        ErrorHandler.handle(error, 'importSystemData');
    }
};

window.clearAllData = function() {
    try {
        if (confirm('¿Está seguro de eliminar todos los datos? Esta acción no se puede deshacer.')) {
            if (confirm('Esta acción eliminará permanentemente todos los papeles de trabajo, activos y configuraciones. ¿Continuar?')) {
                appState.clearAllData();
                
                // Refresh current module
                switchModule('dashboard');
                updateDashboardStats();
                
                showNotification('Todos los datos han sido eliminados', 'success');
            }
        }
    } catch (error) {
        ErrorHandler.handle(error, 'clearAllData');
    }
};

// Utility Functions
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
    
    // Clear edit mode for workpapers
    const workpaperForm = document.getElementById('workpaper-form');
    if (workpaperForm.dataset.editId) {
        delete workpaperForm.dataset.editId;
        workpaperForm.reset();
    }
    
    // Clear edit mode for assets
    const assetForm = document.getElementById('asset-form');
    if (assetForm.dataset.editId) {
        delete assetForm.dataset.editId;
        clearAssetForm();
    }
}

function formatDate(dateString) {
    if (!dateString) return '';
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '';
        
        const format = appState.settings.reports.dateFormat || 'dd/mm/yyyy';
        
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        
        switch(format) {
            case 'dd/mm/yyyy':
                return `${day}/${month}/${year}`;
            case 'mm/dd/yyyy':
                return `${month}/${day}/${year}`;
            case 'yyyy-mm-dd':
                return `${year}-${month}-${day}`;
            default:
                return `${day}/${month}/${year}`;
        }
    } catch (error) {
        console.warn('Error formatting date:', dateString, error);
        return '';
    }
}

function getCategoryLabel(category) {
    const labels = {
        'equipos-computo': 'Equipos de Cómputo',
        'muebles': 'Muebles y Enseres',
        'vehiculos': 'Vehículos',
        'maquinaria': 'Maquinaria y Equipo',
        'construcciones': 'Construcciones'
    };
    return labels[category] || category;
}

function getStatusLabel(status) {
    const labels = {
        'activo': 'Activo',
        'depreciado': 'Depreciado',
        'baja': 'Dado de Baja'
    };
    return labels[status] || status;
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    const colors = {
        success: '#27ae60',
        error: '#e74c3c',
        warning: '#f39c12',
        info: '#3498db'
    };
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${colors[type] || colors.info};
        color: white;
        border-radius: 8px;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
        max-width: 350px;
        word-wrap: break-word;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// Enhanced global functions for button actions
window.editWorkpaper = function(id) {
    try {
        const workpaper = appState.workpapers.find(w => w.id === id);
        if (workpaper) {
            // Populate form with workpaper data
            document.getElementById('workpaper-title').value = workpaper.title || '';
            document.getElementById('audit-area').value = workpaper.area || '';
            document.getElementById('workpaper-description').value = workpaper.description || '';
            document.getElementById('workpaper-date').value = workpaper.date || '';
            
            // Update modal title
            const modalHeader = document.querySelector('#workpaper-modal .modal-header h3');
            if (modalHeader) {
                modalHeader.textContent = 'Editar Papel de Trabajo';
            }
            
            // Store the workpaper ID for updating
            document.getElementById('workpaper-form').dataset.editId = id;
            
            openModal('workpaper-modal');
        }
    } catch (error) {
        ErrorHandler.handle(error, 'editWorkpaper');
    }
};

window.viewWorkpaper = function(id) {
    try {
        const workpaper = appState.workpapers.find(w => w.id === id);
        if (workpaper) {
            alert(`Visualizando papel de trabajo: ${workpaper.title}\n\nDescripción: ${workpaper.description}\nÁrea: ${workpaper.area}\nFecha: ${formatDate(workpaper.date)}`);
        }
    } catch (error) {
        ErrorHandler.handle(error, 'viewWorkpaper');
    }
};

window.deleteWorkpaper = function(id) {
    try {
        const workpaper = appState.workpapers.find(w => w.id === id);
        if (workpaper && confirm(`¿Está seguro de eliminar el papel de trabajo "${workpaper.title}"?`)) {
            appState.removeFromCurrentCompany('workpapers', id);
            appState.addAuditTrail('WORKPAPER_DELETED', `Deleted: ${workpaper.title}`);
            
            loadAuditModule();
            updateDashboardStats();
            updateCompanyDisplay();
            showNotification('Papel de trabajo eliminado exitosamente', 'success');
        }
    } catch (error) {
        ErrorHandler.handle(error, 'deleteWorkpaper');
    }
};

window.editCedula = function(id) {
    const cedulas = appState.cedulas || [];
    const cedula = cedulas.find(c => c.id === id);
    if (!cedula) return;
    
    // Populate form
    document.getElementById('cedula-title').value = cedula.title;
    document.getElementById('cedula-area').value = cedula.area;
    document.getElementById('cedula-period').value = cedula.period;
    document.getElementById('cedula-preparation-date').value = cedula.preparationDate;
    document.getElementById('cedula-initial-balance').value = cedula.initialBalance;
    document.getElementById('cedula-final-balance').value = cedula.finalBalance;
    document.getElementById('cedula-total-debits').value = cedula.totalDebits || 0;
    document.getElementById('cedula-total-credits').value = cedula.totalCredits || 0;
    document.getElementById('cedula-debit-adjustments').value = cedula.debitAdjustments || 0;
    document.getElementById('cedula-credit-adjustments').value = cedula.creditAdjustments || 0;
    document.getElementById('cedula-adjustments-description').value = cedula.adjustmentsDescription || '';
    document.getElementById('cedula-conclusions').value = cedula.conclusions;
    document.getElementById('cedula-references').value = cedula.references || '';
    document.getElementById('cedula-observations').value = cedula.observations || '';
    
    // Update modal title
    document.querySelector('#cedula-modal .modal-header h3').textContent = 'Editar Cédula Sumaria';
    
    // Store ID for updating
    document.getElementById('cedula-form').dataset.editId = id;
    
    openModal('cedula-modal');
};

window.deleteCedula = function(id) {
    const cedulas = appState.cedulas || [];
    const cedula = cedulas.find(c => c.id === id);
    if (cedula && confirm(`¿Está seguro de eliminar la cédula "${cedula.title}"?`)) {
        const cedulaIndex = cedulas.findIndex(c => c.id === id);
        cedulas.splice(cedulaIndex, 1);
        
        appState.saveToStorage();
        appState.addAuditTrail('CEDULA_DELETED', `Deleted: ${cedula.title}`);
        
        renderCedulaTable();
        updateCedulaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        showNotification('Cédula Sumaria eliminada exitosamente', 'success');
    }
};

function loadCedulaSumariaModule() {
    try {
        renderCedulaTable();
        updateCedulaSummary();
    } catch (error) {
        ErrorHandler.handle(error, 'loadCedulaSumariaModule');
    }
}

function renderCedulaTable() {
    try {
        const tbody = document.getElementById('cedula-table-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';

        let filteredCedulas = [...(appState.cedulas || [])];

        // Apply filters safely
        const areaFilter = document.getElementById('cedula-area-filter')?.value || '';
        const periodFilter = document.getElementById('cedula-period-filter')?.value || '';
        const searchFilter = document.getElementById('cedula-search')?.value.toLowerCase() || '';

        if (areaFilter) {
            filteredCedulas = filteredCedulas.filter(cedula => cedula.area === areaFilter);
        }

        if (periodFilter) {
            filteredCedulas = filteredCedulas.filter(cedula => cedula.period.includes(periodFilter));
        }

        if (searchFilter) {
            filteredCedulas = filteredCedulas.filter(cedula => 
                cedula.title.toLowerCase().includes(searchFilter) ||
                cedula.area.toLowerCase().includes(searchFilter) ||
                (cedula.conclusions && cedula.conclusions.toLowerCase().includes(searchFilter))
            );
        }

        if (filteredCedulas.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2rem;">
                        <i class="fas fa-search"></i>
                        <p>No se encontraron cédulas sumarias que coincidan con los filtros</p>
                    </td>
                </tr>
            `;
            return;
        }

        filteredCedulas.forEach(cedula => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${cedula.title}</td>
                <td>${getCedulaAreaLabel(cedula.area)}</td>
                <td>${cedula.period}</td>
                <td>Bs ${(cedula.finalBalance || 0).toLocaleString()}</td>
                <td>${formatDate(cedula.preparationDate)}</td>
                <td>${cedula.preparedBy}</td>
                <td>
                    <button class="btn btn-primary" onclick="viewCedulaDetail(${cedula.id})" title="Ver Detalle" style="margin-right: 0.5rem;">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-secondary" onclick="editCedula(${cedula.id})" title="Editar" style="margin-right: 0.5rem;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger" onclick="deleteCedula(${cedula.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        ErrorHandler.handle(error, 'renderCedulaTable');
    }
}

function updateCedulaSummary() {
    const cedulas = appState.cedulas || [];
    const totalValue = cedulas.reduce((sum, cedula) => sum + (cedula.finalBalance || 0), 0);
    
    // Add summary if it doesn't exist
    let summaryDiv = document.querySelector('.cedula-summary');
    if (!summaryDiv) {
        summaryDiv = document.createElement('div');
        summaryDiv.className = 'cedula-summary';
        summaryDiv.style.cssText = `
            display: flex;
            gap: 2rem;
            margin-bottom: 1rem;
            padding: 1rem;
            background: rgba(52, 152, 219, 0.1);
            border-radius: 8px;
            border-left: 4px solid #3498db;
        `;
        
        const filtersDiv = document.querySelector('.cedula-filters');
        filtersDiv.parentNode.insertBefore(summaryDiv, filtersDiv);
    }
    
    summaryDiv.innerHTML = `
        <div class="summary-item">
            <label>Total Cédulas:</label>
            <span>${cedulas.length}</span>
        </div>
        <div class="summary-item">
            <label>Valor Total Final:</label>
            <span>Bs ${totalValue.toLocaleString()}</span>
        </div>
    `;
}

function createCedula() {
    try {
        const cedulaData = {
            title: document.getElementById('cedula-title').value,
            area: document.getElementById('cedula-area').value,
            period: document.getElementById('cedula-period').value,
            preparationDate: document.getElementById('cedula-preparation-date').value,
            initialBalance: parseFloat(document.getElementById('cedula-initial-balance').value),
            finalBalance: parseFloat(document.getElementById('cedula-final-balance').value),
            totalDebits: parseFloat(document.getElementById('cedula-total-debits').value) || 0,
            totalCredits: parseFloat(document.getElementById('cedula-total-credits').value) || 0,
            debitAdjustments: parseFloat(document.getElementById('cedula-debit-adjustments').value) || 0,
            creditAdjustments: parseFloat(document.getElementById('cedula-credit-adjustments').value) || 0,
            adjustmentsDescription: document.getElementById('cedula-adjustments-description').value,
            conclusions: document.getElementById('cedula-conclusions').value,
            references: document.getElementById('cedula-references').value,
            observations: document.getElementById('cedula-observations').value,
            preparedBy: appState.globalSettings.auditor.name || 'Usuario'
        };

        // Validation
        const errors = validateCedula(cedulaData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const cedula = {
            id: Date.now(),
            ...cedulaData,
            companyId: appState.currentCompanyId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Initialize cedulas array if it doesn't exist
        if (!appState.companyData[appState.currentCompanyId].cedulas) {
            appState.companyData[appState.currentCompanyId].cedulas = [];
        }

        appState.companyData[appState.currentCompanyId].cedulas.push(cedula);
        appState.saveToStorage();
        appState.addAuditTrail('CEDULA_CREATED', `Created: ${cedula.title}`);
        
        closeModal();
        clearCedulaForm();
        renderCedulaTable();
        updateCedulaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Cédula Sumaria creada exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'createCedula');
    }
}

function updateCedula(id) {
    try {
        const cedulaData = {
            title: document.getElementById('cedula-title').value,
            area: document.getElementById('cedula-area').value,
            period: document.getElementById('cedula-period').value,
            preparationDate: document.getElementById('cedula-preparation-date').value,
            initialBalance: parseFloat(document.getElementById('cedula-initial-balance').value),
            finalBalance: parseFloat(document.getElementById('cedula-final-balance').value),
            totalDebits: parseFloat(document.getElementById('cedula-total-debits').value) || 0,
            totalCredits: parseFloat(document.getElementById('cedula-total-credits').value) || 0,
            debitAdjustments: parseFloat(document.getElementById('cedula-debit-adjustments').value) || 0,
            creditAdjustments: parseFloat(document.getElementById('cedula-credit-adjustments').value) || 0,
            adjustmentsDescription: document.getElementById('cedula-adjustments-description').value,
            conclusions: document.getElementById('cedula-conclusions').value,
            references: document.getElementById('cedula-references').value,
            observations: document.getElementById('cedula-observations').value,
            preparedBy: appState.globalSettings.auditor.name || 'Usuario'
        };

        // Validation
        const errors = validateCedula(cedulaData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const cedulas = appState.cedulas || [];
        const cedulaIndex = cedulas.findIndex(c => c.id === id);
        if (cedulaIndex === -1) {
            showNotification('Cédula no encontrada', 'error');
            return;
        }

        const updatedCedula = {
            ...cedulas[cedulaIndex],
            ...cedulaData,
            updatedAt: new Date().toISOString()
        };

        cedulas[cedulaIndex] = updatedCedula;
        appState.saveToStorage();
        appState.addAuditTrail('CEDULA_UPDATED', `Updated: ${cedulaData.title}`);
        
        closeModal();
        clearCedulaForm();
        renderCedulaTable();
        updateCedulaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Cédula Sumaria actualizada exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'updateCedula');
    }
}

function clearCedulaForm() {
    document.getElementById('cedula-form').reset();
    document.querySelector('#cedula-modal .modal-header h3').textContent = 'Nueva Cédula Sumaria';
    
    // Set default date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('cedula-preparation-date').value = today;
    
    delete document.getElementById('cedula-form').dataset.editId;
}

function validateCedula(data) {
    const errors = [];
    
    if (!data.title || data.title.trim().length < 5) {
        errors.push('El título debe tener al menos 5 caracteres');
    }
    
    if (!data.area) {
        errors.push('Debe seleccionar un área');
    }
    
    if (!data.period || data.period.trim().length < 5) {
        errors.push('Debe especificar el período auditado');
    }
    
    if (!data.preparationDate) {
        errors.push('Debe especificar la fecha de preparación');
    }
    
    if (isNaN(data.initialBalance)) {
        errors.push('El saldo inicial debe ser un número válido');
    }
    
    if (isNaN(data.finalBalance)) {
        errors.push('El saldo final debe ser un número válido');
    }
    
    if (!data.conclusions || data.conclusions.trim().length < 10) {
        errors.push('Las conclusiones deben tener al menos 10 caracteres');
    }
    
    return errors;
}

function filterCedulas() {
    renderCedulaTable();
}

function getCedulaAreaLabel(area) {
    const labels = {
        'efectivo-equivalentes': 'Efectivo y Equivalentes',
        'cuentas-cobrar': 'Cuentas por Cobrar',
        'inventarios': 'Inventarios',
        'activos-fijos': 'Activos Fijos',
        'cuentas-pagar': 'Cuentas por Pagar',
        'patrimonio': 'Patrimonio',
        'ingresos': 'Ingresos',
        'gastos': 'Gastos'
    };
    return labels[area] || area;
}

window.viewCedulaDetail = function(id) {
    const cedulas = appState.cedulas || [];
    const cedula = cedulas.find(c => c.id === id);
    if (!cedula) return;
    
    const detailContent = document.getElementById('cedula-detail-content');
    detailContent.innerHTML = `
        <div class="cedula-detail-print" id="cedula-detail-print">
            <div class="cedula-header">
                <h3>${cedula.title}</h3>
                <div class="cedula-meta">
                    <p><strong>Empresa:</strong> ${appState.getCurrentCompany()?.name || 'Sin especificar'}</p>
                    <p><strong>Período:</strong> ${cedula.period}</p>
                    <p><strong>Fecha de Preparación:</strong> ${formatDate(cedula.preparationDate)}</p>
                    <p><strong>Preparado por:</strong> ${cedula.preparedBy}</p>
                </div>
            </div>
            
            <div class="cedula-balances">
                <h4>Saldos y Movimientos</h4>
                <table class="detail-table">
                    <tr>
                        <td><strong>Saldo Inicial:</strong></td>
                        <td>Bs ${(cedula.initialBalance || 0).toLocaleString()}</td>
                    </tr>
                    <tr>
                        <td><strong>Total Cargos:</strong></td>
                        <td>Bs ${(cedula.totalDebits || 0).toLocaleString()}</td>
                    </tr>
                    <tr>
                        <td><strong>Total Abonos:</strong></td>
                        <td>Bs ${(cedula.totalCredits || 0).toLocaleString()}</td>
                    </tr>
                    <tr>
                        <td><strong>Ajustes de Debe:</strong></td>
                        <td>Bs ${(cedula.debitAdjustments || 0).toLocaleString()}</td>
                    </tr>
                    <tr>
                        <td><strong>Ajustes de Haber:</strong></td>
                        <td>Bs ${(cedula.creditAdjustments || 0).toLocaleString()}</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>Saldo Final:</strong></td>
                        <td><strong>Bs ${(cedula.finalBalance || 0).toLocaleString()}</strong></td>
                    </tr>
                </table>
            </div>
            
            ${cedula.adjustmentsDescription ? `
                <div class="cedula-adjustments">
                    <h4>Descripción de Ajustes</h4>
                    <p>${cedula.adjustmentsDescription}</p>
                </div>
            ` : ''}
            
            <div class="cedula-conclusions">
                <h4>Conclusiones</h4>
                <p>${cedula.conclusions}</p>
            </div>
            
            ${cedula.references ? `
                <div class="cedula-references">
                    <h4>Referencias a Cédulas Analíticas</h4>
                    <p>${cedula.references}</p>
                </div>
            ` : ''}
            
            ${cedula.observations ? `
                <div class="cedula-observations">
                    <h4>Observaciones Adicionales</h4>
                    <p>${cedula.observations}</p>
                </div>
            ` : ''}
        </div>
    `;
    
    // Set cedula ID for export buttons
    document.getElementById('export-cedula-pdf').dataset.cedulaId = id;
    document.getElementById('export-cedula-excel').dataset.cedulaId = id;
    
    openModal('cedula-detail-modal');
};

window.generateCedulasReportPDF = function(reportDataStr) {
    try {
        const reportData = JSON.parse(reportDataStr);
        
        if (window.generateCedulasSummaryPDF) {
            window.generateCedulasSummaryPDF(reportData);
        } else {
            showNotification('Función de PDF en desarrollo', 'info');
        }
        
        // Close modal
        const modal = document.querySelector('.modal.active');
        if (modal) {
            document.body.removeChild(modal);
        }
    } catch (error) {
        console.error('Error generating PDF report:', error);
        showNotification('Error al generar reporte PDF', 'error');
    }
};

window.generateCedulasReportExcel = function(reportDataStr) {
    try {
        const reportData = JSON.parse(reportDataStr);
        
        if (window.generateCedulasSummaryExcel) {
            window.generateCedulasSummaryExcel(reportData);
        } else {
            showNotification('Función de Excel en desarrollo', 'info');
        }
        
        // Close modal
        const modal = document.querySelector('.modal.active');
        if (modal) {
            document.body.removeChild(modal);
        }
    } catch (error) {
        console.error('Error generating Excel report:', error);
        showNotification('Error al generar reporte Excel', 'error');
    }
};

function generateCedulaReport() {
    try {
        const cedulas = appState.cedulas || [];
        
        if (cedulas.length === 0) {
            showNotification('No hay cédulas sumarias para generar reporte', 'warning');
            return;
        }

        // Prepare report data
        const reportData = {
            title: 'Reporte de Cédulas Sumarias',
            company: appState.getCurrentCompany(),
            auditor: appState.globalSettings.auditor,
            date: new Date(),
            cedulas: cedulas,
            summary: {
                totalCedulas: cedulas.length,
                totalFinalBalance: cedulas.reduce((sum, c) => sum + (c.finalBalance || 0), 0),
                byArea: {},
                byPeriod: {}
            }
        };

        // Calculate summaries
        cedulas.forEach(cedula => {
            // By area
            if (!reportData.summary.byArea[cedula.area]) {
                reportData.summary.byArea[cedula.area] = {
                    count: 0,
                    totalBalance: 0
                };
            }
            reportData.summary.byArea[cedula.area].count++;
            reportData.summary.byArea[cedula.area].totalBalance += cedula.finalBalance || 0;

            // By period
            if (!reportData.summary.byPeriod[cedula.period]) {
                reportData.summary.byPeriod[cedula.period] = {
                    count: 0,
                    totalBalance: 0
                };
            }
            reportData.summary.byPeriod[cedula.period].count++;
            reportData.summary.byPeriod[cedula.period].totalBalance += cedula.finalBalance || 0;
        });

        // Stringify and escape for inclusion in HTML attribute.
        // Replace " with \" to make it a valid JavaScript string literal within the onclick attribute's single quotes.
        const escapedReportData = JSON.stringify(reportData).replace(/"/g, '\\"');

        // Create and show report modal
        const modalHTML = `
            <div class="modal active" id="cedula-report-modal">
                <div class="modal-content large">
                    <div class="modal-header">
                        <h3>Reporte de Cédulas Sumarias</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="report-summary">
                            <h4>Resumen Ejecutivo</h4>
                            <div class="summary-grid">
                                <div class="summary-item">
                                    <label>Total de Cédulas Sumarias:</label>
                                    <span>${reportData.summary.totalCedulas}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Valor Total Final:</label>
                                    <span>Bs ${reportData.summary.totalFinalBalance.toLocaleString()}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Empresa:</label>
                                    <span>${reportData.company?.name || 'Sin especificar'}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Preparado por:</label>
                                    <span>${reportData.auditor.name || 'Usuario'}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="report-details">
                            <h4>Resumen por Área</h4>
                            <table class="report-table">
                                <thead>
                                    <tr>
                                        <th>Área</th>
                                        <th>Cantidad</th>
                                        <th>Saldo Total (Bs)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${Object.entries(reportData.summary.byArea).map(([area, data]) => `
                                        <tr>
                                            <td>${getCedulaAreaLabel(area)}</td>
                                            <td>${data.count}</td>
                                            <td>Bs ${data.totalBalance.toLocaleString()}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>

                        <div class="report-details">
                            <h4>Resumen por Período</h4>
                            <table class="report-table">
                                <thead>
                                    <tr>
                                        <th>Período</th>
                                        <th>Cantidad</th>
                                        <th>Saldo Total (Bs)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${Object.entries(reportData.summary.byPeriod).map(([period, data]) => `
                                        <tr>
                                            <td>${period}</td>
                                            <td>${data.count}</td>
                                            <td>Bs ${data.totalBalance.toLocaleString()}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button class="btn btn-primary" onclick="generateCedulasReportPDF('${escapedReportData}')">
                            <i class="fas fa-file-pdf"></i> Exportar PDF
                        </button>
                        <button class="btn btn-secondary" onclick="generateCedulasReportExcel('${escapedReportData}')">
                            <i class="fas fa-file-excel"></i> Exportar Excel
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Add close event listeners
        const modal = document.getElementById('cedula-report-modal');
        const closeButtons = modal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.addEventListener('click', () => {
                document.body.removeChild(modal);
            });
        });

        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                document.body.removeChild(modal);
            }
        });

        appState.addAuditTrail('CEDULA_REPORT_GENERATED', `Generated report for ${reportData.summary.totalCedulas} summary worksheets`);
        showNotification('Reporte de cédulas sumarias generado', 'success');

    } catch (error) {
        ErrorHandler.handle(error, 'generateCedulaReport');
    }
}

function exportCedulaToPDF(id) {
    const cedulas = appState.cedulas || [];
    const cedula = cedulas.find(c => c.id === id);
    if (!cedula) return;
    
    // This will be handled by the reports module
    if (window.generateCedulaPDF) {
        window.generateCedulaPDF(cedula);
    } else {
        showNotification('Función de exportación PDF en desarrollo', 'info');
    }
}

function exportCedulaToExcel(id) {
    const cedulas = appState.cedulas || [];
    const cedula = cedulas.find(c => c.id === id);
    if (!cedula) return;
    
    // This will be handled by the reports module
    if (window.generateCedulaExcel) {
        window.generateCedulaExcel(cedula);
    } else {
        showNotification('Función de exportación Excel en desarrollo', 'info');
    }
}

// Company management functions
function loadCompaniesManagement() {
    const companiesList = document.getElementById('companies-list');
    if (!companiesList) return;
    
    companiesList.innerHTML = '';
    
    appState.companies.forEach(company => {
        const companyItem = document.createElement('div');
        companyItem.className = 'company-item';
        companyItem.innerHTML = `
            <div class="company-info-row">
                <div class="company-details">
                    <h4>${company.name}</h4>
                    <p>NIT: ${company.nit}</p>
                    <p>${company.address}</p>
                    ${company.id === appState.currentCompanyId ? '<span class="current-company">Actual</span>' : ''}
                </div>
                <div class="company-actions">
                    <button class="btn btn-primary" onclick="editCompany(${company.id})">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    ${appState.companies.length > 1 ? `
                        <button class="btn btn-danger" onclick="deleteCompany(${company.id})">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
        companiesList.appendChild(companyItem);
    });
}

window.createNewCompany = function() {
    clearCompanyForm();
    openModal('company-modal');
};

window.editCompany = function(companyId) {
    const company = appState.companies.find(c => c.id === companyId);
    if (company) {
        document.getElementById('company-name-input').value = company.name;
        document.getElementById('company-nit-input').value = company.nit;
        document.getElementById('company-address-input').value = company.address;
        document.getElementById('company-form').dataset.editId = companyId;
        
        const modalTitle = document.querySelector('#company-modal .modal-header h3');
        if (modalTitle) {
            modalTitle.textContent = 'Editar Empresa';
        }
        
        openModal('company-modal');
    }
};

window.deleteCompany = function(companyId) {
    const company = appState.companies.find(c => c.id === companyId);
    if (company && confirm(`¿Está seguro de eliminar la empresa "${company.name}" y todos sus datos?`)) {
        try {
            appState.deleteCompany(companyId);
            loadCompaniesManagement();
            updateCompanySelector();
            updateCompanyDisplay();
            switchModule(appState.currentModule); // Refresh current module
            showNotification('Empresa eliminada exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    }
};

function clearCompanyForm() {
    const form = document.getElementById('company-form');
    if (form) {
        form.reset();
        delete form.dataset.editId;
        
        const modalTitle = document.querySelector('#company-modal .modal-header h3');
        if (modalTitle) {
            modalTitle.textContent = 'Nueva Empresa';
        }
    }
}

function saveCompany() {
    try {
        const companyData = {
            name: document.getElementById('company-name-input').value,
            nit: document.getElementById('company-nit-input').value,
            address: document.getElementById('company-address-input').value
        };

        // Validation
        if (!companyData.name.trim()) {
            showNotification('El nombre de la empresa es requerido', 'error');
            return;
        }

        const form = document.getElementById('company-form');
        const editId = form.dataset.editId;

        if (editId) {
            // Update existing company
            const success = appState.updateCompany(parseInt(editId), companyData);
            if (success) {
                showNotification('Empresa actualizada exitosamente', 'success');
            } else {
                showNotification('Error al actualizar la empresa', 'error');
                return;
            }
        } else {
            // Create new company
            const newCompany = appState.createCompany(companyData);
            showNotification('Empresa creada exitosamente', 'success');
        }

        closeModal();
        clearCompanyForm();
        loadCompaniesManagement();
        updateCompanySelector();
        updateCompanyDisplay();
    } catch (error) {
        ErrorHandler.handle(error, 'saveCompany');
    }
}

window.saveCompany = saveCompany;

function loadNormativaModule() {
    try {
        // Initialize search functionality
        const searchInput = document.getElementById('normativa-search');
        if (searchInput) {
            searchInput.addEventListener('input', function() {
                filterNormativaContent(this.value);
            });
        }

        // Initialize print functionality
        const printBtn = document.getElementById('print-normativa-btn');
        if (printBtn) {
            printBtn.addEventListener('click', printNormativa);
        }

        // Initialize tab switching for normativa
        const normativaTabs = document.querySelectorAll('.normativa-tabs .tab-button');
        normativaTabs.forEach(button => {
            button.addEventListener('click', function() {
                const tabId = this.dataset.tab;
                switchNormativaTab(tabId);
            });
        });

        // Set default tab
        switchNormativaTab('nias');

        // Add to audit trail
        appState.addAuditTrail('NORMATIVA_MODULE_ACCESSED', 'Accessed Bolivian audit standards');
    } catch (error) {
        ErrorHandler.handle(error, 'loadNormativaModule');
    }
}

function switchNormativaTab(tabId) {
    try {
        // Update tab buttons
        document.querySelectorAll('.normativa-tabs .tab-button').forEach(button => {
            button.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.normativa-tabs .tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabId}-tab`).classList.add('active');
    } catch (error) {
        ErrorHandler.handle(error, 'switchNormativaTab');
    }
}

function filterNormativaContent(query) {
    try {
        const lowerQuery = query.toLowerCase();
        const cards = document.querySelectorAll('.normativa-card');
        let visibleCount = 0;

        cards.forEach(card => {
            const text = card.textContent.toLowerCase();
            const shouldShow = !query || text.includes(lowerQuery);
            
            card.style.display = shouldShow ? 'block' : 'none';
            
            if (shouldShow) {
                visibleCount++;
                // Highlight search terms
                if (query) {
                    highlightSearchTerms(card, query);
                } else {
                    removeHighlights(card);
                }
            }
        });

        // Show message if no results found
        const activeTabContent = document.querySelector('.normativa-tabs .tab-content.active');
        let noResultsMsg = activeTabContent.querySelector('.no-results-message');
        
        if (visibleCount === 0 && query) {
            if (!noResultsMsg) {
                noResultsMsg = document.createElement('div');
                noResultsMsg.className = 'no-results-message';
                noResultsMsg.style.cssText = `
                    text-align: center;
                    padding: 3rem;
                    color: #7f8c8d;
                    font-size: 1.1rem;
                `;
                noResultsMsg.innerHTML = `
                    <i class="fas fa-search" style="font-size: 3rem; margin-bottom: 1rem; color: #bdc3c7;"></i>
                    <p>No se encontraron resultados para "<strong>${query}</strong>"</p>
                    <p>Intente con otros términos de búsqueda</p>
                `;
                activeTabContent.appendChild(noResultsMsg);
            }
        } else if (noResultsMsg) {
            noResultsMsg.remove();
        }
    } catch (error) {
        ErrorHandler.handle(error, 'filterNormativaContent');
    }
}

function highlightSearchTerms(container, query) {
    try {
        removeHighlights(container);
        
        const regex = new RegExp(`(${query})`, 'gi');
        const walker = document.createTreeWalker(
            container,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );

        const textNodes = [];
        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.toLowerCase().includes(query.toLowerCase())) {
                textNodes.push(node);
            }
        }

        textNodes.forEach(textNode => {
            const parent = textNode.parentNode;
            const highlightedHTML = textNode.textContent.replace(regex, '<mark class="normativa-highlight">$1</mark>');
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = highlightedHTML;
            
            while (tempDiv.firstChild) {
                parent.insertBefore(tempDiv.firstChild, textNode);
            }
            parent.removeChild(textNode);
        });
    } catch (error) {
        console.warn('Error highlighting search terms:', error);
    }
}

function removeHighlights(container) {
    try {
        const highlights = container.querySelectorAll('.normativa-highlight');
        highlights.forEach(highlight => {
            const parent = highlight.parentNode;
            parent.replaceChild(document.createTextNode(highlight.textContent), highlight);
            parent.normalize();
        });
    } catch (error) {
        console.warn('Error removing highlights:', error);
    }
}

function printNormativa() {
    try {
        const activeTab = document.querySelector('.normativa-tabs .tab-content.active');
        const printContent = activeTab.cloneNode(true);
        
        // Create print window
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Normativa de Auditoría - Bolivia</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
                    .normativa-section { margin-bottom: 30px; }
                    .normativa-grid { display: block; }
                    .normativa-card { border: 1px solid #ddd; margin-bottom: 30px; padding: 20px; page-break-inside: avoid; }
                    .normativa-card h4 { color: #1a202c; font-size: 18px; margin-bottom: 10px; }
                    .normativa-content h5 { color: #2d3748; font-size: 14px; font-weight: bold; margin: 15px 0 8px 0; }
                    .normativa-content ul { margin: 0 0 15px 20px; }
                    .normativa-content li { margin-bottom: 5px; }
                    @media print {
                        body { margin: 0; }
                        .normativa-card { break-inside: avoid; }
                    }
                </style>
            </head>
            <body>
                <h1>Normativa de Auditoría - Bolivia</h1>
                <div class="print-date">Impreso el: ${new Date().toLocaleDateString('es-BO')}</div>
                <br>
                ${printContent.innerHTML}
            </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.focus();
        
        setTimeout(() => {
            printWindow.print();
        }, 500);
        
        appState.addAuditTrail('NORMATIVA_PRINTED', 'Printed normativa content');
        showNotification('Preparando contenido para impresión...', 'info');
    } catch (error) {
        ErrorHandler.handle(error, 'printNormativa');
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    .empty-state {
        text-align: center;
        padding: 3rem;
        color: #7f8c8d;
        grid-column: 1 / -1;
    }
    
    .empty-state i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: #bdc3c7;
    }
    
    .empty-state h3 {
        margin-bottom: 0.5rem;
        color: #2c3e50;
    }
    
    .system-info {
        display: flex;
        align-items: center;
        gap: 1rem;
        font-size: 0.9rem;
        color: #7f8c8d;
    }
    
    .stats-summary {
        display: flex;
        gap: 1rem;
    }
    
    .stats-summary span {
        padding: 0.25rem 0.5rem;
        background: rgba(52, 152, 219, 0.1);
        border-radius: 4px;
        font-size: 0.8rem;
    }
    
    .data-actions {
        display: flex;
        gap: 1rem;
        margin-top: 1rem;
    }
    
    .summary-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.5rem;
        background: rgba(255, 255, 255, 0.5);
        border-radius: 4px;
        flex: 1;
    }
    
    .summary-item label {
        font-weight: 500;
        color: #2c3e50;
    }
    
    .summary-item span {
        font-weight: 600;
        color: #3498db;
    }
`;
document.head.appendChild(style);

function handleLogout() {
    try {
        if (confirm('¿Está seguro que desea salir del sistema?')) {
            const currentUser = sessionStorage.getItem('currentUser') || appState.globalSettings.auditor.name || 'Usuario';
            
            // Add logout to audit trail
            appState.addAuditTrail('USER_LOGOUT', `User ${currentUser} logged out`);
            
            // Save current state before logout
            appState.saveToStorage();
            
            // Show logout message
            showNotification('Cerrando sesión...', 'info');
            
            // Add logout transition effect
            const appContainer = document.getElementById('app-container');
            if (appContainer) {
                appContainer.classList.add('logout-transition');
            }
            
            // Clear session data
            setTimeout(() => {
                sessionStorage.removeItem('isLoggedIn');
                sessionStorage.removeItem('currentUser');
                
                // Don't clear localStorage if "remember me" was checked
                const rememberedUser = localStorage.getItem('rememberedUser');
                if (!rememberedUser) {
                    // Reset user display
                    document.getElementById('current-user').textContent = 'Usuario';
                }
                
                // Reset to dashboard
                switchModule('dashboard');
                
                // Clear form data
                const loginForm = document.getElementById('login-form');
                if (loginForm) {
                    loginForm.reset();
                    // Pre-fill username if remembered
                    if (rememberedUser) {
                        document.getElementById('login-user').value = rememberedUser;
                        document.getElementById('remember-me').checked = true;
                    }
                }
                
                // Show login panel
                showLoginPanel();
                
                // Show logged out message
                showNotification('Sesión cerrada exitosamente', 'success');
            }, 500);
        }
    } catch (error) {
        ErrorHandler.handle(error, 'handleLogout');
    }
}

function loadCedulaAnaliticaModule() {
    try {
        renderAnaliticaTable();
        updateAnaliticaSummary();
        populateAnaliticaFilters();
    } catch (error) {
        ErrorHandler.handle(error, 'loadCedulaAnaliticaModule');
    }
}

function renderAnaliticaTable() {
    try {
        const tbody = document.getElementById('analitica-table-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';

        let filteredAnaliticas = [...(appState.analiticas || [])];

        // Apply filters safely
        const areaFilter = document.getElementById('analitica-area-filter')?.value || '';
        const cedulaFilter = document.getElementById('analitica-cedula-filter')?.value || '';
        const periodFilter = document.getElementById('analitica-period-filter')?.value || '';
        const searchFilter = document.getElementById('analitica-search')?.value.toLowerCase() || '';

        if (areaFilter) {
            filteredAnaliticas = filteredAnaliticas.filter(analitica => analitica.area === areaFilter);
        }

        if (cedulaFilter) {
            filteredAnaliticas = filteredAnaliticas.filter(analitica => analitica.cedulaSumariaId === parseInt(cedulaFilter));
        }

        if (periodFilter) {
            filteredAnaliticas = filteredAnaliticas.filter(analitica => analitica.period.includes(periodFilter));
        }

        if (searchFilter) {
            filteredAnaliticas = filteredAnaliticas.filter(analitica => 
                analitica.title.toLowerCase().includes(searchFilter) ||
                analitica.area.toLowerCase().includes(searchFilter) ||
                (analitica.conclusions && analitica.conclusions.toLowerCase().includes(searchFilter))
            );
        }

        if (filteredAnaliticas.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 2rem;">
                        <i class="fas fa-search"></i>
                        <p>No se encontraron cédulas analíticas que coincidan con los filtros</p>
                    </td>
                </tr>
            `;
            return;
        }

        filteredAnaliticas.forEach(analitica => {
            const row = document.createElement('tr');
            const cedulaSumaria = appState.cedulas.find(c => c.id === analitica.cedulaSumariaId);
            const transactionCount = analitica.transactions ? analitica.transactions.length : 0;
            
            row.innerHTML = `
                <td>${analitica.title}</td>
                <td>${getCedulaAreaLabel(analitica.area)}</td>
                <td>${cedulaSumaria ? cedulaSumaria.title : 'Sin referencia'}</td>
                <td>${analitica.period}</td>
                <td>${transactionCount} transacciones</td>
                <td>${formatDate(analitica.preparationDate)}</td>
                <td>${analitica.preparedBy}</td>
                <td>
                    <button class="btn btn-primary" onclick="viewAnaliticaDetail(${analitica.id})" title="Ver Detalle" style="margin-right: 0.5rem;">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-secondary" onclick="editAnalitica(${analitica.id})" title="Editar" style="margin-right: 0.5rem;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger" onclick="deleteAnalitica(${analitica.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        ErrorHandler.handle(error, 'renderAnaliticaTable');
    }
}

function updateAnaliticaSummary() {
    const analiticas = appState.analiticas || [];
    const totalTransactions = analiticas.reduce((sum, analitica) => sum + (analitica.transactions ? analitica.transactions.length : 0), 0);
    
    // Add summary if it doesn't exist
    let summaryDiv = document.querySelector('.analitica-summary');
    if (!summaryDiv) {
        summaryDiv = document.createElement('div');
        summaryDiv.className = 'analitica-summary';
        summaryDiv.style.cssText = `
            display: flex;
            gap: 2rem;
            margin-bottom: 1rem;
            padding: 1rem;
            background: rgba(52, 152, 219, 0.1);
            border-radius: 8px;
            border-left: 4px solid #3498db;
        `;
        
        const filtersDiv = document.querySelector('.analitica-filters');
        filtersDiv.parentNode.insertBefore(summaryDiv, filtersDiv);
    }
    
    summaryDiv.innerHTML = `
        <div class="summary-item">
            <label>Total Analíticas:</label>
            <span>${analiticas.length}</span>
        </div>
        <div class="summary-item">
            <label>Total Transacciones:</label>
            <span>${totalTransactions}</span>
        </div>
    `;
}

function populateAnaliticaFilters() {
    const cedulaFilter = document.getElementById('analitica-cedula-filter');
    if (cedulaFilter) {
        cedulaFilter.innerHTML = '<option value="">Todas las cédulas</option>';
        
        appState.cedulas.forEach(cedula => {
            const option = document.createElement('option');
            option.value = cedula.id;
            option.textContent = cedula.title;
            cedulaFilter.appendChild(option);
        });
    }
}

function createAnalitica() {
    try {
        const analiticaData = {
            title: document.getElementById('analitica-title').value,
            area: document.getElementById('analitica-area').value,
            cedulaSumariaId: parseInt(document.getElementById('analitica-cedula-sumaria').value) || null,
            period: document.getElementById('analitica-period').value,
            preparationDate: document.getElementById('analitica-preparation-date').value,
            referenceCode: document.getElementById('analitica-reference-code').value,
            procedures: document.getElementById('analitica-procedures').value,
            sources: document.getElementById('analitica-sources').value,
            findings: document.getElementById('analitica-findings').value,
            conclusions: document.getElementById('analitica-conclusions').value,
            recommendations: document.getElementById('analitica-recommendations').value,
            followUp: document.getElementById('analitica-follow-up').value,
            preparedBy: appState.globalSettings.auditor.name || 'Usuario',
            transactions: getTransactionsFromTable()
        };

        // Validation
        const errors = validateAnalitica(analiticaData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const analitica = {
            id: Date.now(),
            ...analiticaData,
            companyId: appState.currentCompanyId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Initialize analiticas array if it doesn't exist
        if (!appState.companyData[appState.currentCompanyId].analiticas) {
            appState.companyData[appState.currentCompanyId].analiticas = [];
        }

        appState.companyData[appState.currentCompanyId].analiticas.push(analitica);
        appState.saveToStorage();
        appState.addAuditTrail('ANALITICA_CREATED', `Created: ${analitica.title}`);
        
        closeModal();
        clearAnaliticaForm();
        renderAnaliticaTable();
        updateAnaliticaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Cédula Analítica creada exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'createAnalitica');
    }
}

function getTransactionsFromTable() {
    const transactions = [];
    const tbody = document.getElementById('transactions-table-body');
    
    Array.from(tbody.children).forEach(row => {
        const date = row.querySelector('.transaction-date').value;
        const description = row.querySelector('.transaction-description').value;
        const reference = row.querySelector('.transaction-reference').value;
        const debit = parseFloat(row.querySelector('.transaction-debit').value) || 0;
        const credit = parseFloat(row.querySelector('.transaction-credit').value) || 0;
        const balance = parseFloat(row.querySelector('.transaction-balance').value) || 0;
        
        if (date && description) {
            transactions.push({
                date,
                description,
                reference,
                debit,
                credit,
                balance
            });
        }
    });
    
    return transactions;
}

function validateAnalitica(data) {
    const errors = [];
    
    if (!data.title || data.title.trim().length < 5) {
        errors.push('El título debe tener al menos 5 caracteres');
    }
    
    if (!data.area) {
        errors.push('Debe seleccionar un área');
    }
    
    if (!data.period || data.period.trim().length < 5) {
        errors.push('Debe especificar el período auditado');
    }
    
    if (!data.preparationDate) {
        errors.push('Debe especificar la fecha de preparación');
    }
    
    if (!data.procedures || data.procedures.trim().length < 10) {
        errors.push('Los procedimientos deben tener al menos 10 caracteres');
    }
    
    if (!data.conclusions || data.conclusions.trim().length < 10) {
        errors.push('Las conclusiones deben tener al menos 10 caracteres');
    }
    
    return errors;
}

function clearAnaliticaForm() {
    document.getElementById('analitica-form').reset();
    document.querySelector('#analitica-modal .modal-header h3').textContent = 'Nueva Cédula Analítica';
    
    // Clear transactions table
    const tbody = document.getElementById('transactions-table-body');
    tbody.innerHTML = '';
    
    // Set default date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('analitica-preparation-date').value = today;
    
    delete document.getElementById('analitica-form').dataset.editId;
}

function filterAnaliticas() {
    renderAnaliticaTable();
}

function generateAnaliticaReport() {
    try {
        const analiticas = appState.analiticas || [];
        
        if (analiticas.length === 0) {
            showNotification('No hay cédulas analíticas para generar reporte', 'warning');
            return;
        }

        // Prepare report data
        const reportData = {
            title: 'Reporte de Cédulas Analíticas',
            company: appState.getCurrentCompany(),
            auditor: appState.globalSettings.auditor,
            date: new Date(),
            analiticas: analiticas,
            summary: {
                totalAnaliticas: analiticas.length,
                totalTransactions: analiticas.reduce((sum, a) => sum + (a.transactions ? a.transactions.length : 0), 0),
                byArea: {},
                byCedulaSumaria: {},
                byPeriod: {}
            }
        };

        // Calculate summaries
        analiticas.forEach(analitica => {
            // By area
            if (!reportData.summary.byArea[analitica.area]) {
                reportData.summary.byArea[analitica.area] = {
                    count: 0,
                    transactions: 0
                };
            }
            reportData.summary.byArea[analitica.area].count++;
            reportData.summary.byArea[analitica.area].transactions += analitica.transactions ? analitica.transactions.length : 0;

            // By period
            if (!reportData.summary.byPeriod[ Hockeyperiod]) {
                reportData.summary.byPeriod[ Hockeyperiod] = {
                    count: 0,
                    transactions: 0
                };
            }
            reportData.summary.byPeriod[ Hockeyperiod].count++;
            reportData.summary.byPeriod[ Hockeyperiod].transactions += analitica.transactions ? analitica.transactions.length : 0;
        });

        // Stringify and escape for inclusion in HTML attribute.
        // Replace " with \" to make it a valid JavaScript string literal within the onclick attribute's single quotes.
        const escapedReportData = JSON.stringify(reportData).replace(/"/g, '\\"');

        // Create and show report modal
        const modalHTML = `
            <div class="modal active" id="analitica-report-modal">
                <div class="modal-content large">
                    <div class="modal-header">
                        <h3>Reporte de Cédulas Analíticas</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="report-summary">
                            <h4>Resumen Ejecutivo</h4>
                            <div class="summary-grid">
                                <div class="summary-item">
                                    <label>Total de Cédulas Analíticas:</label>
                                    <span>${reportData.summary.totalAnaliticas}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Total de Transacciones:</label>
                                    <span>${reportData.summary.totalTransactions}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Empresa:</label>
                                    <span>${reportData.company?.name || 'Sin especificar'}</span>
                                </div>
                                <div class="summary-item">
                                    <label>Preparado por:</label>
                                    <span>${reportData.auditor.name || 'Usuario'}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="report-details">
                            <h4>Resumen por Área</h4>
                            <table class="report-table">
                                <thead>
                                    <tr>
                                        <th>Área</th>
                                        <th>Cantidad</th>
                                        <th>Transacciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${Object.entries(reportData.summary.byArea).map(([area, data]) => `
                                        <tr>
                                            <td>${getCedulaAreaLabel(area)}</td>
                                            <td>${data.count}</td>
                                            <td>${data.transactions}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button class="btn btn-primary" onclick="generateAnaliticasReportPDF('${escapedReportData}')">
                            <i class="fas fa-file-pdf"></i> Exportar PDF
                        </button>
                        <button class="btn btn-secondary" onclick="generateAnaliticasReportExcel('${escapedReportData}')">
                            <i class="fas fa-file-excel"></i> Exportar Excel
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Add close event listeners
        const modal = document.getElementById('analitica-report-modal');
        const closeButtons = modal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.addEventListener('click', () => {
                document.body.removeChild(modal);
            });
        });

        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                document.body.removeChild(modal);
            }
        });

        appState.addAuditTrail('ANALITICA_REPORT_GENERATED', `Generated report for ${reportData.summary.totalAnaliticas} analytical worksheets`);
        showNotification('Reporte de cédulas analíticas generado', 'success');

    } catch (error) {
        ErrorHandler.handle(error, 'generateAnaliticaReport');
    }
}

window.generateAnaliticasReportPDF = function(reportDataStr) {
    try {
        const reportData = JSON.parse(reportDataStr);
        
        if (window.generateAnaliticasSummaryPDF) {
            window.generateAnaliticasSummaryPDF(reportData);
        } else {
            showNotification('Función de PDF en desarrollo', 'info');
        }
        
        // Close modal
        const modal = document.querySelector('#analitica-report-modal');
        if (modal) {
            document.body.removeChild(modal);
        }
    } catch (error) {
        console.error('Error generating PDF report:', error);
        showNotification('Error al generar reporte PDF', 'error');
    }
};

window.generateAnaliticasReportExcel = function(reportDataStr) {
    try {
        const reportData = JSON.parse(reportDataStr);
        
        if (window.generateAnaliticasSummaryExcel) {
            window.generateAnaliticasSummaryExcel(reportData);
        } else {
            showNotification('Función de Excel en desarrollo', 'info');
        }
        
        // Close modal
        const modal = document.querySelector('#analitica-report-modal');
        if (modal) {
            document.body.removeChild(modal);
        }
    } catch (error) {
        console.error('Error generating Excel report:', error);
        showNotification('Error al generar reporte Excel', 'error');
    }
};

window.exportAnaliticaToPDF = function(id) {
    const analiticas = appState.analiticas || [];
    const analitica = analiticas.find(a => a.id === id);
    if (!analitica) {
        showNotification('Cédula analítica no encontrada', 'error');
        return;
    }
    
    // This will be handled by the reports module
    if (window.generateAnaliticaPDF) {
        window.generateAnaliticaPDF(analitica);
    } else {
        showNotification('Función de exportación PDF en desarrollo', 'info');
    }
};

window.exportAnaliticaToExcel = function(id) {
    const analiticas = appState.analiticas || [];
    const analitica = analiticas.find(a => a.id === id);
    if (!analitica) {
        showNotification('Cédula analítica no encontrada', 'error');
        return;
    }
    
    // This will be handled by the reports module
    if (window.generateAnaliticaExcel) {
        window.generateAnaliticaExcel(analitica);
    } else {
        showNotification('Función de exportación Excel en desarrollo', 'info');
    }
};

window.editAnalitica = function(id) {
    const analiticas = appState.analiticas || [];
    const analitica = analiticas.find(a => a.id === id);
    if (!analitica) return;
    
    // Populate form
    document.getElementById('analitica-title').value = analitica.title;
    document.getElementById('analitica-area').value = analitica.area;
    document.getElementById('analitica-period').value = analitica.period;
    document.getElementById('analitica-preparation-date').value = analitica.preparationDate;
    document.getElementById('analitica-reference-code').value = analitica.referenceCode || '';
    document.getElementById('analitica-procedures').value = analitica.procedures;
    document.getElementById('analitica-sources').value = analitica.sources || '';
    document.getElementById('analitica-findings').value = analitica.findings || '';
    document.getElementById('analitica-conclusions').value = analitica.conclusions;
    document.getElementById('analitica-recommendations').value = analitica.recommendations || '';
    document.getElementById('analitica-follow-up').value = analitica.followUp || '';
    
    // Populate cedula sumaria
    populateCedulasSumarias();
    if (analitica.cedulaSumariaId) {
        document.getElementById('analitica-cedula-sumaria').value = analitica.cedulaSumariaId;
    }
    
    // Populate transactions
    populateTransactionsTable(analitica.transactions);
    
    // Update modal title
    document.querySelector('#analitica-modal .modal-header h3').textContent = 'Editar Cédula Analítica';
    
    // Store ID for updating
    document.getElementById('analitica-form').dataset.editId = id;
    
    openModal('analitica-modal');
};

function populateTransactionsTable(transactions) {
    const tbody = document.getElementById('transactions-table-body');
    tbody.innerHTML = '';
    
    if (transactions && transactions.length > 0) {
        transactions.forEach(transaction => {
            addTransactionRow();
            const lastRow = tbody.lastElementChild;
            
            lastRow.querySelector('.transaction-date').value = transaction.date;
            lastRow.querySelector('.transaction-description').value = transaction.description;
            lastRow.querySelector('.transaction-reference').value = transaction.reference || '';
            lastRow.querySelector('.transaction-debit').value = transaction.debit || '';
            lastRow.querySelector('.transaction-credit').value = transaction.credit || '';
            lastRow.querySelector('.transaction-balance').value = transaction.balance || '';
        });
    }
}

window.deleteAnalitica = function(id) {
    const analiticas = appState.analiticas || [];
    const analitica = analiticas.find(a => a.id === id);
    if (analitica && confirm(`¿Está seguro de eliminar la cédula analítica "${analitica.title}"?`)) {
        const analiticaIndex = analiticas.findIndex(a => a.id === id);
        analiticas.splice(analiticaIndex, 1);
        
        appState.saveToStorage();
        appState.addAuditTrail('ANALITICA_DELETED', `Deleted: ${analitica.title}`);
        
        renderAnaliticaTable();
        updateAnaliticaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        showNotification('Cédula Analítica eliminada exitosamente', 'success');
    }
};

window.updateAnalitica = function(id) {
    try {
        const analiticaData = {
            title: document.getElementById('analitica-title').value,
            area: document.getElementById('analitica-area').value,
            cedulaSumariaId: parseInt(document.getElementById('analitica-cedula-sumaria').value) || null,
            period: document.getElementById('analitica-period').value,
            preparationDate: document.getElementById('analitica-preparation-date').value,
            referenceCode: document.getElementById('analitica-reference-code').value,
            procedures: document.getElementById('analitica-procedures').value,
            sources: document.getElementById('analitica-sources').value,
            findings: document.getElementById('analitica-findings').value,
            conclusions: document.getElementById('analitica-conclusions').value,
            recommendations: document.getElementById('analitica-recommendations').value,
            followUp: document.getElementById('analitica-follow-up').value,
            preparedBy: appState.globalSettings.auditor.name || 'Usuario',
            transactions: getTransactionsFromTable()
        };

        // Validation
        const errors = validateAnalitica(analiticaData);
        if (errors.length > 0) {
            showNotification(errors.join(', '), 'error');
            return;
        }

        const analiticas = appState.analiticas || [];
        const analiticaIndex = analiticas.findIndex(a => a.id === id);
        if (analiticaIndex === -1) {
            showNotification('Cédula Analítica no encontrada', 'error');
            return;
        }

        const updatedAnalitica = {
            ...analiticas[analiticaIndex],
            ...analiticaData,
            updatedAt: new Date().toISOString()
        };

        analiticas[analiticaIndex] = updatedAnalitica;
        appState.saveToStorage();
        appState.addAuditTrail('ANALITICA_UPDATED', `Updated: ${analiticaData.title}`);
        
        closeModal();
        clearAnaliticaForm();
        renderAnaliticaTable();
        updateAnaliticaSummary();
        updateDashboardStats();
        updateCompanyDisplay();
        
        showNotification('Cédula Analítica actualizada exitosamente', 'success');
    } catch (error) {
        ErrorHandler.handle(error, 'updateAnalitica');
    }
};

// Enhanced report generation
window.generateAuditReport = function(format) {
    try {
        if (!window.appState) {
            showNotification('La aplicación no está lista. Intente de nuevo.', 'error');
            return;
        }

        const reportData = {
            title: 'Informe de Auditoría',
            company: appState.getCurrentCompany() || { name: 'Sin especificar', nit: 'Sin especificar' },
            auditor: appState.globalSettings.auditor || { name: 'Usuario', firm: 'Sin especificar' },
            period: document.getElementById('period-select')?.value || new Date().getFullYear(),
            date: new Date(),
            workpapers: appState.workpapers || [],
            findings: appState.findings || [],
            assets: appState.assets || [],
            cedulas: appState.cedulas || [],
            analiticas: appState.analiticas || []
        };

        if (format === 'pdf') {
            generateAuditReportPDF(reportData);
        } else if (format === 'excel') {
            generateAuditReportExcel(reportData);
        }
    } catch (error) {
        console.error('Error generating audit report:', error);
        showNotification('Error al generar reporte de auditoría', 'error');
    }
};

window.generateAssetsReport = function(format) {
    try {
        if (!window.appState) {
            showNotification('La aplicación no está lista. Intente de nuevo.', 'error');
            return;
        }
        
        const reportData = {
            title: 'Inventario de Activos Fijos',
            company: appState.getCurrentCompany() || { name: 'Sin especificar', nit: 'Sin especificar' },
            auditor: appState.globalSettings.auditor || { name: 'Usuario', firm: 'Sin especificar' },
            date: new Date(),
            assets: appState.assets || [],
            summary: calculateAssetsSummary()
        };

        if (format === 'pdf') {
            if (window.generateAssetsReportPDF) {
                window.generateAssetsReportPDF(reportData);
            } else {
                showNotification('Función de reporte PDF no disponible.', 'error');
            }
        } else if (format === 'excel') {
            if (window.generateAssetsReportExcel) {
                window.generateAssetsReportExcel(reportData);
            } else {
                showNotification('Función de reporte Excel no disponible.', 'error');
            }
        }
    } catch (error) {
        console.error('Error generating assets report:', error);
        showNotification('Error al generar reporte de activos', 'error');
    }
};

window.generateWorkpapersReport = function(format) {
    try {
        if (!window.appState) {
            showNotification('La aplicación no está lista. Intente de nuevo.', 'error');
            return;
        }
        
        const reportData = {
            title: 'Papeles de Trabajo',
            company: appState.getCurrentCompany() || { name: 'Sin especificar', nit: 'Sin especificar' },
            auditor: appState.globalSettings.auditor || { name: 'Usuario', firm: 'Sin especificar' },
            date: new Date(),
            workpapers: appState.workpapers || []
        };

        if (format === 'pdf') {
            if (window.generateWorkpapersReportPDF) {
                window.generateWorkpapersReportPDF(reportData);
            } else {
                showNotification('Función de reporte PDF no disponible.', 'error');
            }
        } else if (format === 'excel') {
            if (window.generateWorkpapersReportExcel) {
                window.generateWorkpapersReportExcel(reportData);
            } else {
                showNotification('Función de reporte Excel no disponible.', 'error');
            }
        }
    } catch (error) {
        console.error('Error generating workpapers report:', error);
        showNotification('Error al generar reporte de papeles de trabajo', 'error');
    }
};

window.generateFindingsReport = function(format) {
    try {
        if (!window.appState) {
            showNotification('La aplicación no está lista. Intente de nuevo.', 'error');
            return;
        }
        
        const reportData = {
            title: 'Hallazgos de Auditoría',
            company: appState.getCurrentCompany() || { name: 'Sin especificar', nit: 'Sin especificar' },
            auditor: appState.globalSettings.auditor || { name: 'Usuario', firm: 'Sin especificar' },
            date: new Date(),
            findings: appState.findings || []
        };

        if (format === 'pdf') {
            if (window.generateFindingsReportPDF) {
                window.generateFindingsReportPDF(reportData);
            } else {
                showNotification('Función de reporte PDF no disponible.', 'error');
            }
        } else if (format === 'excel') {
            if (window.generateFindingsReportExcel) {
                window.generateFindingsReportExcel(reportData);
            } else {
                showNotification('Función de reporte Excel no disponible.', 'error');
            }
        }
    } catch (error) {
        console.error('Error generating findings report:', error);
        showNotification('Error al generar reporte de hallazgos', 'error');
    }
};

// Setup event listeners for the entire application
function setupEventListeners() {
    try {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', function() {
                const moduleId = this.dataset.module;
                if (moduleId) {
                    switchModule(moduleId);
                }
            });
        });

        // Modal close buttons
        document.addEventListener('click', function(e) {
            if (e.target.classList.contains('modal-close') || 
                (e.target.classList.contains('modal') && e.target.id)) {
                closeModal();
            }
        });

        // Form submissions
        const workpaperForm = document.getElementById('workpaper-form');
        if (workpaperForm) {
            workpaperForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const editId = this.dataset.editId;
                if (editId) {
                    updateWorkpaper(parseInt(editId));
                } else {
                    createWorkpaper();
                }
            });
        }

        const assetForm = document.getElementById('asset-form');
        if (assetForm) {
            assetForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const editId = this.dataset.editId;
                if (editId) {
                    updateAsset(parseInt(editId));
                } else {
                    createAsset();
                }
            });
        }

        const cedulaForm = document.getElementById('cedula-form');
        if (cedulaForm) {
            cedulaForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const editId = this.dataset.editId;
                if (editId) {
                    updateCedula(parseInt(editId));
                } else {
                    createCedula();
                }
            });
        }

        const analiticaForm = document.getElementById('analitica-form');
        if (analiticaForm) {
            analiticaForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const editId = this.dataset.editId;
                if (editId) {
                    window.updateAnalitica(parseInt(editId));
                } else {
                    createAnalitica();
                }
            });
        }

        const companyForm = document.getElementById('company-form');
        if (companyForm) {
            companyForm.addEventListener('submit', function(e) {
                e.preventDefault();
                saveCompany();
            });
        }

        // Button event listeners
        document.getElementById('new-workpaper-btn')?.addEventListener('click', function() {
            document.getElementById('workpaper-form').reset();
            openModal('workpaper-modal');
        });

        document.getElementById('new-asset-btn')?.addEventListener('click', function() {
            clearAssetForm();
            openModal('asset-modal');
        });

        document.getElementById('new-cedula-btn')?.addEventListener('click', function() {
            clearCedulaForm();
            openModal('cedula-modal');
        });

        document.getElementById('new-analitica-btn')?.addEventListener('click', function() {
            clearAnaliticaForm();
            populateCedulasSumarias();
            openModal('analitica-modal');
        });

        document.getElementById('add-transaction-btn')?.addEventListener('click', function() {
            addTransactionRow();
        });

        document.getElementById('generate-cedula-report-btn')?.addEventListener('click', function() {
            generateCedulaReport();
        });

        document.getElementById('generate-analitica-report-btn')?.addEventListener('click', function() {
            generateAnaliticaReport();
        });

        document.getElementById('save-settings-btn')?.addEventListener('click', function() {
            saveSettings();
        });

        document.getElementById('logout-btn')?.addEventListener('click', function() {
            handleLogout();
        });

        // Filter event listeners
        document.getElementById('asset-category-filter')?.addEventListener('change', filterAssets);
        document.getElementById('asset-status-filter')?.addEventListener('change', filterAssets);
        document.getElementById('asset-search')?.addEventListener('input', filterAssets);

        document.getElementById('cedula-area-filter')?.addEventListener('change', filterCedulas);
        document.getElementById('cedula-period-filter')?.addEventListener('change', filterCedulas);
        document.getElementById('cedula-search')?.addEventListener('input', filterCedulas);

        document.getElementById('analitica-area-filter')?.addEventListener('change', filterAnaliticas);
        document.getElementById('analitica-cedula-filter')?.addEventListener('change', filterAnaliticas);
        document.getElementById('analitica-period-filter')?.addEventListener('change', filterAnaliticas);
        document.getElementById('analitica-search')?.addEventListener('input', filterAnaliticas);

        // Depreciation module event listeners
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', function() {
                const tabId = this.dataset.tab;
                if (tabId) {
                    switchTab(tabId);
                }
            });
        });

        document.getElementById('calculate-individual-btn')?.addEventListener('click', calculateIndividualDepreciation);
        document.getElementById('calculate-batch-btn')?.addEventListener('click', calculateBatchDepreciation);
        document.getElementById('generate-schedule-btn')?.addEventListener('click', generateDepreciationSchedule);
        document.getElementById('calculate-all-depreciation-btn')?.addEventListener('click', calculateAllDepreciation);
        document.getElementById('depreciation-report-btn')?.addEventListener('click', generateDepreciationReport);

        // Company selector listener
        document.getElementById('company-select')?.addEventListener('change', function() {
            const companyId = parseInt(this.value);
            if (companyId && appState.switchToCompany(companyId)) {
                switchModule(appState.currentModule);
                updateCompanyDisplay();
                showNotification(`Cambiado a: ${appState.getCurrentCompany().name}`, 'success');
            }
        });

        // Reports module listeners
        document.getElementById('generate-audit-report-pdf')?.addEventListener('click', function() {
            window.generateAuditReport('pdf');
        });

        document.getElementById('generate-audit-report-excel')?.addEventListener('click', function() {
            window.generateAuditReport('excel');
        });

        document.getElementById('generate-assets-report-pdf')?.addEventListener('click', function() {
            window.generateAssetsReport('pdf');
        });

        document.getElementById('generate-assets-report-excel')?.addEventListener('click', function() {
            window.generateAssetsReport('excel');
        });

        document.getElementById('generate-workpapers-report-pdf')?.addEventListener('click', function() {
            window.generateWorkpapersReport('pdf');
        });

        document.getElementById('generate-workpapers-report-excel')?.addEventListener('click', function() {
            window.generateWorkpapersReport('excel');
        });

        document.getElementById('generate-findings-report-pdf')?.addEventListener('click', function() {
            window.generateFindingsReport('pdf');
        });

        document.getElementById('generate-findings-report-excel')?.addEventListener('click', function() {
            window.generateFindingsReport('excel');
        });

        // Export buttons in detail modals
        document.getElementById('export-cedula-pdf')?.addEventListener('click', function() {
            const cedulaId = this.dataset.cedulaId;
            if (cedulaId) {
                exportCedulaToPDF(parseInt(cedulaId));
            }
        });

        document.getElementById('export-cedula-excel')?.addEventListener('click', function() {
            const cedulaId = this.dataset.cedulaId;
            if (cedulaId) {
                exportCedulaToExcel(parseInt(cedulaId));
            }
        });

        document.getElementById('export-analitica-pdf')?.addEventListener('click', function() {
            const analiticaId = this.dataset.analiticaId;
            if (analiticaId) {
                exportAnaliticaToPDF(parseInt(analiticaId));
            }
        });

        document.getElementById('export-analitica-excel')?.addEventListener('click', function() {
            const analiticaId = this.dataset.analiticaId;
            if (analiticaId) {
                exportAnaliticaToExcel(parseInt(analiticaId));
            }
        });

    } catch (error) {
        ErrorHandler.handle(error, 'setupEventListeners');
    }
}

// Function to update company display helper
function updateCompanyDisplay() {
    try {
        // Update system info if it exists
        const systemInfo = document.querySelector('.system-info .stats-summary');
        if (systemInfo) {
            systemInfo.innerHTML = `
                <span>Papeles: ${appState.workpapers.length}</span>
                <span>Cédulas: ${appState.cedulas.length}</span>
                <span>Analíticas: ${appState.analiticas.length}</span>
                <span>Activos: ${appState.assets.length}</span>
                <span>Hallazgos: ${appState.findings.length}</span>
            `;
        }
        
        // Update dashboard if visible
        if (document.getElementById('dashboard-module').classList.contains('active')) {
            updateDashboardStats();
        }
    } catch (error) {
        ErrorHandler.handle(error, 'updateCompanyDisplay');
    }
}

// Function to switch modules
function switchModule(moduleId) {
    try {
        appState.currentModule = moduleId;
        
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-module="${moduleId}"]`)?.classList.add('active');

        // Update content
        document.querySelectorAll('.module').forEach(mod => {
            mod.classList.remove('active');
        });
        document.getElementById(`${moduleId}-module`)?.classList.add('active');

        // Load module-specific content
        switch(moduleId) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'audit':
                loadAuditModule();
                break;
            case 'cedula-sumaria':
                loadCedulaSumariaModule();
                break;
            case 'cedula-analitica':
                loadCedulaAnaliticaModule();
                break;
            case 'assets':
                loadAssetsModule();
                break;
            case 'depreciation':
                loadDepreciationModule();
                break;
            case 'reports':
                loadReportsModule();
                break;
            case 'normativa':
                loadNormativaModule();
                break;
            case 'settings':
                loadSettingsModule();
                break;
        }

        appState.addAuditTrail('MODULE_SWITCH', `Switched to ${moduleId}`);
    } catch (error) {
        ErrorHandler.handle(error, 'switchModule');
    }
}

function populateCedulasSumarias() {
    const cedulaSelect = document.getElementById('analitica-cedula-sumaria');
    if (!cedulaSelect) return;
    
    cedulaSelect.innerHTML = '<option value="">Seleccionar cédula sumaria</option>';
    
    const cedulas = appState.cedulas || [];
    cedulas.forEach(cedula => {
        const option = document.createElement('option');
        option.value = cedula.id;
        option.textContent = cedula.title;
        cedulaSelect.appendChild(option);
    });
}

function addTransactionRow() {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;
    
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="date" class="transaction-date" required></td>
        <td><input type="text" class="transaction-description" required placeholder="Descripción de la transacción"></td>
        <td><input type="text" class="transaction-reference" placeholder="Referencia o documento"></td>
        <td><input type="number" class="transaction-debit" step="0.01" min="0" placeholder="0.00" onchange="calculateTransactionBalance(this)"></td>
        <td><input type="number" class="transaction-credit" step="0.01" min="0" placeholder="0.00" onchange="calculateTransactionBalance(this)"></td>
        <td><input type="number" class="transaction-balance" step="0.01" readonly placeholder="0.00"></td>
        <td><button type="button" class="btn btn-danger" onclick="removeTransactionRow(this)" title="Eliminar"><i class="fas fa-trash"></i></button></td>
    `;
    tbody.appendChild(row);
    
    // Set default date to today
    const dateInput = row.querySelector('.transaction-date');
    dateInput.value = new Date().toISOString().split('T')[0];
}

window.removeTransactionRow = function(button) {
    const row = button.closest('tr');
    if (row) {
        row.remove();
        updateTransactionsSummary();
    }
};

function calculateTransactionBalance(input) {
    const row = input.closest('tr');
    const debitInput = row.querySelector('.transaction-debit');
    const creditInput = row.querySelector('.transaction-credit');
    const balanceInput = row.querySelector('.transaction-balance');
    
    const debit = parseFloat(debitInput.value) || 0;
    const credit = parseFloat(creditInput.value) || 0;
    
    // Simple calculation: debit increases balance, credit decreases it
    const balance = debit - credit;
    balanceInput.value = balance.toFixed(2);
    
    updateTransactionsSummary();
}

function updateTransactionsSummary() {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;
    
    let totalDebit = 0;
    let totalCredit = 0;
    let finalBalance = 0;
    
    Array.from(tbody.children).forEach(row => {
        const debit = parseFloat(row.querySelector('.transaction-debit').value) || 0;
        const credit = parseFloat(row.querySelector('.transaction-credit').value) || 0;
        
        totalDebit += debit;
        totalCredit += credit;
    });
    
    finalBalance = totalDebit - totalCredit;
    
    // Update summary display if it exists
    let summaryDiv = document.querySelector('.transactions-summary');
    if (!summaryDiv) {
        const container = document.querySelector('.transactions-container');
        if (container) {
            summaryDiv = document.createElement('div');
            summaryDiv.className = 'transactions-summary';
            container.appendChild(summaryDiv);
        }
    }
    
    if (summaryDiv) {
        summaryDiv.innerHTML = `
            <p><strong>Total Debe:</strong> Bs ${totalDebit.toLocaleString()}</p>
            <p><strong>Total Haber:</strong> Bs ${totalCredit.toLocaleString()}</p>
            <p><strong>Saldo Final:</strong> Bs ${finalBalance.toLocaleString()}</p>
        `;
    }
}

window.viewAnaliticaDetail = function(id) {
    const analiticas = appState.analiticas || [];
    const analitica = analiticas.find(a => a.id === id);
    if (!analitica) return;
    
    const detailContent = document.getElementById('analitica-detail-content');
    detailContent.innerHTML = `
        <div class="analitica-detail-print" id="analitica-detail-print">
            <div class="analitica-header">
                <h3>${analitica.title}</h3>
                <div class="analitica-meta">
                    <p><strong>Empresa:</strong> ${appState.getCurrentCompany()?.name || 'Sin especificar'}</p>
                    <p><strong>Período:</strong> ${analitica.period}</p>
                    <p><strong>Código de Referencia:</strong> ${analitica.referenceCode || 'Sin código'}</p>
                    <p><strong>Fecha de Preparación:</strong> ${formatDate(analitica.preparationDate)}</p>
                    <p><strong>Preparado por:</strong> ${analitica.preparedBy}</p>
                </div>
            </div>
            
            ${analitica.transactions && analitica.transactions.length > 0 ? `
                <div class="analitica-transactions">
                    <h4>Transacciones</h4>
                    <table class="detail-table">
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Descripción</th>
                                <th>Referencia</th>
                                <th>Debe (Bs)</th>
                                <th>Haber (Bs)</th>
                                <th>Saldo (Bs)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${analitica.transactions.map(t => `
                                <tr>
                                    <td>${formatDate(t.date)}</td>
                                    <td>${t.description}</td>
                                    <td>${t.reference || ''}</td>
                                    <td>${(t.debit || 0).toLocaleString()}</td>
                                    <td>${(t.credit || 0).toLocaleString()}</td>
                                    <td>${(t.balance || 0).toLocaleString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <div class="analitica-procedures">
                <h4>Procedimientos Aplicados</h4>
                <p>${analitica.procedures}</p>
            </div>
            
            ${analitica.sources ? `
                <div class="analitica-sources">
                    <h4>Fuentes de Información</h4>
                    <p>${analitica.sources}</p>
                </div>
            ` : ''}
            
            ${analitica.findings ? `
                <div class="analitica-findings">
                    <h4>Hallazgos Identificados</h4>
                    <p>${analitica.findings}</p>
                </div>
            ` : ''}
            
            <div class="analitica-conclusions">
                <h4>Conclusiones del Análisis</h4>
                <p>${analitica.conclusions}</p>
            </div>
            
            ${analitica.recommendations ? `
                <div class="analitica-recommendations">
                    <h4>Recomendaciones</h4>
                    <p>${analitica.recommendations}</p>
                </div>
            ` : ''}
            
            ${analitica.followUp ? `
                <div class="analitica-follow-up">
                    <h4>Seguimiento Requerido</h4>
                    <p>${analitica.followUp}</p>
                </div>
            ` : ''}
        </div>
    `;
    
    // Set analitica ID for export buttons
    document.getElementById('export-analitica-pdf').dataset.analiticaId = id;
    document.getElementById('export-analitica-excel').dataset.analiticaId = id;
    
    openModal('analitica-detail-modal');
};