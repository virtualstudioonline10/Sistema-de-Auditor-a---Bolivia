import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

// Report generation functions
window.generateAuditReport = function(format) {
    if (!window.appState) {
        console.error("appState is not available");
        return;
    }
    // Safely get period value, fallback to current year if selector not present
    const periodEl = document.getElementById('period-select');
    const reportPeriod = periodEl ? periodEl.value : (new Date()).getFullYear();
    const reportData = {
        title: 'Informe de Auditoría',
        company: window.appState.settings.company,
        auditor: window.appState.settings.auditor,
        period: reportPeriod,
        date: new Date(),
        workpapers: window.appState.workpapers,
        findings: window.appState.findings,
        assets: window.appState.assets
    };

    if (format === 'pdf') {
        generateAuditReportPDF(reportData);
    } else if (format === 'excel') {
        generateAuditReportExcel(reportData);
    }
};

window.generateAssetsReport = function(format) {
    if (!window.appState) {
        console.error("appState is not available");
        return;
    }
    const reportData = {
        title: 'Inventario de Activos Fijos',
        company: window.appState.settings.company,
        auditor: window.appState.settings.auditor,
        date: new Date(),
        assets: window.appState.assets,
        summary: calculateAssetsSummary()
    };

    if (format === 'pdf') {
        generateAssetsReportPDF(reportData);
    } else if (format === 'excel') {
        generateAssetsReportExcel(reportData);
    }
};

window.generateWorkpapersReport = function(format) {
    if (!window.appState) {
        console.error("appState is not available");
        return;
    }
    const reportData = {
        title: 'Papeles de Trabajo',
        company: window.appState.settings.company,
        auditor: window.appState.settings.auditor,
        date: new Date(),
        workpapers: window.appState.workpapers
    };

    if (format === 'pdf') {
        generateWorkpapersReportPDF(reportData);
    } else if (format === 'excel') {
        generateWorkpapersReportExcel(reportData);
    }
};

window.generateFindingsReport = function(format) {
    if (!window.appState) {
        console.error("appState is not available");
        return;
    }
    const reportData = {
        title: 'Hallazgos de Auditoría',
        company: window.appState.settings.company,
        auditor: window.appState.settings.auditor,
        date: new Date(),
        findings: window.appState.findings
    };

    if (format === 'pdf') {
        generateFindingsReportPDF(reportData);
    } else if (format === 'excel') {
        generateFindingsReportExcel(reportData);
    }
};

