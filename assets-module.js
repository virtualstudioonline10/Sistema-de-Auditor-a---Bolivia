// Assets Module - Enhanced functionality for fixed assets management

class FixedAsset {
    constructor(data) {
        this.id = data.id || Date.now();
        this.code = data.code;
        this.description = data.description;
        this.category = data.category;
        this.subcategory = data.subcategory || '';
        this.brand = data.brand || '';
        this.model = data.model || '';
        this.serialNumber = data.serialNumber || '';
        this.acquisitionValue = data.acquisitionValue;
        this.acquisitionDate = new Date(data.acquisitionDate);
        this.supplier = data.supplier || '';
        this.location = data.location || '';
        this.department = data.department || '';
        this.responsible = data.responsible || '';
        this.status = data.status || 'active';
        this.condition = data.condition || 'good';
        this.usefulLife = data.usefulLife || this.getDefaultUsefulLife();
        this.depreciationMethod = data.depreciationMethod || 'straight-line';
        this.residualValue = data.residualValue || 0;
        this.notes = data.notes || '';
        this.lastMaintenanceDate = data.lastMaintenanceDate ? new Date(data.lastMaintenanceDate) : null;
        this.warrantyExpiry = data.warrantyExpiry ? new Date(data.warrantyExpiry) : null;
        this.insurancePolicy = data.insurancePolicy || '';
        this.qrCode = data.qrCode || this.generateQRCode();
        this.photos = data.photos || [];
        this.maintenanceHistory = data.maintenanceHistory || [];
        this.movementHistory = data.movementHistory || [];
        this.createdDate = new Date();
        this.lastUpdated = new Date();
    }

    getDefaultUsefulLife() {
        const defaultLifeYears = {
            'equipos-computo': 4,
            'muebles': 10,
            'vehiculos': 5,
            'maquinaria': 8,
            'construcciones': 40,
            'herramientas': 4,
            'equipos-oficina': 10
        };
        return defaultLifeYears[this.category] || 10;
    }

    generateQRCode() {
        return `AF-${this.code}-${Date.now()}`;
    }

    calculateDepreciation(asOfDate = new Date()) {
        const monthsElapsed = this.getMonthsElapsed(asOfDate);
        const totalMonths = this.usefulLife * 12;
        
        if (monthsElapsed >= totalMonths) {
            return this.acquisitionValue - this.residualValue;
        }

        switch (this.depreciationMethod) {
            case 'straight-line':
                return this.calculateStraightLineDepreciation(monthsElapsed);
            case 'declining-balance':
                return this.calculateDecliningBalanceDepreciation(monthsElapsed);
            case 'units-of-production':
                return this.calculateUnitsOfProductionDepreciation(monthsElapsed);
            default:
                return this.calculateStraightLineDepreciation(monthsElapsed);
        }
    }

    calculateStraightLineDepreciation(monthsElapsed) {
        const depreciableValue = this.acquisitionValue - this.residualValue;
        const monthlyDepreciation = depreciableValue / (this.usefulLife * 12);
        return monthlyDepreciation * monthsElapsed;
    }

    calculateDecliningBalanceDepreciation(monthsElapsed) {
        const rate = 2 / this.usefulLife; // Double declining balance
        let bookValue = this.acquisitionValue;
        
        for (let month = 0; month < monthsElapsed; month++) {
            const monthlyRate = rate / 12;
            const monthlyDepreciation = bookValue * monthlyRate;
            bookValue -= monthlyDepreciation;
            
            if (bookValue <= this.residualValue) {
                break;
            }
        }
        
        return this.acquisitionValue - bookValue;
    }

    calculateUnitsOfProductionDepreciation(unitsProduced) {
        const estimatedTotalUnits = this.estimatedTotalUnits || 100000;
        const depreciableValue = this.acquisitionValue - this.residualValue;
        const depreciationPerUnit = depreciableValue / estimatedTotalUnits;
        return depreciationPerUnit * unitsProduced;
    }

    getMonthsElapsed(asOfDate = new Date()) {
        const years = asOfDate.getFullYear() - this.acquisitionDate.getFullYear();
        const months = asOfDate.getMonth() - this.acquisitionDate.getMonth();
        return years * 12 + months;
    }

