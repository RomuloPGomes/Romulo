// SQLiteStorage class - Gerencia a persistência dos dados em SQLite para Android
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';

class SQLiteStorage {
    constructor() {
        this.sqliteConnection = new SQLiteConnection(CapacitorSQLite);
        this.dbName = 'inspecoes.db';
        this.initialized = false;
    }

    async init() {
        try {
            // Se já inicializado, retorna
            if (this.initialized) {
                return true;
            }

            // Criar/abrir banco
            const db = await this.sqliteConnection.createConnection(
                this.dbName,
                false,
                'no-encryption',
                1,
                false
            );

            await db.open();

            // Criar tabelas se não existirem
            await db.execute({
                statements: `
                    CREATE TABLE IF NOT EXISTS inspecoes (
                        id TEXT PRIMARY KEY,
                        dados_gerais TEXT NOT NULL,
                        contadores TEXT NOT NULL,
                        sync_status TEXT DEFAULT 'pending',
                        updated_at INTEGER DEFAULT (strftime('%s','now'))
                    );

                    CREATE TABLE IF NOT EXISTS registros (
                        id TEXT PRIMARY KEY,
                        inspecao_id TEXT NOT NULL,
                        dados TEXT NOT NULL,
                        sync_status TEXT DEFAULT 'pending',
                        updated_at INTEGER DEFAULT (strftime('%s','now')),
                        FOREIGN KEY (inspecao_id) REFERENCES inspecoes(id)
                    );

                    CREATE INDEX IF NOT EXISTS idx_registros_inspecao 
                    ON registros(inspecao_id);

                    CREATE INDEX IF NOT EXISTS idx_sync_status 
                    ON inspecoes(sync_status);
                `
            });

            this.initialized = true;
            console.log('✅ Banco SQLite inicializado com sucesso');
            return true;

        } catch (error) {
            console.error('❌ Erro fatal ao inicializar banco SQLite:', error);
            return false;
        }
    }

