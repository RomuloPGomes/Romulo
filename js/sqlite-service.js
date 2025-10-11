import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

export class SQLiteService {
    constructor() {
        this.sqlite = new SQLiteConnection(CapacitorSQLite);
        this.db = null;
        this._initialized = false;
    }

    async init() {
        try {
            // Se já inicializado, retorna
            if (this._initialized && this.db) {
                return true;
            }

            // Criar/abrir banco de dados
            this.db = await this.sqlite.createConnection(
                'inspecoes_db',
                false,
                'no-encryption',
                1,
                false
            );

            await this.db.open();

            // Criar tabelas se não existirem
            await this.db.execute({
                statements: `
                    CREATE TABLE IF NOT EXISTS inspecoes (
                        id TEXT PRIMARY KEY,
                        dados_gerais TEXT NOT NULL,
                        contadores TEXT NOT NULL,
                        created_at INTEGER,
                        updated_at INTEGER,
                        sync_status TEXT DEFAULT 'pending'
                    );

                    CREATE TABLE IF NOT EXISTS registros (
                        id TEXT PRIMARY KEY,
                        inspecao_id TEXT NOT NULL,
                        elemento_nome TEXT,
                        elemento_sigla TEXT,
                        numero_elemento TEXT,
                        face TEXT,
                        vao TEXT,
                        vista TEXT,
                        sentido_pista TEXT,
                        anomalia TEXT,
                        comprimento TEXT,
                        largura TEXT,
                        abertura TEXT,
                        tipo_foto TEXT,
                        foto_inicial TEXT,
                        qtd_fotos TEXT,
                        observacoes TEXT,
                        created_at INTEGER,
                        updated_at INTEGER,
                        sync_status TEXT DEFAULT 'pending',
                        FOREIGN KEY (inspecao_id) REFERENCES inspecoes(id) ON DELETE CASCADE
                    );

                    CREATE INDEX IF NOT EXISTS idx_inspecao_id ON registros(inspecao_id);
                    CREATE INDEX IF NOT EXISTS idx_sync_status ON inspecoes(sync_status);
                    CREATE INDEX IF NOT EXISTS idx_reg_sync_status ON registros(sync_status);
                `
            });

            this._initialized = true;
            console.log('✅ SQLite inicializado com sucesso');
            return true;

        } catch (error) {
            console.error('❌ Erro ao inicializar SQLite:', error);
            return false;
        }
    }

    async getAllInspecoes() {
        if (!this._initialized) await this.init();

        const result = await this.db.query({
            statements: 'SELECT * FROM inspecoes ORDER BY created_at DESC'
        });

        return result.values.map(row => ({
            id: row.id,
            ...JSON.parse(row.dados_gerais),
            contadores: JSON.parse(row.contadores),
            registros: [], // será preenchido em seguida
            sync_status: row.sync_status
        }));
    }

    async getRegistros(inspecaoId) {
        if (!this._initialized) await this.init();

        const result = await this.db.query({
            statements: 'SELECT * FROM registros WHERE inspecao_id = ? ORDER BY created_at DESC',
            values: [inspecaoId]
        });

        return result.values.map(row => ({
            id: row.id,
            elemento_nome: row.elemento_nome,
            elemento_sigla: row.elemento_sigla,
            numero_elemento: row.numero_elemento,
            face: row.face,
            vao: row.vao,
            vista: row.vista,
            sentido_pista: row.sentido_pista,
            anomalia: row.anomalia,
            comprimento: row.comprimento,
            largura: row.largura,
            abertura: row.abertura,
            tipo_foto: row.tipo_foto,
            foto_inicial: row.foto_inicial,
            qtd_fotos: row.qtd_fotos,
            observacoes: row.observacoes,
            sync_status: row.sync_status
        }));
    }