    getBookValue(asOfDate = new Date()) {
        const accumulatedDepreciation = this.calculateDepreciation(asOfDate);
        return Math.max(this.acquisitionValue - accumulatedDepreciation, this.residualValue);
    }

    addMaintenance(description, date, cost, vendor) {
        this.maintenanceHistory.push({
            id: Date.now(),
            description,
            date: new Date(date),
            cost,
            vendor,
            performedBy: window.appState?.settings?.auditor?.name || 'System'
        });
        this.lastMaintenanceDate = new Date(date);
        this.lastUpdated = new Date();
    }

    recordMovement(fromLocation, toLocation, reason, authorizedBy) {
        this.movementHistory.push({
            id: Date.now(),
            fromLocation,
            toLocation,
            reason,
            authorizedBy,
            date: new Date(),
            recordedBy: window.appState?.settings?.auditor?.name || 'System'
        });
        this.location = toLocation;
        this.lastUpdated = new Date();
    }

    updateStatus(newStatus, reason = '') {
        this.status = newStatus;
        this.movementHistory.push({
            id: Date.now(),
            action: 'status_change',
            oldStatus: this.status,
            newStatus,
            reason,
            date: new Date(),
            recordedBy: window.appState?.settings?.auditor?.name || 'System'
        });
        this.lastUpdated = new Date();
    }

    isFullyDepreciated() {
        return this.getBookValue() <= this.residualValue;
    }

    needsMaintenance() {
        if (!this.lastMaintenanceDate) return true;
        
        const maintenanceInterval = this.getMaintenanceInterval();
        const daysSinceLastMaintenance = (new Date() - this.lastMaintenanceDate) / (1000 * 60 * 60 * 24);
        
        return daysSinceLastMaintenance > maintenanceInterval;
    }

    getMaintenanceInterval() {
        const intervals = {
            'equipos-computo': 180, // 6 months
            'vehiculos': 90, // 3 months
            'maquinaria': 30, // 1 month
            'default': 365 // 1 year
        };
        return intervals[this.category] || intervals.default;
    }

    exportToJSON() {
        return JSON.stringify(this, null, 2);
    }

    static fromJSON(jsonString) {
        const data = JSON.parse(jsonString);
        return new FixedAsset(data);
    }
}

// Asset inventory management
class AssetInventory {
    constructor() {
        this.assets = [];
        this.locations = [];
        this.departments = [];
        this.lastInventoryDate = null;
    }

    addAsset(assetData) {
        const asset = new FixedAsset(assetData);
        this.assets.push(asset);
        return asset;
    }

    removeAsset(assetId) {
        this.assets = this.assets.filter(asset => asset.id !== assetId);
    }

    findAsset(criteria) {
        return this.assets.find(asset => {
            return Object.keys(criteria).every(key => {
                return asset[key] === criteria[key];
            });
        });
    }

    searchAssets(query) {
        const searchFields = ['code', 'description', 'brand', 'model', 'serialNumber'];
        const lowerQuery = query.toLowerCase();
        
        return this.assets.filter(asset => {
            return searchFields.some(field => {
                return asset[field] && asset[field].toLowerCase().includes(lowerQuery);
            });
        });
    }

    filterAssets(filters) {
        return this.assets.filter(asset => {
            return Object.keys(filters).every(key => {
                if (!filters[key]) return true;
                return asset[key] === filters[key];
            });
        });
    }

    getAssetsByLocation(location) {
        return this.assets.filter(asset => asset.location === location);
    }

    getAssetsByDepartment(department) {
        return this.assets.filter(asset => asset.department === department);
    }

    getAssetsByCategory(category) {
        return this.assets.filter(asset => asset.category === category);
    }

    getAssetsNeedingMaintenance() {
        return this.assets.filter(asset => asset.needsMaintenance());
    }

    getFullyDepreciatedAssets() {
        return this.assets.filter(asset => asset.isFullyDepreciated());
    }

    getTotalValue() {
        return this.assets.reduce((total, asset) => total + asset.acquisitionValue, 0);
    }

    getTotalBookValue(asOfDate = new Date()) {
        return this.assets.reduce((total, asset) => total + asset.getBookValue(asOfDate), 0);
    }

    getTotalDepreciation(asOfDate = new Date()) {
        return this.assets.reduce((total, asset) => total + asset.calculateDepreciation(asOfDate), 0);
    }

