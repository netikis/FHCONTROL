/**
 * FH CONTROL — Funções globais (Fase 4)
 * Conversão de moeda, estoque, roteamento Caixa Balcão vs Digital, PDF.
 * Extraído do index sem alterar a lógica.
 */
// FUNÇÃO GLOBAL DE CONVERSÃO DE MOEDA (Corrige "1,50" e "1.500,00")
window.parseMoedaBr = function(v) {
    if (!v) return 0;
    let s = String(v).trim().replace(/[R$]/gi, '').trim();
    if (s.includes(',') && s.includes('.')) { return parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0; } 
    else if (s.includes(',')) { return parseFloat(s.replace(',', '.')) || 0; }
    return parseFloat(s) || 0;
};

// Quantidade de estoque (metro, kg, litro, etc.) — aceita decimais e vírgula como separador
window.parseQtdEstoque = function(v) {
    if (v === '' || v === null || v === undefined) return NaN;
    let s = String(v).trim().replace(/\s/g, '');
    if (s === '') return NaN;
    if (s.includes(',') && s.includes('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if (s.includes(',')) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, '');
    }
    const n = parseFloat(s);
    if (isNaN(n) || n < 0) return NaN;
    return Math.round(n * 100000) / 100000;
};

window.formatQtdEstoque = function(v) {
    const n = parseFloat(String(v).replace(',', '.'));
    if (isNaN(n)) return '0';
    const r = Math.round(n * 100000) / 100000;
    return String(r).replace('.', ',');
};

// Unidade da quantidade no cadastro / venda (metro, peça, kg, litro)
window.UNIDADE_MEDIDA_LABEL = { un: 'un.', m: 'm', kg: 'kg', l: 'L' };
window.normalizarUnidadeMedida = function(u) {
    const x = String(u == null ? 'un' : u).trim().toLowerCase();
    if (x === 'metro' || x === 'metros' || x === 'm') return 'm';
    if (x === 'kg' || x === 'quilo' || x === 'quilos' || x === 'kilograma') return 'kg';
    if (x === 'l' || x === 'litro' || x === 'litros') return 'l';
    if (x === 'un' || x === 'unidade' || x === 'peca' || x === 'peça' || x === 'pc') return 'un';
    return 'un';
};
window.rotuloUnidadeMedida = function(u) {
    const c = window.normalizarUnidadeMedida(u);
    return window.UNIDADE_MEDIDA_LABEL[c] || 'un.';
};
window.formatQtdComUnidade = function(q, u) {
    return `${window.formatQtdEstoque(q)} ${window.rotuloUnidadeMedida(u)}`.trim();
};

/** Tira " — 1000 m" / "(Qtd: 1000)" do nome para a quantidade viver na coluna Qtd/Un. */
window.nomeDescricaoItem = function(i) {
    let n = String((i && i.nome) || '');
    n = n.replace(/^\[Mão de Obra\]\s*/i, '').replace(/^\[Serviço\]\s*/i, '').replace(/^\[Servico\]\s*/i, '');
    n = n.replace(/\s*[—–-]\s*[\d.,]+\s*(un\.?|m|kg|l)\s*$/i, '');
    n = n.replace(/\s*\(Qtd:\s*[^)]+\)\s*$/i, '');
    return n.trim();
};

window.dadosLinhaItem = function(i) {
    i = i || {};
    const total = Number(i.valor) || 0;
    let qtd = Number(i.qtdBaixa);
    if (!(qtd > 0)) {
        const vo = Number(i.valorOriginal);
        if (vo > 0 && total > 0) qtd = Math.round((total / vo) * 100000) / 100000;
    }
    const hasQtd = qtd > 0;
    let precoUn = Number(i.valorOriginal);
    if (!(precoUn >= 0) && hasQtd) precoUn = total / qtd;
    if (!(precoUn >= 0)) precoUn = total;
    return {
        nome: window.nomeDescricaoItem(i),
        qtd: hasQtd ? qtd : null,
        un: hasQtd ? window.rotuloUnidadeMedida(i.unidadeMedida) : '',
        precoUn: precoUn,
        total: total
    };
};

window.htmlLinhaItemDoc = function(i, opts) {
    opts = opts || {};
    const d = window.dadosLinhaItem(i);
    const tot = 'R$ ' + (Number(d.total) || 0).toFixed(2);
    if (opts.simples) {
        return `<tr><td style="font-size: 9px; padding: 4px 6px;">${d.nome}</td><td class="text-right" style="font-size: 10px; padding: 4px 6px;">${tot}</td></tr>`;
    }
    const qtdTxt = d.qtd != null ? window.formatQtdEstoque(d.qtd) : '—';
    const unTxt = d.qtd != null ? (d.un || 'un.') : '—';
    const pu = d.qtd != null ? ('R$ ' + (Number(d.precoUn) || 0).toFixed(2)) : '—';
    return `<tr>
        <td style="font-size: 9px; padding: 4px 6px;">${d.nome}</td>
        <td class="text-center" style="font-size: 10px; padding: 4px 6px; white-space:nowrap;">${qtdTxt}</td>
        <td class="text-center" style="font-size: 10px; padding: 4px 6px;">${unTxt}</td>
        <td class="text-right" style="font-size: 10px; padding: 4px 6px; white-space:nowrap;">${pu}</td>
        <td class="text-right" style="font-size: 10px; padding: 4px 6px; white-space:nowrap; font-weight:700;">${tot}</td>
    </tr>`;
};

window.htmlCabecalhoItensDoc = function() {
    return `<tr><th>Descrição</th><th class="text-center">Qtd</th><th class="text-center">Un</th><th class="text-right">Unitário</th><th class="text-right">Total</th></tr>`;
};

window.htmlRodapeItensDoc = function(total) {
    return `<tr><th colspan="4" class="text-right">Subtotal:</th><th class="text-right">R$ ${Number(total || 0).toFixed(2)}</th></tr>`;
};

window.textoDetalheLinhaCarrinho = function(item) {
    if (!item) return '';
    const d = window.dadosLinhaItem(item);
    if (d.qtd == null) return '';
    return `${window.formatQtdEstoque(d.qtd)} ${d.un} × R$ ${(Number(d.precoUn) || 0).toFixed(2)} = R$ ${(Number(d.total) || 0).toFixed(2)}`;
};

window._escHtml = function(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
};

window.descontoLinhaVazia = function() {
    return { tipo: 'reais', descricao: '', valor: '' };
};

window._tipoDescontoNorm = function(tipo) {
    const t = String(tipo || 'reais').toLowerCase();
    if (t === '%' || t === 'percentual' || t === 'perc' || t === 'porcentagem') return 'perc';
    if (t === 'produto' || t === 'prod') return 'produto';
    return 'reais';
};

window.normalizarListaDescontos = function(lista) {
    if (!lista) return [];
    const arr = Array.isArray(lista) ? lista : Object.values(lista);
    return arr.map(function(d) {
        d = d || {};
        return {
            tipo: window._tipoDescontoNorm(d.tipo),
            descricao: String(d.descricao || '').trim(),
            valor: parseFloat(d.valor) || 0
        };
    }).filter(function(d) {
        return (parseFloat(d.valor) || 0) > 0;
    });
};

window.valorLinhaDesconto = function(linha, subtotal) {
    if (!linha) return 0;
    const v = parseFloat(linha.valor) || 0;
    if (v <= 0) return 0;
    if (window._tipoDescontoNorm(linha.tipo) === 'perc') {
        return Math.max(0, (parseFloat(subtotal) || 0) * (v / 100));
    }
    return v;
};

window.totalDescontosLista = function(lista, subtotal) {
    let t = 0;
    window.normalizarListaDescontos(lista).forEach(function(d) {
        t += window.valorLinhaDesconto(d, subtotal);
    });
    const sub = Math.max(0, parseFloat(subtotal) || 0);
    return Math.min(Math.max(0, t), sub);
};

window.rotuloLinhaDesconto = function(linha) {
    linha = linha || {};
    const desc = String(linha.descricao || '').trim();
    const tipo = window._tipoDescontoNorm(linha.tipo);
    if (tipo === 'perc') {
        const p = parseFloat(linha.valor) || 0;
        const pTxt = p % 1 ? p.toFixed(1) : String(p);
        return desc ? ('Desconto ' + pTxt + '% — ' + desc) : ('Desconto ' + pTxt + '%');
    }
    if (tipo === 'produto') {
        return desc ? ('Desconto produto: ' + desc) : 'Desconto em produto';
    }
    return desc ? ('Abatimento — ' + desc) : 'Abatimento';
};

window.subtotalDoc = function(doc) {
    if (!doc) return 0;
    if (doc.subtotal != null && doc.subtotal !== '') {
        const s = parseFloat(doc.subtotal);
        if (!isNaN(s)) return s;
    }
    let itens = doc.itens ? (Array.isArray(doc.itens) ? doc.itens : Object.values(doc.itens)) : [];
    let t = 0;
    itens.forEach(function(i) { t += Number(i.valor) || 0; });
    t += parseFloat(doc.kmCusto) || 0;
    return t;
};

window.descontosDoDoc = function(doc) {
    if (!doc) return [];
    if (doc.descontos) return window.normalizarListaDescontos(doc.descontos);
    const arr = [];
    const r = parseFloat(doc.descontoReais) || 0;
    const p = parseFloat(doc.descontoPerc) || 0;
    if (r > 0) arr.push({ tipo: 'reais', descricao: '', valor: r });
    if (p > 0) arr.push({ tipo: 'perc', descricao: '', valor: p });
    return arr;
};

window.descontosEfetivosDoc = function(doc) {
    const lista = window.descontosDoDoc(doc);
    if (lista.length) return lista;
    const sub = window.subtotalDoc(doc);
    const tot = parseFloat(doc && doc.total) || 0;
    const diff = Math.round((sub - tot) * 100) / 100;
    if (diff > 0.009) return [{ tipo: 'reais', descricao: 'Desconto', valor: diff }];
    return [];
};

window.htmlFechamentoTotaisDoc = function(doc) {
    const sub = window.subtotalDoc(doc);
    const linhas = window.descontosEfetivosDoc(doc);
    const tot = parseFloat(doc && doc.total) || 0;
    let inner = '';
    if (linhas.length) {
        inner += `<div class="tf-linha"><span>Subtotal</span><span>R$ ${sub.toFixed(2)}</span></div>`;
        linhas.forEach(function(d) {
            const val = window.valorLinhaDesconto(d, sub);
            inner += `<div class="tf-linha tf-desc"><span>${window._escHtml(window.rotuloLinhaDesconto(d))}</span><span>- R$ ${val.toFixed(2)}</span></div>`;
        });
    }
    inner += `<div class="tf-total"><span>TOTAL GERAL</span><span>R$ ${tot.toFixed(2)}</span></div>`;
    return `<div class="total-fechamento">${inner}</div>`;
};

window._keyDescontosForm = function(prefixo) {
    return '_descontosForm_' + prefixo;
};

