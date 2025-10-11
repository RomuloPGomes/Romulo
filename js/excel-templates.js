class ExcelTemplates {
    static getListaObrasSheet() {
        const data = [
            ['Concessionária', 'Rodovia', 'KM', 'Nome da Obra', 'Data da Inspeção', 'Inspetor'],
            ['EcoRodovias', 'BR-101', '123+400', 'Ponte Rio das Ostras', '2025-10-11', 'João Silva'],
            ['EcoRodovias', 'BR-101', '145+200', 'Viaduto Ferroviário', '2025-10-11', 'João Silva'],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['INSTRUÇÕES:', '', '', '', '', ''],
            ['1. Preencha os dados básicos de todas as obras nesta aba', '', '', '', '', ''],
            ['2. Use uma linha para cada obra', '', '', '', '', ''],
            ['3. Para cada obra, preencha os detalhes nas outras abas', '', '', '', '', ''],
            ['4. Mantenha o padrão KM+M (exemplo: 123+400)', '', '', '', '', '']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        ws['!cols'] = [
            {wch: 20}, // Concessionária
            {wch: 15}, // Rodovia
            {wch: 12}, // KM
            {wch: 35}, // Nome da Obra
            {wch: 15}, // Data
            {wch: 20}  // Inspetor
        ];
        
        return ws;
    }
    
    static getDadosDetalhadosSheet() {
        const data = [
            ['Rodovia', 'KM', 'Latitude', 'Longitude', 'Sentido'],
            ['BR-101', '123+400', '-22.4567', '-42.7890', 'Norte'],
            ['BR-101', '145+200', '-22.5678', '-42.8901', 'Sul'],
            ['', '', '', '', ''],
            ['', '', '', '', ''],
            ['INSTRUÇÕES:', '', '', '', ''],
            ['1. Preencha os dados de localização de cada obra', '', '', '', ''],
            ['2. Mantenha correspondência com a aba Lista de Obras', '', '', '', '']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        ws['!cols'] = [
            {wch: 15}, // Rodovia
            {wch: 12}, // KM
            {wch: 15}, // Latitude
            {wch: 15}, // Longitude
            {wch: 15}  // Sentido
        ];
        
        return ws;
    }
    
    static getCaracteristicasSheet() {
        const data = [
            ['Rodovia', 'KM', 'Comp. total (m)', 'Larg. total (m)', 'Larg. útil (m)', 'Sentido crescente', 'Qtde vãos', 'Pilares', 'Juntas', 'Vãos-tipo', 'Tabuleiro-tipo', 'Tip. Long.', 'Tip. Transv.', 'Mesoestrutura', 'Infraestrutura', 'Sist. construtivos', 'Natureza transp.', 'Materiais', 'Qtde apoios', 'Gabarito sob (m)', 'Gabarito sobre (m)', 'Navegável Altura (m)', 'Navegável Largura (m)'],
            ['BR-101', '123+400', '150', '12.5', '11', 'Norte', '3', 'P1, P2', 'JD1, JD2', 'Isostático', 'Laje', 'Biapoiado', 'Laje', 'Pilares isolados', 'Tubulões', 'Moldado no local', 'Rodovia', 'Concreto armado (CA)', '6', '5.5', '', '', ''],
            ['BR-101', '145+200', '80', '14', '12.8', 'Sul', '2', 'P1', 'JD1', 'Contínuo', 'Duas vigas', 'Contínua', 'Duas vigas', 'Pilares isolados', 'Estaca escavada', 'Moldado no local', 'Ferrovia', 'Concreto armado (CA)', '4', '6.5', '', '', ''],
            ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = Array(23).fill({wch: 15}); // 23 colunas com largura 15
        return ws;
    }
    
    static getViaSinalizacaoSheet() {
        const data = [
            ['Rodovia', 'KM', 'SOBRE: tipo','SOBRE: faixas A','SOBRE: faixas B','SOBRE: barreira','SOBRE: passeios','SOBRE: guarda-corpos','SOBRE: tarjas','SOBRE: pintura','SOBRE: sinal perigo','SOBRE: atenuadores','SOBRE: sinal lateral','SOBRE: sinal vertical','SOBRE: iluminação','SOBRE: cond. iluminação','SOBRE: obs', 'SOB: tipo','SOB: faixas A','SOB: faixas B','SOB: sinal vertical','SOB: iluminação','SOB: cond. iluminação','SOB: obs'],
            ['BR-101', '123+400', 'Dupla', '2', '2', 'Sim', 'Sim', 'Sim', 'Sim', 'Boas condições', 'Sim', 'Sim', 'Sim', 'Sim', 'Sim', 'Boas condições', 'Iluminação OK', 'Simples', '2', '', 'Sim', 'Sim', 'Boas condições', 'Sinalização OK'],
            ['BR-101', '145+200', 'Dupla', '3', '3', 'Sim', 'Sim', 'Sim', 'Sim', 'Regulares', 'Sim', 'Não', 'Sim', 'Sim', 'Sim', 'Regulares', '', 'Dupla', '2', '2', 'Sim', 'Sim', 'Regulares', ''],
            ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = Array(24).fill({wch: 15}); // 24 colunas com largura 15
        return ws;
    }
    
    static getRegistrosSheet() {
        const data = [
            ['Rodovia', 'KM', 'Elemento (extenso)','Sigla','Número','Face','Vão','Vista','Sentido pista','Anomalia','Comp. (m)','Larg. (m)','Abertura','Tipo Foto','Foto Inicial','Qtd Fotos','Observações'],
            ['BR-101', '123+400', 'Pilar','P','01','Norte','Vão 01','Norte - Sul','','1.1 - Manchas de umidade','0.5','0.3','','camera','1','2','Exemplo de registro 1'],
            ['BR-101', '123+400', 'Viga longarina','VL','02','Sul','Vão 02','Norte - Sul','','1.3 - Eflorescência','1.2','0.4','','camera','3','3','Exemplo de registro 2'],
            ['BR-101', '145+200', 'Pilar','P','01','Norte','Vão 01','Leste - Oeste','','1.5 - Concreto disgregado','0.8','0.6','','camera','1','2','Exemplo de registro 3'],
            ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['INSTRUÇÕES:', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['1. Cadastre todos os registros de anomalias de cada obra', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['2. Mantenha a Rodovia e KM correspondentes à Lista de Obras', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ['3. Use os códigos de anomalia conforme manual', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']
        ];
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = Array(17).fill({wch: 15}); // 17 colunas com largura 15
        return ws;
    }
    
    static createTemplateWorkbook() {
        const wb = XLSX.utils.book_new();
        
        // Adicionar todas as planilhas
        XLSX.utils.book_append_sheet(wb, this.getListaObrasSheet(), 'Lista de Obras');
        XLSX.utils.book_append_sheet(wb, this.getDadosDetalhadosSheet(), 'Dados Detalhados');
        XLSX.utils.book_append_sheet(wb, this.getCaracteristicasSheet(), 'Características');
        XLSX.utils.book_append_sheet(wb, this.getViaSinalizacaoSheet(), 'Via_Sinalização');
        XLSX.utils.book_append_sheet(wb, this.getRegistrosSheet(), 'Registros');
        
        return wb;
    }
}