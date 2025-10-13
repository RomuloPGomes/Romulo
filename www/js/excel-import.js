class ExcelImport {
    static validateImportData(jsonData) {
        if (!jsonData || !jsonData.length) {
            throw new Error('Arquivo vazio ou inválido');
        }

        const headers = jsonData[0];
        const requiredHeaders = [
            'Concessionária', 'Rodovia', 'KM', 
            'Nome da Obra', 'Data da Inspeção', 'Inspetor'
        ];

        const isValidFormat = requiredHeaders.every(header =>
            headers.some(h => h && h.toString().toLowerCase().includes(header.toLowerCase()))
        );

        if (!isValidFormat) {
            throw new Error('Formato inválido. Use o template fornecido.');
        }

        return true;
    }

    static processImportRow(row) {
        if (!row || row.length < 6) return null;

        const [concessionaria, rodovia, km, nomeObra, data, inspetor] = row;
        if (!rodovia || !km) return null;

        const id = `${rodovia.trim()}_${km.trim()}`.replace(/ /g, '_');
        
        return {
            id,
            dadosGerais: {
                concessionaria: concessionaria || '',
                rodovia: rodovia || '',
                km: km || '',
                nome_obra: nomeObra || '',
                data: data || new Date().toISOString().split('T')[0],
                inspetor: inspetor || '',
                latitude: '',
                longitude: '',
                sentido: ''
            },
            contadores: { camera: 1, drone: 1 },
            registros: []
        };
    }

    static async processImportData(workbook) {
        try {
            // Processando aba "Lista de Obras"
            const wsLista = workbook.Sheets['Lista de Obras'];
            if (!wsLista) throw new Error('Aba "Lista de Obras" não encontrada');

            const listaData = XLSX.utils.sheet_to_json(wsLista, {header: 1});
            this.validateImportData(listaData);

            // Processando dados detalhados para coordenadas
            const wsDados = workbook.Sheets['Dados Detalhados'];
            const dadosData = wsDados ? XLSX.utils.sheet_to_json(wsDados, {header: 1}) : [];
            const dadosMap = new Map();

            if (dadosData.length > 1) {
                for (let i = 1; i < dadosData.length; i++) {
                    const row = dadosData[i];
                    if (row && row.length >= 5) {
                        const [rodovia, km, lat, lon, sentido] = row;
                        if (rodovia && km) {
                            dadosMap.set(`${rodovia}_${km}`, { latitude: lat, longitude: lon, sentido });
                        }
                    }
                }
            }

            const result = {
                imported: 0,
                skipped: 0,
                newInspections: []
            };

            // Processando cada linha da Lista de Obras, começando da segunda (após cabeçalho)
            for (let i = 1; i < listaData.length; i++) {
                const row = listaData[i];
                const inspection = this.processImportRow(row);
                
                if (inspection) {
                    // Adicionar dados detalhados se disponíveis
                    const dados = dadosMap.get(inspection.id);
                    if (dados) {
                        inspection.dadosGerais.latitude = dados.latitude || '';
                        inspection.dadosGerais.longitude = dados.longitude || '';
                        inspection.dadosGerais.sentido = dados.sentido || '';
                    }

                    result.newInspections.push(inspection);
                    result.imported++;
                } else {
                    result.skipped++;
                }
            }

            return result;
        } catch (error) {
            console.error('Erro ao processar importação:', error);
            throw error;
        }
    }
}

// Exportar para uso em outros arquivos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExcelImport;
}