window.renderFormDescontos = function(prefixo, focusId) {
    const wrap = document.getElementById(prefixo + 'ListaDescontos');
    if (!wrap) return;
    const key = window._keyDescontosForm(prefixo);
    if (!Array.isArray(window[key]) || window[key].length === 0) {
        window[key] = [window.descontoLinhaVazia()];
    }
    const lista = window[key];
    const ultima = lista[lista.length - 1];
    const ultimaCheia = ultima && ((parseFloat(ultima.valor) || 0) > 0 || String(ultima.descricao || '').trim());
    if (ultimaCheia) lista.push(window.descontoLinhaVazia());
    const listDatalist = prefixo === 'os' ? 'listaProdutosEstoqueOS' : 'listaProdutosEstoqueVenda';
    const geracao = window._descFormGeracao || 1;
    let html = '';
    lista.forEach(function(d, i) {
        const tipo = window._tipoDescontoNorm(d.tipo);
        const phDesc = tipo === 'produto'
            ? 'Nome do produto com desconto'
            : (tipo === 'perc' ? 'Motivo (opcional)' : 'Motivo / abatimento (opcional)');
        const labVal = tipo === 'perc' ? 'Valor %' : 'Valor R$';
        const step = tipo === 'perc' ? '0.1' : '0.01';
        const valAttr = (d.valor === '' || d.valor == null) ? '' : d.valor;
        const listAttr = tipo === 'produto' ? (' list="' + listDatalist + '"') : '';
        const nomeCampo = 'fhdesc_' + prefixo + '_' + geracao + '_' + i;
        html += `<div class="row form-group" data-idx="${i}" style="align-items:flex-end; margin-bottom:6px;">
            <div class="col" style="flex:0.95;">
                <label>Tipo</label>
                <select id="${prefixo}DescTipo${i}" name="${nomeCampo}_tipo" autocomplete="off" onchange="window.atualizarLinhaDescontoForm('${prefixo}', ${i}, 'tipo', this.value)" style="width:100%; padding:6px;">
                    <option value="reais"${tipo === 'reais' ? ' selected' : ''}>Abatimento (R$)</option>
                    <option value="perc"${tipo === 'perc' ? ' selected' : ''}>Porcentagem (%)</option>
                    <option value="produto"${tipo === 'produto' ? ' selected' : ''}>Produto (nome + valor)</option>
                </select>
            </div>
            <div class="col" style="flex:1.7;">
                <label>${tipo === 'produto' ? 'Produto' : 'Descrição'}</label>
                <input type="text" id="${prefixo}DescNome${i}" name="${nomeCampo}_nome" value="${window._escHtml(d.descricao || '')}" placeholder="${phDesc}"${listAttr}
                    oninput="window.atualizarLinhaDescontoForm('${prefixo}', ${i}, 'descricao', this.value)" autocomplete="off" style="width:100%;">
            </div>
            <div class="col" style="flex:0.7;">
                <label>${labVal}</label>
                <input type="number" id="${prefixo}DescValor${i}" name="${nomeCampo}_valor" step="${step}" min="0" value="${valAttr}"
                    oninput="window.atualizarLinhaDescontoForm('${prefixo}', ${i}, 'valor', this.value)" autocomplete="off" style="width:100%;">
            </div>
            <div class="col" style="flex:0.32;">
                ${lista.length > 1 ? `<button type="button" class="btn-danger" style="width:100%; height:35px; padding:2px;" onclick="window.removerLinhaDescontoForm('${prefixo}', ${i})" title="Remover desconto">X</button>` : '<div style="height:35px;"></div>'}
            </div>
        </div>`;
    });
    wrap.innerHTML = html;
    if (focusId) {
        const el = document.getElementById(focusId);
        if (el) {
            el.focus();
            try {
                const len = String(el.value || '').length;
                el.setSelectionRange(len, len);
            } catch (e) {}
        }
    }
};

window.atualizarLinhaDescontoForm = function(prefixo, idx, campo, valor) {
    const key = window._keyDescontosForm(prefixo);
    if (!window[key]) window[key] = [window.descontoLinhaVazia()];
    if (!window[key][idx]) window[key][idx] = window.descontoLinhaVazia();
    window[key][idx][campo] = valor;
    const lista = window[key];
    const precisaNova = (function() {
        const ultima = lista[lista.length - 1];
        return ultima && ((parseFloat(ultima.valor) || 0) > 0 || String(ultima.descricao || '').trim());
    })();
    if (campo === 'tipo' || precisaNova) {
        const focusId = campo === 'tipo'
            ? (prefixo + 'DescTipo' + idx)
            : (campo === 'descricao' ? (prefixo + 'DescNome' + idx) : (prefixo + 'DescValor' + idx));
        window.renderFormDescontos(prefixo, focusId);
    }
    if (prefixo === 'venda' && window.calcularTotalComDesconto) window.calcularTotalComDesconto();
    if (prefixo === 'os' && window.atualizarCarrinhoOS) window.atualizarCarrinhoOS();
};

window.removerLinhaDescontoForm = function(prefixo, idx) {
    const key = window._keyDescontosForm(prefixo);
    if (!window[key]) return;
    window[key].splice(idx, 1);
    if (window[key].length === 0) window[key] = [window.descontoLinhaVazia()];
    window.renderFormDescontos(prefixo);
    if (prefixo === 'venda' && window.calcularTotalComDesconto) window.calcularTotalComDesconto();
    if (prefixo === 'os' && window.atualizarCarrinhoOS) window.atualizarCarrinhoOS();
};

window.coletarDescontosDoForm = function(prefixo) {
    return window.normalizarListaDescontos(window[window._keyDescontosForm(prefixo)]);
};

window.preencherFormDescontos = function(prefixo, lista) {
    const arr = window.normalizarListaDescontos(lista).map(function(d) {
        return { tipo: d.tipo, descricao: d.descricao, valor: d.valor };
    });
    window[window._keyDescontosForm(prefixo)] = arr.length ? arr.concat([window.descontoLinhaVazia()]) : [window.descontoLinhaVazia()];
    const numEl = document.getElementById(prefixo === 'os' ? 'osNumero' : 'vendaOS');
    window['_descontoDocNum_' + prefixo] = numEl ? String(numEl.value || '') : '';
    window.renderFormDescontos(prefixo);
};

window.limparFormDescontos = function(prefixo) {
    if (window._limpandoDesconto) return;
    window._limpandoDesconto = true;
    try {
        window._descFormGeracao = (window._descFormGeracao || 1) + 1;
        window[window._keyDescontosForm(prefixo)] = [window.descontoLinhaVazia()];
        const numEl = document.getElementById(prefixo === 'os' ? 'osNumero' : 'vendaOS');
        window['_descontoDocNum_' + prefixo] = numEl ? String(numEl.value || '') : '';
        window.renderFormDescontos(prefixo);
        if (prefixo === 'venda') {
            const descTxt = document.getElementById('vendaDescontoTxt');
            if (descTxt) { descTxt.innerText = 'Descontos: R$ 0,00'; descTxt.style.display = 'none'; }
            if (window.calcularTotalComDesconto) window.calcularTotalComDesconto();
        }
        if (prefixo === 'os') {
            const descTxt = document.getElementById('osDescontoTxt');
            if (descTxt) { descTxt.innerText = 'Descontos: R$ 0,00'; descTxt.style.display = 'none'; }
            if (window.atualizarCarrinhoOS) window.atualizarCarrinhoOS();
        }
    } finally {
        window._limpandoDesconto = false;
    }
};

window.sincronizarDescontosComDocumento = function(prefixo, numeroElId) {
    const el = document.getElementById(numeroElId);
    const num = el ? String(el.value || '') : '';
    const key = '_descontoDocNum_' + prefixo;
    if (window[key] == null || window[key] === '') {
        window[key] = num;
        return;
    }
    if (String(window[key]) === num) return;
    window[key] = num;
    const editando = !!(window.editandoDocId || (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('idNotaEditando')));
    if (editando) return;
    window.limparFormDescontos(prefixo);
};

if (document.getElementById('vendaListaDescontos')) window.renderFormDescontos('venda');
if (document.getElementById('osListaDescontos')) window.renderFormDescontos('os');

window.atualizarRotuloQtdCampo = function(labelId, unidade) {
    const lab = document.getElementById(labelId);
    if (!lab) return;
    const u = window.normalizarUnidadeMedida(unidade);
    const map = { m: 'Qtd (m)', kg: 'Qtd (kg)', l: 'Qtd (L)', un: 'Qtd (un.)' };
    lab.textContent = map[u] || 'Qtd.';
};

window.unidadeEfetivaVenda = function(p, selectEl) {
    if (!p) return 'un';
    const sel = selectEl && selectEl.value != null ? String(selectEl.value).trim() : '';
    if (sel) return window.normalizarUnidadeMedida(sel);
    return window.normalizarUnidadeMedida(p.unidadeMedida);
};

// Travamento em 0 é só proteção final para o banco não gravar quantidade negativa.
// Não corrige o cadastro e não zera item que já está negativo: isso fica para conferência física.
// O bloqueio da venda/OS acontece antes, em simularEstoqueAposTroca.
window.aplicarDeltaQtdDb = function(qAtual, delta, nomeProd) {
    const atual = Number(qAtual) || 0;
    const d = Number(delta) || 0;
    const resultado = Math.round((atual + d) * 100000) / 100000;
    if (resultado < -1e-9) {
        console.warn('Estoque ficaria negativo. O travamento em 0 é só proteção, não correção do cadastro.', {
            produto: nomeProd || '(sem nome)',
            quantidadeAtual: atual,
            delta: d,
            resultado: resultado
        });
        return 0;
    }
    return resultado;
};

// Soma o lançamento sobre o caixaStatus atual, preservando caixaInicial e os demais campos.
window.aplicarMovimentoCaixaStatus = function(atual, tipo, valor) {
    const no = (atual && typeof atual === 'object') ? Object.assign({}, atual) : {};
    const v = Number(valor) || 0;
    if (tipo === 'entrada') no.entradas = (Number(no.entradas) || 0) + v;
    else if (tipo === 'saida') no.saidas = (Number(no.saidas) || 0) + v;
    return no;
};

window._importarDatabaseFirebase = async function() {
    if (window.__importFirebaseDatabase) return window.__importFirebaseDatabase();
    return import("https://www.gstatic.com/firebasejs/10.11.0/firebase-database.js");
};

// Baixa ou devolve estoque somando o delta sobre a quantidade atual do banco.
window.ajustarEstoqueTransacao = async function(idProd, delta, nomeProd) {
    if (!idProd) return null;
    const mod = await window._importarDatabaseFirebase();
    const dbBanco = window.meuBanco;
    if (!dbBanco) throw new Error('Banco indisponível para ajustar o estoque.');
    return mod.runTransaction(mod.ref(dbBanco, 'produtos/' + idProd + '/quantidade'), function(atual) {
        if (atual === null || atual === undefined) return;
        return window.aplicarDeltaQtdDb(atual, delta, nomeProd);
    });
};

window.validarPrecoVenda = function(custo, venda) {
    const c = Number(custo);
    const v = Number(venda);
    return !(isFinite(c) && isFinite(v) && v < c);
};

window.confirmarVendaAbaixoDoCusto = function(custo, venda, nome) {
    if (window.validarPrecoVenda(custo, venda)) return true;
    const titulo = nome ? (String(nome) + '\n') : '';
    return confirm(
        titulo +
        'Atenção: preço de venda R$ ' + Number(venda).toFixed(2) +
        ' abaixo do custo R$ ' + Number(custo).toFixed(2) +
        '. Confirmar mesmo assim?'
    );
};

window.confirmarItensAbaixoDoCusto = function(itens) {
    const ruins = [];
    (itens || []).forEach(function(it) {
        if (!it || !it.ehEstoque) return;
        const custo = Number(it.custoOriginal);
        const venda = Number(it.valorOriginal);
        if (!window.validarPrecoVenda(custo, venda)) {
            ruins.push((it.nome || 'Item') + ': venda R$ ' + venda.toFixed(2) + ' abaixo do custo R$ ' + custo.toFixed(2));
        }
    });
    if (!ruins.length) return true;
    return confirm(
        'Atenção: há itens com preço de venda abaixo do custo:\n\n' +
        ruins.join('\n') +
        '\n\nConfirmar mesmo assim?'
    );
};

window.listarEstoqueNegativo = function(lista) {
    const origem = lista || window.produtosGlobais || [];
    return origem.filter(function(p) {
        return Number(p && p.quantidade) < 0;
    }).map(function(p) {
        return {
            id: p.id || null,
            nome: p.nome || '',
            codigo: p.codigo || '',
            quantidade: Number(p.quantidade),
            custo: p.custo,
            venda: p.venda
        };
    });
};