// Enhanced Cedula Sumaria report generation functions
window.generateCedulasSummaryPDF = function(reportData) {
    try {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) {
            showNotification('Librería PDF no disponible', 'error');
            return;
        }

        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(20);
        doc.text('REPORTE DE CÉDULAS SUMARIAS', 20, 25);
        
        // Company info
        doc.setFontSize(12);
        doc.text(`Empresa: ${reportData.company?.name || 'Sin especificar'}`, 20, 40);
        doc.text(`NIT: ${reportData.company?.nit || 'Sin especificar'}`, 20, 50);
        doc.text(`Generado por: ${reportData.auditor?.name || 'Usuario'}`, 20, 60);
        doc.text(`Fecha: ${formatDate(reportData.date)}`, 20, 70);
        
        // Executive Summary
        let yPosition = 90;
        doc.setFontSize(16);
        doc.text('RESUMEN EJECUTIVO', 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(12);
        doc.text(`Total de Cédulas Sumarias: ${reportData.summary.totalCedulas}`, 20, yPosition);
        yPosition += 10;
        doc.text(`Valor Total de Saldos Finales: Bs ${reportData.summary.totalFinalBalance.toLocaleString()}`, 20, yPosition);
        yPosition += 20;
        
        // Summary by Area
        doc.setFontSize(14);
        doc.text('RESUMEN POR ÁREA', 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(10);
        doc.text('Área', 20, yPosition);
        doc.text('Cantidad', 80, yPosition);
        doc.text('Saldo Total (Bs)', 130, yPosition);
        yPosition += 5;
        doc.line(20, yPosition, 180, yPosition);
        yPosition += 8;
        
        Object.entries(reportData.summary.byArea).forEach(([area, data]) => {
            if (yPosition > 250) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.text(area, 20, yPosition);
            doc.text(data.count.toString(), 80, yPosition);
            doc.text(data.totalBalance.toLocaleString(), 130, yPosition);
            yPosition += 8;
        });
        
        yPosition += 15;
        
        // Detailed list of cedulas
        if (yPosition > 220) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(14);
        doc.text('DETALLE DE CÉDULAS SUMARIAS', 20, yPosition);
        yPosition += 20;
        
        reportData.cedulas.forEach((cedula, index) => {
            if (yPosition > 240) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.setFontSize(12);
            doc.text(`${index + 1}. ${cedula.title}`, 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.text(`Área: ${getCedulaAreaLabel(cedula.area)}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Período: ${cedula.period}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Saldo Final: Bs ${(cedula.finalBalance || 0).toLocaleString()}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Fecha Preparación: ${formatDate(cedula.preparationDate)}`, 25, yPosition);
            yPosition += 6;
            
            const conclusionLines = doc.splitTextToSize(`Conclusión: ${cedula.conclusions.substring(0, 150)}${cedula.conclusions.length > 150 ? '...' : ''}`, 160);
            doc.text(conclusionLines, 25, yPosition);
            yPosition += conclusionLines.length * 5 + 10;
        });
        
        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${pageCount}`, 20, 280);
            doc.text(`Sistema de Auditoría Bolivia`, 150, 280);
        }
        
        doc.save(`Reporte_Cedulas_Sumarias_${new Date().toISOString().split('T')[0]}.pdf`);
        
        if (window.appState) {
            window.appState.addAuditTrail('CEDULAS_SUMMARY_PDF_EXPORTED', `PDF summary exported for ${reportData.summary.totalCedulas} cedulas`);
        }
        
        showNotification('Reporte PDF generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating PDF summary:', error);
        showNotification('Error al generar reporte PDF', 'error');
    }
};

window.generateCedulasSummaryExcel = function(reportData) {
    try {
        const XLSX = window.XLSX;
        if (!XLSX) {
            showNotification('Librería Excel no disponible', 'error');
            return;
        }

        const wb = XLSX.utils.book_new();
        
        // Summary sheet
        const summaryData = [
            ['REPORTE DE CÉDULAS SUMARIAS'],
            [],
            ['Empresa:', reportData.company?.name || 'Sin especificar'],
            ['NIT:', reportData.company?.nit || 'Sin especificar'],
            ['Generado por:', reportData.auditor?.name || 'Usuario'],
            ['Fecha:', formatDate(reportData.date)],
            [],
            ['RESUMEN EJECUTIVO'],
            ['Total de Cédulas:', reportData.summary.totalCedulas],
            ['Valor Total Saldos Finales:', reportData.summary.totalFinalBalance],
            [],
            ['RESUMEN POR ÁREA'],
            ['Área', 'Cantidad', 'Saldo Total (Bs)']
        ];
        
        Object.entries(reportData.summary.byArea).forEach(([area, data]) => {
            summaryData.push([area, data.count, data.totalBalance]);
        });
        
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
        summaryWs['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
        
        // Detailed cedulas sheet
        const detailData = [
            ['ID', 'Título', 'Área', 'Período', 'Saldo Inicial (Bs)', 'Saldo Final (Bs)', 'Variación (Bs)', 'Fecha Preparación', 'Preparado Por', 'Conclusiones']
        ];
        
        reportData.cedulas.forEach(cedula => {
            const variation = (cedula.finalBalance || 0) - (cedula.initialBalance || 0);
            detailData.push([
                cedula.id,
                cedula.title,
                getCedulaAreaLabel(cedula.area),
                cedula.period,
                cedula.initialBalance || 0,
                cedula.finalBalance || 0,
                variation,
                formatDate(cedula.preparationDate),
                cedula.preparedBy,
                cedula.conclusions
            ]);
        });
        
        const detailWs = XLSX.utils.aoa_to_sheet(detailData);
        detailWs['!cols'] = [
            { wch: 10 }, { wch: 30 }, { wch: 20 }, { wch: 15 },
            { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 12 },
            { wch: 15 }, { wch: 50 }
        ];
        XLSX.utils.book_append_sheet(wb, detailWs, 'Detalle Completo');
        
        // Analysis by Period sheet
        const periodData = [
            ['ANÁLISIS POR PERÍODO'],
            [],
            ['Período', 'Cantidad de Cédulas', 'Saldo Total (Bs)', 'Promedio por Cédula (Bs)']
        ];
        
        Object.entries(reportData.summary.byPeriod).forEach(([period, data]) => {
            const average = data.count > 0 ? data.totalBalance / data.count : 0;
            periodData.push([period, data.count, data.totalBalance, average]);
        });
        
        const periodWs = XLSX.utils.aoa_to_sheet(periodData);
        periodWs['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, periodWs, 'Por Período');
        
        // Individual cedulas sheets (first 10 only to avoid too many sheets)
        const maxIndividualSheets = Math.min(10, reportData.cedulas.length);
        for (let i = 0; i < maxIndividualSheets; i++) {
            const cedula = reportData.cedulas[i];
            const individualData = [
                [cedula.title.toUpperCase()],
                [],
                ['Empresa:', reportData.company?.name || 'Sin especificar'],
                ['Área/Rubro:', getCedulaAreaLabel(cedula.area)],
                ['Período:', cedula.period],
                ['Fecha Preparación:', formatDate(cedula.preparationDate)],
                ['Preparado por:', cedula.preparedBy],
                [],
                ['SALDOS Y MOVIMIENTOS'],
                ['Concepto', 'Importe (Bs)'],
                ['Saldo Inicial', cedula.initialBalance || 0],
                ['Total Cargos', cedula.totalDebits || 0],
                ['Total Abonos', cedula.totalCredits || 0],
                ['Ajustes de Debe', cedula.debitAdjustments || 0],
                ['Ajustes de Haber', cedula.creditAdjustments || 0],
                ['Saldo Final', cedula.finalBalance || 0],
                [],
                ['CONCLUSIONES'],
                [cedula.conclusions]
            ];
            
            if (cedula.adjustmentsDescription) {
                individualData.splice(-2, 0, ['AJUSTES'], [cedula.adjustmentsDescription], []);
            }
            
            if (cedula.references) {
                individualData.push([], ['REFERENCIAS'], [cedula.references]);
            }
            
            if (cedula.observations) {
                individualData.push([], ['OBSERVACIONES'], [cedula.observations]);
            }
            
            const individualWs = XLSX.utils.aoa_to_sheet(individualData);
            individualWs['!cols'] = [{ wch: 25 }, { wch: 20 }];
            
            const sheetName = `Cedula ${i + 1}`.substring(0, 31); // Excel sheet name limit
            XLSX.utils.book_append_sheet(wb, individualWs, sheetName);
        }
        
        XLSX.writeFile(wb, `Reporte_Cedulas_Sumarias_${new Date().toISOString().split('T')[0]}.xlsx`);
        
        if (window.appState) {
            window.appState.addAuditTrail('CEDULAS_SUMMARY_EXCEL_EXPORTED', `Excel summary exported for ${reportData.summary.totalCedulas} cedulas`);
        }
        
        showNotification('Reporte Excel generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating Excel summary:', error);
        showNotification('Error al generar reporte Excel', 'error');
    }
};

// Cedula Sumaria report generation functions
window.generateCedulaPDF = function(cedula) {
    try {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) {
            showNotification('Librería PDF no disponible', 'error');
            return;
        }

        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(18);
        doc.text('CÉDULA SUMARIA DE AUDITORÍA', 20, 25);
        
        // Company info
        const company = window.appState.getCurrentCompany();
        doc.setFontSize(12);
        doc.text(`Empresa: ${company?.name || 'Sin especificar'}`, 20, 40);
        doc.text(`NIT: ${company?.nit || 'Sin especificar'}`, 20, 50);
        
        // Cedula info
        doc.setFontSize(14);
        doc.text(cedula.title, 20, 70);
        
        doc.setFontSize(10);
        doc.text(`Período: ${cedula.period}`, 20, 85);
        doc.text(`Área/Rubro: ${getCedulaAreaLabel(cedula.area)}`, 20, 95);
        doc.text(`Fecha de Preparación: ${formatDate(cedula.preparationDate)}`, 20, 105);
        doc.text(`Preparado por: ${cedula.preparedBy}`, 20, 115);
        
        // Balances table
        let yPosition = 135;
        doc.setFontSize(12);
        doc.text('SALDOS Y MOVIMIENTOS', 20, yPosition);
        
        yPosition += 15;
        doc.setFontSize(10);
        
        const tableData = [
            ['Concepto', 'Importe (Bs)'],
            ['Saldo Inicial', (cedula.initialBalance || 0).toLocaleString()],
            ['Total Cargos', (cedula.totalDebits || 0).toLocaleString()],
            ['Total Abonos', (cedula.totalCredits || 0).toLocaleString()],
            ['Ajustes de Debe', (cedula.debitAdjustments || 0).toLocaleString()],
            ['Ajustes de Haber', (cedula.creditAdjustments || 0).toLocaleString()],
            ['Saldo Final', (cedula.finalBalance || 0).toLocaleString()]
        ];
        
        tableData.forEach((row, index) => {
            if (index === 0 || index === tableData.length - 1) {
                doc.setFontSize(10);
                doc.setFont(undefined, 'bold');
            } else {
                doc.setFont(undefined, 'normal');
            }
            
            doc.text(row[0], 20, yPosition);
            doc.text(row[1], 120, yPosition, { align: 'right' });
            
            if (index === 0 || index === tableData.length - 1) {
                doc.line(20, yPosition + 2, 120, yPosition + 2);
            }
            
            yPosition += 12;
        });
        
        // Adjustments
        if (cedula.adjustmentsDescription) {
            yPosition += 10;
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text('DESCRIPCIÓN DE AJUSTES', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const adjustmentLines = doc.splitTextToSize(cedula.adjustmentsDescription, 170);
            doc.text(adjustmentLines, 20, yPosition);
            yPosition += adjustmentLines.length * 5 + 10;
        }
        
        // Conclusions
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('CONCLUSIONES', 20, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        const conclusionLines = doc.splitTextToSize(cedula.conclusions, 170);
        doc.text(conclusionLines, 20, yPosition);
        yPosition += conclusionLines.length * 5 + 10;
        
        // References
        if (cedula.references) {
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text('REFERENCIAS A CÉDULAS ANALÍTICAS', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const referenceLines = doc.splitTextToSize(cedula.references, 170);
            doc.text(referenceLines, 20, yPosition);
            yPosition += referenceLines.length * 5 + 10;
        }
        
        // Observations
        if (cedula.observations) {
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text('OBSERVACIONES ADICIONALES', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const observationLines = doc.splitTextToSize(cedula.observations, 170);
            doc.text(observationLines, 20, yPosition);
        }
        
        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${pageCount}`, 20, 280);
            doc.text(`Generado: ${new Date().toLocaleDateString('es-BO')}`, 150, 280);
        }
        
        doc.save(`Cedula_Sumaria_${cedula.area}_${new Date().toISOString().split('T')[0]}.pdf`);
        
        if (window.appState) {
            window.appState.addAuditTrail('CEDULA_PDF_EXPORTED', `PDF exported: ${cedula.title}`);
        }
        
        showNotification('PDF generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating PDF:', error);
        showNotification('Error al generar PDF', 'error');
    }
};

