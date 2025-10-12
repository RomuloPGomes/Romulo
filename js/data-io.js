// Import e Export de dados usando Select2 para listas pesquisáveis
// Atenção: em ambiente Capacitor/Android o Select2/jQuery podem vir apenas via globals (CDN).
// Não faça import ESM de 'select2' aqui para não quebrar o bundle; use guardas.
import { initSelect2 } from './select-utils.js';

export default class DataIO {
    static initializeSelects() {
        // Se jQuery/Select2 não estão disponíveis, evita quebrar a UI.
        if (typeof window === 'undefined' || typeof window.$ === 'undefined' || typeof $.fn?.select2 !== 'function') {
            // Fallback: nada a fazer, mantém selects nativos.
            return;
        }
        // Inicializar Select2 em todos os selects básicos do programa
        $('select').not('#elemento, #anomalia, #face, #vao, #vista, #sentido, #sentido_crescente, #sentido_pista, #tipologia_longitudinal, #tipologia_transversal, #tipologia_mesoestrutura, #tipologia_infraestrutura, #sistemas_construtivos, #natureza_transposicao, #materiais').each(function() {
            initSelect2(this, 'Selecione...', true);
        });

        // Configurações específicas para cada select
        this.initElementosSelect();
        this.initAnomaliasSelect();
        this.initFacesSelect();
        this.initVaosSelect();
        this.initVistasSelect();
        this.initSentidosSelect();
        this.initTipologiasSelect();
    }

    static initElementosSelect() {
    if (typeof $.fn?.select2 !== 'function') return;
    $('#elemento').select2({
            data: ELEMENTOS_TODOS.map(el => ({
                id: el.nome,
                text: el.nome,
                sigla: el.sigla || ''
            })),
            templateResult: (data) => {
                if (!data.id) return data.text;
                return $(`<span>${data.text} ${data.sigla ? `<small class="text-muted">(${data.sigla})</small>` : ''}</span>`);
            },
            matcher: function(params, data) {
                if (!params.term) return data;
                const term = params.term.toLowerCase();
                const text = data.text.toLowerCase();
                const sigla = data.sigla ? data.sigla.toLowerCase() : '';
                
                if (text.includes(term) || sigla.includes(term)) return data;
                return null;
            }
        });
    }

    static initAnomaliasSelect() {
    if (typeof $.fn?.select2 !== 'function') return;
    const anomaliasData = [];
        const groups = {};

        // Agrupar anomalias por categoria
        $('#anomalia option').each(function() {
            const $opt = $(this);
            const category = $opt.closest('optgroup').attr('label');
            
            if (!category) {
                if ($opt.val()) {
                    anomaliasData.push({
                        id: $opt.val(),
                        text: $opt.text(),
                        category: 'Outros'
                    });
                }
                return;
            }

            if (!groups[category]) {
                groups[category] = {
                    text: category,
                    children: []
                };
                anomaliasData.push(groups[category]);
            }

            groups[category].children.push({
                id: $opt.val(),
                text: $opt.text()
            });
        });

        $('#anomalia').select2({
            data: anomaliasData,
            templateResult: (data) => {
                if (!data.id) return data.text;
                if (data.children) return data.text;
                
                const match = data.text.match(/^(\d+(?:\.\d+)*(?:-\d+(?:\.\d+)*)?)\s*-\s*(.+)$/);
                if (!match) return data.text;

                return $(`
                    <div>
                        <small class="text-primary">${match[1]}</small>
                        <span> - ${match[2]}</span>
                    </div>
                `);
            }
        });
    }