window._tipoDocNorm = function(t) {
    return String(t || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
};

window._tiposDaSerieDoc = function(tipoDoc) {
    const t = window._tipoDocNorm(tipoDoc);
    if (t === 'VENDA' || t === 'ORCAMENTO') return ['VENDA', 'ORCAMENTO'];
    return [t];
};

window.numeroDocJaUsado = function(os, tipoDoc, idExceto) {
    const serie = window._tiposDaSerieDoc(tipoDoc);
    const n = Number(os);
    if (!(n > 0)) return null;
    return (window.caixaGlobal || []).find(function(v) {
        if (!v) return false;
        if (idExceto && String(v.id) === String(idExceto)) return false;
        if (serie.indexOf(window._tipoDocNorm(v.tipo)) === -1) return false;
        return Number(v.os) === n;
    }) || null;
};

window.garantirNumeroDocLivre = function(inputId, valorInicial, tipoDoc, idExceto) {
    const campo = document.getElementById(inputId);
    if (!campo) return NaN;
    const atual = parseInt(campo.value, 10);
    const docEdit = idExceto ? (window.caixaGlobal || []).find(function(v) { return String(v.id) === String(idExceto); }) : null;
    if (docEdit && Number(docEdit.os) === atual) return atual;
    const conflito = window.numeroDocJaUsado(atual, tipoDoc, idExceto);
    if (!conflito) return atual;
    alert('Nº já usado (' + atual + ' em ' + (conflito.tipo || 'documento') + ').\nO sistema vai gerar outro número.');
    const serie = window._tipoDocNorm(tipoDoc);
    const tipoBase = (serie === 'VENDA' || serie === 'ORCAMENTO') ? 'VENDA' : tipoDoc;
    window.gerarProximoNumeroDoc(inputId, valorInicial, tipoBase, { semDatas: true });
    return parseInt(campo.value, 10);
};

window._serieContadorDoc = function(tipoDoc) {
    const t = window._tipoDocNorm(tipoDoc);
    if (t === 'VENDA' || t === 'ORCAMENTO') return 'venda';
    return 'os';
};

window._maiorNumeroSerieCarregado = function(tipoDoc, valorInicial) {
    let maxNum = Number(valorInicial) || 0;
    const serie = window._tiposDaSerieDoc(tipoDoc);
    (window.caixaGlobal || []).forEach(function(v) {
        const tipo = window._tipoDocNorm(v && v.tipo);
        const os = Number(v && v.os);
        if (serie.indexOf(tipo) !== -1 && os > maxNum) maxNum = os;
    });
    return maxNum;
};

// Reserva o número no contador da série antes de gravar documento novo.
// Edição não chama esta função: mantém o número original e não mexe no contador.
window.reservarNumeroDocTransacao = async function(opts) {
    opts = opts || {};
    if (opts.idEdicao) {
        return { ok: true, numero: Number(opts.numeroOriginal), editando: true, contadorAlterado: false, avisou: false };
    }
    const tipoDoc = opts.tipoDoc;
    const digitado = parseInt(opts.numeroDigitado, 10);
    const valorInicial = Number(opts.valorInicial) || 0;
    const maiorCarregado = window._maiorNumeroSerieCarregado(tipoDoc, valorInicial);
    const serie = window._serieContadorDoc(tipoDoc);
    const mod = await window._importarDatabaseFirebase();
    const dbBanco = window.meuBanco;
    if (!dbBanco) throw new Error('Banco indisponível para reservar o número.');
    let escolhido = null;
    let avisou = false;
    let conflitoTipo = 'documento';
    let motivoAviso = '';
    const tx = await mod.runTransaction(mod.ref(dbBanco, 'empresa/contadores/' + serie), function(atual) {
        const contador = Number(atual) || 0;
        const usado = (digitado > 0) ? window.numeroDocJaUsado(digitado, tipoDoc, null) : true;
        if (digitado > 0 && digitado > contador && !usado) {
            escolhido = digitado;
            avisou = false;
            motivoAviso = '';
            return digitado;
        }
        const proximo = Math.max(contador, maiorCarregado) + 1;
        escolhido = proximo;
        avisou = true;
        conflitoTipo = (usado && usado.tipo) ? usado.tipo : 'documento';
        motivoAviso = usado ? 'usado' : 'abaixo';
        return proximo;
    });
    if (!tx || tx.committed === false) throw new Error('A reserva do número não foi confirmada.');
    if (avisou) {
        if (motivoAviso === 'abaixo') {
            alert('Nº ' + digitado + ' está abaixo do último já reservado.\nO sistema vai gerar o próximo número.');
        } else {
            alert('Nº já usado (' + digitado + ' em ' + conflitoTipo + ').\nO sistema vai gerar outro número.');
        }
        if (opts.inputId && typeof document !== 'undefined') {
            const campo = document.getElementById(opts.inputId);
            if (campo) campo.value = escolhido;
        }
    }
    return { ok: true, numero: escolhido, editando: false, contadorAlterado: true, avisou: avisou };
};

// Soma qtdBaixa já “reservada” no carrinho para o mesmo produto (evita 2× ADD com o mesmo item)
window.qtdEstoqueReservadaNoCarrinho = function(carrinho, idProd) {
    if (!idProd || !Array.isArray(carrinho)) return 0;
    let s = 0;
    for (let i = 0; i < carrinho.length; i++) {
        const it = carrinho[i];
        if (it && it.ehEstoque && it.idProd === idProd) s += Number(it.qtdBaixa) || 0;
    }
    return Math.round(s * 100000) / 100000;
};

// Crédito de estoque ao editar nota salva (itens antigos ainda “voltam” ao saldo até gravar de novo)
window._creditoEstoqueDocumentoEmEdicao = function (idProd, modo) {
    if (!idProd) return 0;
    const idEdit = sessionStorage.getItem('idNotaEditando') || window.editandoDocId || null;
    if (!idEdit) return 0;
    const lista = typeof caixaGlobal !== 'undefined' ? caixaGlobal : [];
    const doc = lista.find(x => String(x.id) === String(idEdit));
    if (!doc || !doc.itens) return 0;
    const tipo = String(doc.tipo || '').toUpperCase();
    if (modo === 'VENDA') {
        const ok = tipo === 'VD' || tipo.includes('VENDA') || tipo.includes('RECIBO') || tipo.includes('ORCAMENTO');
        if (!ok) return 0;
    } else if (modo === 'OS') {
        if (!tipo.includes('ORDEM') && !tipo.includes('OS')) return 0;
    }
    const itens = Array.isArray(doc.itens) ? doc.itens : Object.values(doc.itens);
    let s = 0;
    itens.forEach(function (o) {
        if (o && o.ehEstoque && o.idProd === idProd) s += Number(o.qtdBaixa) || 0;
    });
    return Math.round(s * 100000) / 100000;
};

// Disponível = cadastro + crédito (nota em edição e/ou linha que saiu do carrinho ao clicar ✏️) − reserva no carrinho
window.calcularDisponivelEstoque = function (p, carrinho, modo) {
    const cad = Number(p && p.quantidade) || 0;
    const idProd = p && p.id;
    const res = window.qtdEstoqueReservadaNoCarrinho(carrinho, idProd);
    let creditoDoc = window._creditoEstoqueDocumentoEmEdicao(idProd, modo);
    let creditoLinha = 0;
    const emEd = window._linhaEstoqueEmEdicao;
    const temNota = !!(sessionStorage.getItem('idNotaEditando') || window.editandoDocId);
    if (emEd && emEd.modo === modo && emEd.idProd === idProd && !temNota) {
        creditoLinha = Number(emEd.qtd) || 0;
    }
    const livre = Math.round((cad + creditoDoc + creditoLinha - res) * 100000) / 100000;
    return { cadastro: cad, reservado: res, creditoDoc: creditoDoc, creditoLinha: creditoLinha, livre: livre };
};

// PIX / cartão / boleto / transferência → não entra na gaveta física; entra no extrato do banco quando marcado
window.formaPagamentoEhDigital = function(formaPag) {
    let f = String(formaPag || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return f.includes('pix') || f.includes('cartao') || f.includes('cartoes') || f.includes('debito') || f.includes('credito') || f.includes('boleto') || f.includes('transfer') || f.includes('ted') || f.includes('doc');
};
// Só entra na gaveta física se for pagamento explícito não-digital (dinheiro, cheque, etc.)
window._recebimentoContaGaveta = function (formaPag) {
    const f = String(formaPag || '').trim();
    if (!f) return false;
    return !window.formaPagamentoEhDigital(f);
};

window._arredondarMoedaPagamento = function (n) {
    const x = Number(n);
    if (!isFinite(x)) return 0;
    return Math.round(x * 100) / 100;
};

window._lerNumeroPagamento = function (valor) {
    if (valor == null || valor === '') return 0;
    if (typeof valor === 'number') return isFinite(valor) ? valor : NaN;
    const s = String(valor).trim().replace(/\s/g, '').replace(',', '.');
    if (!s) return 0;
    const n = Number(s);
    return isFinite(n) ? n : NaN;
};

window.CAMPOS_PAGAMENTO_VENDA = [
    { id: 'pagamentoDinheiroRecebido', chave: 'dinheiro', forma: 'Dinheiro' },
    { id: 'pagamentoPix', chave: 'pix', forma: 'PIX' },
    { id: 'pagamentoCartaoDebito', chave: 'debito', forma: 'Cartão de Débito' },
    { id: 'pagamentoCartaoCredito', chave: 'credito', forma: 'Cartão de Crédito' },
    { id: 'pagamentoBoleto', chave: 'boleto', forma: 'Boleto' }
];

window._fmtMoedaPagamento = function (n) {
    return 'R$ ' + window._arredondarMoedaPagamento(n).toFixed(2).replace('.', ',');
};

// Troco só sai do dinheiro. Excesso de PIX/cartão/boleto não vira troco.
window.calcularPagamentoDividido = function (valores, total) {
    valores = valores || {};
    const lidos = { dinheiro: 0, pix: 0, debito: 0, credito: 0, boleto: 0 };
    let invalido = false;
    Object.keys(lidos).forEach(function (k) {
        const n = window._lerNumeroPagamento(valores[k]);
        if (!isFinite(n) || n < 0) invalido = true;
        lidos[k] = window._arredondarMoedaPagamento(isFinite(n) && n > 0 ? n : 0);
    });
    const tot = window._arredondarMoedaPagamento(Math.max(0, Number(total) || 0));
    const dinheiroBruto = lidos.dinheiro;
    const digital = window._arredondarMoedaPagamento(lidos.pix + lidos.debito + lidos.credito + lidos.boleto);
    const somaBruta = window._arredondarMoedaPagamento(dinheiroBruto + digital);
    const excesso = window._arredondarMoedaPagamento(somaBruta - tot);
    let bloqueio = null;
    let erro = '';
    let troco = 0;
    if (invalido) {
        bloqueio = 'invalido';
        erro = 'Informe valores de pagamento válidos, sem números negativos.';
    } else if (excesso > dinheiroBruto + 0.009) {
        bloqueio = 'excesso_digital';
        const fora = window._arredondarMoedaPagamento(Math.max(0, excesso - dinheiroBruto));
        erro = 'PIX, cartão ou boleto passaram do total. Esse excesso não vira troco. Corrija os valores (excesso de ' + window._fmtMoedaPagamento(fora) + ').';
    } else if (excesso > 0.009) {
        troco = window._arredondarMoedaPagamento(Math.min(excesso, dinheiroBruto));
    }
    const dinheiroLiquido = window._arredondarMoedaPagamento(Math.max(0, dinheiroBruto - troco));
    const somaLiquida = window._arredondarMoedaPagamento(dinheiroLiquido + digital);
    const falta = window._arredondarMoedaPagamento(Math.max(0, tot - somaLiquida));
    const formas = [];
    if (dinheiroLiquido > 0.009) formas.push('Dinheiro');
    if (lidos.pix > 0.009) formas.push('PIX');
    if (lidos.debito > 0.009) formas.push('Cartão de Débito');
    if (lidos.credito > 0.009) formas.push('Cartão de Crédito');
    if (lidos.boleto > 0.009) formas.push('Boleto');
    if (!bloqueio && falta > 0.009) {
        erro = 'Faltam ' + window._fmtMoedaPagamento(falta) + ' para fechar o total da venda.';
    } else if (!bloqueio && somaLiquida > tot + 0.009) {
        bloqueio = 'sobra';
        erro = 'A soma recebida passou do total fora do dinheiro. Corrija os valores.';
    }
    const ok = !bloqueio && falta <= 0.009 && somaLiquida <= tot + 0.009;
    return {
        ok: ok,
        invalido: invalido,
        bloqueio: bloqueio,
        erro: erro,
        total: tot,
        dinheiroBruto: dinheiroBruto,
        pix: lidos.pix,
        debito: lidos.debito,
        credito: lidos.credito,
        boleto: lidos.boleto,
        troco: troco,
        dinheiroLiquido: dinheiroLiquido,
        somaBruta: somaBruta,
        somaLiquida: somaLiquida,
        falta: falta,
        formas: formas,
        formaPagamento: formas.length <= 1 ? (formas[0] || '') : formas.join(' + ')
    };
};

window.montarRecebimentosParciaisVenda = function (calc, dataStr, timestamp) {
    const parcelas = [];
    const add = function (forma, valor) {
        const v = window._arredondarMoedaPagamento(valor);
        if (v > 0.009) parcelas.push({ formaPagamento: forma, valor: v, dataStr: dataStr, timestamp: timestamp });
    };
    if (!calc) return parcelas;
    add('Dinheiro', calc.dinheiroLiquido);
    add('PIX', calc.pix);
    add('Cartão de Débito', calc.debito);
    add('Cartão de Crédito', calc.credito);
    add('Boleto', calc.boleto);
    return parcelas;
};

window._docTemCamposPagamentoDividido = function (doc) {
    if (!doc) return false;
    return window.CAMPOS_PAGAMENTO_VENDA.some(function (c) {
        return (parseFloat(doc[c.id]) || 0) > 0.009;
    });
};

window._limparCamposPagamentoDivididoDoc = function (doc) {
    if (!doc) return doc;
    window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
        delete doc[c.id];
    });
    return doc;
};

