class ExcelStorage {
    constructor() {
        this.filename = 'inspecoes_database.xlsx';
        this.data = {};
        this.STORAGE_KEY = 'INSPECOES_DATA';
    }

    async init() {
        try {
            // Primeiro tenta carregar do localStorage
            const savedData = localStorage.getItem(this.STORAGE_KEY);
            if (savedData) {
                try {
                    const parsed = JSON.parse(savedData);
                    if (parsed && typeof parsed === 'object') {
                        this.data = parsed;
                        console.log('Dados carregados do localStorage');
                        return true;
                    }
                } catch (e) {
                    console.warn('Erro ao parsear dados do localStorage:', e);
                }
            }

            // Se não houver dados válidos no localStorage, tenta carregar do Excel
            const response = await fetch(this.filename);
            const buffer = await response.arrayBuffer();
            const success = await this.loadFromBuffer(buffer);
            
            if (success) {
                // Salva no localStorage como backup
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
            }
            
            return success;
        } catch (error) {
            console.log('Banco de dados não encontrado, criando novo...');
            return this.createNewDatabase();
        }
    }

    async loadFromBuffer(buffer) {
        try {
            const workbook = XLSX.read(buffer, { type: 'array' });
            
            // Planilha de Inspeções
            const inspecoesSheet = workbook.Sheets['Inspecoes'];
            if (inspecoesSheet) {
                const inspecoes = XLSX.utils.sheet_to_json(inspecoesSheet);
                this.data = inspecoes.reduce((acc, insp) => {
                    // Converter string JSON de volta para objeto
                    acc[insp.id] = {
                        ...insp,
                        dadosGerais: JSON.parse(insp.dadosGerais || '{}'),
                        registros: JSON.parse(insp.registros || '[]'),
                        contadores: JSON.parse(insp.contadores || '{}')
                    };
                    return acc;
                }, {});
                
                // Salva no localStorage como backup
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
            }

            return true;
        } catch (error) {
            console.error('Erro ao carregar Excel:', error);
            return false;
        }
    }

    createNewDatabase() {
        this.data = {};
        // Salva estado inicial no localStorage
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
        return this.saveToFile();
    }

    async saveToFile() {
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
        return { ...this.data };
    }

    async get(id) {
        return this.data[id];
    }

    async put(inspecao) {
        if (!inspecao || !inspecao.id) throw new Error('ID da inspeção é obrigatório');
        this.data[inspecao.id] = inspecao;
        await this.saveToFile();
        return inspecao;
    }

    async delete(id) {
        if (!this.data[id]) throw new Error('Inspeção não encontrada');
        delete this.data[id];
        await this.saveToFile();
    }

    async clear() {
        this.data = {};
        localStorage.removeItem(this.STORAGE_KEY);
        await this.saveToFile();
    }

    // Interface compatível com Dexie
    get inspecoes() {
        return {
            toArray: async () => Object.values(this.data),
            add: async (inspecao) => this.put(inspecao),
            put: async (inspecao) => this.put(inspecao),
            delete: async (id) => this.delete(id),
            clear: async () => this.clear()
        };
    }
}