    async putInspecao(inspecao) {
        if (!this._initialized) await this.init();
        if (!inspecao?.id) throw new Error('ID da inspeção é obrigatório');

        const now = Date.now();
        const { registros, ...dadosGerais } = inspecao;

        // Inserir/atualizar inspeção
        await this.db.run({
            statements: `
                INSERT INTO inspecoes (id, dados_gerais, contadores, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (id) DO UPDATE SET
                    dados_gerais = excluded.dados_gerais,
                    contadores = excluded.contadores,
                    updated_at = excluded.updated_at,
                    sync_status = 'pending'
            `,
            values: [
                inspecao.id,
                JSON.stringify(dadosGerais),
                JSON.stringify(inspecao.contadores || {}),
                now,
                now
            ]
        });

        // Se tem registros, salvar cada um
        if (Array.isArray(registros)) {
            for (const reg of registros) {
                await this.putRegistro(inspecao.id, reg);
            }
        }

        return inspecao;
    }

    async putRegistro(inspecaoId, registro) {
        if (!this._initialized) await this.init();
        if (!registro?.id) throw new Error('ID do registro é obrigatório');

        const now = Date.now();

        await this.db.run({
            statements: `
                INSERT INTO registros (
                    id, inspecao_id, elemento_nome, elemento_sigla,
                    numero_elemento, face, vao, vista, sentido_pista,
                    anomalia, comprimento, largura, abertura,
                    tipo_foto, foto_inicial, qtd_fotos, observacoes,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO UPDATE SET
                    elemento_nome = excluded.elemento_nome,
                    elemento_sigla = excluded.elemento_sigla,
                    numero_elemento = excluded.numero_elemento,
                    face = excluded.face,
                    vao = excluded.vao,
                    vista = excluded.vista,
                    sentido_pista = excluded.sentido_pista,
                    anomalia = excluded.anomalia,
                    comprimento = excluded.comprimento,
                    largura = excluded.largura,
                    abertura = excluded.abertura,
                    tipo_foto = excluded.tipo_foto,
                    foto_inicial = excluded.foto_inicial,
                    qtd_fotos = excluded.qtd_fotos,
                    observacoes = excluded.observacoes,
                    updated_at = excluded.updated_at,
                    sync_status = 'pending'
            `,
            values: [
                registro.id,
                inspecaoId,
                registro.elemento_nome || '',
                registro.elemento_sigla || '',
                registro.numero_elemento || '',
                registro.face || '',
                registro.vao || '',
                registro.vista || '',
                registro.sentido_pista || '',
                registro.anomalia || '',
                registro.comprimento || '',
                registro.largura || '',
                registro.abertura || '',
                registro.tipo_foto || '',
                registro.foto_inicial || '',
                registro.qtd_fotos || '',
                registro.observacoes || '',
                now,
                now
            ]
        });

        return registro;
    }

    async deleteInspecao(id) {
        if (!this._initialized) await this.init();

        // Deletar registros primeiro (cascade)
        await this.db.run({
            statements: 'DELETE FROM registros WHERE inspecao_id = ?',
            values: [id]
        });

        // Deletar inspeção
        await this.db.run({
            statements: 'DELETE FROM inspecoes WHERE id = ?',
            values: [id]
        });
    }

    async deleteRegistro(id) {
        if (!this._initialized) await this.init();

        await this.db.run({
            statements: 'DELETE FROM registros WHERE id = ?',
            values: [id]
        });
    }

    async getPendingSyncs() {
        if (!this._initialized) await this.init();

        // Buscar inspeções pendentes
        const inspecoes = await this.db.query({
            statements: 'SELECT * FROM inspecoes WHERE sync_status = "pending"'
        });

        // Buscar registros pendentes
        const registros = await this.db.query({
            statements: 'SELECT * FROM registros WHERE sync_status = "pending"'
        });

        return {
            inspecoes: inspecoes.values,
            registros: registros.values
        };
    }

    async markSynced(type, id) {
        if (!this._initialized) await this.init();

        const table = type === 'inspecao' ? 'inspecoes' : 'registros';
        await this.db.run({
            statements: `UPDATE ${table} SET sync_status = "synced" WHERE id = ?`,
            values: [id]
        });
    }

    async close() {
        if (this.db) {
            await this.db.close();
            this.db = null;
            this._initialized = false;
        }
    }
}