// Decide parcelas, saldo e se a gaveta deve ser revertida ao salvar a venda.
// Nota pendente com recebimento parcial continua pendente: preserva o que já foi recebido.
window.decidirGravacaoRecebimentoVenda = function (originalDoc, opts) {
    opts = opts || {};
    const exigeFechamentoPago = !!opts.exigeFechamentoPago;
    const calcPag = opts.calcPag || null;
    const statusPag = opts.statusPagamento || 'PENDENTE';
    const tipoDoc = opts.tipoDoc || 'VENDA';
    const editando = !!opts.editando;
    const parciaisOriginais = window._listaRecebimentosParciais(originalDoc);
    const originalPendente = !!originalDoc && (originalDoc.statusPagamento || 'PAGO') !== 'PAGO';
    const preservarParciais = !exigeFechamentoPago && originalPendente && parciaisOriginais.length > 0;
    const originalVenda = !!originalDoc && (originalDoc.tipo === 'VENDA' || originalDoc.tipo === 'VD');
    const reverterGaveta = editando && originalVenda && tipoDoc === 'VENDA' && !preservarParciais;
    const lancarGaveta = tipoDoc === 'VENDA' && statusPag === 'PAGO' && calcPag && calcPag.dinheiroLiquido > 0.009
        ? calcPag.dinheiroLiquido
        : 0;
    return {
        preservarParciais: preservarParciais,
        reverterGaveta: reverterGaveta,
        lancarGaveta: lancarGaveta,
        gravarCamposPagamento: exigeFechamentoPago
    };
};

window.aplicarRecebimentosSalvosVenda = function (doc, originalDoc, opts) {
    opts = opts || {};
    const decisao = window.decidirGravacaoRecebimentoVenda(originalDoc, opts);
    if (opts.exigeFechamentoPago && opts.calcPag) {
        const dataParc = opts.dataParc;
        const tsParc = opts.tsParc;
        doc.recebimentosParciais = window.montarRecebimentosParciaisVenda(opts.calcPag, dataParc, tsParc);
        doc.valorRecebidoParcial = opts.calcPag.somaLiquida;
        doc.saldoDevedor = 0;
        window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
            const mapa = { dinheiro: opts.calcPag.dinheiroBruto, pix: opts.calcPag.pix, debito: opts.calcPag.debito, credito: opts.calcPag.credito, boleto: opts.calcPag.boleto };
            doc[c.id] = mapa[c.chave];
        });
        return decisao;
    }
    window._limparCamposPagamentoDivididoDoc(doc);
    if (decisao.preservarParciais) {
        doc.recebimentosParciais = originalDoc.recebimentosParciais;
        const recebido = originalDoc.valorRecebidoParcial != null
            ? originalDoc.valorRecebidoParcial
            : window._totalRecebidoDoc(originalDoc);
        doc.valorRecebidoParcial = recebido;
        doc.saldoDevedor = originalDoc.saldoDevedor != null
            ? originalDoc.saldoDevedor
            : Math.max(0, (parseFloat(doc.total) || 0) - (parseFloat(recebido) || 0));
        return decisao;
    }
    doc.recebimentosParciais = null;
    doc.valorRecebidoParcial = null;
    doc.saldoDevedor = null;
    return decisao;
};

window.lerValoresPagamentoVenda = function () {
    const out = { dinheiro: '', pix: '', debito: '', credito: '', boleto: '' };
    window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
        const el = document.getElementById(c.id);
        out[c.chave] = el ? el.value : '';
    });
    return out;
};

window._formasPagamentoDigitadasVenda = function () {
    const calc = window.calcularPagamentoDividido(window.lerValoresPagamentoVenda(), 0);
    const formas = [];
    if (calc.dinheiroBruto > 0.009) formas.push('Dinheiro');
    if (calc.pix > 0.009) formas.push('PIX');
    if (calc.debito > 0.009) formas.push('Cartão de Débito');
    if (calc.credito > 0.009) formas.push('Cartão de Crédito');
    if (calc.boleto > 0.009) formas.push('Boleto');
    return formas;
};

window.limparCamposPagamentoVenda = function () {
    window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
        const el = document.getElementById(c.id);
        if (el) el.value = '';
    });
};

window._definirCampoPagamentoVenda = function (id, valor) {
    const el = document.getElementById(id);
    if (!el) return;
    const n = window._arredondarMoedaPagamento(valor);
    el.value = n > 0.009 ? n.toFixed(2) : '';
};

window._chaveFormaPagamentoVenda = function (forma) {
    const f = String(forma || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (f.indexOf('pix') !== -1) return 'pix';
    if (f.indexOf('boleto') !== -1) return 'boleto';
    if (f.indexOf('debito') !== -1) return 'debito';
    if (f.indexOf('credito') !== -1) return 'credito';
    return 'dinheiro';
};

window.preencherCamposPagamentoVenda = function (doc) {
    window.limparCamposPagamentoVenda();
    if (!doc) return;
    if (window._docTemCamposPagamentoDividido(doc)) {
        window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
            window._definirCampoPagamentoVenda(c.id, doc[c.id]);
        });
        return;
    }
    const parciais = window._listaRecebimentosParciais ? window._listaRecebimentosParciais(doc) : [];
    if (parciais.length) {
        const soma = { dinheiro: 0, pix: 0, debito: 0, credito: 0, boleto: 0 };
        parciais.forEach(function (p) {
            const chave = window._chaveFormaPagamentoVenda(p.formaPagamento);
            soma[chave] = window._arredondarMoedaPagamento(soma[chave] + (parseFloat(p.valor) || 0));
        });
        const bruto = parseFloat(doc.pagamentoDinheiroRecebido != null ? doc.pagamentoDinheiroRecebido : doc.valorRecebido) || 0;
        if (bruto > soma.dinheiro) soma.dinheiro = window._arredondarMoedaPagamento(bruto);
        window.CAMPOS_PAGAMENTO_VENDA.forEach(function (c) {
            window._definirCampoPagamentoVenda(c.id, soma[c.chave]);
        });
        return;
    }
    const total = parseFloat(doc.total) || 0;
    const forma = String(doc.formaPagamento || 'Dinheiro');
    const chave = window._chaveFormaPagamentoVenda(forma);
    let valor = total;
    if (chave === 'dinheiro') {
        const bruto = parseFloat(doc.valorRecebido) || 0;
        if (bruto > 0.009) valor = bruto;
    }
    const campo = window.CAMPOS_PAGAMENTO_VENDA.find(function (c) { return c.chave === chave; });
    if (campo) window._definirCampoPagamentoVenda(campo.id, valor);
};

window.atualizarPreviewPagamentoVenda = function (total) {
    const calc = window.calcularPagamentoDividido(window.lerValoresPagamentoVenda(), total);
    const box = document.getElementById('vendaResumoPagamento');
    const trocoEl = document.getElementById('vendaTrocoTxt');
    let situacao = 'Falta receber: ' + window._fmtMoedaPagamento(calc.falta);
    let cor = '#a94442';
    if (calc.bloqueio === 'excesso_digital' || calc.bloqueio === 'sobra' || calc.bloqueio === 'invalido') {
        situacao = calc.erro;
        cor = '#a94442';
    } else if (calc.falta <= 0.009) {
        situacao = calc.troco > 0.009 ? ('Troco dado: ' + window._fmtMoedaPagamento(calc.troco)) : 'Recebido fecha com o total';
        cor = '#1e7e34';
    }
    if (box) {
        box.innerHTML = 'Total da venda: <strong>' + window._fmtMoedaPagamento(calc.total) + '</strong><br>' +
            'Soma recebida líquida: <strong>' + window._fmtMoedaPagamento(calc.somaLiquida) + '</strong><br>' +
            '<span style="color:' + cor + ';">' + situacao + '</span>';
    }
    if (trocoEl) trocoEl.innerText = 'Troco: ' + window._fmtMoedaPagamento(calc.bloqueio ? 0 : calc.troco);
    if (window.atualizarResumoStatusVenda) window.atualizarResumoStatusVenda();
    return calc;
};

window._rotuloOndePagamentoDoc = function (doc) {
    if (!doc) return 'Balcão';
    const gav = window._docTemRecebimentoGaveta(doc);
    const dig = window._docTemRecebimentoDigital(doc);
    if (gav && dig) return 'Balcão + Banco';
    if (dig) return 'Banco';
    return 'Balcão';
};

// Data para caixa / resumo do dia: se foi recebido depois (conta pendente), usa a data do recebimento, não a da venda.
window._diaBrDeString = function (s) {
    if (!s) return '';
    const part = String(s).trim().split(/[\s,]+/)[0];
    const m = part.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return part;
    const y = m[3].length === 2 ? ('20' + m[3]) : m[3];
    return m[1].padStart(2, '0') + '/' + m[2].padStart(2, '0') + '/' + y;
};
window._dataStrParaInputDate = function (dataStr) {
    if (!dataStr) return '';
    const part = String(dataStr).trim().split(/[\s,]+/)[0].replace(',', '');
    const m = part.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return '';
    const y = m[3].length === 2 ? ('20' + m[3]) : m[3];
    return y + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
};
window._dataInputParaDataStrBr = function (yyyyMmDd, dataStrExistente) {
    if (!yyyyMmDd) {
        return dataStrExistente || new Date().toLocaleString('pt-BR');
    }
    const partes = yyyyMmDd.split('-');
    if (partes.length !== 3) return dataStrExistente || new Date().toLocaleString('pt-BR');
    const y = partes[0];
    const m = partes[1];
    const d = partes[2];
    let hora = new Date().toLocaleTimeString('pt-BR');
    if (dataStrExistente) {
        const hm = String(dataStrExistente).match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
        if (hm) hora = hm[1];
    }
    return String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y + ' ' + hora;
};
window._timestampDeDataStrBr = function (dataStr) {
    if (!dataStr) return 0;
    const part = String(dataStr).trim().split(/[\s,]+/)[0].replace(',', '');
    const m = part.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return 0;
    const y = m[3].length === 2 ? parseInt('20' + m[3], 10) : parseInt(m[3], 10);
    const mo = parseInt(m[2], 10) - 1;
    const dia = parseInt(m[1], 10);
    let h = 12, mi = 0, se = 0;
    const hm = String(dataStr).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (hm) {
        h = parseInt(hm[1], 10);
        mi = parseInt(hm[2], 10);
        se = parseInt(hm[3] || '0', 10);
    }
    const dt = new Date(y, mo, dia, h, mi, se);
    return isNaN(dt.getTime()) ? 0 : dt.getTime();
};
window.dataEfetivaCaixa = function (doc) {
    if (!doc) return '';
    // Se houve recebimento parcial, usa a data do recebimento mais recente
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        const ultimo = parciais.slice().sort(function (a, b) {
            return (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0);
        })[0];
        if (ultimo && ultimo.dataStr) return String(ultimo.dataStr);
    }
    const st = doc.statusPagamento || 'PAGO';
    if (st === 'PAGO') {
        if (doc.dataRecebimentoStr) return String(doc.dataRecebimentoStr);
        if (doc.timestampRecebimento) return new Date(Number(doc.timestampRecebimento)).toLocaleString('pt-BR');
    }
    return String(doc.dataStr || '');
};
window.dataEfetivaCaixaInclui = function (doc, needle) {
    const dia = window._diaBrDeString(window.dataEfetivaCaixa(doc));
    const alvo = window._diaBrDeString(needle) || String(needle || '').trim();
    if (!dia || !alvo) return false;
    if (alvo.length <= 7 && alvo.indexOf('/') > 0) return dia.indexOf(alvo) !== -1;
    return dia === alvo;
};
window.aplicarCamposRecebimentoAoDoc = function (doc, statusNovo, original) {
    if (!doc || statusNovo !== 'PAGO') return doc;
    const eraPendente = !original || (original.statusPagamento || 'PENDENTE') === 'PENDENTE';
    if (eraPendente || !original || !original.dataRecebimentoStr) {
        const agora = Date.now();
        doc.dataRecebimentoStr = new Date(agora).toLocaleString('pt-BR');
        doc.timestampRecebimento = agora;
    } else if (original) {
        doc.dataRecebimentoStr = original.dataRecebimentoStr;
        doc.timestampRecebimento = original.timestampRecebimento;
    }
    return doc;
};
window.dataEfetivaCaixaDia = function (doc) {
    return window._dataLancamentoBancoDoc(doc) || '-';
};