    generateInventoryReport(asOfDate = new Date()) {
        const report = {
            date: asOfDate,
            totalAssets: this.assets.length,
            totalValue: this.getTotalValue(),
            totalBookValue: this.getTotalBookValue(asOfDate),
            totalDepreciation: this.getTotalDepreciation(asOfDate),
            byCategory: {},
            byLocation: {},
            byStatus: {},
            needingMaintenance: this.getAssetsNeedingMaintenance().length,
            fullyDepreciated: this.getFullyDepreciatedAssets().length
        };

        // Group by category
        this.assets.forEach(asset => {
            const category = asset.category;
            if (!report.byCategory[category]) {
                report.byCategory[category] = {
                    count: 0,
                    value: 0,
                    bookValue: 0,
                    depreciation: 0
                };
            }
            report.byCategory[category].count++;
            report.byCategory[category].value += asset.acquisitionValue;
            report.byCategory[category].bookValue += asset.getBookValue(asOfDate);
            report.byCategory[category].depreciation += asset.calculateDepreciation(asOfDate);
        });

        // Group by location
        this.assets.forEach(asset => {
            const location = asset.location || 'Sin ubicación';
            if (!report.byLocation[location]) {
                report.byLocation[location] = {
                    count: 0,
                    value: 0,
                    bookValue: 0
                };
            }
            report.byLocation[location].count++;
            report.byLocation[location].value += asset.acquisitionValue;
            report.byLocation[location].bookValue += asset.getBookValue(asOfDate);
        });

        // Group by status
        this.assets.forEach(asset => {
            const status = asset.status;
            if (!report.byStatus[status]) {
                report.byStatus[status] = {
                    count: 0,
                    value: 0,
                    bookValue: 0
                };
            }
            report.byStatus[status].count++;
            report.byStatus[status].value += asset.acquisitionValue;
            report.byStatus[status].bookValue += asset.getBookValue(asOfDate);
        });

        return report;
    }

    conductPhysicalInventory() {
        const inventorySession = {
            id: Date.now(),
            startDate: new Date(),
            assets: this.assets.map(asset => ({
                id: asset.id,
                code: asset.code,
                description: asset.description,
                expectedLocation: asset.location,
                actualLocation: null,
                condition: asset.condition,
                actualCondition: null,
                found: false,
                verified: false,
                notes: '',
                verifiedBy: null,
                verificationDate: null
            })),
            summary: {
                totalAssets: this.assets.length,
                assetsFound: 0,
                assetsNotFound: 0,
                assetsWithDiscrepancies: 0,
                completionPercentage: 0
            }
        };

        return inventorySession;
    }

    updateInventorySession(sessionId, assetId, verificationData) {
        // This would update the inventory session with verification data
        // Implementation depends on how sessions are stored
    }

    generateDepreciationSchedule(assetId, years = 5) {
        const asset = this.findAsset({id: assetId});
        if (!asset) return null;

        const schedule = [];
        const startDate = new Date(asset.acquisitionDate);
        
        for (let year = 0; year <= years; year++) {
            const asOfDate = new Date(startDate);
            asOfDate.setFullYear(startDate.getFullYear() + year);
            
            const accumulatedDepreciation = asset.calculateDepreciation(asOfDate);
            const bookValue = asset.getBookValue(asOfDate);
            const annualDepreciation = year === 0 ? 0 : asset.calculateDepreciation(asOfDate) - asset.calculateDepreciation(new Date(asOfDate.getFullYear() - 1, asOfDate.getMonth(), asOfDate.getDate()));
            
            schedule.push({
                year: year,
                date: asOfDate,
                beginningBookValue: year === 0 ? asset.acquisitionValue : schedule[year - 1].endingBookValue,
                annualDepreciation,
                accumulatedDepreciation,
                endingBookValue: bookValue
            });
        }

        return schedule;
    }

    exportInventory(format = 'json') {
        const data = {
            exportDate: new Date(),
            assets: this.assets,
            summary: this.generateInventoryReport()
        };

        switch (format) {
            case 'json':
                return JSON.stringify(data, null, 2);
            case 'csv':
                return this.generateCSV(this.assets);
            default:
                return data;
        }
    }

