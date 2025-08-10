// Enhanced Depreciation Module for Bolivia Audit System

// Depreciation calculation methods
const depreciationMethods = {
    'straight-line': 'Línea Recta',
    'declining-balance': 'Saldo Decreciente',
    'sum-of-years': 'Suma de Años Dígitos',
    'units-of-production': 'Unidades de Producción'
};

// Bolivia-specific depreciation rates (annual percentages)
const bolivianDepreciationRates = {
    'equipos-computo': 25, // 4 years
    'muebles': 10, // 10 years
    'vehiculos': 20, // 5 years
    'maquinaria': 12.5, // 8 years
    'construcciones': 2.5, // 40 years
    'herramientas': 25, // 4 years
    'equipos-oficina': 10 // 10 years
};

// Enhanced depreciation calculator
class DepreciationCalculator {
    static calculateStraightLine(asset, asOfDate = new Date()) {
        const acquisitionDate = new Date(asset.date);
        const monthsElapsed = this.getMonthsElapsed(acquisitionDate, asOfDate);
        const rate = bolivianDepreciationRates[asset.category] || 10;
        const annualDepreciation = asset.value * (rate / 100);
        const monthlyDepreciation = annualDepreciation / 12;
        const accumulatedDepreciation = Math.min(monthlyDepreciation * monthsElapsed, asset.value * 0.9);
        
        return {
            method: 'straight-line',
            annualRate: rate,
            annualDepreciation,
            monthlyDepreciation,
            monthsElapsed,
            accumulatedDepreciation,
            bookValue: Math.max(asset.value - accumulatedDepreciation, asset.value * 0.1),
            percentageDepreciated: (accumulatedDepreciation / asset.value) * 100
        };
    }

    static calculateDecliningBalance(asset, asOfDate = new Date()) {
        const acquisitionDate = new Date(asset.date);
        const yearsElapsed = this.getYearsElapsed(acquisitionDate, asOfDate);
        const rate = (bolivianDepreciationRates[asset.category] || 10) * 2; // Double declining
        let bookValue = asset.value;
        let totalDepreciation = 0;

        for (let year = 0; year < yearsElapsed; year++) {
            const yearlyDepreciation = bookValue * (rate / 100);
            const maxDepreciation = asset.value * 0.9 - totalDepreciation;
            const actualDepreciation = Math.min(yearlyDepreciation, maxDepreciation);
            
            totalDepreciation += actualDepreciation;
            bookValue = asset.value - totalDepreciation;
            
            if (totalDepreciation >= asset.value * 0.9) break;
        }

        return {
            method: 'declining-balance',
            annualRate: rate,
            yearsElapsed,
            accumulatedDepreciation: totalDepreciation,
            bookValue: Math.max(bookValue, asset.value * 0.1),
            percentageDepreciated: (totalDepreciation / asset.value) * 100
        };
    }

    static getMonthsElapsed(fromDate, toDate) {
        const years = toDate.getFullYear() - fromDate.getFullYear();
        const months = toDate.getMonth() - fromDate.getMonth();
        return Math.max(0, years * 12 + months);
    }

    static getYearsElapsed(fromDate, toDate) {
        return Math.max(0, toDate.getFullYear() - fromDate.getFullYear());
    }
}

// Depreciation report generator
class DepreciationReportGenerator {
    static generateAssetDepreciationReport(asset, years = 10) {
        const report = {
            asset: asset,
            method: 'straight-line',
            schedule: []
        };

        for (let year = 0; year <= years; year++) {
            const asOfDate = new Date(asset.date);
            asOfDate.setFullYear(asOfDate.getFullYear() + year);
            
            const calculation = DepreciationCalculator.calculateStraightLine(asset, asOfDate);
            const previousYear = year > 0 ? report.schedule[year - 1] : null;
            
            report.schedule.push({
                year: year,
                date: asOfDate,
                beginningBookValue: year === 0 ? asset.value : previousYear.endingBookValue,
                annualDepreciation: year === 0 ? 0 : calculation.accumulatedDepreciation - (previousYear ? previousYear.accumulatedDepreciation : 0),
                accumulatedDepreciation: calculation.accumulatedDepreciation,
                endingBookValue: calculation.bookValue
            });
        }

        return report;
    }

    static generateBatchDepreciationReport(assets, asOfDate = new Date()) {
        const calculations = assets.map(asset => {
            const calculation = DepreciationCalculator.calculateStraightLine(asset, asOfDate);
            return {
                asset,
                ...calculation
            };
        });

        const summary = {
            totalAssets: assets.length,
            totalAcquisitionValue: calculations.reduce((sum, calc) => sum + calc.asset.value, 0),
            totalAccumulatedDepreciation: calculations.reduce((sum, calc) => sum + calc.accumulatedDepreciation, 0),
            totalBookValue: calculations.reduce((sum, calc) => sum + calc.bookValue, 0)
        };

        return {
            asOfDate,
            summary,
            calculations
        };
    }
}

// Tax depreciation calculator for Bolivia
class BolivianTaxDepreciation {
    static calculateTaxDepreciation(asset, asOfDate = new Date()) {
        // Bolivia uses straight-line method for tax purposes
        const calculation = DepreciationCalculator.calculateStraightLine(asset, asOfDate);
        
        // Apply minimum and maximum depreciation limits
        const minBookValue = asset.value * 0.1; // 10% minimum book value
        const maxDepreciation = asset.value * 0.9; // 90% maximum depreciation
        
        return {
            ...calculation,
            taxDepreciation: Math.min(calculation.accumulatedDepreciation, maxDepreciation),
            minBookValue,
            isFullyDepreciatedForTax: calculation.accumulatedDepreciation >= maxDepreciation
        };
    }