// Data exibida no caixa do banco: SEMPRE prioriza data do RECEBIMENTO, nunca a da emissão da nota
window._dataLancamentoBancoDoc = function (doc, parcial) {
    if (!doc && !parcial) return '-';
    if (parcial && parcial.dataStr) return String(parcial.dataStr).split(/\s+/)[0];
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        const ult = parciais.slice().sort(function (a, b) {
            return (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0);
        })[0];
        if (ult && ult.dataStr) return String(ult.dataStr).split(/\s+/)[0];
    }
    const st = doc.statusPagamento || 'PAGO';
    if (st === 'PAGO') {
        if (doc.dataRecebimentoStr) return String(doc.dataRecebimentoStr).split(/\s+/)[0];
        if (doc.timestampRecebimento) return new Date(Number(doc.timestampRecebimento)).toLocaleDateString('pt-BR');
    }
    return String(doc.dataStr || '').split(/\s+/)[0] || '-';
};
window.timestampEfetivoCaixa = function (doc) {
    if (!doc) return 0;
    // Recebimentos parciais (PIX/cartão/dinheiro): usa o timestamp mais recente
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        let maxTs = 0;
        parciais.forEach(function (p) {
            const ts = Number(p.timestamp) || window._timestampDeDataStrBr(p.dataStr) || 0;
            if (ts > maxTs) maxTs = ts;
        });
        if (maxTs) return maxTs;
    }
    const st = doc.statusPagamento || 'PAGO';
    if (st === 'PAGO' && doc.timestampRecebimento) return Number(doc.timestampRecebimento) || 0;
    return Number(doc.timestamp) || 0;
};

// --- Pagamento parcial em contas pendentes ---
window._listaRecebimentosParciais = function (doc) {
    if (!doc || !doc.recebimentosParciais) return [];
    return Array.isArray(doc.recebimentosParciais) ? doc.recebimentosParciais : Object.values(doc.recebimentosParciais);
};
window._docTemRecebimentoGaveta = function (doc) {
    if (!doc) return false;
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        return parciais.some(function (p) { return window._recebimentoContaGaveta(p.formaPagamento); });
    }
    return window._recebimentoContaGaveta(doc.formaPagamento);
};
window._docTemRecebimentoDigital = function (doc) {
    if (!doc) return false;
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        return parciais.some(function (p) { return window.formaPagamentoEhDigital(p.formaPagamento); });
    }
    return window.formaPagamentoEhDigital(doc.formaPagamento);
};
// Resumo de como uma nota foi recebida (dinheiro x PIX/cartão) — usado na tabela do Caixa Balcão
window._infoRecebimentoBalcao = function (v) {
    const parciais = window._listaRecebimentosParciais(v);
    let dinheiro = 0, digital = 0;
    parciais.forEach(function (p) {
        const val = parseFloat(p.valor) || 0;
        if (window._recebimentoContaGaveta(p.formaPagamento)) dinheiro += val; else digital += val;
    });
    const total = parseFloat(v.total) || 0;
    const saldo = window._saldoDevedorDoc(v);
    return {
        temParcial: parciais.length > 0,
        dinheiro: dinheiro,
        digital: digital,
        total: total,
        recebido: window._totalRecebidoDoc(v),
        saldo: saldo,
        quitado: saldo <= 0.009
    };
};
window._totalRecebidoDoc = function (doc) {
    if (!doc) return 0;
    const lista = window._listaRecebimentosParciais(doc);
    if (lista.length) {
        return lista.reduce(function (s, r) { return s + (parseFloat(r.valor) || 0); }, 0);
    }
    if ((doc.statusPagamento || 'PENDENTE') === 'PAGO') return parseFloat(doc.total) || 0;
    return parseFloat(doc.valorRecebidoParcial) || 0;
};
window._saldoDevedorDoc = function (doc) {
    if (!doc) return 0;
    const total = parseFloat(doc.total) || 0;
    return Math.max(0, total - window._totalRecebidoDoc(doc));
};
window._docQuitado = function (doc) {
    return window._saldoDevedorDoc(doc) <= 0.009;
};
window._recebimentoParcialIncluiDia = function (rec, needle) {
    const dia = window._diaBrDeString(rec && rec.dataStr ? rec.dataStr : '');
    const alvo = window._diaBrDeString(needle) || String(needle || '').trim();
    if (!dia || !alvo) return false;
    if (alvo.length <= 7 && alvo.indexOf('/') > 0) return dia.indexOf(alvo) !== -1;
    return dia === alvo;
};
window._reverterRecebimentosGavetaDoc = function (doc) {
    if (!doc) return Promise.resolve();
    const tarefas = [];
    const parciais = window._listaRecebimentosParciais(doc);
    if (parciais.length) {
        parciais.forEach(function (p) {
            if (window._recebimentoContaGaveta(p.formaPagamento)) {
                tarefas.push(window.registrarMovimentoCaixa('entrada', -((parseFloat(p.valor) || 0))));
            }
        });
        return Promise.all(tarefas);
    }
    if ((doc.statusPagamento || 'PAGO') === 'PAGO' && window._recebimentoContaGaveta(doc.formaPagamento)) {
        tarefas.push(window.registrarMovimentoCaixa('entrada', -((parseFloat(doc.total) || 0))));
    }
    return Promise.all(tarefas);
};
// Recalcula entradas/saídas da gaveta física a partir dos documentos de HOJE (PIX/cartão não entram)
window._calcularTotaisGavetaHoje = function (baseDados, hoje) {
    hoje = hoje || new Date().toLocaleDateString('pt-BR');
    baseDados = baseDados || (window._listaCaixaSincronizada ? window._listaCaixaSincronizada() : (typeof caixaGlobal !== 'undefined' ? caixaGlobal : []));
    let totalEntradasGaveta = 0;
    let totalSaidas = 0;
    baseDados.forEach(function (doc) {
        const tipo = doc.tipo || '';
        const parciais = window._listaRecebimentosParciais(doc);
        if (parciais.length && (tipo === 'VENDA' || tipo === 'ORDEM DE SERVIÇO' || tipo === 'VD')) {
            parciais.forEach(function (p) {
                if (!window._recebimentoParcialIncluiDia(p, hoje)) return;
                if (window._recebimentoContaGaveta(p.formaPagamento)) {
                    totalEntradasGaveta += parseFloat(p.valor) || 0;
                }
            });
            if (window.dataEfetivaCaixaInclui(doc, hoje) && tipo === 'DESPESA') {
                totalSaidas += parseFloat(doc.total) || 0;
            }
            return;
        }
        if (!window.dataEfetivaCaixaInclui(doc, hoje)) return;
        const valor = parseFloat(doc.total) || 0;
        const status = doc.statusPagamento || 'PAGO';
        if (tipo === 'ENTRADA_CAIXA' && status === 'PAGO') {
            totalEntradasGaveta += valor;
        } else if (status === 'PAGO' && window._recebimentoContaGaveta(doc.formaPagamento) &&
            (tipo === 'VENDA' || tipo === 'ORDEM DE SERVIÇO' || tipo === 'VD' || tipo === 'RECIBO')) {
            totalEntradasGaveta += valor;
        }
        if (tipo === 'DESPESA') totalSaidas += valor;
    });
    return { entradas: totalEntradasGaveta, saidas: totalSaidas };
};
window._recalcularPainelGavetaHoje = async function (silent) {
    const tot = window._calcularTotaisGavetaHoje();
    try {
        const { ref, set } = await import('https://www.gstatic.com/firebasejs/10.11.0/firebase-database.js');
        await set(ref(window.meuBanco, 'caixaStatus'), {
            entradas: tot.entradas,
            saidas: tot.saidas,
            caixaInicial: window.caixaFinanceiro.caixaInicial || 0
        });
        if (!silent) {
            alert('✅ Painel do caixa recalculado.\n\nEntradas na gaveta (hoje): R$ ' + tot.entradas.toFixed(2) + '\nSaídas: R$ ' + tot.saidas.toFixed(2) + '\n\nPIX e cartão ficam só no banco digital.');
        }
        if (window.atualizarPainelCaixa) window.atualizarPainelCaixa();
        if (window.atualizarResumoPagamentosHoje) window.atualizarResumoPagamentosHoje();
    } catch (e) {
        if (!silent) alert('Erro ao recalcular: ' + e.message);
    }
};
// Monta linhas da tabela do banco: cada recebimento parcial digital vira uma linha própria
window._montarLinhasDigitaisBanco = function () {
    const linhas = [];
    const cx = window._listaCaixaSincronizada ? window._listaCaixaSincronizada() : (typeof caixaGlobal !== 'undefined' ? caixaGlobal : []);
    const tiposOk = { VENDA: true, VD: true, 'ORDEM DE SERVIÇO': true, OS: true };
    cx.forEach(function (v) {
        if (!tiposOk[v.tipo]) return;
        const linhasAntes = linhas.length;
        const parciais = window._listaRecebimentosParciais(v);
        const parciaisDig = parciais.filter(function (p) { return window.formaPagamentoEhDigital(p.formaPagamento); });
        parciaisDig.forEach(function (p, idx) {
            linhas.push({
                docPai: v,
                isManual: false,
                isLinhaParcial: true,
                parcialInfo: p,
                parcialIdx: idx,
                _sortTs: Number(p.timestamp) || window._timestampDeDataStrBr(p.dataStr) || 0,
                id: v.id
            });
        });
        const formaDig = window.formaPagamentoEhDigital(v.formaPagamento);
        const quitado = window._docQuitado(v);
        const saldo = window._saldoDevedorDoc(v);
        const statusDoc = v.statusPagamento || 'PAGO';
        // Só mostra linha "principal" se for digital já quitado SEM histórico de parciais
        if (parciais.length === 0 && formaDig && statusDoc === 'PAGO' && quitado) {
            linhas.push({
                docPai: v,
                isManual: false,
                isLinhaParcial: false,
                isNotaEmAberto: false,
                _sortTs: window.timestampEfetivoCaixa(v),
                id: v.id
            });
        } else if (parciaisDig.length > 0 && !quitado && saldo > 0.009) {
            // Só mostra "nota em aberto" no banco se houve recebimento digital (PIX/cartão)
            linhas.push({
                docPai: v,
                isManual: false,
                isLinhaParcial: false,
                isNotaEmAberto: true,
                _sortTs: Number(v.timestamp) || 0,
                id: v.id
            });
        }
        // Nota quitada que não aparece no balcão nem gerou linha no banco — evita "sumir" após receber
        if (linhas.length === linhasAntes && statusDoc === 'PAGO' && quitado && !window.linhaEhCaixaBalcaoVisivel(v)) {
            linhas.push({
                docPai: v,
                isManual: false,
                isLinhaParcial: false,
                isNotaEmAberto: false,
                isLinhaFallback: true,
                _sortTs: window.timestampEfetivoCaixa(v),
                id: v.id
            });
        }
    });
    return linhas;
};
window._htmlPagamentoNotaDoc = function (doc) {
    const total = parseFloat(doc.total) || 0;
    const recebido = window._totalRecebidoDoc(doc);
    const saldo = window._saldoDevedorDoc(doc);
    const parciais = window._listaRecebimentosParciais(doc);
    let html = '<div style="margin-top:12px;padding:10px;border:1px solid #dee2e6;border-radius:6px;background:#f8f9fa;">';
    html += '<div style="font-weight:800;margin-bottom:6px;text-transform:uppercase;font-size:10px;color:#34495e;">Situação do pagamento</div>';
    html += `<div style="margin-bottom:4px;">Valor total da nota: <strong>R$ ${total.toFixed(2)}</strong></div>`;
    if (parciais.length && window._docTemCamposPagamentoDividido(doc)) {
        parciais.forEach(function (p) {
            const v = parseFloat(p.valor) || 0;
            const fp = (p.formaPagamento || '-').replace('Cartão de ', '');
            html += `<div style="margin-top:4px;">${fp}: <strong>R$ ${v.toFixed(2)}</strong></div>`;
        });
        const brutoDin = parseFloat(doc.pagamentoDinheiroRecebido != null ? doc.pagamentoDinheiroRecebido : doc.valorRecebido) || 0;
        const trocoDoc = parseFloat(doc.troco) || 0;
        if (brutoDin > 0.009 && trocoDoc > 0.009) {
            html += `<div style="margin-top:6px;">Valor recebido em dinheiro: <strong>R$ ${brutoDin.toFixed(2)}</strong></div>`;
            html += `<div>Troco: <strong>R$ ${trocoDoc.toFixed(2)}</strong></div>`;
        }
        html += `<div style="margin-top:8px;font-size:11px;">Total recebido: <strong style="color:#27ae60;">R$ ${recebido.toFixed(2)}</strong></div>`;
        if (saldo > 0.009) {
            html += `<div style="margin-top:6px;font-size:15px;font-weight:900;color:#e74c3c;">SALDO DEVEDOR: R$ ${saldo.toFixed(2)}</div>`;
        }
    } else if (parciais.length) {
        html += '<table style="width:100%;margin-top:8px;font-size:10px;border-collapse:collapse;">';
        html += '<thead><tr style="background:#e9ecef;"><th style="text-align:left;padding:4px;">Data recebimento</th><th style="padding:4px;">Forma</th><th style="text-align:right;padding:4px;">Baixa</th></tr></thead><tbody>';
        parciais.forEach(function (p) {
            const v = parseFloat(p.valor) || 0;
            const dt = (p.dataStr || '').split(' ')[0] || '-';
            const fp = (p.formaPagamento || '-').replace('Cartão de ', '');
            html += `<tr><td style="padding:4px;border-bottom:1px solid #eee;">${dt}</td><td style="padding:4px;border-bottom:1px solid #eee;">${fp}</td><td style="padding:4px;border-bottom:1px solid #eee;text-align:right;color:#27ae60;font-weight:bold;">- R$ ${v.toFixed(2)}</td></tr>`;
        });
        html += '</tbody></table>';
        html += `<div style="margin-top:8px;font-size:11px;">Total recebido: <strong style="color:#27ae60;">R$ ${recebido.toFixed(2)}</strong></div>`;
        html += `<div style="margin-top:6px;font-size:15px;font-weight:900;color:#e74c3c;">SALDO DEVEDOR: R$ ${saldo.toFixed(2)}</div>`;
    } else if ((doc.statusPagamento || '') === 'PAGO') {
        html += '<div style="margin-top:6px;color:#27ae60;font-weight:bold;">Pagamento: recebido integralmente</div>';
    } else {
        html += '<div style="margin-top:6px;color:#f39c12;font-weight:bold;">Pagamento: pendente</div>';
    }
    html += '</div>';
    return html;
};

