// ExcelStorage class - Updated with support for multiple inspections
class ExcelStorage {
    constructor() {
        this.filename = 'inspecoes_database.xlsx';
        this.data = {};
        this.STORAGE_KEY = 'INSPECOES_DATA';
    }

    async init() {
        try {
            // Se já inicializado, retorna
            if (this._initialized && this.data !== null) {
                return true;
            }

            // Tenta carregar do localStorage
            const savedData = localStorage.getItem(this.STORAGE_KEY);
            if (savedData) {
                try {
                    const parsed = JSON.parse(savedData);
                    if (parsed && typeof parsed === 'object') {
                        this.data = parsed;
                        this._initialized = true;
                        console.log('✅ Dados carregados do localStorage');
                        return true;
                    }
                } catch (e) {
                    console.warn('⚠️ Erro ao parsear dados do localStorage:', e);
                }
            }

            // Se não houver dados válidos, inicia vazio
            console.log('🆕 Criando novo banco de dados...');
            this.data = {};
            this._initialized = true;
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
            return true;

        } catch (error) {
            console.error('❌ Erro fatal ao inicializar banco:', error);
            return false;
        }
    }

    async importFromExcel(file) {
        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array' });
            
            // Tentar ler do Backup primeiro (tem os dados completos)
            const backupSheet = workbook.Sheets['Backup'];
            if (backupSheet) {
                const backup = XLSX.utils.sheet_to_json(backupSheet);
                if (backup?.length && backup[0]?.['Backup Completo (JSON)']) {
                    try {
                        const jsonData = JSON.parse(backup[0]['Backup Completo (JSON)']);
                        if (jsonData && typeof jsonData === 'object') {
                            this.data = jsonData;
                            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
                            console.log('✅ Dados importados do backup JSON');
                            return true;
                        }
                    } catch (e) {
                        console.warn('⚠️ Erro ao ler backup JSON, tentando planilha normal');
                    }
                }
            }

            // Se não conseguiu ler do backup, tenta ler as abas individuais
            const dadosGeraisSheet = workbook.Sheets['Dados Gerais'];
            const caracteristicasSheet = workbook.Sheets['Características'];
            const viaSinalizacaoSheet = workbook.Sheets['Via_Sinalização'];
            const registrosSheet = workbook.Sheets['Registros'];

            if (dadosGeraisSheet && registrosSheet) {
                // Ler dados gerais
                const dadosGerais = XLSX.utils.sheet_to_json(dadosGeraisSheet)[0] || {};
                const caracteristicas = XLSX.utils.sheet_to_json(caracteristicasSheet)[0] || {};
                const viaSinalizacao = XLSX.utils.sheet_to_json(viaSinalizacaoSheet)[0] || {};
                const registros = XLSX.utils.sheet_to_json(registrosSheet) || [];

                if (!dadosGerais.Rodovia || !dadosGerais.KM) {
                    throw new Error('Rodovia e KM são obrigatórios na planilha');
                }

                // Criar ID da inspeção
                const inspecaoId = `${dadosGerais.Rodovia.trim()}_${dadosGerais.KM.trim()}`.replace(/ /g, '_');

                // Criar objeto da inspeção
                const novaInspecao = {
                    id: inspecaoId,
                    dadosGerais: {
                        concessionaria: dadosGerais.Concessionária || '',
                        rodovia: dadosGerais.Rodovia || '',
                        km: dadosGerais.KM || '',
                        latitude: dadosGerais.Latitude || '',
                        longitude: dadosGerais.Longitude || '',
                        nome_obra: dadosGerais['Nome da Obra'] || '',
                        sentido: dadosGerais.Sentido || '',
                        data: dadosGerais.Data || '',
                        inspetor: dadosGerais.Inspetor || '',
                        // Características
                        comprimento_total: caracteristicas['Comp. total (m)'] || '',
                        largura_total: caracteristicas['Larg. total (m)'] || '',
                        largura_util: caracteristicas['Larg. útil (m)'] || '',
                        sentido_crescente: caracteristicas['Sentido crescente'] || '',
                        qtd_vaos: caracteristicas['Qtde vãos'] || '',
                        pilares: caracteristicas.Pilares || '',
                        juntas_dilatacao: caracteristicas.Juntas || '',
                        vaos_tipo: caracteristicas['Vãos-tipo'] || '',
                        tabuleiro_tipo: caracteristicas['Tabuleiro-tipo'] || '',
                        tipologia_longitudinal: caracteristicas['Tip. Long.'] || '',
                        tipologia_transversal: caracteristicas['Tip. Transv.'] || '',
                        tipologia_mesoestrutura: caracteristicas.Mesoestrutura || '',
                        tipologia_infraestrutura: caracteristicas.Infraestrutura || '',
                        sistemas_construtivos: caracteristicas['Sist. construtivos'] || '',
                        natureza_transposicao: caracteristicas['Natureza transp.'] || '',
                        materiais: caracteristicas.Materiais || '',
                        qtd_aparelhos_apoio: caracteristicas['Qtde apoios'] || '',
                        gabarito_vertical_sob: caracteristicas['Gabarito sob (m)'] || '',
                        gabarito_vertical_sobre: caracteristicas['Gabarito sobre (m)'] || '',
                        gabarito_navegavel_altura: caracteristicas['Navegável Altura (m)'] || '',
                        gabarito_navegavel_largura: caracteristicas['Navegável Largura (m)'] || '',
                        // Via / Sinalização - SOBRE
                        sobre_tipo_pista: viaSinalizacao['SOBRE: tipo'] || '',
                        sobre_faixas_p1: viaSinalizacao['SOBRE: faixas A'] || '',
                        sobre_faixas_p2: viaSinalizacao['SOBRE: faixas B'] || '',
                        sobre_barreira: viaSinalizacao['SOBRE: barreira'] || 'Não',
                        sobre_passeio: viaSinalizacao['SOBRE: passeios'] || 'Não',
                        sobre_gc: viaSinalizacao['SOBRE: guarda-corpos'] || 'Não',
                        sobre_tarjas: viaSinalizacao['SOBRE: tarjas'] || 'Não',
                        sobre_pintura: viaSinalizacao['SOBRE: pintura'] || '',
                        sobre_sinal_perigo: viaSinalizacao['SOBRE: sinal perigo'] || 'Não',
                        sobre_atenuadores: viaSinalizacao['SOBRE: atenuadores'] || 'Não',
                        sobre_sinal_lateral: viaSinalizacao['SOBRE: sinal lateral'] || 'Não',
                        sobre_sinal_vertical: viaSinalizacao['SOBRE: sinal vertical'] || 'Não',
                        sobre_iluminacao: viaSinalizacao['SOBRE: iluminação'] || 'Não',
                        sobre_ilum_cond: viaSinalizacao['SOBRE: cond. iluminação'] || 'Boas condições',
                        sobre_obs: viaSinalizacao['SOBRE: obs'] || '',
                        // Via / Sinalização - SOB
                        sob_tipo_pista: viaSinalizacao['SOB: tipo'] || '',
                        sob_faixas_p1: viaSinalizacao['SOB: faixas A'] || '',
                        sob_faixas_p2: viaSinalizacao['SOB: faixas B'] || '',
                        sob_sinal_vertical: viaSinalizacao['SOB: sinal vertical'] || 'Não',
                        sob_iluminacao: viaSinalizacao['SOB: iluminação'] || 'Não',
                        sob_ilum_cond: viaSinalizacao['SOB: cond. iluminação'] || 'Boas condições',
                        sob_obs: viaSinalizacao['SOB: obs'] || ''
                    },
                    contadores: {
                        camera: 1,
                        drone: 1
                    },
                    registros: registros.map(r => ({
                        id: Date.now() + Math.random().toString(36).substr(2,9),
                        elemento_nome: r['Elemento (extenso)'] || '',
                        elemento_sigla: r.Sigla || '',
                        numero_elemento: r.Número || '',
                        face: r.Face || '',
                        vao: r.Vão || '',
                        vista: r.Vista || '',
                        sentido_pista: r['Sentido pista'] || '',
                        anomalia: r.Anomalia || '',
                        comprimento: r['Comp. (m)'] || '',
                        largura: r['Larg. (m)'] || '',
                        abertura: r.Abertura || '',
                        tipo_foto: r['Tipo Foto'] || 'camera',
                        fotoInicial: r['Foto Inicial'] || '',
                        qtdFotos: r['Qtd Fotos'] || '',
                        observacoes: r.Observações || ''
                    }))
                };

                // Salvar no state e localStorage
                this.data[inspecaoId] = novaInspecao;
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
                console.log('✅ Dados importados da planilha com sucesso');
                return true;
            }

            throw new Error('Nenhum dado válido encontrado no arquivo. Verifique se a planilha contém as abas "Dados Gerais" e "Registros".');
        } catch (error) {
            console.error('❌ Erro ao importar Excel:', error);
            throw error instanceof Error ? error : new Error('Erro desconhecido ao importar arquivo');
        }
    }

    async exportToExcel() {
        try {
            // Sempre salva no localStorage primeiro
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));

            // Se estiver offline, apenas retorna true pois os dados estão salvos no localStorage
            if (!navigator.onLine) {
                console.log('Offline: dados salvos apenas no localStorage');
                return true;
            }

            // Converter dados para formato adequado para Excel
            const inspecoesData = Object.entries(this.data).map(([id, insp]) => ({
                id,
                dadosGerais: JSON.stringify(insp.dadosGerais),
                registros: JSON.stringify(insp.registros),
                contadores: JSON.stringify(insp.contadores)
            }));

            // Criar workbook
            const workbook = XLSX.utils.book_new();
            
            // Criar planilha de Inspeções
            const inspecoesSheet = XLSX.utils.json_to_sheet(inspecoesData);
            XLSX.utils.book_append_sheet(workbook, inspecoesSheet, 'Inspecoes');

            // Se online, tenta salvar o arquivo Excel
            try {
                const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
                const blob = new Blob([buffer], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                });

                // Tenta usar File System Access API
                const handle = await window.showSaveFilePicker({
                    suggestedName: this.filename,
                    types: [{
                        description: 'Planilha Excel',
                        accept: {'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']}
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(blob);
                await writable.close();
                console.log('Arquivo Excel salvo com sucesso');
            } catch (error) {
                console.log('Não foi possível salvar o arquivo Excel, fazendo download');
                XLSX.writeFile(workbook, this.filename);
            }

            return true;
        } catch (error) {
            console.error('Erro ao salvar dados:', error);
            return true; // Retorna true pois os dados já estão no localStorage
        }
    }

    async getAll() {
        if (!this._initialized) await this.init();
        return this.data ? { ...this.data } : {};
    }

    async get(id) {
        if (!this._initialized) await this.init();
        return this.data ? this.data[id] : null;
    }

    async put(inspecao) {
        if (!this._initialized) await this.init();
        if (!inspecao?.id) throw new Error('ID da inspeção é obrigatório');
        
        // Se this.data for null, inicializa
        if (this.data === null) this.data = {};
        
        this.data[inspecao.id] = inspecao;
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
        console.log(`✅ Inspeção ${inspecao.id} salva com sucesso`);
        return inspecao;
    }

    async delete(id) {
        if (!this._initialized) await this.init();
        if (!this.data?.[id]) throw new Error('Inspeção não encontrada');
        
        delete this.data[id];
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
        console.log(`✅ Inspeção ${id} deletada com sucesso`);
    }

    async clear() {
        this._initialized = true;
        this.data = {};
        localStorage.removeItem(this.STORAGE_KEY);
        console.log('✅ Banco de dados limpo');
    }

    get inspecoes() {
        return {
            toArray: async () => {
                if (!this._initialized) await this.init();
                return this.data ? Object.values(this.data) : [];
            },
            add: async (inspecao) => this.put(inspecao),
            put: async (inspecao) => this.put(inspecao),
            delete: async (id) => this.delete(id),
            clear: async () => this.clear()
        };
    }
}