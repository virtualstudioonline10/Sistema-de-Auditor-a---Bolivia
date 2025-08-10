// Audit Module - Specialized functionality for audit workpapers

const auditTemplates = {
    'caja-bancos': {
        sections: [
            'Arqueos de Caja',
            'Conciliaciones Bancarias',
            'Revisión de Corte',
            'Confirmación de Saldos',
            'Hallazgos y Observaciones'
        ],
        procedures: [
            'Verificar arqueos de caja al cierre del período',
            'Revisar conciliaciones bancarias mensuales',
            'Confirmar saldos con instituciones financieras',
            'Evaluar controles internos de efectivo'
        ]
    },
    'cuentas-cobrar': {
        sections: [
            'Análisis de Antigüedad',
            'Confirmación de Saldos',
            'Provisión de Incobrables',
            'Revisión de Corte',
            'Hallazgos y Observaciones'
        ],
        procedures: [
            'Preparar análisis de antigüedad de saldos',
            'Enviar confirmaciones a clientes',
            'Evaluar provisión por incobrables',
            'Revisar transacciones cercanas al cierre'
        ]
    },
    'inventarios': {
        sections: [
            'Observación de Inventario Físico',
            'Valoración de Inventarios',
            'Análisis de Movimientos',
            'Revisión de Obsolescencia',
            'Hallazgos y Observaciones'
        ],
        procedures: [
            'Observar toma física de inventarios',
            'Verificar métodos de valoración',
            'Analizar movimientos de inventario',
            'Evaluar provisión por obsolescencia'
        ]
    },
    'activos-fijos': {
        sections: [
            'Confirmación de Existencia',
            'Análisis de Adiciones',
            'Cálculo de Depreciación',
            'Revisión de Bajas',
            'Hallazgos y Observaciones'
        ],
        procedures: [
            'Verificar existencia física de activos',
            'Revisar adiciones del período',
            'Recalcular depreciación',
            'Verificar autorización de bajas'
        ]
    }
};

// Enhanced workpaper creation with templates
function createWorkpaperWithTemplate(area) {
    const template = auditTemplates[area];
    
    if (!template) {
        console.error('Template not found for area:', area);
        return;
    }

    const workpaper = {
        id: Date.now(),
        area: area,
        title: `Papel de Trabajo - ${getCategoryLabel(area)}`,
        sections: template.sections.map(section => ({
            title: section,
            content: '',
            completed: false
        })),
        procedures: template.procedures.map(procedure => ({
            description: procedure,
            performed: false,
            evidence: '',
            conclusion: ''
        })),
        findings: [],
        conclusion: '',
        reviewedBy: '',
        reviewDate: null,
        status: 'pending'
    };

    return workpaper;
}

// Advanced audit procedures tracking
class AuditProcedure {
    constructor(description, riskLevel = 'medium') {
        this.description = description;
        this.riskLevel = riskLevel;
        this.performed = false;
        this.evidence = '';
        this.workPerformed = '';
        this.conclusion = '';
        this.exception = null;
        this.followUp = null;
    }

    markAsPerformed(evidence, workPerformed, conclusion) {
        this.performed = true;
        this.evidence = evidence;
        this.workPerformed = workPerformed;
        this.conclusion = conclusion;
    }

    addException(description, impact, recommendation) {
        this.exception = {
            description,
            impact,
            recommendation,
            identified: new Date(),
            resolved: false
        };
    }

    addFollowUp(action, dueDate, responsible) {
        this.followUp = {
            action,
            dueDate,
            responsible,
            completed: false
        };
    }
}

// Audit findings management
class AuditFinding {
    constructor(title, description, riskLevel = 'medium') {
        this.id = Date.now();
        this.title = title;
        this.description = description;
        this.riskLevel = riskLevel; // low, medium, high, critical
        this.category = '';
        this.criteria = '';
        this.condition = '';
        this.cause = '';
        this.effect = '';
        this.recommendation = '';
        this.managementResponse = '';
        this.implementationDate = null;
        this.responsible = '';
        this.status = 'open'; // open, in-progress, resolved
        this.createdDate = new Date();
    }

    updateStatus(newStatus, comments = '') {
        this.status = newStatus;
        this.lastUpdated = new Date();
        this.comments = comments;
    }
}

// Risk assessment matrix
const riskMatrix = {
    calculateRisk: (probability, impact) => {
        const riskScore = probability * impact;
        if (riskScore >= 9) return 'critical';
        if (riskScore >= 6) return 'high';
        if (riskScore >= 3) return 'medium';
        return 'low';
    },
    
    getRiskColor: (riskLevel) => {
        const colors = {
            'critical': '#8B0000',
            'high': '#DC143C',
            'medium': '#FF8C00',
            'low': '#32CD32'
        };
        return colors[riskLevel] || '#808080';
    }
};