// Orçamentos ficam só no menu Orçamentos (não misturam no balcão).
window.linhaEhOrcamento = function (v) {
    return !!v && String(v.tipo || '').toUpperCase() === 'ORCAMENTO';
};

// Linhas que entram na tabela do caixa físico (balcão): sem PIX/cartão/boleto; pendentes sem recebimento em dinheiro ficam só em "Contas a receber".
window.linhaEhCaixaBalcaoVisivel = function (v) {
    if (window.linhaEhOrcamento(v)) return false;
    const tiposVenda = v.tipo === 'VENDA' || v.tipo === 'ORDEM DE SERVIÇO' || v.tipo === 'VD';
    const parciais = window._listaRecebimentosParciais(v);
    if (parciais.length && tiposVenda) {
        return window._docTemRecebimentoGaveta(v);
    }
    if (window.formaPagamentoEhDigital(v.formaPagamento)) return false;
    if (tiposVenda && (v.statusPagamento || '') === 'PENDENTE') return false;
    return true;
};

// Simula estoque após "devolver" itens do documento antigo e aplicar o carrinho novo (sem gravar no Firebase)
window.simularEstoqueAposTroca = async function(dbBanco, itensNovos, idNotaEditada, originalDoc, modo) {
    const { ref, get } = await import("https://www.gstatic.com/firebasejs/10.11.0/firebase-database.js");
    const ids = new Set();
    for (let item of itensNovos) {
        if (item.ehEstoque && item.idProd) ids.add(item.idProd);
    }
    const reverterEstoqueAntigo = !!(idNotaEditada && originalDoc && originalDoc.itens && (
        (modo === 'VENDA' && originalDoc.tipo === 'VENDA') ||
        (modo === 'OS' && originalDoc.tipo === 'ORDEM DE SERVIÇO')
    ));
    if (reverterEstoqueAntigo) {
        const antigos = Array.isArray(originalDoc.itens) ? originalDoc.itens : Object.values(originalDoc.itens);
        for (let o of antigos) {
            if (o.ehEstoque && o.idProd) ids.add(o.idProd);
        }
    }
    const virtual = {};
    for (let pid of ids) {
        const snap = await get(ref(dbBanco, 'produtos/' + pid));
        virtual[pid] = Number(snap.val()?.quantidade) || 0;
    }
    if (reverterEstoqueAntigo) {
        const antigos = Array.isArray(originalDoc.itens) ? originalDoc.itens : Object.values(originalDoc.itens);
        for (let o of antigos) {
            if (o.ehEstoque && o.idProd && o.qtdBaixa != null) {
                virtual[o.idProd] = (virtual[o.idProd] || 0) + (Number(o.qtdBaixa) || 0);
            }
        }
    }
    const faltas = [];
    const fmt = window.formatQtdEstoque || function(n) { return String(n); };
    for (let item of itensNovos) {
        if (!item.ehEstoque || !item.idProd) continue;
        const q = Number(item.qtdBaixa) || 0;
        const disponivel = virtual[item.idProd] || 0;
        virtual[item.idProd] = disponivel - q;
        if (virtual[item.idProd] < -1e-6) {
            faltas.push(
                'Produto: ' + (item.nome || item.idProd) + '\n' +
                'Quantidade pedida: ' + fmt(q) + '\n' +
                'Disponível: ' + fmt(disponivel)
            );
        }
    }
    if (faltas.length) {
        return {
            ok: false,
            msg: 'Estoque insuficiente. A venda/OS não foi concluída e o estoque não foi baixado.\n\n' + faltas.join('\n\n')
        };
    }
    return { ok: true };
};

window.iniciarImportacao = async function(inputElement) {
    const arquivo = inputElement.files.item(0); 
    
    if (!arquivo) return alert("⚠️ Nenhum arquivo foi selecionado.");

    alert("🚀 Iniciando a leitura e cálculo de margens de:\n" + arquivo.name);
    document.body.style.cursor = 'wait';

    const leitor = new FileReader();

    leitor.onload = async function(e) {
        try {
            const texto = e.target.result;
            const linhas = texto.split(/\r?\n/);
            const prontos = [];
            const abaixoCusto = [];

            for (let i = 1; i < linhas.length; i++) {
                const linha = linhas[i].trim();
                if (!linha) continue;

                let col = linha.split('\t'); 
                if (col.length < 3) col = linha.split(';');
                if (col.length < 3) continue;

                const limpar = (v) => v ? v.trim().replace(/^"|"$/g, '') : '';
                
                let codTxt = limpar(col[2]);
                if(!codTxt) codTxt = limpar(col[0]);
                let codPronto = codTxt || ("ID_" + Date.now() + i);
                
                let cst = window.parseMoedaBr(col[3]);
                let vnd = window.parseMoedaBr(col[4]);
                let mrg = cst > 0 ? ((vnd - cst) / cst) * 100 : 0;
                const qtdImp = window.parseQtdEstoque(limpar(col[5]));
                
                let novoProd = {
                    codigo: codPronto,
                    codigo_barras: codPronto,
                    nome: limpar(col[1]) || "Sem Nome", 
                    categoria: 'Geral',
                    custo: cst, 
                    venda: vnd, 
                    margem: Number.parseFloat(mrg.toFixed(2)) || 0,
                    quantidade: isNaN(qtdImp) ? 0 : qtdImp, 
                    estoque: isNaN(qtdImp) ? 0 : qtdImp, 
                    ncm: limpar(col[6]) || '', 
                    unidadeMedida: 'un',
                    foto: '' 
                };

                if (!window.validarPrecoVenda(cst, vnd)) abaixoCusto.push(novoProd);
                else prontos.push(novoProd);
            }

            if (!window.meuBanco || !window.meuPush || !window.meuSet || !window.meuRef) {
                throw new Error("As chaves do Firebase não foram encontradas!");
            }

            let gravarAbaixo = false;
            if (abaixoCusto.length) {
                const amostra = abaixoCusto.slice(0, 20).map(function(p) {
                    return p.nome + ': venda R$ ' + Number(p.venda).toFixed(2) + ' abaixo do custo R$ ' + Number(p.custo).toFixed(2);
                }).join('\n');
                const resto = abaixoCusto.length > 20 ? '\n... e mais ' + (abaixoCusto.length - 20) + ' linha(s).' : '';
                gravarAbaixo = confirm(
                    'Estas linhas estão com venda abaixo do custo e ainda não foram gravadas:\n\n' +
                    amostra + resto +
                    '\n\nConfirmar e gravar essas linhas mesmo assim?'
                );
                if (gravarAbaixo) {
                    abaixoCusto.forEach(function(p) {
                        p.vendaAbaixoCustoConfirmada = true;
                        p.vendaAbaixoCustoConfirmadaEm = new Date().toISOString();
                    });
                }
            }

            const paraGravar = gravarAbaixo ? prontos.concat(abaixoCusto) : prontos;
            for (let j = 0; j < paraGravar.length; j++) {
                await window.meuSet(window.meuPush(window.meuRef(window.meuBanco, 'produtos')), paraGravar[j]);
            }

            document.body.style.cursor = 'default';
            const puladas = gravarAbaixo ? 0 : abaixoCusto.length;
            alert(`✅ SUCESSO!\n\nForam importados ${paraGravar.length} produtos.` +
                (puladas ? `\n${puladas} linha(s) com venda abaixo do custo ficaram de fora.` : '') +
                `\nO Preço de Custo e a Porcentagem foram calculados e salvos corretamente!`);
            window.location.reload();

        } catch(err) {
            document.body.style.cursor = 'default';
            alert("🔴 Erro na hora de salvar:\n" + err.message);
        }
        inputElement.value = ''; 
    };
    leitor.readAsText(arquivo, 'ISO-8859-1');
};

// PDF: modo loja = imprimir na loja | modo cliente = arquivo protegido para enviar (ver/imprimir, sem editar).
window.NOME_EMPRESA_PADRAO = 'FH Materiais Elétricos';

window.logoEhMarcaAntiga = function (src) {
    var s = String(src || '');
    if (!s) return true;
    return s.indexOf('image2url.com') >= 0 || s.indexOf('1777991879754') >= 0;
};

window.nomeEmpresaEfetivo = function () {
    var n = String((window.empresaGlobal && window.empresaGlobal.nome) || '').trim();
    if (!n || n === 'Minha Empresa' || /constru/i.test(n)) return window.NOME_EMPRESA_PADRAO;
    return n;
};

