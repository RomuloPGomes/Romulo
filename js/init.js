// Inicialização dos componentes Select2
import DataIO from './data-io.js';
import { reinicializarSelects } from './select-utils.js';

document.addEventListener('DOMContentLoaded', () => {
    // Inicializar todos os selects pesquisáveis
    DataIO.initializeSelects();

    // Atualizar Select2 quando mudar de aba
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            setTimeout(() => reinicializarSelects(), 0);
        });
    });

    // Atualizar Select2 quando editar/duplicar registro
    window.editRegistro = function(id) {
        appState.editingRecordId = id;
        populateFormWithRecord(id);
        submitBtn.textContent = '💾 Atualizar Registro';
        cancelEditBtn.classList.remove('hidden');
        showTab('registros', document.querySelector('.tab[data-tab="registros"]'));
        inspectionForm.scrollIntoView({behavior:'smooth'});
        
        // Re-inicializar Select2
        setTimeout(() => reinicializarSelects(), 0);
    };

    window.duplicateRegistro = function(id) {
        appState.editingRecordId = null;
        const ins = appState.db[appState.activeInspecaoId];
        const r = ins.registros.find(x => x.id === id);
        if (!r) return;
        
        populateFormWithRecord(id);
        submitBtn.textContent = '💾 Salvar Registro';
        cancelEditBtn.classList.add('hidden');
        
        const tipo = tipoFotoSelect.value;
        if (tipo === 'camera') {
            fotoInicialCameraInput.value = ins.contadores.camera;
        } else {
            fotoInicialDroneInput.value = ins.contadores.drone;
        }
        
        updatePhotoInfo();
        inspectionForm.scrollIntoView({behavior:'smooth'});
        showToast('Registro duplicado: ajuste e salve.', 'info');
        
        // Re-inicializar Select2
        setTimeout(() => reinicializarSelects(), 0);
    };
});