    static generateTaxDepreciationSchedule(asset, years = 10) {
        const schedule = [];
        
        for (let year = 1; year <= years; year++) {
            const asOfDate = new Date(asset.date);
            asOfDate.setFullYear(asOfDate.getFullYear() + year);
            
            const calculation = this.calculateTaxDepreciation(asset, asOfDate);
            const rate = bolivianDepreciationRates[asset.category] || 10;
            const annualDepreciation = asset.value * (rate / 100);
            
            schedule.push({
                year,
                date: asOfDate,
                rate: rate + '%',
                annualDepreciation: Math.min(annualDepreciation, asset.value * 0.9 - (year - 1) * annualDepreciation),
                accumulatedDepreciation: calculation.taxDepreciation,
                bookValue: calculation.bookValue,
                isFullyDepreciated: calculation.isFullyDepreciatedForTax
            });
            
            if (calculation.isFullyDepreciatedForTax) break;
        }
        
        return schedule;
    }
}

// Depreciation analysis tools
class DepreciationAnalysis {
    static analyzeDepreciationTrends(assets) {
        const currentYear = new Date().getFullYear();
        const trends = {
            byCategory: {},
            byYear: {},
            totalTrends: {
                acquisitionValue: 0,
                bookValue: 0,
                accumulatedDepreciation: 0
            }
        };

        assets.forEach(asset => {
            const calculation = DepreciationCalculator.calculateStraightLine(asset);
            const acquisitionYear = new Date(asset.date).getFullYear();
            
            // By category analysis
            if (!trends.byCategory[asset.category]) {
                trends.byCategory[asset.category] = {
                    count: 0,
                    acquisitionValue: 0,
                    bookValue: 0,
                    accumulatedDepreciation: 0,
                    averageAge: 0
                };
            }
            
            trends.byCategory[asset.category].count++;
            trends.byCategory[asset.category].acquisitionValue += asset.value;
            trends.byCategory[asset.category].bookValue += calculation.bookValue;
            trends.byCategory[asset.category].accumulatedDepreciation += calculation.accumulatedDepreciation;
            trends.byCategory[asset.category].averageAge += currentYear - acquisitionYear;
            
            // By year analysis
            if (!trends.byYear[acquisitionYear]) {
                trends.byYear[acquisitionYear] = {
                    count: 0,
                    acquisitionValue: 0,
                    currentBookValue: 0
                };
            }
            
            trends.byYear[acquisitionYear].count++;
            trends.byYear[acquisitionYear].acquisitionValue += asset.value;
            trends.byYear[acquisitionYear].currentBookValue += calculation.bookValue;
            
            // Total trends
            trends.totalTrends.acquisitionValue += asset.value;
            trends.totalTrends.bookValue += calculation.bookValue;
            trends.totalTrends.accumulatedDepreciation += calculation.accumulatedDepreciation;
        });

        // Calculate averages
        Object.keys(trends.byCategory).forEach(category => {
            const cat = trends.byCategory[category];
            cat.averageAge = cat.averageAge / cat.count;
            cat.depreciationRate = (cat.accumulatedDepreciation / cat.acquisitionValue) * 100;
        });

        return trends;
    }

    static identifyDepreciationAnomalies(assets) {
        const anomalies = [];
        
        assets.forEach(asset => {
            const calculation = DepreciationCalculator.calculateStraightLine(asset);
            const expectedRate = bolivianDepreciationRates[asset.category] || 10;
            const actualRate = (calculation.accumulatedDepreciation / asset.value) * 100;
            
            // Check for over-depreciation
            if (calculation.accumulatedDepreciation > asset.value * 0.9) {
                anomalies.push({
                    type: 'over-depreciation',
                    asset,
                    issue: 'Activo depreciado más del 90%',
                    recommendation: 'Revisar si el activo debe ser dado de baja'
                });
            }
            
            // Check for assets with no depreciation
            if (calculation.accumulatedDepreciation === 0 && calculation.monthsElapsed > 12) {
                anomalies.push({
                    type: 'no-depreciation',
                    asset,
                    issue: 'Activo sin depreciación después de un año',
                    recommendation: 'Verificar fecha de adquisición y cálculo de depreciación'
                });
            }
            
            // Check for unusual depreciation rates
            const rateDifference = Math.abs(actualRate - expectedRate);
            if (rateDifference > expectedRate * 0.2) { // 20% variance
                anomalies.push({
                    type: 'unusual-rate',
                    asset,
                    issue: `Tasa de depreciación inusual: ${actualRate.toFixed(2)}% vs esperado ${expectedRate}%`,
                    recommendation: 'Revisar método y parámetros de depreciación'
                });
            }
        });
        
        return anomalies;
    }
}

// Export classes for use in main application
window.DepreciationCalculator = DepreciationCalculator;
window.DepreciationReportGenerator = DepreciationReportGenerator;
window.BolivianTaxDepreciation = BolivianTaxDepreciation;
window.DepreciationAnalysis = DepreciationAnalysis;
window.depreciationMethods = depreciationMethods;
window.bolivianDepreciationRates = bolivianDepreciationRates;