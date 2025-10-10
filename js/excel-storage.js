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
            
            // Se não conseguir ler do backup, tenta ler da planilha normal
            const inspecoesSheet = workbook.Sheets['Inspecoes'];
            if (inspecoesSheet) {
                const inspecoes = XLSX.utils.sheet_to_json(inspecoesSheet);
                this.data = inspecoes.reduce((acc, insp) => {
                    if (!insp.id) return acc;
                    try {
                        acc[insp.id] = {
                            id: insp.id,
                            dadosGerais: JSON.parse(insp.dadosGerais || '{}'),
                            registros: JSON.parse(insp.registros || '[]'),
                            contadores: JSON.parse(insp.contadores || '{}')
                        };
                    } catch (e) {
                        console.warn(`⚠️ Erro ao parsear dados da inspeção ${insp.id}:`, e);
                    }
                    return acc;
                }, {});
                
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
                console.log('✅ Dados importados da planilha');
                return true;
            }

            throw new Error('Nenhum dado válido encontrado no arquivo');
        } catch (error) {
            console.error('❌ Erro ao importar Excel:', error);
            throw error;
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