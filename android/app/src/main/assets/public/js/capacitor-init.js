// Adiciona SQLite e sincronização ao PWA
import { SQLiteService } from './sqlite-service.js';
import { SyncService } from './sync-service.js';

const sqliteService = new SQLiteService();
const syncService = new SyncService(sqliteService);

document.addEventListener('DOMContentLoaded', () => {
    // Inicializa SQLite
    sqliteService.init().then(success => {
        if (success) {
            console.log('SQLite inicializado com sucesso');
            // Inicia monitoramento de sincronização
            syncService.startSyncMonitoring();
        } else {
            console.error('Erro ao inicializar SQLite');
        }
    });

    // Atualizar o indicador de status offline
    const updateOfflineIndicator = () => {
        const indicator = document.getElementById('offlineIndicator');
        if (indicator) {
            indicator.style.display = navigator.onLine ? 'none' : 'block';
            indicator.textContent = navigator.onLine ? '' : '📱 Modo Offline (seus dados estão seguros)';
        }
    };

    // Monitorar status de conexão
    window.addEventListener('online', updateOfflineIndicator);
    window.addEventListener('offline', updateOfflineIndicator);
    updateOfflineIndicator(); // Estado inicial
});