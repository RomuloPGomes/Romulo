class ExcelTemplates {
    static createTemplateWorkbook() {
        const wb = XLSX.utils.book_new();
        
        // Template simples com campos básicos
        const headers = ['Concessionária', 'Nome da Obra', 'Rodovia', 'KM+M'];
        const sampleData = [
            ['EcoRodovias', 'Ponte Rio das Ostras', 'BR-101', '123+400'],
            ['EcoRodovias', 'Viaduto Ferroviário', 'BR-101', '145+200'],
            ['', '', '', ''],
            ['', '', '', ''],
            ['', '', '', '']
        ];

        const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
        XLSX.utils.book_append_sheet(wb, ws, "Dados Gerais");
        
        ws['!cols'] = [
            { width: 20 }, // Concessionária
            { width: 25 }, // Nome da Obra
            { width: 15 }, // Rodovia
            { width: 15 }  // KM+M
        ];

        return wb;
    }
}