    static initFacesSelect() {
        const facesDefault = [
            {id: '', text: 'N/A'},
            {id: 'Norte', text: 'Norte'},
            {id: 'Sul', text: 'Sul'},
            {id: 'Leste', text: 'Leste'},
            {id: 'Oeste', text: 'Oeste'},
            {id: 'Inferior', text: 'Inferior'},
            {id: 'Superior', text: 'Superior'},
            {id: 'Sob a Obra', text: 'Sob a Obra'},
            {id: 'Sobre a Obra', text: 'Sobre a Obra'}
        ];

        const facesPista = [
            {id: '', text: 'N/A'},
            {id: 'Aproximação Norte', text: 'Aproximação Norte'},
            {id: 'Aproximação Sul', text: 'Aproximação Sul'},
            {id: 'Aproximação Leste', text: 'Aproximação Leste'},
            {id: 'Aproximação Oeste', text: 'Aproximação Oeste'},
            {id: 'Sobre a Obra', text: 'Sobre a Obra'},
            {id: 'Sob a Obra', text: 'Sob a Obra'}
        ];

    if (typeof $.fn?.select2 !== 'function') return;
    $('#face').select2({
            data: facesDefault
        });

        // Atualizar opções quando elemento mudar
        $('#elemento').on('change', function() {
            const elementoValue = $(this).val();
            const isPistaLike = ['Pista', 'Pavimento flexível', 'Pavimento rígido'].includes(elementoValue) || 
                              ['PF', 'PR'].includes(SIGLA_POR_NOME[elementoValue]);

            if (typeof $.fn?.select2 !== 'function') return;
            $('#face').select2('destroy').empty();
            $('#face').select2({
                data: isPistaLike ? facesPista : facesDefault
            });
        });
    }

    static initVaosSelect() {
        const vaosData = [{id: '', text: 'N/A'}];
        for (let i = 1; i <= 50; i++) {
            vaosData.push({
                id: `Vão ${pad2(i)}`,
                text: `Vão ${pad2(i)}`
            });
        }

    if (typeof $.fn?.select2 !== 'function') return;
    $('#vao').select2({
            data: vaosData
        });
    }

    static initVistasSelect() {
    if (typeof $.fn?.select2 !== 'function') return;
    $('#vista').select2({
            data: [
                {id: '', text: 'N/A'},
                {id: 'Norte - Sul', text: 'Norte - Sul'},
                {id: 'Sul - Norte', text: 'Sul - Norte'},
                {id: 'Leste - Oeste', text: 'Leste - Oeste'},
                {id: 'Oeste - Leste', text: 'Oeste - Leste'}
            ]
        });
    }

    static initSentidosSelect() {
        const sentidosData = [
            {id: '', text: 'Selecione...'},
            {id: 'Norte', text: 'Norte'},
            {id: 'Sul', text: 'Sul'},
            {id: 'Leste', text: 'Leste'},
            {id: 'Oeste', text: 'Oeste'}
        ];

    if (typeof $.fn?.select2 !== 'function') return;
    $('#sentido, #sentido_crescente, #sentido_pista').select2({
            data: sentidosData
        });
    }