window.obterSrcLogoPdf = function () {
    var empLogo = window.empresaGlobal && window.empresaGlobal.logo;
    if (empLogo && !window.logoEhMarcaAntiga(empLogo)) return empLogo;
    if (window.LOGO_FH_DATAURL) return window.LOGO_FH_DATAURL;
    try {
        var href = (window.location.href || '').split('#')[0].split('?')[0];
        return href.replace(/[^/\\]+$/, '') + 'icons/logo-fh.jpg';
    } catch (e) {
        return 'icons/logo-fh.jpg';
    }
};

window.prefixoTipoPdf = function (doc) {
    const t = String((doc && doc.tipo) || '').toUpperCase();
    if (t.indexOf('ORCAMENTO') >= 0 || t.indexOf('ORÇAMENTO') >= 0) return 'Orcamento';
    if (t.indexOf('ORDEM') >= 0) return 'OS';
    return 'Pedido';
};

window.sugerirNomeArquivoPdf = function (doc) {
    const pref = window.prefixoTipoPdf(doc);
    const cli = String((doc && doc.clienteNome) || '').trim();
    const num = doc && doc.os ? String(doc.os) : '';
    if (cli) return pref + ' - ' + cli + (num ? ' Nº ' + num : '');
    return pref + (num ? ' Nº ' + num : '');
};

window.pedirNomeArquivoPdf = function (sugestao) {
    const base = String(sugestao || 'Pedido').replace(/\.pdf$/i, '');
    const escolhido = window.prompt('Nome do arquivo PDF (Pedido/Orçamento + cliente):', base);
    if (escolhido === null) return null;
    const limpo = String(escolhido).trim();
    return window._nomeArquivoPdfSeguro(limpo || base);
};

window._nomeArquivoPdfSeguro = function (nome) {
    let s = String(nome || 'documento').replace(/\.pdf$/i, '');
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* ignore */ }
    s = s.replace(/[<>:"/\\|?*]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/[^\w\-. ]/g, '');
    if (!s) s = 'documento';
    return s + '.pdf';
};

window._rodapeBotoesPdf = function (modo) {
    const msg = modo === 'cliente'
        ? 'Clique em Baixar PDF. Espere aparecer “PDF salvo” antes de enviar no WhatsApp.'
        : 'Clique em Baixar PDF. Espere aparecer “PDF salvo” antes de enviar no WhatsApp.';
    const rotulo = modo === 'cliente' ? '🔒 Baixar PDF para cliente' : '💾 Baixar PDF';
    return `
        <style>
            .btn-pdf-protegido { background-color: #27ae60; color: #fff; border: none; padding: 10px 16px; font-size: 13px; font-weight: bold; border-radius: 6px; cursor: pointer; }
            #linkPdfPronto { background-color: #1d4ed8; }
        </style>
        <div class="pdf-toolbar ${modo === 'cliente' ? 'pdf-toolbar-cliente' : 'pdf-toolbar-loja'} no-export-pdf">
            <span class="pdf-toolbar-msg">${msg}</span>
            <input type="text" id="nomeArquivoPdf" class="pdf-nome-arquivo" style="background:#fff;color:#1a2332;border:none;border-radius:6px;padding:8px 10px;font-size:13px;min-width:180px;max-width:280px;" placeholder="Nome do arquivo">
            <button type="button" class="btn-pdf-imprimir" onclick="window.print()">🖨️ Imprimir</button>
            <button type="button" id="btnBaixarPdfCliente" class="btn-pdf-protegido" onclick="if(window.__baixarPdfCliente){window.__baixarPdfCliente()}else{alert('Recarregue o sistema (Ctrl+F5) e abra o PDF de novo.')}">${rotulo}</button>
            <a id="linkPdfPronto" class="btn-pdf-protegido" style="display:none;text-decoration:none;color:#fff;" download>⬇️ Salvar arquivo</a>
        </div>`;
};

window._criarPdfJsComProtecao = function (jsPDF) {
    try {
        return new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4',
            encryption: {
                userPassword: '',
                ownerPassword: 'FHControl-' + Date.now(),
                userPermissions: ['print']
            }
        });
    } catch (e1) {
        try {
            return new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        } catch (e2) {
            throw e1;
        }
    }
};

// Mesmas margens do @page (10mm). PNG = texto nítido (JPEG borrava o PDF cliente).
window._pdfAdicionarCanvas = function (pdf, canvas) {
    const margem = 10;
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const areaW = pageW - margem * 2;
    const areaH = pageH - margem * 2;
    const imgData = canvas.toDataURL('image/png');
    const pxPerMm = canvas.width / areaW;
    const imgH = canvas.height / pxPerMm;
    let heightLeft = imgH;
    let position = margem;
    pdf.addImage(imgData, 'PNG', margem, position, areaW, imgH, undefined, 'FAST');
    heightLeft -= areaH;
    while (heightLeft > 0) {
        position = margem - (imgH - heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margem, position, areaW, imgH, undefined, 'FAST');
        heightLeft -= areaH;
    }
};

window._fecharVisorPdf = function (janela) {
    const visor = janela && janela.__visorPdf;
    if (visor && !visor.closed) {
        try { visor.close(); } catch (e) { /* ignore */ }
    }
    if (janela) janela.__visorPdf = null;
};

window._blobPdfDoCanvas = function (JsPDF, canvas) {
    const montar = function (pdf) {
        window._pdfAdicionarCanvas(pdf, canvas);
        const blob = pdf.output('blob');
        if (!blob || blob.size < 400) throw new Error('PDF vazio');
        return blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
    };
    try {
        return montar(window._criarPdfJsComProtecao(JsPDF));
    } catch (e1) {
        return montar(new JsPDF({ orientation: 'p', unit: 'mm', format: 'a4' }));
    }
};

window._esperarImagensPdf = function (doc) {
    const raiz = doc && doc.getElementById('pdf-export-root');
    const imgs = raiz ? Array.prototype.slice.call(raiz.querySelectorAll('img')) : [];
    return Promise.all(imgs.map(function (img) {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise(function (resolve) {
            const t = setTimeout(resolve, 5000);
            const done = function () { clearTimeout(t); resolve(); };
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
        });
    })).then(function () {
        return new Promise(function (r) {
            requestAnimationFrame(function () { setTimeout(r, 120); });
        });
    });
};

window._bytesPdfDoBlob = async function (blob) {
    if (!blob || blob.size < 400) throw new Error('PDF vazio');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.byteLength < 400) throw new Error('PDF vazio');
    return bytes;
};

window._gravarPdfEscolhido = async function (blob, nomeArquivo, janela) {
    const handle = janela && janela.__arquivoHandlePdf;
    if (!handle) return false;
    const bytes = await window._bytesPdfDoBlob(blob);
    const gravarNaJanela = janela.__gravarHandlePdf;
    let ok = false;
    if (typeof gravarNaJanela === 'function') {
        ok = await gravarNaJanela(bytes);
    } else {
        const writable = await handle.createWritable();
        try {
            await writable.write(bytes);
            await writable.close();
            ok = true;
        } catch (e) {
            try { await writable.abort(); } catch (e2) { /* ignore */ }
            janela.__arquivoHandlePdf = null;
            throw e;
        }
        janela.__arquivoHandlePdf = null;
        try {
            const file = await handle.getFile();
            ok = !!(file && file.size >= 400);
        } catch (e) { /* gravação fechou */ }
    }
    if (!ok) return false;
    alert('PDF salvo:\n' + window._nomeArquivoPdfSeguro(nomeArquivo) + '\n\nAgora pode enviar no WhatsApp.');
    return true;
};

