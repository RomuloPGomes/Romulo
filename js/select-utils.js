// Função para remover acentos de uma string
function removerAcentos(str) {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Função para normalizar texto para busca
function normalizarTexto(texto) {
    return removerAcentos(texto.toLowerCase().trim());
}

// Função para comparar textos normalizados
function compararTextos(texto1, texto2) {
    return normalizarTexto(texto1).includes(normalizarTexto(texto2));
}

// Inicializa o Select2 em um elemento
function initSelect2(elemento, placeholder, allowClear = true) {
    if (typeof window === 'undefined' || typeof window.$ === 'undefined' || typeof $.fn?.select2 !== 'function') {
        return; // Fallback para select nativo
    }
    $(elemento).select2({
        theme: 'bootstrap4',
        width: '100%',
        placeholder: placeholder,
        allowClear: allowClear,
        language: {
            noResults: function() {
                return "Nenhum resultado encontrado";
            },
            searching: function() {
                return "Procurando...";
            }
        },
        matcher: function(params, data) {
            // Se não há termo de busca, retorna todos os itens
            if ($.trim(params.term) === '') {
                return data;
            }

            // Não inclui undefined/null/etc
            if (typeof data.text === 'undefined') {
                return null;
            }

            // Busca com texto normalizado (sem acentos)
            if (compararTextos(data.text, params.term)) {
                return data;
            }

            // Nada encontrado
            return null;
        }
    });
}

// Função para limpar um select
function limparSelect(elemento) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).val(null).trigger('change');
    }
}

// Função para definir o valor de um select
function setarValorSelect(elemento, valor) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).val(valor).trigger('change');
    }
}

// Função para atualizar as opções de um select
function atualizarOpcoesSelect(elemento, opcoes) {
    if (typeof window === 'undefined' || typeof window.$ === 'undefined') return;
    const select = $(elemento);
    select.empty(); // Remove opções existentes
    
    // Adiciona placeholder se existir
    if (select.data('placeholder')) {
        select.append(new Option('', '', true, true));
    }
    
    // Adiciona novas opções
    opcoes.forEach(opcao => {
        select.append(new Option(opcao.text, opcao.value, false, false));
    });
    
    select.trigger('change');
}

// Função para obter o texto selecionado de um select
function getTextoSelecionado(elemento) {
    if (typeof window === 'undefined' || typeof window.$ === 'undefined') return '';
    const option = $(elemento).find(':selected');
    return option.length ? option.text() : '';
}

// Função para obter o valor selecionado de um select
function getValorSelecionado(elemento) {
    if (typeof window === 'undefined' || typeof window.$ === 'undefined') return null;
    return $(elemento).val();
}

// Função para verificar se um select tem valor selecionado
function temValorSelecionado(elemento) {
    return getValorSelecionado(elemento) !== null && 
           getValorSelecionado(elemento) !== '';
}

// Função para desabilitar um select
function desabilitarSelect(elemento) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).prop('disabled', true).trigger('change');
    }
}

// Função para habilitar um select
function habilitarSelect(elemento) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).prop('disabled', false).trigger('change');
    }
}

// Função para adicionar evento de mudança em um select
function onMudancaSelect(elemento, callback) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).on('change', callback);
    }
}

// Função para remover evento de mudança de um select
function removerEventoMudanca(elemento) {
    if (typeof window !== 'undefined' && typeof window.$ !== 'undefined') {
        $(elemento).off('change');
    }
}

// Função para reinicializar todos os selects em uma página ou container
function reinicializarSelects(container = 'body') {
    if (typeof window === 'undefined' || typeof window.$ === 'undefined' || typeof $.fn?.select2 !== 'function') {
        return; // sem select2 disponível
    }
    try {
        $(`${container} select`).select2('destroy');
    } catch (e) { /* ignore */ }
    $(`${container} select`).select2({ width: '100%', theme: 'bootstrap4' });
}

// Exporta as funções
export {
    initSelect2,
    limparSelect,
    setarValorSelect,
    atualizarOpcoesSelect,
    getTextoSelecionado,
    getValorSelecionado,
    temValorSelecionado,
    desabilitarSelect,
    habilitarSelect,
    onMudancaSelect,
    removerEventoMudanca,
    reinicializarSelects
};