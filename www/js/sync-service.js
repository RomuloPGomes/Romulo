// SyncService - Gerencia a sincronização dos dados quando houver conexão
class SyncService {
    constructor(storage) {
        this.storage = storage;
        this.syncQueue = [];
        this.isSyncing = false;
        this.serverUrl = 'https://seu-servidor.com/api';  // Altere para seu servidor
    }

    // Inicializa o serviço de sync
    async init() {
        // Carrega pendências do SQLite
        const pendingSyncs = await this.storage.getPendingSyncs();
        this.syncQueue.push(...pendingSyncs);

        // Configura listener de conexão
        window.addEventListener('online', () => this.startSync());
        window.addEventListener('offline', () => this.stopSync());

        // Se estiver online, inicia sync
        if (navigator.onLine) {
            this.startSync();
        }
    }

    // Inicia o processo de sincronização
    async startSync() {
        if (this.isSyncing || !navigator.onLine) return;
        this.isSyncing = true;

        try {
            while (this.syncQueue.length > 0) {
                const item = this.syncQueue[0];
                
                // Tenta sincronizar
                const success = await this.syncItem(item);
                
                if (success) {
                    // Remove da fila e marca como sincronizado
                    this.syncQueue.shift();
                    await this.storage.markAsSynced(item.id);
                } else {
                    // Se falhou, para o sync para tentar depois
                    break;
                }
            }
        } catch (error) {
            console.error('❌ Erro na sincronização:', error);
        } finally {
            this.isSyncing = false;
        }
    }

    // Para o processo de sincronização
    stopSync() {
        this.isSyncing = false;
    }

    // Adiciona item para sincronização
    addToSyncQueue(item) {
        // Verifica se já existe na fila
        const index = this.syncQueue.findIndex(i => i.id === item.id);
        if (index >= 0) {
            this.syncQueue[index] = item;
        } else {
            this.syncQueue.push(item);
        }

        // Se estiver online, tenta sincronizar
        if (navigator.onLine && !this.isSyncing) {
            this.startSync();
        }
    }

    // Sincroniza um item com o servidor
    async syncItem(item) {
        try {
            // Envia dados para o servidor
            const response = await fetch(`${this.serverUrl}/inspecoes/${item.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(item)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            console.log(`✅ Inspeção ${item.id} sincronizada com sucesso`);
            return true;

        } catch (error) {
            console.error(`❌ Erro ao sincronizar inspeção ${item.id}:`, error);
            return false;
        }
    }
}

export default SyncService;