    static initTipologiasSelect() {
        // Tipologia longitudinal
    if (typeof $.fn?.select2 !== 'function') return;
    $('#tipologia_longitudinal').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Biapoiado', text: 'Biapoiado'},
                {id: 'Isostática', text: 'Isostática'},
                {id: 'Contínua', text: 'Contínua'},
                {id: 'Vão apoiado em consolo ou dente Gerber', text: 'Vão apoiado em consolo ou dente Gerber'},
                {id: 'Arco superior', text: 'Arco superior'},
                {id: 'Arco intermediário', text: 'Arco intermediário'},
                {id: 'Arco inferior', text: 'Arco inferior'},
                {id: 'Pórtico', text: 'Pórtico'},
                {id: 'Estaiada', text: 'Estaiada'},
                {id: 'Pênsil', text: 'Pênsil'},
                {id: 'Treliça', text: 'Treliça'},
                {id: 'Outra', text: 'Outra'}
            ]
        });

        // Tipologia transversal
    if (typeof $.fn?.select2 !== 'function') return;
    $('#tipologia_transversal').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Laje', text: 'Laje'},
                {id: 'Duas vigas', text: 'Duas vigas'},
                {id: 'Grelha', text: 'Grelha'},
                {id: 'Seção celular', text: 'Seção celular'},
                {id: 'Treliça', text: 'Treliça'},
                {id: 'Outras', text: 'Outras'}
            ]
        });

        // Mesoestrutura
    if (typeof $.fn?.select2 !== 'function') return;
    $('#tipologia_mesoestrutura').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Pilares isolados', text: 'Pilares isolados'},
                {id: 'Pilares com travessa', text: 'Pilares com travessa'},
                {id: 'Pilares contraventados', text: 'Pilares contraventados'},
                {id: 'Pilares parede', text: 'Pilares parede'},
                {id: 'Pilones', text: 'Pilones'},
                {id: 'Outras', text: 'Outras'}
            ]
        });

        // Infraestrutura
    if (typeof $.fn?.select2 !== 'function') return;
    $('#tipologia_infraestrutura').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Fundação superficial', text: 'Fundação superficial'},
                {id: 'Tubulões', text: 'Tubulões'},
                {id: 'Estaca escavada', text: 'Estaca escavada'},
                {id: 'Estaca pré-moldada', text: 'Estaca pré-moldada'},
                {id: 'Estaca metálica', text: 'Estaca metálica'},
                {id: 'Estaca de madeira', text: 'Estaca de madeira'},
                {id: 'Não identificado', text: 'Não identificado'},
                {id: 'Outras', text: 'Outras'}
            ]
        });

        // Sistemas construtivos
    if (typeof $.fn?.select2 !== 'function') return;
    $('#sistemas_construtivos').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Moldado no local', text: 'Moldado no local'},
                {id: 'Pré-moldado somente armado', text: 'Pré-moldado somente armado'},
                {id: 'Pré-moldado protendido (pós-tensão)', text: 'Pré-moldado protendido (pós-tensão)'},
                {id: 'Pré-moldado protendido (pré-tensão)', text: 'Pré-moldado protendido (pré-tensão)'},
                {id: 'Balanço sucessivo', text: 'Balanço sucessivo'},
                {id: 'Aduelas pré-moldadas', text: 'Aduelas pré-moldadas'}
            ]
        });

        // Natureza da transposição
    if (typeof $.fn?.select2 !== 'function') return;
    $('#natureza_transposicao').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Superfície aquífera', text: 'Superfície aquífera'},
                {id: 'Rodovia', text: 'Rodovia'},
                {id: 'Ferrovia', text: 'Ferrovia'},
                {id: 'Vale', text: 'Vale'},
                {id: 'Grota', text: 'Grota'},
                {id: 'Contorno de encosta', text: 'Contorno de encosta'},
                {id: 'Via urbana', text: 'Via urbana'},
                {id: 'Via de pedestre', text: 'Via de pedestre'},
                {id: 'Outras', text: 'Outras'}
            ]
        });

        // Materiais
    if (typeof $.fn?.select2 !== 'function') return;
    $('#materiais').select2({
            data: [
                {id: '', text: 'Selecione...'},
                {id: 'Concreto simples (CS)', text: 'Concreto simples (CS)'},
                {id: 'Concreto armado (CA)', text: 'Concreto armado (CA)'},
                {id: 'Concreto protendido (CP)', text: 'Concreto protendido (CP)'},
                {id: 'Aço (A)', text: 'Aço (A)'},
                {id: 'Madeira (MD)', text: 'Madeira (MD)'},
                {id: 'Pedra argamassada (PA)', text: 'Pedra argamassada (PA)'},
                {id: 'Mista (MI)', text: 'Mista (MI)'},
                {id: 'Alvenaria (AL)', text: 'Alvenaria (AL)'},
                {id: 'Não identificado', text: 'Não identificado'},
                {id: 'Outros', text: 'Outros'}
            ]
        });
    }
}