window.generateCedulaExcel = function(cedula) {
    try {
        const XLSX = window.XLSX;
        if (!XLSX) {
            showNotification('Librería Excel no disponible', 'error');
            return;
        }

        const wb = XLSX.utils.book_new();
        
        // Create main sheet
        const company = window.appState?.getCurrentCompany();
        
        const wsData = [
            ['CÉDULA SUMARIA DE AUDITORÍA'],
            [],
            ['Empresa:', company?.name || 'Sin especificar'],
            ['NIT:', company?.nit || 'Sin especificar'],
            ['Título:', cedula.title],
            ['Área/Rubro:', getCedulaAreaLabel(cedula.area)],
            ['Período:', cedula.period],
            ['Fecha Preparación:', formatDate(cedula.preparationDate)],
            ['Preparado por:', cedula.preparedBy],
            [],
            ['SALDOS Y MOVIMIENTOS'],
            ['Concepto', 'Importe (Bs)'],
            ['Saldo Inicial', cedula.initialBalance || 0],
            ['Total Cargos', cedula.totalDebits || 0],
            ['Total Abonos', cedula.totalCredits || 0],
            ['Ajustes de Debe', cedula.debitAdjustments || 0],
            ['Ajustes de Haber', cedula.creditAdjustments || 0],
            ['Saldo Final', cedula.finalBalance || 0],
            [],
            ['DESCRIPCIÓN DE AJUSTES'],
            [cedula.adjustmentsDescription || 'Sin ajustes'],
            [],
            ['CONCLUSIONES'],
            [cedula.conclusions],
            [],
            ['REFERENCIAS A CÉDULAS ANALÍTICAS'],
            [cedula.references || 'Sin referencias'],
            [],
            ['OBSERVACIONES ADICIONALES'],
            [cedula.observations || 'Sin observaciones']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        
        // Set column widths
        ws['!cols'] = [
            { wch: 25 },  // Column A
            { wch: 20 }   // Column B
        ];
        
        // Style headers
        const headerStyle = {
            font: { bold: true, sz: 14 },
            alignment: { horizontal: 'center' }
        };
        
        const sectionStyle = {
            font: { bold: true, sz: 12 }
        };
        
        // Apply styles (basic formatting)
        if (ws['A1']) ws['A1'].s = headerStyle;
        if (ws['A11']) ws['A11'].s = sectionStyle;
        if (ws['A20']) ws['A20'].s = sectionStyle;
        if (ws['A23']) ws['A23'].s = sectionStyle;
        if (ws['A26']) ws['A26'].s = sectionStyle;
        if (ws['A29']) ws['A29'].s = sectionStyle;
        
        XLSX.utils.book_append_sheet(wb, ws, 'Cédula Sumaria');
        
        // Create summary sheet
        const summaryData = [
            ['RESUMEN EJECUTIVO'],
            [],
            ['Área:', getCedulaAreaLabel(cedula.area)],
            ['Período:', cedula.period],
            ['Saldo Final:', cedula.finalBalance || 0],
            ['Variación:', (cedula.finalBalance || 0) - (cedula.initialBalance || 0)],
            ['% Variación:', cedula.initialBalance ? (((cedula.finalBalance || 0) - (cedula.initialBalance || 0)) / (cedula.initialBalance || 1) * 100).toFixed(2) + '%' : '0%'],
            [],
            ['INDICADORES'],
            ['Total Movimientos:', (cedula.totalDebits || 0) + (cedula.totalCredits || 0)],
            ['Total Ajustes:', (cedula.debitAdjustments || 0) + (cedula.creditAdjustments || 0)],
            [],
            ['CONCLUSIÓN PRINCIPAL'],
            [cedula.conclusions.substring(0, 100) + (cedula.conclusions.length > 100 ? '...' : '')]
        ];
        
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
        summaryWs['!cols'] = [{ wch: 20 }, { wch: 25 }];
        
        if (summaryWs['A1']) summaryWs['A1'].s = headerStyle;
        if (summaryWs['A9']) summaryWs['A9'].s = sectionStyle;
        if (summaryWs['A13']) summaryWs['A13'].s = sectionStyle;
        
        XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
        
        XLSX.writeFile(wb, `Cedula_Sumaria_${cedula.area}_${formatDate(cedula.preparationDate)}.xlsx`);
        
        if (window.appState) {
            window.appState.addAuditTrail('CEDULA_EXCEL_EXPORTED', `Excel exported: ${cedula.title}`);
        }
        
        showNotification('Archivo Excel generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating Excel:', error);
        showNotification('Error al generar archivo Excel', 'error');
    }
};

// Analitica report generation functions
window.generateAnaliticaPDF = function(analitica) {
    try {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) {
            showNotification('Librería PDF no disponible', 'error');
            return;
        }

        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(18);
        doc.text('CÉDULA ANALÍTICA DE AUDITORÍA', 20, 25);
        
        // Company info
        const company = window.appState.getCurrentCompany();
        doc.setFontSize(12);
        doc.text(`Empresa: ${company?.name || 'Sin especificar'}`, 20, 40);
        doc.text(`NIT: ${company?.nit || 'Sin especificar'}`, 20, 50);
        
        // Analitica info
        doc.setFontSize(14);
        doc.text(analitica.title, 20, 70);
        
        doc.setFontSize(10);
        doc.text(`Período: ${analitica.period}`, 20, 85);
        doc.text(`Área/Rubro: ${getCedulaAreaLabel(analitica.area)}`, 20, 95);
        doc.text(`Código de Referencia: ${analitica.referenceCode || 'Sin código'}`, 20, 105);
        doc.text(`Fecha de Preparación: ${formatDate(analitica.preparationDate)}`, 20, 115);
        doc.text(`Preparado por: ${analitica.preparedBy}`, 20, 125);
        
        // Transactions summary
        let yPosition = 145;
        doc.setFontSize(12);
        doc.text('RESUMEN DE TRANSACCIONES', 20, yPosition);
        
        yPosition += 15;
        doc.setFontSize(10);
        
        if (analitica.transactions && analitica.transactions.length > 0) {
            const totalDebit = analitica.transactions.reduce((sum, t) => sum + (t.debit || 0), 0);
            const totalCredit = analitica.transactions.reduce((sum, t) => sum + (t.credit || 0), 0);
            const finalBalance = analitica.transactions[analitica.transactions.length - 1].balance || 0;
            
            doc.text(`Total Debe: Bs ${totalDebit.toLocaleString()}`, 20, yPosition);
            yPosition += 10;
            doc.text(`Total Haber: Bs ${totalCredit.toLocaleString()}`, 20, yPosition);
            yPosition += 10;
            doc.text(`Saldo Final: Bs ${finalBalance.toLocaleString()}`, 20, yPosition);
            yPosition += 20;
            
            // Transactions table header
            doc.setFontSize(12);
            doc.text('DETALLE DE TRANSACCIONES', 20, yPosition);
            yPosition += 15;
            
            doc.setFontSize(8);
            doc.text('Fecha', 20, yPosition);
            doc.text('Descripción', 50, yPosition);
            doc.text('Ref', 100, yPosition);
            doc.text('Debe (Bs)', 120, yPosition);
            doc.text('Haber (Bs)', 140, yPosition);
            doc.text('Saldo (Bs)', 160, yPosition);
            yPosition += 8;
            
            doc.line(20, yPosition, 180, yPosition);
            yPosition += 5;
            
            analitica.transactions.forEach(transaction => {
                if (yPosition > 260) {
                    doc.addPage();
                    yPosition = 30;
                }
                
                doc.text(formatDate(transaction.date), 20, yPosition);
                doc.text(transaction.description.substring(0, 20), 50, yPosition);
                doc.text((transaction.reference || '').substring(0, 8), 100, yPosition);
                doc.text((transaction.debit || 0).toLocaleString(), 120, yPosition);
                doc.text((transaction.credit || 0).toLocaleString(), 140, yPosition);
                doc.text((transaction.balance || 0).toLocaleString(), 160, yPosition);
                yPosition += 8;
            });
        } else {
            doc.text('No hay transacciones registradas', 20, yPosition);
        }
        
        yPosition += 20;
        
        // Procedures
        if (yPosition > 240) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('PROCEDIMIENTOS APLICADOS', 20, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        const procedureLines = doc.splitTextToSize(analitica.procedures, 170);
        doc.text(procedureLines, 20, yPosition);
        yPosition += procedureLines.length * 5 + 15;
        
        // Conclusions
        if (yPosition > 240) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('CONCLUSIONES DEL ANÁLISIS', 20, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        const conclusionLines = doc.splitTextToSize(analitica.conclusions, 170);
        doc.text(conclusionLines, 20, yPosition);
        yPosition += conclusionLines.length * 5 + 15;
        
        // Findings
        if (analitica.findings) {
            if (yPosition > 240) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text('HALLAZGOS IDENTIFICADOS', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const findingLines = doc.splitTextToSize(analitica.findings, 170);
            doc.text(findingLines, 20, yPosition);
            yPosition += findingLines.length * 5 + 15;
        }
        
        // Recommendations
        if (analitica.recommendations) {
            if (yPosition > 240) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text('RECOMENDACIONES', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const recLines = doc.splitTextToSize(analitica.recommendations, 170);
            doc.text(recLines, 20, yPosition);
        }
        
        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${pageCount}`, 20, 280);
            doc.text(`Generado: ${new Date().toLocaleDateString('es-BO')}`, 150, 280);
        }
        
        doc.save(`Cedula_Analitica_${analitica.area}_${new Date().toISOString().split('T')[0]}.pdf`);
        
        if (window.appState) {
            window.appState.addAuditTrail('ANALITICA_PDF_EXPORTED', `PDF exported: ${analitica.title}`);
        }
        
        showNotification('PDF generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating PDF:', error);
        showNotification('Error al generar PDF', 'error');
    }
};

window.generateAnaliticaExcel = function(analitica) {
    try {
        const XLSX = window.XLSX;
        if (!XLSX) {
            showNotification('Librería Excel no disponible', 'error');
            return;
        }

        const wb = XLSX.utils.book_new();
        
        // Create main sheet
        const company = window.appState?.getCurrentCompany();
        
        const wsData = [
            ['CÉDULA ANALÍTICA DE AUDITORÍA'],
            [],
            ['Empresa:', company?.name || 'Sin especificar'],
            ['NIT:', company?.nit || 'Sin especificar'],
            ['Título:', analitica.title],
            ['Área/Rubro:', getCedulaAreaLabel(analitica.area)],
            ['Período:', analitica.period],
            ['Código Referencia:', analitica.referenceCode || 'Sin código'],
            ['Fecha Preparación:', formatDate(analitica.preparationDate)],
            ['Preparado por:', analitica.preparedBy],
            [],
            ['PROCEDIMIENTOS APLICADOS'],
            [analitica.procedures],
            [],
            ['FUENTES DE INFORMACIÓN'],
            [analitica.sources || 'Sin especificar'],
            [],
            ['HALLAZGOS IDENTIFICADOS'],
            [analitica.findings || 'Sin hallazgos'],
            [],
            ['CONCLUSIONES DEL ANÁLISIS'],
            [analitica.conclusions],
            [],
            ['RECOMENDACIONES'],
            [analitica.recommendations || 'Sin recomendaciones'],
            [],
            ['SEGUIMIENTO REQUERIDO'],
            [analitica.followUp || 'Sin seguimiento']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        
        // Set column widths
        ws['!cols'] = [
            { wch: 25 },  // Column A
            { wch: 50 }   // Column B
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'Cédula Analítica');
        
        // Create transactions sheet if there are transactions
        if (analitica.transactions && analitica.transactions.length > 0) {
            const transactionsData = [
                ['DETALLE DE TRANSACCIONES'],
                [],
                ['Fecha', 'Descripción', 'Referencia/Doc', 'Debe (Bs)', 'Haber (Bs)', 'Saldo (Bs)']
            ];
            
            analitica.transactions.forEach(transaction => {
                transactionsData.push([
                    formatDate(transaction.date),
                    transaction.description,
                    transaction.reference || '',
                    transaction.debit || 0,
                    transaction.credit || 0,
                    transaction.balance || 0
                ]);
            });
            
            // Add totals row
            const totalDebit = analitica.transactions.reduce((sum, t) => sum + (t.debit || 0), 0);
            const totalCredit = analitica.transactions.reduce((sum, t) => sum + (t.credit || 0), 0);
            const finalBalance = analitica.transactions[analitica.transactions.length - 1].balance || 0;
            
            transactionsData.push([]);
            transactionsData.push(['TOTALES', '', '', totalDebit, totalCredit, finalBalance]);
            
            const transactionsWs = XLSX.utils.aoa_to_sheet(transactionsData);
            transactionsWs['!cols'] = [
                { wch: 12 }, // Date
                { wch: 30 }, // Description
                { wch: 15 }, // Reference
                { wch: 15 }, // Debit
                { wch: 15 }, // Credit
                { wch: 15 }  // Balance
            ];
            
            XLSX.utils.book_append_sheet(wb, transactionsWs, 'Transacciones');
        }
        
        // Create summary sheet
        const summaryData = [
            ['RESUMEN EJECUTIVO - CÉDULA ANALÍTICA'],
            [],
            ['Área:', getCedulaAreaLabel(analitica.area)],
            ['Período:', analitica.period],
            ['Código Referencia:', analitica.referenceCode || 'Sin código'],
            ['Total Transacciones:', analitica.transactions ? analitica.transactions.length : 0],
        ];
        
        if (analitica.transactions && analitica.transactions.length > 0) {
            const totalDebit = analitica.transactions.reduce((sum, t) => sum + (t.debit || 0), 0);
            const totalCredit = analitica.transactions.reduce((sum, t) => sum + (t.credit || 0), 0);
            const finalBalance = analitica.transactions[analitica.transactions.length - 1].balance || 0;
            
            summaryData.push(
                ['Total Debe:', totalDebit],
                ['Total Haber:', totalCredit],
                ['Saldo Final:', finalBalance]
            );
        }
        
        summaryData.push(
            [],
            ['CONCLUSIÓN PRINCIPAL'],
            [analitica.conclusions.substring(0, 150) + (analitica.conclusions.length > 150 ? '...' : '')]
        );
        
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
        summaryWs['!cols'] = [{ wch: 20 }, { wch: 30 }];
        
        XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
        
        XLSX.writeFile(wb, `Cedula_Analitica_${analitica.area}_${formatDate(analitica.preparationDate)}.xlsx`);
        
        if (window.appState) {
            window.appState.addAuditTrail('ANALITICA_EXCEL_EXPORTED', `Excel exported: ${analitica.title}`);
        }
        
        showNotification('Archivo Excel generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating Excel:', error);
        showNotification('Error al generar archivo Excel', 'error');
    }
};

// Enhanced Analitica Summary report generation functions
window.generateAnaliticasSummaryPDF = function(reportData) {
    try {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) {
            showNotification('Librería PDF no disponible', 'error');
            return;
        }

        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(20);
        doc.text('REPORTE DE CÉDULAS ANALÍTICAS', 20, 25);
        
        // Company info
        doc.setFontSize(12);
        doc.text(`Empresa: ${reportData.company?.name || 'Sin especificar'}`, 20, 40);
        doc.text(`NIT: ${reportData.company?.nit || 'Sin especificar'}`, 20, 50);
        doc.text(`Generado por: ${reportData.auditor?.name || 'Usuario'}`, 20, 60);
        doc.text(`Fecha: ${formatDate(reportData.date)}`, 20, 70);
        
        // Executive Summary
        let yPosition = 90;
        doc.setFontSize(16);
        doc.text('RESUMEN EJECUTIVO', 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(12);
        doc.text(`Total de Cédulas Analíticas: ${reportData.summary.totalAnaliticas}`, 20, yPosition);
        yPosition += 10;
        doc.text(`Total de Transacciones: ${reportData.summary.totalTransactions}`, 20, yPosition);
        yPosition += 20;
        
        // Summary by Area
        doc.setFontSize(14);
        doc.text('RESUMEN POR ÁREA', 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(10);
        doc.text('Área', 20, yPosition);
        doc.text('Cantidad', 80, yPosition);
        doc.text('Transacciones', 130, yPosition);
        yPosition += 5;
        doc.line(20, yPosition, 180, yPosition);
        yPosition += 8;
        
        Object.entries(reportData.summary.byArea).forEach(([area, data]) => {
            if (yPosition > 250) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.text(getCedulaAreaLabel(area), 20, yPosition);
            doc.text(data.count.toString(), 80, yPosition);
            doc.text(data.transactions.toString(), 130, yPosition);
            yPosition += 8;
        });
        
        yPosition += 15;
        
        // Detailed list of analiticas
        if (yPosition > 220) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(14);
        doc.text('DETALLE DE CÉDULAS ANALÍTICAS', 20, yPosition);
        yPosition += 20;
        
        reportData.analiticas.forEach((analitica, index) => {
            if (yPosition > 240) {
                doc.addPage();
                yPosition = 30;
            }
            
            doc.setFontSize(12);
            doc.text(`${index + 1}. ${analitica.title}`, 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.text(`Área: ${getCedulaAreaLabel(analitica.area)}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Período: ${analitica.period}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Transacciones: ${analitica.transactions ? analitica.transactions.length : 0}`, 25, yPosition);
            yPosition += 6;
            doc.text(`Fecha Preparación: ${formatDate(analitica.preparationDate)}`, 25, yPosition);
            yPosition += 6;
            
            const conclusionLines = doc.splitTextToSize(`Conclusión: ${analitica.conclusions.substring(0, 150)}${analitica.conclusions.length > 150 ? '...' : ''}`, 160);
            doc.text(conclusionLines, 25, yPosition);
            yPosition += conclusionLines.length * 5 + 10;
        });
        
        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(`Página ${i} de ${pageCount}`, 20, 280);
            doc.text(`Sistema de Auditoría Bolivia`, 150, 280);
        }
        
        doc.save(`Reporte_Cedulas_Analiticas_${new Date().toISOString().split('T')[0]}.pdf`);
        
        if (window.appState) {
            window.appState.addAuditTrail('ANALITICAS_SUMMARY_PDF_EXPORTED', `PDF summary exported for ${reportData.summary.totalAnaliticas} analiticas`);
        }
        
        showNotification('Reporte PDF generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating PDF summary:', error);
        showNotification('Error al generar reporte PDF', 'error');
    }
};

window.generateAnaliticasSummaryExcel = function(reportData) {
    try {
        const XLSX = window.XLSX;
        if (!XLSX) {
            showNotification('Librería Excel no disponible', 'error');
            return;
        }

        const wb = XLSX.utils.book_new();
        
        // Summary sheet
        const summaryData = [
            ['REPORTE DE CÉDULAS ANALÍTICAS'],
            [],
            ['Empresa:', reportData.company?.name || 'Sin especificar'],
            ['NIT:', reportData.company?.nit || 'Sin especificar'],
            ['Generado por:', reportData.auditor?.name || 'Usuario'],
            ['Fecha:', formatDate(reportData.date)],
            [],
            ['RESUMEN EJECUTIVO'],
            ['Total de Cédulas Analíticas:', reportData.summary.totalAnaliticas],
            ['Total de Transacciones:', reportData.summary.totalTransactions],
            [],
            ['RESUMEN POR ÁREA'],
            ['Área', 'Cantidad', 'Transacciones']
        ];
        
        Object.entries(reportData.summary.byArea).forEach(([area, data]) => {
            summaryData.push([getCedulaAreaLabel(area), data.count, data.transactions]);
        });
        
        const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
        summaryWs['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
        
        // Detailed analiticas sheet
        const detailData = [
            ['ID', 'Título', 'Área', 'Período', 'Transacciones', 'Fecha Preparación', 'Preparado Por', 'Conclusiones']
        ];
        
        reportData.analiticas.forEach(analitica => {
            detailData.push([
                analitica.id,
                analitica.title,
                getCedulaAreaLabel(analitica.area),
                analitica.period,
                analitica.transactions ? analitica.transactions.length : 0,
                formatDate(analitica.preparationDate),
                analitica.preparedBy,
                analitica.conclusions
            ]);
        });
        
        const detailWs = XLSX.utils.aoa_to_sheet(detailData);
        detailWs['!cols'] = [
            { wch: 10 }, { wch: 30 }, { wch: 20 }, { wch: 15 },
            { wch: 15 }, { wch: 12 }, { wch: 15 }, { wch: 50 }
        ];
        XLSX.utils.book_append_sheet(wb, detailWs, 'Detalle Completo');
        
        // Analysis by Period sheet
        const periodData = [
            ['ANÁLISIS POR PERÍODO'],
            [],
            ['Período', 'Cantidad de Cédulas', 'Total Transacciones', 'Promedio Transacciones']
        ];
        
        Object.entries(reportData.summary.byPeriod).forEach(([period, data]) => {
            const average = data.count > 0 ? Math.round(data.transactions / data.count) : 0;
            periodData.push([period, data.count, data.transactions, average]);
        });
        
        const periodWs = XLSX.utils.aoa_to_sheet(periodData);
        periodWs['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, periodWs, 'Por Período');
        
        // Individual analiticas sheets (first 10 only to avoid too many sheets)
        const maxIndividualSheets = Math.min(10, reportData.analiticas.length);
        for (let i = 0; i < maxIndividualSheets; i++) {
            const analitica = reportData.analiticas[i];
            const individualData = [
                [analitica.title.toUpperCase()],
                [],
                ['Empresa:', reportData.company?.name || 'Sin especificar'],
                ['Área/Rubro:', getCedulaAreaLabel(analitica.area)],
                ['Período:', analitica.period],
                ['Fecha Preparación:', formatDate(analitica.preparationDate)],
                ['Preparado por:', analitica.preparedBy],
                ['Código Referencia:', analitica.referenceCode || 'Sin código'],
                [],
                ['PROCEDIMIENTOS APLICADOS'],
                [analitica.procedures],
                [],
                ['TRANSACCIONES'],
                ['Fecha', 'Descripción', 'Referencia', 'Debe (Bs)', 'Haber (Bs)', 'Saldo (Bs)']
            ];
            
            if (analitica.transactions && analitica.transactions.length > 0) {
                analitica.transactions.forEach(transaction => {
                    individualData.push([
                        formatDate(transaction.date),
                        transaction.description,
                        transaction.reference || '',
                        transaction.debit || 0,
                        transaction.credit || 0,
                        transaction.balance || 0
                    ]);
                });
            } else {
                individualData.push(['Sin transacciones registradas']);
            }
            
            individualData.push([]);
            individualData.push(['CONCLUSIONES']);
            individualData.push([analitica.conclusions]);
            
            if (analitica.recommendations) {
                individualData.push([], ['RECOMENDACIONES'], [analitica.recommendations]);
            }
            
            const individualWs = XLSX.utils.aoa_to_sheet(individualData);
            individualWs['!cols'] = [{ wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
            
            const sheetName = `Analitica ${i + 1}`.substring(0, 31); // Excel sheet name limit
            XLSX.utils.book_append_sheet(wb, individualWs, sheetName);
        }
        
        XLSX.writeFile(wb, `Reporte_Cedulas_Analiticas_${new Date().toISOString().split('T')[0]}.xlsx`);
        
        if (window.appState) {
            window.appState.addAuditTrail('ANALITICAS_SUMMARY_EXCEL_EXPORTED', `Excel summary exported for ${reportData.summary.totalAnaliticas} analiticas`);
        }
        
        showNotification('Reporte Excel generado exitosamente', 'success');
    } catch (error) {
        console.error('Error generating Excel summary:', error);
        showNotification('Error al generar reporte Excel', 'error');
    }
};

// PDF Generation Functions
function generateAuditReportPDF(data) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text(data.title, 20, 30);
    
    doc.setFontSize(12);
    doc.text(`Empresa: ${data.company.name}`, 20, 50);
    doc.text(`NIT: ${data.company.nit}`, 20, 60);
    doc.text(`Auditor: ${data.auditor.name}`, 20, 70);
    doc.text(`Fecha: ${formatDate(data.date)}`, 20, 80);
    doc.text(`Período: ${data.period}`, 20, 90);
    
    // Executive Summary
    doc.setFontSize(16);
    doc.text('Resumen Ejecutivo', 20, 110);
    
    doc.setFontSize(12);
    doc.text(`Total de papeles de trabajo: ${data.workpapers.length}`, 20, 130);
    doc.text(`Total de hallazgos: ${data.findings.length}`, 20, 140);
    doc.text(`Total de activos fijos: ${data.assets.length}`, 20, 150);
    
    // Findings Section
    let yPosition = 170;
    doc.setFontSize(16);
    doc.text('Hallazgos Identificados', 20, yPosition);
    yPosition += 20;
    
    data.findings.forEach((finding, index) => {
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(12);
        doc.text(`${index + 1}. ${finding.title}`, 20, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        const lines = doc.splitTextToSize(`Descripción: ${finding.description}`, 170);
        doc.text(lines, 25, yPosition);
        yPosition += lines.length * 5 + 5;
        
        doc.text(`Riesgo: ${finding.risk.toUpperCase()}`, 25, yPosition);
        yPosition += 10;
        
        const recLines = doc.splitTextToSize(`Recomendación: ${finding.recommendation}`, 170);
        doc.text(recLines, 25, yPosition);
        yPosition += recLines.length * 5 + 15;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, 20, 280);
        doc.text(`Generado por: ${data.auditor.firm}`, 120, 280);
    }
    
    doc.save(`Informe_Auditoria_${data.period}.pdf`);
}

function generateAssetsReportPDF(data) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text(data.title, 20, 30);
    
    doc.setFontSize(12);
    doc.text(`Empresa: ${data.company.name}`, 20, 50);
    doc.text(`NIT: ${data.company.nit}`, 20, 60);
    doc.text(`Fecha: ${formatDate(data.date)}`, 20, 70);
    
    // Summary
    doc.setFontSize(16);
    doc.text('Resumen', 20, 90);
    
    doc.setFontSize(12);
    doc.text(`Total de activos: ${data.assets.length}`, 20, 110);
    doc.text(`Valor total: Bs ${data.summary.totalValue.toLocaleString()}`, 20, 120);
    doc.text(`Valor en libros: Bs ${data.summary.totalBookValue.toLocaleString()}`, 20, 130);
    doc.text(`Depreciación acumulada: Bs ${data.summary.totalDepreciation.toLocaleString()}`, 20, 140);
    
    // Assets table
    let yPosition = 160;
    doc.setFontSize(14);
    doc.text('Detalle de Activos', 20, yPosition);
    yPosition += 20;
    
    // Table headers
    doc.setFontSize(10);
    doc.text('Código', 20, yPosition);
    doc.text('Descripción', 50, yPosition);
    doc.text('Categoría', 110, yPosition);
    doc.text('Valor', 150, yPosition);
    doc.text('Estado', 180, yPosition);
    yPosition += 10;
    
    // Draw line
    doc.line(20, yPosition, 200, yPosition);
    yPosition += 5;
    
    data.assets.forEach((asset, index) => {
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.text(asset.code, 20, yPosition);
        doc.text(asset.description.substring(0, 25), 50, yPosition);
        doc.text(getCategoryLabel(asset.category), 110, yPosition);
        doc.text(`Bs ${asset.value.toLocaleString()}`, 150, yPosition);
        doc.text(getStatusLabel(asset.status), 180, yPosition);
        yPosition += 8;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, 20, 280);
        doc.text(`Generado por: ${data.auditor.firm}`, 120, 280);
    }
    
    doc.save(`Inventario_Activos_${formatDate(data.date)}.pdf`);
}

function generateWorkpapersReportPDF(data) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text(data.title, 20, 30);
    
    doc.setFontSize(12);
    doc.text(`Empresa: ${data.company.name}`, 20, 50);
    doc.text(`Auditor: ${data.auditor.name}`, 20, 60);
    doc.text(`Fecha: ${formatDate(data.date)}`, 20, 70);
    
    // Workpapers list
    let yPosition = 90;
    doc.setFontSize(16);
    doc.text('Papeles de Trabajo Realizados', 20, yPosition);
    yPosition += 20;
    
    data.workpapers.forEach((workpaper, index) => {
        if (yPosition > 240) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(14);
        doc.text(`${index + 1}. ${workpaper.title}`, 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(10);
        doc.text(`Área: ${workpaper.area}`, 25, yPosition);
        yPosition += 8;
        doc.text(`Fecha: ${formatDate(workpaper.date)}`, 25, yPosition);
        yPosition += 8;
        doc.text(`Estado: ${getWorkpaperStatus(workpaper.status)}`, 25, yPosition);
        yPosition += 8;
        
        const descLines = doc.splitTextToSize(`Descripción: ${workpaper.description}`, 170);
        doc.text(descLines, 25, yPosition);
        yPosition += descLines.length * 5 + 15;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, 20, 280);
        doc.text(`Generado por: ${data.auditor.firm}`, 120, 280);
    }
    
    doc.save(`Papeles_Trabajo_${formatDate(data.date)}.pdf`);
}

function generateFindingsReportPDF(data) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text(data.title, 20, 30);
    
    doc.setFontSize(12);
    doc.text(`Empresa: ${data.company.name}`, 20, 50);
    doc.text(`Auditor: ${data.auditor.name}`, 20, 60);
    doc.text(`Fecha: ${formatDate(data.date)}`, 20, 70);
    
    // Findings analysis
    let yPosition = 90;
    doc.setFontSize(16);
    doc.text('Análisis de Hallazgos', 20, yPosition);
    yPosition += 20;
    
    const riskCounts = {
        high: data.findings.filter(f => f.risk === 'high').length,
        medium: data.findings.filter(f => f.risk === 'medium').length,
        low: data.findings.filter(f => f.risk === 'low').length
    };
    
    doc.setFontSize(12);
    doc.text(`Hallazgos de alto riesgo: ${riskCounts.high}`, 20, yPosition);
    yPosition += 10;
    doc.text(`Hallazgos de riesgo medio: ${riskCounts.medium}`, 20, yPosition);
    yPosition += 10;
    doc.text(`Hallazgos de bajo riesgo: ${riskCounts.low}`, 20, yPosition);
    yPosition += 20;
    
    // Detailed findings
    doc.setFontSize(16);
    doc.text('Detalle de Hallazgos', 20, yPosition);
    yPosition += 20;
    
    data.findings.forEach((finding, index) => {
        if (yPosition > 220) {
            doc.addPage();
            yPosition = 30;
        }
        
        doc.setFontSize(14);
        doc.text(`Hallazgo ${index + 1}: ${finding.title}`, 20, yPosition);
        yPosition += 15;
        
        doc.setFontSize(10);
        doc.text(`Área: ${finding.area}`, 25, yPosition);
        yPosition += 8;
        doc.text(`Nivel de riesgo: ${finding.risk.toUpperCase()}`, 25, yPosition);
        yPosition += 10;
        
        const descLines = doc.splitTextToSize(`Descripción: ${finding.description}`, 170);
        doc.text(descLines, 25, yPosition);
        yPosition += descLines.length * 5 + 8;
        
        const recLines = doc.splitTextToSize(`Recomendación: ${finding.recommendation}`, 170);
        doc.text(recLines, 25, yPosition);
        yPosition += recLines.length * 5 + 15;
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, 20, 280);
        doc.text(`Generado por: ${data.auditor.firm}`, 120, 280);
    }
    
    doc.save(`Hallazgos_Auditoria_${formatDate(data.date)}.pdf`);
}

// Excel Generation Functions
function generateAuditReportExcel(data) {
    const wb = XLSX.utils.book_new();
    
    // Summary sheet
    const summaryData = [
        ['Informe de Auditoría'],
        [''],
        ['Empresa:', data.company.name],
        ['NIT:', data.company.nit],
        ['Auditor:', data.auditor.name],
        ['Fecha:', formatDate(data.date)],
        ['Período:', data.period],
        [''],
        ['Resumen:'],
        ['Total de papeles de trabajo:', data.workpapers.length],
        ['Total de hallazgos:', data.findings.length],
        ['Total de activos fijos:', data.assets.length]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
    
    // Workpapers sheet
    const workpapersData = [
        ['Título', 'Área', 'Fecha', 'Estado', 'Auditor', 'Descripción']
    ];
    
    data.workpapers.forEach(wp => {
        workpapersData.push([
            wp.title,
            wp.area,
            formatDate(wp.date),
            getWorkpaperStatus(wp.status),
            wp.auditor,
            wp.description
        ]);
    });
    
    const workpapersWs = XLSX.utils.aoa_to_sheet(workpapersData);
    XLSX.utils.book_append_sheet(wb, workpapersWs, 'Papeles de Trabajo');
    
    // Findings sheet
    const findingsData = [
        ['Título', 'Área', 'Riesgo', 'Descripción', 'Recomendación']
    ];
    
    data.findings.forEach(finding => {
        findingsData.push([
            finding.title,
            finding.area,
            finding.risk,
            finding.description,
            finding.recommendation
        ]);
    });
    
    const findingsWs = XLSX.utils.aoa_to_sheet(findingsData);
    XLSX.utils.book_append_sheet(wb, findingsWs, 'Hallazgos');
    
    // Assets sheet
    const assetsData = [
        ['Código', 'Descripción', 'Categoría', 'Valor', 'Fecha', 'Estado', 'Ubicación']
    ];
    
    data.assets.forEach(asset => {
        assetsData.push([
            asset.code,
            asset.description,
            getCategoryLabel(asset.category),
            asset.value,
            formatDate(asset.date),
            getStatusLabel(asset.status),
            asset.location
        ]);
    });
    
    const assetsWs = XLSX.utils.aoa_to_sheet(assetsData);
    XLSX.utils.book_append_sheet(wb, assetsWs, 'Activos Fijos');
    
    XLSX.writeFile(wb, `Informe_Auditoria_${data.period}.xlsx`);
}

function generateAssetsReportExcel(data) {
    const wb = XLSX.utils.book_new();
    
    // Summary sheet
    const summaryData = [
        ['Inventario de Activos Fijos'],
        [''],
        ['Empresa:', data.company.name],
        ['NIT:', data.company.nit],
        ['Fecha:', formatDate(data.date)],
        [''],
        ['Resumen:'],
        ['Total de activos:', data.assets.length],
        ['Valor total:', `Bs ${data.summary.totalValue.toLocaleString()}`],
        ['Valor en libros:', `Bs ${data.summary.totalBookValue.toLocaleString()}`],
        ['Depreciación acumulada:', `Bs ${data.summary.totalDepreciation.toLocaleString()}`]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
    
    // Detailed assets sheet
    const assetsData = [
        ['Código', 'Descripción', 'Categoría', 'Valor Adquisición', 'Fecha Adquisición', 'Proveedor', 'Ubicación', 'Estado', 'Valor Libros', 'Depreciación', 'Observaciones']
    ];
    
    data.assets.forEach(asset => {
        const depreciation = calculateAssetDepreciation(asset);
        const bookValue = asset.value - depreciation;
        
        assetsData.push([
            asset.code,
            asset.description,
            getCategoryLabel(asset.category),
            asset.value,
            formatDate(asset.date),
            asset.supplier || '',
            asset.location || '',
            getStatusLabel(asset.status),
            bookValue,
            depreciation,
            asset.notes || ''
        ]);
    });
    
    const assetsWs = XLSX.utils.aoa_to_sheet(assetsData);
    XLSX.utils.book_append_sheet(wb, assetsWs, 'Activos Detallado');
    
    // Category summary sheet
    const categoryData = [
        ['Categoría', 'Cantidad', 'Valor Total', 'Valor en Libros', 'Depreciación']
    ];
    
    const categoryGroups = {};
    data.assets.forEach(asset => {
        const category = getCategoryLabel(asset.category);
        if (!categoryGroups[category]) {
            categoryGroups[category] = {
                count: 0,
                totalValue: 0,
                totalBookValue: 0,
                totalDepreciation: 0
            };
        }
        
        const depreciation = calculateAssetDepreciation(asset);
        categoryGroups[category].count++;
        categoryGroups[category].totalValue += asset.value;
        categoryGroups[category].totalBookValue += (asset.value - depreciation);
        categoryGroups[category].totalDepreciation += depreciation;
    });
    
    Object.entries(categoryGroups).forEach(([category, group]) => {
        categoryData.push([
            category,
            group.count,
            group.totalValue,
            group.totalBookValue,
            group.totalDepreciation
        ]);
    });
    
    const categoryWs = XLSX.utils.aoa_to_sheet(categoryData);
    XLSX.utils.book_append_sheet(wb, categoryWs, 'Por Categoría');
    
    XLSX.writeFile(wb, `Inventario_Activos_${formatDate(data.date)}.xlsx`);
}

function generateWorkpapersReportExcel(data) {
    const wb = XLSX.utils.book_new();
    
    // Summary sheet
    const summaryData = [
        ['Papeles de Trabajo'],
        [''],
        ['Empresa:', data.company.name],
        ['Auditor:', data.auditor.name],
        ['Fecha:', formatDate(data.date)],
        [''],
        ['Total de papeles:', data.workpapers.length]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
    
    // Detailed workpapers sheet
    const workpapersData = [
        ['ID', 'Título', 'Área', 'Fecha', 'Estado', 'Auditor', 'Descripción']
    ];
    
    data.workpapers.forEach(wp => {
        workpapersData.push([
            wp.id,
            wp.title,
            wp.area,
            formatDate(wp.date),
            getWorkpaperStatus(wp.status),
            wp.auditor,
            wp.description
        ]);
    });
    
    const workpapersWs = XLSX.utils.aoa_to_sheet(workpapersData);
    XLSX.utils.book_append_sheet(wb, workpapersWs, 'Papeles de Trabajo');
    
    XLSX.writeFile(wb, `Papeles_Trabajo_${formatDate(data.date)}.xlsx`);
}

function generateFindingsReportExcel(data) {
    const wb = XLSX.utils.book_new();
    
    // Summary sheet
    const riskCounts = {
        high: data.findings.filter(f => f.risk === 'high').length,
        medium: data.findings.filter(f => f.risk === 'medium').length,
        low: data.findings.filter(f => f.risk === 'low').length
    };
    
    const summaryData = [
        ['Hallazgos de Auditoría'],
        [''],
        ['Empresa:', data.company.name],
        ['Auditor:', data.auditor.name],
        ['Fecha:', formatDate(data.date)],
        [''],
        ['Resumen por nivel de riesgo:'],
        ['Alto:', riskCounts.high],
        ['Medio:', riskCounts.medium],
        ['Bajo:', riskCounts.low],
        ['Total:', data.findings.length]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen');
    
    // Detailed findings sheet
    const findingsData = [
        ['ID', 'Título', 'Área', 'Riesgo', 'Descripción', 'Recomendación']
    ];
    
    data.findings.forEach(finding => {
        findingsData.push([
            finding.id,
            finding.title,
            finding.area,
            finding.risk.toUpperCase(),
            finding.description,
            finding.recommendation
        ]);
    });
    
    const findingsWs = XLSX.utils.aoa_to_sheet(findingsData);
    XLSX.utils.book_append_sheet(wb, findingsWs, 'Hallazgos Detallados');
    
    XLSX.writeFile(wb, `Hallazgos_Auditoria_${formatDate(data.date)}.xlsx`);
}

// Utility functions
function calculateAssetsSummary() {
    const assets = window.appState.assets;
    
    const totalValue = assets.reduce((sum, asset) => sum + asset.value, 0);
    const totalDepreciation = assets.reduce((sum, asset) => sum + calculateAssetDepreciation(asset), 0);
    
    return {
        totalValue,
        totalDepreciation,
        totalBookValue: totalValue - totalDepreciation
    };
}

function calculateAssetDepreciation(asset) {
    const acquisitionDate = new Date(asset.date);
    const currentDate = new Date();
    const monthsElapsed = (currentDate.getFullYear() - acquisitionDate.getFullYear()) * 12 + 
                         (currentDate.getMonth() - acquisitionDate.getMonth());
    
    // Simple straight-line depreciation
    const usefulLifeYears = {
        'equipos-computo': 4,
        'muebles': 10,
        'vehiculos': 5,
        'maquinaria': 8,
        'construcciones': 40
    };
    
    const usefulLife = usefulLifeYears[asset.category] || 10;
    const monthlyDepreciation = asset.value / (usefulLife * 12);
    
    return Math.min(monthlyDepreciation * monthsElapsed, asset.value * 0.9); // Max 90% depreciation
}

function getWorkpaperStatus(status) {
    const statusLabels = {
        'completed': 'Completado',
        'in-progress': 'En Progreso',
        'pending': 'Pendiente'
    };
    return statusLabels[status] || status;
}

function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('es-BO');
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