    generateCSV(assets) {
        const headers = [
            'Código', 'Descripción', 'Categoría', 'Marca', 'Modelo', 'Número de Serie',
            'Valor de Adquisición', 'Fecha de Adquisición', 'Proveedor', 'Ubicación',
            'Departamento', 'Responsable', 'Estado', 'Condición', 'Vida Útil',
            'Valor Residual', 'Depreciación Acumulada', 'Valor en Libros'
        ];

        const rows = assets.map(asset => [
            asset.code,
            asset.description,
            asset.category,
            asset.brand,
            asset.model,
            asset.serialNumber,
            asset.acquisitionValue,
            asset.acquisitionDate.toISOString().split('T')[0],
            asset.supplier,
            asset.location,
            asset.department,
            asset.responsible,
            asset.status,
            asset.condition,
            asset.usefulLife,
            asset.residualValue,
            asset.calculateDepreciation(),
            asset.getBookValue()
        ]);

        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }
}

// Asset barcode/QR code generation
class AssetCodeGenerator {
    static generateBarcode(assetCode) {
        // This would integrate with a barcode library
        return `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==`;
    }

    static generateQRCode(assetData) {
        // This would integrate with a QR code library
        const qrData = {
            code: assetData.code,
            description: assetData.description,
            location: assetData.location,
            lastUpdated: new Date().toISOString()
        };
        
        return `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==`;
    }
}

// Asset maintenance scheduler
class MaintenanceScheduler {
    constructor() {
        this.maintenanceSchedule = [];
        this.workOrders = [];
    }

    scheduleMaintenanceForAsset(assetId, maintenanceType, scheduledDate, description) {
        const workOrder = {
            id: Date.now(),
            assetId,
            maintenanceType, // preventive, corrective, predictive
            scheduledDate: new Date(scheduledDate),
            description,
            status: 'scheduled', // scheduled, in-progress, completed, cancelled
            priority: 'medium', // low, medium, high, urgent
            estimatedCost: 0,
            actualCost: 0,
            assignedTo: null,
            completedDate: null,
            notes: '',
            createdDate: new Date()
        };

        this.workOrders.push(workOrder);
        return workOrder;
    }

    getUpcomingMaintenance(days = 30) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + days);

        return this.workOrders.filter(order => {
            return order.status === 'scheduled' && 
                   order.scheduledDate <= futureDate &&
                   order.scheduledDate >= new Date();
        });
    }

    getOverdueMaintenance() {
        return this.workOrders.filter(order => {
            return order.status === 'scheduled' && order.scheduledDate < new Date();
        });
    }

    completeWorkOrder(workOrderId, actualCost, notes) {
        const workOrder = this.workOrders.find(order => order.id === workOrderId);
        if (workOrder) {
            workOrder.status = 'completed';
            workOrder.actualCost = actualCost;
            workOrder.notes = notes;
            workOrder.completedDate = new Date();
        }
    }
}

// Initialize asset inventory
const assetInventory = new AssetInventory();
const maintenanceScheduler = new MaintenanceScheduler();

// Export classes and instances
window.FixedAsset = FixedAsset;
window.AssetInventory = AssetInventory;
window.assetInventory = assetInventory;
window.AssetCodeGenerator = AssetCodeGenerator;
window.MaintenanceScheduler = MaintenanceScheduler;
window.maintenanceScheduler = maintenanceScheduler;

// Enhanced asset management functions
window.createAdvancedAsset = function(assetData) {
    const asset = assetInventory.addAsset(assetData);
    
    // Schedule initial maintenance if needed
    if (asset.category === 'vehiculos' || asset.category === 'maquinaria') {
        const maintenanceDate = new Date();
        maintenanceDate.setDate(maintenanceDate.getDate() + asset.getMaintenanceInterval());
        
        maintenanceScheduler.scheduleMaintenanceForAsset(
            asset.id,
            'preventive',
            maintenanceDate,
            'Mantenimiento preventivo programado'
        );
    }
    
    return asset;
};

window.performAssetInventory = function() {
    const inventorySession = assetInventory.conductPhysicalInventory();
    return inventorySession;
};

window.generateDepreciationReport = function(assetId) {
    const schedule = assetInventory.generateDepreciationSchedule(assetId);
    return schedule;
};