window._entregarArquivoPdf = function (blob, nomeArquivo, visor, janelaOrigem) {
    const nome = window._nomeArquivoPdfSeguro(nomeArquivo);
    if (window.__urlPdfAnterior) {
        try { URL.revokeObjectURL(window.__urlPdfAnterior); } catch (e) { /* ignore */ }
    }
    const url = URL.createObjectURL(blob);
    window.__urlPdfAnterior = url;
    let abriu = false;
    if (visor && !visor.closed) {
        try {
            visor.location.href = url;
            visor.focus();
            abriu = true;
        } catch (e) {
            try {
                const titulo = nome.replace(/[<>&"]/g, '');
                visor.document.open();
                visor.document.write(
                    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + titulo + '</title></head>' +
                    '<body style="margin:0;background:#525659;">' +
                    '<iframe src="' + url + '" title="PDF" style="border:0;width:100%;height:100vh;display:block;"></iframe>' +
                    '</body></html>'
                );
                visor.document.close();
                visor.focus();
                abriu = true;
            } catch (e2) { /* ignore */ }
        }
    }
    const linkJanela = janelaOrigem && !janelaOrigem.closed && janelaOrigem.document
        ? janelaOrigem.document.getElementById('linkPdfPronto')
        : null;
    if (linkJanela) {
        linkJanela.href = url;
        linkJanela.download = nome;
        linkJanela.textContent = '⬇️ Salvar ' + nome;
        linkJanela.style.display = 'inline-block';
    }
    try {
        const a = document.createElement('a');
        a.href = url;
        a.download = nome;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
    } catch (e) { /* o link da janela continua disponível */ }
    if (!abriu && !linkJanela) {
        const w = window.open(url, '_blank');
        if (!w) alert('O PDF foi gerado, mas o navegador bloqueou a abertura. Permita pop-ups deste site e clique em Baixar PDF de novo.');
    }
};

window._montarBlobPdfDaJanela = async function (janela) {
    if (!janela || janela.closed) throw new Error('A janela de visualização foi fechada.');
    if (janela.__pdfBlobPronto && janela.__pdfBlobPronto.size >= 400) return janela.__pdfBlobPronto;
    const libsOk = await (window._garantirLibsPdf ? window._garantirLibsPdf() : Promise.resolve(false));
    const JsPDF = window._obterJsPDF ? window._obterJsPDF() : null;
    if (!libsOk || !window.html2canvas || !JsPDF) {
        throw new Error(
            'Bibliotecas de PDF não carregaram.\n\n' +
            '• Pressione Ctrl+F5 na tela principal\n' +
            '• Verifique conexão com a internet\n' +
            '• Ou coloque na pasta lib (ao lado deste arquivo):\n' +
            '  html2canvas.min.js e jspdf.umd.min.js\n' +
            '  (baixe em cdnjs.cloudflare.com)'
        );
    }
    const alvo = janela.document.getElementById('pdf-export-root');
    if (!alvo) throw new Error('Conteúdo do PDF não encontrado na janela.');
    await window._esperarImagensPdf(janela.document);
    const toolbar = janela.document.querySelector('.pdf-toolbar');
    if (toolbar) toolbar.style.visibility = 'hidden';
    try {
        const optsCanvas = function (escala, omitirImagensExternas) {
            return {
                scale: escala,
                useCORS: !omitirImagensExternas,
                allowTaint: omitirImagensExternas,
                logging: false,
                backgroundColor: '#ffffff',
                imageTimeout: 8000,
                ignoreElements: omitirImagensExternas
                    ? function (el) {
                        return el.tagName === 'IMG' && el.src && /^https?:/i.test(el.src);
                    }
                    : undefined,
                onclone: function (docClone) {
                    const root = docClone.getElementById('pdf-export-root');
                    if (!root) return;
                    root.style.width = '718px';
                    root.style.maxWidth = '718px';
                    root.style.margin = '0';
                    root.style.boxSizing = 'border-box';
                    root.querySelectorAll('img').forEach(function (img) {
                        try {
                            if (!img.complete || img.naturalWidth === 0) img.style.display = 'none';
                        } catch (ignore) {
                            img.style.display = 'none';
                        }
                    });
                }
            };
        };
        let blob = null;
        let ultimoErro = null;
        const tentativas = [{ escala: 2, semImg: false }, { escala: 1, semImg: false }, { escala: 1, semImg: true }];
        for (let i = 0; i < tentativas.length && !blob; i++) {
            try {
                const canvas = await window.html2canvas(alvo, optsCanvas(tentativas[i].escala, tentativas[i].semImg));
                blob = window._blobPdfDoCanvas(JsPDF, canvas);
            } catch (errCanvas) {
                ultimoErro = errCanvas;
            }
        }
        if (!blob) throw ultimoErro || new Error('não foi possível gerar o PDF');
        janela.__pdfBlobPronto = blob;
        return blob;
    } finally {
        if (toolbar && janela && !janela.closed) toolbar.style.visibility = '';
    }
};

window.gerarPdfProtegidoDaJanela = async function (janela, nomeArquivo) {
    if (!janela || janela.closed) {
        window._fecharVisorPdf(janela);
        return alert('A janela de visualização foi fechada.');
    }
    janela.__pdfGerando = true;
    const btn = janela.document.getElementById('btnBaixarPdfCliente');
    const txtBtn = janela.__rotuloBtnPdf || (btn ? btn.textContent : '');
    if (btn) { btn.disabled = true; btn.textContent = 'Salvando PDF...'; }
    try {
        const arq = typeof nomeArquivo === 'string' && nomeArquivo.endsWith('.pdf')
            ? nomeArquivo
            : window._nomeArquivoPdfSeguro(nomeArquivo);
        const blob = await window._montarBlobPdfDaJanela(janela);
        const tinhaHandle = !!(janela && janela.__arquivoHandlePdf);
        const gravou = await window._gravarPdfEscolhido(blob, arq, janela);
        if (!gravou) {
            window._entregarArquivoPdf(blob, arq, janela.__visorPdf, janela);
            if (tinhaHandle) {
                alert('O PDF ficou pronto. Use o arquivo que o navegador baixou agora para enviar no WhatsApp.');
            }
        }
    } catch (e) {
        window._fecharVisorPdf(janela);
        console.error('gerarPdfProtegidoDaJanela', e);
        alert('Erro ao gerar PDF: ' + (e && e.message ? e.message : e) + '\n\nDica: se o logo não carregar, tente de novo ou use Imprimir > Salvar como PDF.');
    } finally {
        if (janela && !janela.closed) {
            janela.__pdfGerando = false;
            if (btn) { btn.disabled = false; btn.textContent = txtBtn || '💾 Baixar PDF'; }
        }
    }
};

window._vincularDownloadPdfCliente = function (janela, nomeArquivo) {
    if (!janela || janela.closed) return;
    const arq = window._nomeArquivoPdfSeguro(nomeArquivo);
    const parentWin = window;
    janela.__arquivoPdfCliente = arq;
    janela.__pdfBlobPronto = null;
    const input = janela.document.getElementById('nomeArquivoPdf');
    if (input) input.value = arq.replace(/\.pdf$/i, '');
    const btnTela = janela.document.getElementById('btnBaixarPdfCliente');
    janela.__rotuloBtnPdf = btnTela ? btnTela.textContent : '💾 Baixar PDF';
    janela.__gravarHandlePdf = async function (bytes) {
        const handle = janela.__arquivoHandlePdf;
        if (!handle) return false;
        const copia = new Uint8Array(bytes.byteLength);
        copia.set(bytes);
        const writable = await handle.createWritable();
        try {
            await writable.write(copia);
            await writable.close();
        } catch (e) {
            try { await writable.abort(); } catch (e2) { /* ignore */ }
            janela.__arquivoHandlePdf = null;
            throw e;
        }
        janela.__arquivoHandlePdf = null;
        try {
            const file = await handle.getFile();
            return !!(file && file.size >= 400);
        } catch (e) {
            return copia.byteLength >= 400;
        }
    };
    if (btnTela) {
        btnTela.disabled = true;
        btnTela.textContent = 'Preparando PDF...';
    }
    janela.__pdfBlobPromise = parentWin._montarBlobPdfDaJanela(janela).then(function (blob) {
        janela.__pdfBlobPronto = blob;
        if (btnTela && !janela.closed) {
            btnTela.disabled = false;
            btnTela.textContent = janela.__rotuloBtnPdf;
        }
        return blob;
    }).catch(function (e) {
        console.error('pré-gerar PDF', e);
        if (btnTela && !janela.closed) {
            btnTela.disabled = false;
            btnTela.textContent = janela.__rotuloBtnPdf;
        }
        return null;
    });
    janela.__baixarPdfCliente = function () {
        if (janela.__pdfGerando) return;
        if (!parentWin.gerarPdfProtegidoDaJanela) {
            return alert('Recarregue o sistema principal (Ctrl+F5) e abra o PDF de novo.');
        }
        if (!janela.__pdfBlobPronto) {
            return alert('O PDF ainda está sendo preparado. Espere o botão voltar ao normal e clique de novo.');
        }
        const campo = janela.document.getElementById('nomeArquivoPdf');
        const digitado = campo && String(campo.value || '').trim();
        const base = digitado || String(janela.__arquivoPdfCliente || arq).replace(/\.pdf$/i, '');
        const finalNome = parentWin._nomeArquivoPdfSeguro ? parentWin._nomeArquivoPdfSeguro(base) : (base + '.pdf');
        janela.__arquivoPdfCliente = finalNome;
        if (campo) campo.value = finalNome.replace(/\.pdf$/i, '');
        const abrirVisor = function () {
            let visor = null;
            try { visor = janela.open('', 'fhcontrolpdf'); } catch (e) { visor = null; }
            if (visor) {
                try {
                    visor.document.open();
                    visor.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Gerando PDF</title></head><body style="font-family:Segoe UI,Arial,sans-serif;padding:28px;color:#1a2332;"><p style="font-size:18px;font-weight:700;">Salvando PDF...</p><p style="color:#5c6777;">A nota vai abrir nesta aba para você baixar.</p></body></html>');
                    visor.document.close();
                } catch (e2) { /* segue e tenta o download direto */ }
            }
            janela.__visorPdf = visor;
        };
        const pedirArquivo = janela.showSaveFilePicker;
        if (typeof pedirArquivo === 'function') {
            return pedirArquivo.call(janela, {
                suggestedName: finalNome,
                types: [{ description: 'Arquivo PDF', accept: { 'application/pdf': ['.pdf'] } }]
            }).then(function (handle) {
                janela.__arquivoHandlePdf = handle;
                return parentWin.gerarPdfProtegidoDaJanela(janela, finalNome);
            }).catch(function (e) {
                if (e && e.name === 'AbortError') return;
                abrirVisor();
                return parentWin.gerarPdfProtegidoDaJanela(janela, finalNome);
            });
        }
        abrirVisor();
        return parentWin.gerarPdfProtegidoDaJanela(janela, finalNome);
    };
};

/**
 * Numeracao de documentos e busca de produto na venda/OS (Fase 17).
 * Extraido do index. Nao grava venda nem baixa estoque.
 */
       // --- FUNÇÕES COMPARTILHADAS GLOBAIS ---
       window.gerarProximoNumeroDoc = function(inputId, valorInicial, tipoDoc, opts) {
           opts = opts || {};
           let maxNum = valorInicial;
           const serie = window._tiposDaSerieDoc(tipoDoc);
           (window.caixaGlobal || []).forEach(v => {
               const tipo = window._tipoDocNorm(v && v.tipo);
               const os = Number(v && v.os);
               if (serie.indexOf(tipo) !== -1 && os >= maxNum) maxNum = os;
           });
           const campoNum = document.getElementById(inputId);
           if (campoNum) campoNum.value = maxNum + 1;
           if (opts.semDatas) return;
           if(document.getElementById('vendaVencimento')) document.getElementById('vendaVencimento').valueAsDate = new Date(); 
           if(document.getElementById('vendaDataEmissao')) document.getElementById('vendaDataEmissao').valueAsDate = new Date();
           if(document.getElementById('osVencimento')) document.getElementById('osVencimento').valueAsDate = new Date();
           if (inputId === 'vendaOS' && window.sincronizarDescontosComDocumento) window.sincronizarDescontosComDocumento('venda', 'vendaOS');
           if (inputId === 'osNumero' && window.sincronizarDescontosComDocumento) window.sincronizarDescontosComDocumento('os', 'osNumero');
       }

    window.carregarSelectsGerais = function() {
    // 1. Carrega os Clientes na memória (como são poucos, não tem problema)
    const dCliVenda = document.getElementById('listaClientesNomesVenda'); 
    const dCliOS = document.getElementById('listaClientesNomesOS'); 
    
    let optCli = '';
    (window.clientesGlobais || []).forEach(c => { optCli += `<option value="${c.nome || ''}">`; });
    if(dCliVenda) dCliVenda.innerHTML = optCli; 
    if(dCliOS) dCliOS.innerHTML = optCli; 
    
    // 2. LIMPAMOS a lista de produtos! Não joga mais o estoque inteiro na tela de uma vez.
    const dProdVenda = document.getElementById('listaProdutosEstoqueVenda'); 
    if(dProdVenda) dProdVenda.innerHTML = ''; 
    const dProdOS = document.getElementById('listaProdutosEstoqueOS'); 
    if(dProdOS) dProdOS.innerHTML = ''; 
};

window.codigosBarrasDoProduto = function(p) {
    const lista = [];
    function add(v) {
        const s = String(v == null ? '' : v).trim();
        if (!s) return;
        if (!lista.some(function(x) { return x.toLowerCase() === s.toLowerCase(); })) lista.push(s);
    }
    if (!p) return lista;
    add(p.codigo);
    add(p.codigo_barra);
    add(p.codigo_barras);
    const extras = p.codigosExtras;
    if (Array.isArray(extras)) extras.forEach(add);
    else if (extras && typeof extras === 'object') Object.keys(extras).forEach(function(k) { add(extras[k]); });
    return lista;
};

window.produtoVisivelNaBuscaEstoque = function(p, termo) {
    const t = String(termo || '').toLowerCase();
    if (!t) return true;
    if (p && p.nome && String(p.nome).toLowerCase().includes(t)) return true;
    if (p && p.categoria && String(p.categoria).toLowerCase().includes(t)) return true;
    return window.codigosBarrasDoProduto(p).some(function(c) { return c.toLowerCase().includes(t); });
};

window.buscarProdutoEstoque = function(termo) {
    const t = String(termo || '').trim();
    if (!t) return null;
    const lista = window.produtosGlobais || [];
    const tl = t.toLowerCase();
    let p = lista.find(function(x) {
        return String(x.nome || '').trim().toLowerCase() === tl || window.codigosBarrasDoProduto(x).some(function(c) { return c === t; });
    });
    if (!p) {
        p = lista.find(function(x) {
            return String(x.nome || '').toLowerCase().includes(tl) || window.codigosBarrasDoProduto(x).some(function(c) { return c.toLowerCase().includes(tl); });
        });
    }
    return p || null;
};

// 3. NOVA FUNÇÃO: Busca inteligente (só filtra o estoque quando você digita ou bipa)
window.filtrarDatalistProdutosDinamicamente = function(termo, datalistId) {
    const datalist = document.getElementById(datalistId);
    if(!datalist) return;

    termo = termo.trim().toLowerCase();
    
    // Se tiver menos de 2 letras (ou vazio), deixa a lista escondida
    if (termo.length < 2) {
        datalist.innerHTML = '';
        return;
    }

    let optProd = '';
    // Procura no estoque e limita a 30 opções para a tela não travar e ser instantâneo
    let resultados = (window.produtosGlobais || []).filter(function(p) {
        return window.produtoVisivelNaBuscaEstoque(p, termo);
    }).slice(0, 30); 

    resultados.forEach(p => { 
        let codTxt = p.codigo ? `[${p.codigo}] ` : '';
        optProd += `<option value="${p.nome || ''}">${codTxt}R$ ${parseFloat(p.venda || 0).toFixed(2)} (Estoque: ${window.formatQtdEstoque(p.quantidade)})</option>`;
    });
    
    datalist.innerHTML = optProd;
};

// 4. Conecta os campos de Venda e OS à Busca Inteligente
setTimeout(() => {
    let campoVenda = document.getElementById('vendaProdutoEstoqueBusca');
    if (campoVenda) {
        campoVenda.addEventListener('input', function() {
            window.filtrarDatalistProdutosDinamicamente(this.value, 'listaProdutosEstoqueVenda');
        });
    }

    let campoOS = document.getElementById('osProdutoEstoqueBusca');
    if (campoOS) {
        campoOS.addEventListener('input', function() {
            window.filtrarDatalistProdutosDinamicamente(this.value, 'listaProdutosEstoqueOS');
        });
    }
    if (window.renderFormDescontos) {
        window.renderFormDescontos('venda');
        window.renderFormDescontos('os');
    }
}, 1000); // Aguarda o sistema carregar antes de conectar