// Bolivia-specific audit requirements
const bolivianAuditStandards = {
    requiredDocuments: [
        'Estados Financieros',
        'Libro Mayor',
        'Inventarios Físicos',
        'Conciliaciones Bancarias',
        'Declaraciones Tributarias',
        'Contratos Significativos'
    ],
    
    taxRequirements: {
        'IT': 'Impuesto a las Transacciones',
        'IUE': 'Impuesto sobre las Utilidades de las Empresas',
        'RC-IVA': 'Régimen Complementario al IVA',
        'Patentes': 'Patentes Municipales'
    },
    
    mandatoryProcedures: [
        'Confirmación de saldos bancarios',
        'Inventario físico anual',
        'Revisión de transacciones con partes relacionadas',
        'Evaluación de contingencias tributarias',
        'Análisis de eventos posteriores'
    ]
};

// Sampling methods for audit procedures
class AuditSampling {
    static randomSampling(population, sampleSize) {
        const sample = [];
        const populationCopy = [...population];
        
        for (let i = 0; i < sampleSize && populationCopy.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * populationCopy.length);
            sample.push(populationCopy.splice(randomIndex, 1)[0]);
        }
        
        return sample;
    }
    
    static systematicSampling(population, sampleSize) {
        const interval = Math.floor(population.length / sampleSize);
        const sample = [];
        
        for (let i = 0; i < sampleSize; i++) {
            const index = i * interval;
            if (index < population.length) {
                sample.push(population[index]);
            }
        }
        
        return sample;
    }
    
    static stratifiedSampling(population, strataField, sampleSize) {
        const strata = {};
        
        // Group by strata
        population.forEach(item => {
            const strataValue = item[strataField];
            if (!strata[strataValue]) {
                strata[strataValue] = [];
            }
            strata[strataValue].push(item);
        });
        
        // Sample from each stratum
        const sample = [];
        const strataKeys = Object.keys(strata);
        const samplePerStrata = Math.ceil(sampleSize / strataKeys.length);
        
        strataKeys.forEach(key => {
            const strataSample = this.randomSampling(strata[key], samplePerStrata);
            sample.push(...strataSample);
        });
        
        return sample.slice(0, sampleSize);
    }
}

// Analytical procedures
class AnalyticalProcedures {
    static calculateRatios(financialData) {
        const ratios = {};
        
        // Liquidity ratios
        ratios.currentRatio = financialData.currentAssets / financialData.currentLiabilities;
        ratios.quickRatio = (financialData.currentAssets - financialData.inventory) / financialData.currentLiabilities;
        ratios.cashRatio = financialData.cash / financialData.currentLiabilities;
        
        // Efficiency ratios
        ratios.inventoryTurnover = financialData.costOfGoodsSold / financialData.inventory;
        ratios.receivablesTurnover = financialData.sales / financialData.accountsReceivable;
        ratios.assetTurnover = financialData.sales / financialData.totalAssets;
        
        // Profitability ratios
        ratios.grossMargin = (financialData.sales - financialData.costOfGoodsSold) / financialData.sales;
        ratios.netMargin = financialData.netIncome / financialData.sales;
        ratios.returnOnAssets = financialData.netIncome / financialData.totalAssets;
        ratios.returnOnEquity = financialData.netIncome / financialData.equity;
        
        return ratios;
    }
    
    static trendAnalysis(data, periods) {
        const trends = {};
        
        Object.keys(data[0]).forEach(key => {
            if (typeof data[0][key] === 'number') {
                const values = data.map(period => period[key]);
                const growth = values.map((value, index) => {
                    if (index === 0) return 0;
                    return ((value - values[index - 1]) / values[index - 1]) * 100;
                });
                
                trends[key] = {
                    values,
                    growth,
                    average: values.reduce((a, b) => a + b, 0) / values.length,
                    variance: this.calculateVariance(values)
                };
            }
        });
        
        return trends;
    }
    
    static calculateVariance(values) {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
        return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    }
    
    static regressionAnalysis(x, y) {
        const n = x.length;
        const sumX = x.reduce((a, b) => a + b, 0);
        const sumY = y.reduce((a, b) => a + b, 0);
        const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
        const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
        
        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;
        
        return { slope, intercept };
    }
}

// Export functions for use in main application
window.auditTemplates = auditTemplates;
window.createWorkpaperWithTemplate = createWorkpaperWithTemplate;
window.AuditProcedure = AuditProcedure;
window.AuditFinding = AuditFinding;
window.riskMatrix = riskMatrix;
window.bolivianAuditStandards = bolivianAuditStandards;
window.AuditSampling = AuditSampling;
window.AnalyticalProcedures = AnalyticalProcedures;