    async importFromExcel(file) {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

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
                            // Iniciar transação
                            await db.execute({ statements: 'BEGIN TRANSACTION;' });

                            // Importar cada inspeção
                            for (const [id, inspecao] of Object.entries(jsonData)) {
                                // Inserir inspeção
                                await db.execute({
                                    statements: `
                                        INSERT OR REPLACE INTO inspecoes 
                                        (id, dados_gerais, contadores, sync_status, updated_at)
                                        VALUES (?, ?, ?, 'synced', strftime('%s','now'));
                                    `,
                                    values: [
                                        id,
                                        JSON.stringify(inspecao.dadosGerais),
                                        JSON.stringify(inspecao.contadores)
                                    ]
                                });

                                // Inserir registros
                                for (const registro of inspecao.registros) {
                                    await db.execute({
                                        statements: `
                                            INSERT OR REPLACE INTO registros
                                            (id, inspecao_id, dados, sync_status, updated_at)
                                            VALUES (?, ?, ?, 'synced', strftime('%s','now'));
                                        `,
                                        values: [
                                            registro.id,
                                            id,
                                            JSON.stringify(registro)
                                        ]
                                    });
                                }
                            }

                            // Commit transação
                            await db.execute({ statements: 'COMMIT;' });
                            console.log('✅ Dados importados do backup JSON para SQLite');
                            return true;
                        }
                    } catch (e) {
                        console.warn('⚠️ Erro ao ler backup JSON:', e);
                        await db.execute({ statements: 'ROLLBACK;' });
                    }
                }
            }

            // Se não conseguiu ler do backup, tenta ler as abas individuais
            const dadosGeraisSheet = workbook.Sheets['Dados Gerais'];
            const caracteristicasSheet = workbook.Sheets['Características'];
            const viaSinalizacaoSheet = workbook.Sheets['Via_Sinalização'];
            const registrosSheet = workbook.Sheets['Registros'];

            if (dadosGeraisSheet && registrosSheet) {
                // Ler dados das planilhas
                const dadosGerais = XLSX.utils.sheet_to_json(dadosGeraisSheet)[0] || {};
                const caracteristicas = XLSX.utils.sheet_to_json(caracteristicasSheet)[0] || {};
                const viaSinalizacao = XLSX.utils.sheet_to_json(viaSinalizacaoSheet)[0] || {};
                const registros = XLSX.utils.sheet_to_json(registrosSheet) || [];

                if (!dadosGerais.Rodovia || !dadosGerais.KM) {
                    throw new Error('Rodovia e KM são obrigatórios na planilha');
                }

                // Criar ID da inspeção
                const inspecaoId = `${dadosGerais.Rodovia.trim()}_${dadosGerais.KM.trim()}`.replace(/ /g, '_');

                // Iniciar transação
                await db.execute({ statements: 'BEGIN TRANSACTION;' });

                try {
                    // Inserir dados gerais
                    const dadosGeraisObj = {
                        concessionaria: dadosGerais.Concessionária || '',
                        rodovia: dadosGerais.Rodovia || '',
                        km: dadosGerais.KM || '',
                        latitude: dadosGerais.Latitude || '',
                        longitude: dadosGerais.Longitude || '',
                        nome_obra: dadosGerais['Nome da Obra'] || '',
                        sentido: dadosGerais.Sentido || '',
                        data: dadosGerais.Data || '',
                        inspetor: dadosGerais.Inspetor || '',
                        // ... demais campos ...
                    };

                    await db.execute({
                        statements: `
                            INSERT OR REPLACE INTO inspecoes 
                            (id, dados_gerais, contadores, sync_status, updated_at)
                            VALUES (?, ?, ?, 'pending', strftime('%s','now'));
                        `,
                        values: [
                            inspecaoId,
                            JSON.stringify(dadosGeraisObj),
                            JSON.stringify({ camera: 1, drone: 1 })
                        ]
                    });

                    // Inserir registros
                    for (const r of registros) {
                        const registro = {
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
                        };

                        await db.execute({
                            statements: `
                                INSERT OR REPLACE INTO registros
                                (id, inspecao_id, dados, sync_status, updated_at)
                                VALUES (?, ?, ?, 'pending', strftime('%s','now'));
                            `,
                            values: [
                                registro.id,
                                inspecaoId,
                                JSON.stringify(registro)
                            ]
                        });
                    }

                    // Commit transação
                    await db.execute({ statements: 'COMMIT;' });
                    console.log('✅ Dados importados da planilha para SQLite');
                    return true;

                } catch (error) {
                    await db.execute({ statements: 'ROLLBACK;' });
                    throw error;
                }
            }

            throw new Error('Nenhum dado válido encontrado no arquivo');

        } catch (error) {
            console.error('❌ Erro ao importar Excel:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async exportToExcel() {
        if (!this.initialized) await this.init();

        try {
            const db = await this.sqliteConnection.createConnection(this.dbName);
            await db.open();

            // Criar workbook
            const workbook = XLSX.utils.book_new();

            // Buscar todas as inspeções
            const { values: inspecoes } = await db.query({
                statement: 'SELECT * FROM inspecoes;'
            });

            // Criar objeto para backup
            const backupData = {};

            for (const insp of inspecoes) {
                const dadosGerais = JSON.parse(insp.dados_gerais);
                const contadores = JSON.parse(insp.contadores);

                // Buscar registros desta inspeção
                const { values: registros } = await db.query({
                    statement: 'SELECT * FROM registros WHERE inspecao_id = ?;',
                    values: [insp.id]
                });

                // Montar objeto da inspeção
                backupData[insp.id] = {
                    id: insp.id,
                    dadosGerais,
                    contadores,
                    registros: registros.map(r => JSON.parse(r.dados))
                };

                // Criar planilhas individuais
                const dadosGeraisSheet = XLSX.utils.json_to_sheet([{
                    'Concessionária': dadosGerais.concessionaria,
                    'Rodovia': dadosGerais.rodovia,
                    'KM': dadosGerais.km,
                    // ... demais campos ...
                }]);
                XLSX.utils.book_append_sheet(workbook, dadosGeraisSheet, 'Dados Gerais');

                // ... criar demais planilhas ...

                break; // Por enquanto exporta só a primeira inspeção
            }

            // Criar aba de Backup
            const backupSheet = XLSX.utils.json_to_sheet([{
                'Backup Completo (JSON)': JSON.stringify(backupData)
            }]);
            XLSX.utils.book_append_sheet(workbook, backupSheet, 'Backup');

            // Gerar arquivo
            const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([buffer], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            });

            // Salvar arquivo
            if (Capacitor.isNativePlatform()) {
                const { Filesystem } = Capacitor.Plugins;
                const fileName = 'inspecoes_database.xlsx';
                const base64Data = await this.blobToBase64(blob);

                await Filesystem.writeFile({
                    path: fileName,
                    data: base64Data,
                    directory: 'DOCUMENTS'
                });

                console.log('✅ Arquivo Excel salvo em Documents');
            } else {
                // Fallback para web
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'inspecoes_database.xlsx';
                a.click();
                window.URL.revokeObjectURL(url);
            }

            await db.close();
            return true;

        } catch (error) {
            console.error('❌ Erro ao exportar Excel:', error);
            throw error;
        }
    }

    // Funções auxiliares
    async blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    async getAll() {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            const result = {};

            // Buscar todas as inspeções
            const { values: inspecoes } = await db.query({
                statement: 'SELECT * FROM inspecoes;'
            });

            for (const insp of inspecoes) {
                // Buscar registros desta inspeção
                const { values: registros } = await db.query({
                    statement: 'SELECT * FROM registros WHERE inspecao_id = ?;',
                    values: [insp.id]
                });

                // Montar objeto da inspeção
                result[insp.id] = {
                    id: insp.id,
                    dadosGerais: JSON.parse(insp.dados_gerais),
                    contadores: JSON.parse(insp.contadores),
                    registros: registros.map(r => JSON.parse(r.dados))
                };
            }

            return result;

        } catch (error) {
            console.error('❌ Erro ao buscar dados:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async get(id) {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            // Buscar inspeção
            const { values: inspecoes } = await db.query({
                statement: 'SELECT * FROM inspecoes WHERE id = ?;',
                values: [id]
            });

            if (!inspecoes.length) {
                return null;
            }

            // Buscar registros
            const { values: registros } = await db.query({
                statement: 'SELECT * FROM registros WHERE inspecao_id = ?;',
                values: [id]
            });

            // Montar objeto
            return {
                id,
                dadosGerais: JSON.parse(inspecoes[0].dados_gerais),
                contadores: JSON.parse(inspecoes[0].contadores),
                registros: registros.map(r => JSON.parse(r.dados))
            };

        } catch (error) {
            console.error('❌ Erro ao buscar inspeção:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async put(inspecao) {
        if (!this.initialized) await this.init();
        if (!inspecao?.id) throw new Error('ID da inspeção é obrigatório');

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            // Iniciar transação
            await db.execute({ statements: 'BEGIN TRANSACTION;' });

            // Inserir/atualizar inspeção
            await db.execute({
                statements: `
                    INSERT OR REPLACE INTO inspecoes 
                    (id, dados_gerais, contadores, sync_status, updated_at)
                    VALUES (?, ?, ?, 'pending', strftime('%s','now'));
                `,
                values: [
                    inspecao.id,
                    JSON.stringify(inspecao.dadosGerais),
                    JSON.stringify(inspecao.contadores)
                ]
            });

            // Remover registros antigos
            await db.execute({
                statements: 'DELETE FROM registros WHERE inspecao_id = ?;',
                values: [inspecao.id]
            });

            // Inserir novos registros
            for (const registro of inspecao.registros) {
                await db.execute({
                    statements: `
                        INSERT INTO registros
                        (id, inspecao_id, dados, sync_status, updated_at)
                        VALUES (?, ?, ?, 'pending', strftime('%s','now'));
                    `,
                    values: [
                        registro.id,
                        inspecao.id,
                        JSON.stringify(registro)
                    ]
                });
            }

            // Commit transação
            await db.execute({ statements: 'COMMIT;' });
            console.log(`✅ Inspeção ${inspecao.id} salva com sucesso`);
            return inspecao;

        } catch (error) {
            await db.execute({ statements: 'ROLLBACK;' });
            console.error('❌ Erro ao salvar inspeção:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async delete(id) {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            // Iniciar transação
            await db.execute({ statements: 'BEGIN TRANSACTION;' });

            // Excluir registros
            await db.execute({
                statements: 'DELETE FROM registros WHERE inspecao_id = ?;',
                values: [id]
            });

            // Excluir inspeção
            await db.execute({
                statements: 'DELETE FROM inspecoes WHERE id = ?;',
                values: [id]
            });

            // Commit transação
            await db.execute({ statements: 'COMMIT;' });
            console.log(`✅ Inspeção ${id} deletada com sucesso`);

        } catch (error) {
            await db.execute({ statements: 'ROLLBACK;' });
            console.error('❌ Erro ao deletar inspeção:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async clear() {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            // Iniciar transação
            await db.execute({ statements: 'BEGIN TRANSACTION;' });

            // Limpar tabelas
            await db.execute({ statements: 'DELETE FROM registros;' });
            await db.execute({ statements: 'DELETE FROM inspecoes;' });

            // Commit transação
            await db.execute({ statements: 'COMMIT;' });
            console.log('✅ Banco de dados limpo');

        } catch (error) {
            await db.execute({ statements: 'ROLLBACK;' });
            console.error('❌ Erro ao limpar banco:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    // API de compatibilidade com IndexedDB
    get inspecoes() {
        return {
            toArray: async () => {
                const all = await this.getAll();
                return Object.values(all);
            },
            add: async (inspecao) => this.put(inspecao),
            put: async (inspecao) => this.put(inspecao),
            delete: async (id) => this.delete(id),
            clear: async () => this.clear()
        };
    }

    // API de sincronização
    async getPendingSyncs() {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            const result = [];

            // Buscar inspeções pendentes
            const { values: inspecoes } = await db.query({
                statement: `
                    SELECT * FROM inspecoes 
                    WHERE sync_status = 'pending'
                    ORDER BY updated_at;
                `
            });

            for (const insp of inspecoes) {
                // Buscar registros pendentes
                const { values: registros } = await db.query({
                    statement: `
                        SELECT * FROM registros 
                        WHERE inspecao_id = ? 
                        AND sync_status = 'pending'
                        ORDER BY updated_at;
                    `,
                    values: [insp.id]
                });

                // Montar objeto de sincronização
                result.push({
                    id: insp.id,
                    dadosGerais: JSON.parse(insp.dados_gerais),
                    contadores: JSON.parse(insp.contadores),
                    registros: registros.map(r => JSON.parse(r.dados)),
                    updatedAt: insp.updated_at
                });
            }

            return result;

        } catch (error) {
            console.error('❌ Erro ao buscar pendências:', error);
            throw error;
        } finally {
            await db.close();
        }
    }

    async markAsSynced(id) {
        if (!this.initialized) await this.init();

        const db = await this.sqliteConnection.createConnection(this.dbName);
        await db.open();

        try {
            // Iniciar transação
            await db.execute({ statements: 'BEGIN TRANSACTION;' });

            // Atualizar status da inspeção
            await db.execute({
                statements: `
                    UPDATE inspecoes 
                    SET sync_status = 'synced'
                    WHERE id = ?;
                `,
                values: [id]
            });

            // Atualizar status dos registros
            await db.execute({
                statements: `
                    UPDATE registros 
                    SET sync_status = 'synced'
                    WHERE inspecao_id = ?;
                `,
                values: [id]
            });

            // Commit transação
            await db.execute({ statements: 'COMMIT;' });
            console.log(`✅ Inspeção ${id} marcada como sincronizada`);

        } catch (error) {
            await db.execute({ statements: 'ROLLBACK;' });
            console.error('❌ Erro ao marcar como sincronizado:', error);
            throw error;
        } finally {
            await db.close();
        }
    }
}

export default SQLiteStorage;