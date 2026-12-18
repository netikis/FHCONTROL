/**
 * FH CONTROL — PDF da nota, cupom 80mm e WhatsApp (Fase 10)
 * Extraído do index sem alterar a lógica.
 */
       // --- CONSTRUÇÃO DO PDF (DOCUMENTOS) ---
       window.gerarPDF_Historico = function(id, modo) {
           const doc = (window.caixaGlobal || []).find(x => x.id === id);
           if (doc) window.construirPDF(doc, modo || 'loja');
       };

       window.gerarPDFparaCliente = function (id) {
           window.gerarPDF_Historico(id, 'cliente');
       };

       window._idNotaVisualizacaoAtual = null;

       window.fecharModalVisualizarNota = function () {
           const modal = document.getElementById('modalVisualizarNota');
           const container = document.getElementById('conteudoVisualizarNota');
           if (modal) modal.style.display = 'none';
           if (container) container.innerHTML = '';
           window._idNotaVisualizacaoAtual = null;
       };

       window.visualizarNota = function (id) {
           const lista = typeof window.caixaGlobal !== 'undefined' ? window.caixaGlobal : [];
           const doc = lista.find(function (x) { return String(x.id) === String(id); });
           if (!doc) return alert('Documento não encontrado.');
           const modal = document.getElementById('modalVisualizarNota');
           const container = document.getElementById('conteudoVisualizarNota');
           const titulo = document.getElementById('tituloVisualizarNota');
           if (!modal || !container) return;
           window._idNotaVisualizacaoAtual = doc.id;
           if (titulo) {
               titulo.textContent = (doc.tipo || 'Nota') + ' Nº ' + (doc.os || 'S/N') + ' — ' + (doc.clienteNome || '');
           }
           const htmlNota = window._montarHtmlCompletoNota(doc, 'loja', { semToolbar: true });
           container.innerHTML = '<iframe id="iframePreviewNota" title="Pré-visualização da nota"></iframe>';
           const iframe = document.getElementById('iframePreviewNota');
           if (iframe) iframe.srcdoc = htmlNota;
           modal.style.display = 'flex';
       };

       window.imprimirNotaVisualizada = function () {
           const iframe = document.getElementById('iframePreviewNota');
           if (iframe && iframe.contentWindow) {
               iframe.contentWindow.focus();
               iframe.contentWindow.print();
               return;
           }
           if (window._idNotaVisualizacaoAtual && window.gerarPDF_Historico) {
               window.gerarPDF_Historico(window._idNotaVisualizacaoAtual, 'loja');
           }
       };

       window.abrirPdfDaNotaVisualizada = function () {
           if (window._idNotaVisualizacaoAtual && window.gerarPDF_Historico) {
               window.gerarPDF_Historico(window._idNotaVisualizacaoAtual, 'loja');
           }
       };

       window._montarHtmlCompletoNota = function(doc, modo, opts) {
           opts = opts || {};
           modo = modo || 'loja';
           const paraCliente = (modo === 'cliente');
           const nomeArqPdf = opts.nomeArquivo || (window.sugerirNomeArquivoPdf ? window.sugerirNomeArquivoPdf(doc) : ('Doc Nº ' + (doc.os || '')));
           const formataDataHora = (isoStr) => {
               if(!isoStr || isoStr === 'Não informado' || isoStr === '') return "-";
               let d = new Date(isoStr);
               return isNaN(d) ? isoStr : (d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}));
           };

           let htmlTabelas = '';
           let blocoDados = '';

           // Construção das Tabelas e Blocos de Informação
           if (doc.tipo === 'ORDEM DE SERVIÇO') {
               let matHtml = ''; let servHtml = '';
               let totalMat = 0; let totalServ = 0;

               let itensGarantidos = doc.itens ? (Array.isArray(doc.itens) ? doc.itens : Object.values(doc.itens)) : [];

               if(itensGarantidos.length > 0) {
                   itensGarantidos.forEach(i => {
                       if(i.categoriaOS === 'servico') {
                           servHtml += window.htmlLinhaItemDoc(i);
                           totalServ += i.valor;
                       } else {
                           matHtml += window.htmlLinhaItemDoc(i);
                           totalMat += i.valor;
                       }
                   });
               }
               
               if(!matHtml) matHtml = `<tr><td colspan="5" class="text-center text-muted">Nenhum material lançado.</td></tr>`;
               if(!servHtml) servHtml = `<tr><td colspan="5" class="text-center text-muted">Nenhum serviço lançado.</td></tr>`;

               blocoDados = `
                   <div class="info-card">
                       <div class="card-title">Dados da ordem de serviço</div>
                       <div class="grid-3">
                          <div><strong>Cliente:</strong><br>${doc.clienteNome}</div>
                          <div><strong>Atendente / Técnico:</strong><br>${doc.vendedor || doc.funcionario || 'Sistema'}</div>
                          <div><strong>Equipe:</strong><br>${doc.equipe || 'Não informada'} (Pessoas: ${doc.pessoas || 1})</div>
                       </div>
                   </div>
                   <div class="info-card">
                       <div class="card-title">EXECUÇÃO E DESLOCAMENTO</div>
                       <div class="grid-4">
                          <div><strong>Início:</strong><br>${formataDataHora(doc.inicio)}</div>
                          <div><strong>Término:</strong><br>${formataDataHora(doc.fim)}</div>
                          <div><strong>Deslocamento:</strong><br>${doc.kmTotal || 0} km rodados</div>
                          <div><strong>Custo Km:</strong><br>R$ ${parseFloat(doc.kmCusto||0).toFixed(2)}</div>
                       </div>
                   </div>
               `;

               htmlTabelas = `
                   <div class="tabela-box">
                       <div class="card-title">Materiais e peças</div>
                       <table class="tabela-bonita">
                          <thead>${window.htmlCabecalhoItensDoc()}</thead>
                          <tbody>${matHtml}</tbody>
                          <tfoot>${window.htmlRodapeItensDoc(totalMat)}</tfoot>
                       </table>
                   </div>
                   <div class="tabela-box">
                       <div class="card-title">Mão de obra / serviços</div>
                       <table class="tabela-bonita">
                          <thead>${window.htmlCabecalhoItensDoc()}</thead>
                          <tbody>${servHtml}</tbody>
                          <tfoot>${window.htmlRodapeItensDoc(totalServ)}</tfoot>
                       </table>
                   </div>
               `;
           } else {
               let itensGarantidos = doc.itens ? (Array.isArray(doc.itens) ? doc.itens : Object.values(doc.itens)) : [];
               let matHtml = ''; let servHtml = '';
               let totalMat = 0; let totalServ = 0;

               if(itensGarantidos.length > 0) {
                   itensGarantidos.forEach(i => {
                       const isServ = (i.categoriaOS === 'servico') || String(i.nome || '').toLowerCase().includes('mão de obra') || String(i.nome || '').toLowerCase().includes('[mão de obra]') || String(i.nome || '').toLowerCase().includes('[serviço]');
                       if (isServ) { servHtml += window.htmlLinhaItemDoc(i); totalServ += (Number(i.valor) || 0); }
                       else { matHtml += window.htmlLinhaItemDoc(i); totalMat += (Number(i.valor) || 0); }
                   });
               }
               if(!matHtml) matHtml = `<tr><td colspan="5" class="text-center text-muted">Nenhum produto/material lançado.</td></tr>`;
               if(!servHtml) servHtml = `<tr><td colspan="5" class="text-center text-muted">Nenhuma mão de obra/serviço lançado.</td></tr>`;

               blocoDados = `
                   <div class="info-card">
                       <div class="card-title">Dados do documento</div>
                       <div class="grid-3">
                           <div><strong>Cliente:</strong><br>${doc.clienteNome}</div>
                           <div><strong>Data de Emissão:</strong><br>${doc.dataStr}</div>
                           <div><strong>Atendente/Vendedor:</strong><br>${doc.vendedor || 'Sistema'}</div>
                       </div>
                   </div>
               `;

               htmlTabelas = `
                   <div class="tabela-box">
                       <div class="card-title">Produtos / materiais</div>
                       <table class="tabela-bonita">
                          <thead>${window.htmlCabecalhoItensDoc()}</thead>
                          <tbody>${matHtml}</tbody>
                          <tfoot>${window.htmlRodapeItensDoc(totalMat)}</tfoot>
                       </table>
                   </div>
                   <div class="tabela-box">
                       <div class="card-title">Mão de obra / serviços</div>
                       <table class="tabela-bonita">
                          <thead>${window.htmlCabecalhoItensDoc()}</thead>
                          <tbody>${servHtml}</tbody>
                          <tfoot>${window.htmlRodapeItensDoc(totalServ)}</tfoot>
                       </table>
                   </div>
               `;
           }
           
           let obsHTML = doc.observacao ? `<div class="info-card" style="margin-top:10px;"><div class="card-title">OBSERVAÇÕES</div><div style="font-size: 10px; white-space: pre-wrap;">${doc.observacao}</div></div>` : '';

           // Tratamento de Imagens e Assinatura
           let fotoHTML = doc.fotoAnexo ? `<div class="foto-box"><div class="card-title">REGISTRO FOTOGRÁFICO</div><img src="${doc.fotoAnexo}"></div>` : '';
           
           let assinaturaHTML = doc.assinaturaBase64 
               ? `<div class="ass-box"><img src="${doc.assinaturaBase64}"><div class="ass-linha" style="color: #27ae60;">Assinatura Digital Confirmada</div><div class="ass-nome">${doc.clienteNome}</div></div>` 
               : `<div class="ass-box" style="margin-top: 40px;"><div class="ass-linha">Assinatura do Cliente</div></div>`;

           // Tratamento do Cabeçalho
           const srcLogo = (window.obterSrcLogoPdf && window.obterSrcLogoPdf()) || window.LOGO_FH_DATAURL || '';
           let logoHeader = srcLogo ? `<img src="${srcLogo}" class="logo-img" alt="FH Materiais Elétricos">` : '';
           let cnpjeTel = [];
           if(window.empresaGlobal.cnpj) cnpjeTel.push(`CNPJ: ${window.empresaGlobal.cnpj}`);
           if(window.empresaGlobal.telefone) cnpjeTel.push(`Contato: ${window.empresaGlobal.telefone}`);
           let contatosHeader = cnpjeTel.length > 0 ? cnpjeTel.join(' · ') : '';
           const tipoExibir = (function () {
               const t = String(doc.tipo || '').toUpperCase();
               if (t.indexOf('ORCAMENTO') >= 0 || t.indexOf('ORÇAMENTO') >= 0) return 'ORÇAMENTO';
               if (t === 'VENDA') return 'PEDIDO';
               if (t.indexOf('ORDEM') >= 0) return 'ORDEM DE SERVIÇO';
               return doc.tipo || 'DOCUMENTO';
           })();
           const nomeEmpresaPdf = (window.nomeEmpresaEfetivo && window.nomeEmpresaEfetivo()) || (window.empresaGlobal && window.empresaGlobal.nome) || 'FH Materiais Elétricos';

           const htmlPDF = `
               <html>
               <head>
                   <title>${nomeArqPdf}</title>
                   <style>
                       @page { size: A4; margin: 12mm 12mm 14mm 12mm; }
                       body {
                           font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; color: #1a2332; font-size: 11px; margin: 0; padding: 0;
                           -webkit-print-color-adjust: exact; print-color-adjust: exact;
                           background: #e8e4dc;
                       }
                       #pdf-export-root {
                           box-sizing: border-box;
                           width: 186mm;
                           max-width: 186mm;
                           margin: 8mm auto;
                           padding: 0 0 8px 0;
                           background: #ffffff;
                           box-shadow: 0 2px 18px rgba(13, 42, 74, 0.12);
                       }
                       .barra-topo { height: 7px; background: #0d2a4a; }
                       .barra-ouro { height: 3px; background: linear-gradient(90deg, #0d2a4a 0%, #c4a035 50%, #0d2a4a 100%); }
                       
                       .header { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px 12px 18px; gap: 12px; }
                       .logo-container { width: 86px; height: 86px; flex: 0 0 86px; background: #021024; border-radius: 8px; overflow: hidden; }
                       .logo-img { width: 86px; height: 86px; object-fit: cover; object-position: center; display: block; }
                       .empresa-info { flex: 1; text-align: left; min-width: 0; }
                       .empresa-nome { font-size: 13px; font-weight: 800; color: #0d2a4a; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 4px; }
                       .empresa-detalhes { font-size: 9.5px; color: #5c6777; line-height: 1.45; }
                       .doc-info { width: 28%; text-align: right; }
                       .doc-tipo { display: inline-block; font-size: 10px; font-weight: 800; color: #ffffff; background: #0d2a4a; padding: 4px 10px; letter-spacing: 1.4px; border-radius: 2px; }
                       .doc-numero { font-size: 22px; font-weight: 900; color: #c4a035; margin: 6px 0 2px 0; letter-spacing: 0.5px; }
                       .doc-emissao { font-size: 9.5px; color: #5c6777; }
                       
                       .info-card { background: #f7f5f0; border: 1px solid #e6dfd0; border-left: 4px solid #c4a035; border-radius: 0 6px 6px 0; padding: 11px 14px; margin: 0 18px 12px 18px; }
                       .card-title { font-size: 10px; font-weight: 800; color: #0d2a4a; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 1px; }
                       .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                       .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; font-size: 10.5px; }
                       .grid-4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; font-size: 10.5px; }
                       
                       .tabela-box { margin: 0 18px 14px 18px; }
                       .tabela-bonita { width: 100%; border-collapse: collapse; overflow: hidden; }
                       .tabela-bonita th { background-color: #0d2a4a; color: #ffffff; padding: 7px 8px; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.6px; border-bottom: 2px solid #c4a035; }
                       .tabela-bonita td { border-bottom: 1px solid #eee6d8; padding: 5px 8px; }
                       .tabela-bonita tbody tr:nth-child(even) { background-color: #faf8f3; }
                       .tabela-bonita tfoot th { background-color: #f3eee3; color: #0d2a4a; font-size: 11px; border-top: 2px solid #c4a035; padding: 7px 8px; }
                       
                       .text-right { text-align: right; }
                       .text-center { text-align: center; }
                       .text-muted { color: #8a93a0; font-style: italic; }
                       
                       .total-destaque { background: #0d2a4a; color: #ffffff; font-size: 15px; font-weight: 900; text-align: right; padding: 11px 18px; margin: 4px 18px 12px 18px; letter-spacing: 0.4px; border-bottom: 3px solid #c4a035; }
                       .total-fechamento { margin: 4px 18px 12px 18px; overflow: hidden; border: 1px solid #e6dfd0; }
                       .tf-linha { display: flex; justify-content: space-between; gap: 12px; padding: 7px 16px; font-size: 11px; background: #f7f5f0; color: #0d2a4a; border-bottom: 1px solid #eee6d8; }
                       .tf-desc { color: #a94442; font-weight: 700; }
                       .tf-total { background: #0d2a4a; color: #ffffff; font-size: 15px; font-weight: 900; display: flex; justify-content: space-between; padding: 11px 16px; letter-spacing: 0.4px; border-bottom: 3px solid #c4a035; }
                       .foto-box { text-align: center; margin: 0 18px 12px 18px; background: #f7f5f0; padding: 10px; border: 1px solid #e6dfd0; }
                       .foto-box img { max-height: 180px; border-radius: 4px; }
                       
                       .area-assinaturas { display: flex; justify-content: space-around; margin: 28px 18px 8px 18px; align-items: flex-end; }
                       .ass-box { text-align: center; width: 40%; }
                       .ass-box img { max-height: 60px; margin-bottom: 5px; }
                       .ass-linha { border-top: 1px solid #0d2a4a; padding-top: 5px; font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #0d2a4a; letter-spacing: 0.5px; }
                       .ass-nome { font-size: 11px; color: #5c6777; margin-top: 2px; }
                       
                       .bloco-agradecimento { text-align: center; margin: 18px 18px 8px 18px; padding: 14px 12px 12px 12px; background: #f7f5f0; border-top: 2px solid #c4a035; border-bottom: 2px solid #0d2a4a; }
                       .ag-titulo { font-size: 13px; font-weight: 800; color: #0d2a4a; margin: 0 0 4px 0; letter-spacing: 0.4px; }
                       .ag-texto { font-size: 10px; color: #5c6777; margin: 0 0 6px 0; }
                       .ag-empresa { font-size: 11px; font-weight: 800; color: #c4a035; margin: 0; letter-spacing: 1.2px; text-transform: uppercase; }
                       
                       .rodape { text-align: center; margin: 10px 18px 12px 18px; font-size: 8.5px; color: #8a93a0; border-top: 1px solid #e6dfd0; padding-top: 8px; line-height: 1.5; }
                       ${paraCliente ? '#pdf-export-root { user-select: none; -webkit-user-select: none; }' : ''}
                       .pdf-marca-dagua {
                           position: fixed; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-35deg);
                           font-size: 42px; color: rgba(44, 62, 80, 0.07); font-weight: 900; pointer-events: none; z-index: 0; white-space: nowrap;
                       }
                       .pdf-toolbar {
                           position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
                           display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px;
                           z-index: 1000; background: rgba(44, 62, 80, 0.96); padding: 12px 18px; border-radius: 8px;
                           box-shadow: 0 4px 14px rgba(0,0,0,0.35); max-width: 92%;
                       }
                       .pdf-toolbar-msg { color: #ecf0f1; font-size: 11px; max-width: 320px; line-height: 1.35; }
                       .btn-pdf-imprimir {
                           background-color: #2980b9; color: #fff; border: none; padding: 10px 16px;
                           font-size: 13px; font-weight: bold; border-radius: 6px; cursor: pointer;
                       }
                       .btn-pdf-imprimir:hover { background-color: #3498db; }
                       .btn-pdf-protegido {
                           background-color: #27ae60; color: #fff; border: none; padding: 10px 16px;
                           font-size: 13px; font-weight: bold; border-radius: 6px; cursor: pointer;
                       }
                       .btn-pdf-protegido:hover { background-color: #2ecc71; }
                       @media print {
                           body { background: #ffffff !important; }
                           #pdf-export-root { width: auto; max-width: none; margin: 0; }
                           .pdf-toolbar, .no-export-pdf { display: none !important; }
                       }
                   </style>
               </head>
               <body ${paraCliente ? 'oncontextmenu="return false;"' : ''} style="${opts.semToolbar ? 'padding: 12px;' : 'padding-bottom: 90px;'}">
                   ${paraCliente ? '<div class="pdf-marca-dagua">CÓPIA PARA CLIENTE — SOMENTE LEITURA</div>' : ''}
                   <div id="pdf-export-root" style="position: relative; z-index: 1;">
                   <div class="barra-topo"></div>
                   <div class="barra-ouro"></div>
                   <div class="header">
                       <div class="logo-container">${logoHeader}</div>
                       <div class="empresa-info">
                           <div class="empresa-nome">${nomeEmpresaPdf}</div>
                           <div class="empresa-detalhes">${window.empresaGlobal.endereco || ''}</div>
                           <div class="empresa-detalhes">${contatosHeader}</div>
                       </div>
                       <div class="doc-info">
                           <div class="doc-tipo">${tipoExibir}</div>
                           <div class="doc-numero">Nº ${doc.os || 'S/N'}</div>
                           <div class="doc-emissao">Emitido em ${doc.dataStr ? String(doc.dataStr).split(' ')[0] : '-'}</div>
                       </div>
                   </div>

                   ${blocoDados}
                   ${htmlTabelas}
                   ${obsHTML}

                   ${window.htmlFechamentoTotaisDoc ? window.htmlFechamentoTotaisDoc(doc) : `<div class="total-destaque">TOTAL GERAL: R$ ${parseFloat(doc.total).toFixed(2)}</div>`}
                   <div style="margin: 0 18px 12px 18px;">${window._htmlPagamentoNotaDoc(doc)}</div>
                   
                   ${fotoHTML}

                   <div class="area-assinaturas">
                       <div class="ass-box" style="margin-top: 36px;">
                           <div class="ass-linha">Assinatura da empresa / técnico</div>
                       </div>
                       ${assinaturaHTML}
                   </div>

                   <div class="bloco-agradecimento">
                       <p class="ag-titulo">Agradecemos a sua preferência!</p>
                       <p class="ag-texto">É um prazer atender você. Estamos à disposição para o que precisar.</p>
                       <p class="ag-empresa">${nomeEmpresaPdf}</p>
                   </div>
                   <div class="rodape">Documento gerado eletronicamente pela ${nomeEmpresaPdf}.${paraCliente ? ' Versão para envio ao cliente (protegida contra edição).' : ''} ${contatosHeader ? '<br>' + contatosHeader : ''}</div>
                   </div>
                   ${opts.semToolbar ? '' : window._rodapeBotoesPdf(modo, nomeArqPdf)}
               </body>
               </html>
           `;
           return htmlPDF;
       };

       window.construirPDF = function(doc, modo) {
           modo = modo || 'loja';
           const nomeSug = window.sugerirNomeArquivoPdf ? window.sugerirNomeArquivoPdf(doc) : ('Doc-' + (doc.os || doc.tipo || 'documento'));
           const htmlPDF = window._montarHtmlCompletoNota(doc, modo, { nomeArquivo: nomeSug });
           let j = window.open('', '', 'width=820,height=900');
           if (!j) return alert('O navegador bloqueou a janela do PDF. Permita pop-ups para este site.');
           j.document.write(htmlPDF);
           j.document.close();
           window._vincularDownloadPdfCliente(j, nomeSug);
       };

       // --- IMPRIMIR CUPOM TÉRMICO (80mm) COM DADOS DA EMPRESA ---
    window.imprimirCupom = function(id) {
    const doc = (window.caixaGlobal || []).find(x => x.id === id);
    if(!doc) return;

    let itensHtml = '';
    let itensGarantidos = doc.itens ? (Array.isArray(doc.itens) ? doc.itens : Object.values(doc.itens)) : [];

    if(doc.tipo === 'ORDEM DE SERVIÇO') {
        let mats = itensGarantidos.filter(i => i.categoriaOS !== 'servico');
        let servs = itensGarantidos.filter(i => i.categoriaOS === 'servico');
        
        if (mats.length > 0) {
            itensHtml += `<tr><td colspan="2" class="bold" style="padding-top:10px; padding-bottom:5px;">-- MATERIAIS --</td></tr>`;
            mats.forEach(i => {
                const d = window.dadosLinhaItem(i);
                const det = d.qtd != null ? `<br><span style="font-size:10px;">${window.formatQtdEstoque(d.qtd)} ${d.un} x R$ ${(Number(d.precoUn)||0).toFixed(2)}</span>` : '';
                itensHtml += `<tr><td style="padding-bottom:2px; padding-right: 5px;">${d.nome}${det}</td><td style="text-align:right;">R$ ${i.valor.toFixed(2)}</td></tr>`;
            });
        }

        if (servs.length > 0) {
            itensHtml += `<tr><td colspan="2" class="bold" style="padding-top:10px; padding-bottom:5px;">-- MAO DE OBRA --</td></tr>`;
            servs.forEach(i => {
                const d = window.dadosLinhaItem(i);
                const det = d.qtd != null ? `<br><span style="font-size:10px;">${window.formatQtdEstoque(d.qtd)} ${d.un} x R$ ${(Number(d.precoUn)||0).toFixed(2)}</span>` : '';
                itensHtml += `<tr><td style="padding-bottom:2px; padding-right: 5px;">${d.nome}${det}</td><td style="text-align:right;">R$ ${i.valor.toFixed(2)}</td></tr>`;
            });
        }

        if(doc.kmCusto > 0) {
            itensHtml += `<tr><td colspan="2" class="bold" style="padding-top:10px; padding-bottom:5px;">-- DESLOCAMENTO --</td></tr>`;
            itensHtml += `<tr><td style="padding-bottom:2px; padding-right: 5px;">${doc.kmTotal} km rodados</td><td style="text-align:right;">R$ ${doc.kmCusto.toFixed(2)}</td></tr>`;
        }

    } else { 
        if(itensGarantidos) itensGarantidos.forEach(i => {
            const d = window.dadosLinhaItem(i);
            const isServ = (i.categoriaOS === 'servico');
            const det = (d.qtd != null) ? `<br><span style="font-size:10px;">${window.formatQtdEstoque(d.qtd)} ${d.un} x R$ ${(Number(d.precoUn)||0).toFixed(2)}</span>` : '';
            itensHtml += `<tr><td style="padding-bottom:5px; padding-right: 5px;">${d.nome}${det}</td><td style="text-align:right;">R$ ${i.valor.toFixed(2)}</td></tr>`;
        });
    }
    
    if(doc.observacao) {
        itensHtml += `<tr><td colspan="2" style="padding-top:10px; padding-bottom:5px; font-size:11px; border-top:1px dashed #000;"><b>OBS:</b> ${doc.observacao}</td></tr>`;
    }

    // --- LÓGICA DE EXIBIÇÃO DO TROCO NO CUPOM ---
    let htmlTroco = '';
    const parcelasCupom = window._listaRecebimentosParciais ? window._listaRecebimentosParciais(doc) : [];
    const trocoJaNaNota = parcelasCupom.length > 0 && window._docTemCamposPagamentoDividido && window._docTemCamposPagamentoDividido(doc);
    if (!trocoJaNaNota && doc.valorRecebido && doc.troco > 0) {
        htmlTroco = `
            <div style="text-align:right; font-size:12px; margin-top: 5px;">Valor Recebido: R$ ${doc.valorRecebido.toFixed(2)}</div>
            <div style="text-align:right; font-size:12px; color: #333; font-weight: bold;">Troco: R$ ${doc.troco.toFixed(2)}</div>
        `;
    }

    const srcLogoCupom = (window.obterSrcLogoPdf && window.obterSrcLogoPdf()) || window.LOGO_FH_DATAURL || window.empresaGlobal.logo || '';
    let logoCupom = srcLogoCupom ? `<div class="center"><img src="${srcLogoCupom}" style="width:86px; height:86px; object-fit:cover; object-position:center; margin:0 auto 8px auto; background:#021024; border-radius:8px; display:block;"></div>` : '';
    let contatoCupom = [];
    if(window.empresaGlobal.cnpj) contatoCupom.push(`CNPJ: ${window.empresaGlobal.cnpj}`);
    if(window.empresaGlobal.telefone) contatoCupom.push(`Tel: ${window.empresaGlobal.telefone}`);
    let cTxt = contatoCupom.length > 0 ? `<div class="center" style="font-size: 10px;">${contatoCupom.join(' | ')}</div>` : '';
    let endCupom = window.empresaGlobal.endereco ? `<div class="center" style="font-size: 10px;">${window.empresaGlobal.endereco}</div>` : '';

    let htmlCupom = `
        <html>
        <head>
            <title></title>
            <style>
                @page { margin: 0; } 
                body { font-family: 'Courier New', Courier, monospace; width: 300px; margin: 0 auto; padding: 15px; color: #000; font-size: 12px; }
                .center { text-align: center; }
                .bold { font-weight: bold; }
                .line { border-bottom: 1px dashed #000; margin: 10px 0; }
                table { width: 100%; font-size: 12px; border-collapse: collapse; }
                td { vertical-align: top; }
                @media print { .btn-imprimir-flutuante { display: none !important; } }
                .btn-imprimir-flutuante { position: fixed; bottom: 20px; right: 20px; background-color: #27ae60; color: white; border: none; padding: 10px 15px; font-size: 13px; font-weight: bold; border-radius: 6px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.3); z-index: 1000; }
                .btn-imprimir-flutuante:hover { background-color: #2ecc71; }
            </style>
        </head>
        <body>
            ${logoCupom}
            <div class="center bold" style="font-size: 14px; text-transform: uppercase;">${(window.nomeEmpresaEfetivo && window.nomeEmpresaEfetivo()) || window.empresaGlobal.nome}</div>
            ${cTxt}
            ${endCupom}
            <div class="line"></div>
            <div class="center">RECIBO / CUPOM NÃO FISCAL</div>
            <div class="line"></div>
            <div>Doc Nº: <span class="bold">${doc.os || 'S/N'}</span> (${doc.tipo})</div>
            <div>Data: ${doc.dataStr}</div>
            <div>Cliente: ${doc.clienteNome}</div>
            <div>Atendente: ${doc.vendedor || doc.funcionario || 'Sistema'}</div>
            <div class="line"></div>
            <table>${itensHtml}</table>
            <div class="line"></div>
            ${(function() {
                const linhasD = window.descontosEfetivosDoc ? window.descontosEfetivosDoc(doc) : [];
                if (!linhasD.length) return `<div style="text-align:right; font-size:14px;" class="bold">TOTAL: R$ ${parseFloat(doc.total).toFixed(2)}</div>`;
                const sub = window.subtotalDoc ? window.subtotalDoc(doc) : (parseFloat(doc.total) || 0);
                let h = `<div style="text-align:right; font-size:12px;">Subtotal: R$ ${sub.toFixed(2)}</div>`;
                linhasD.forEach(function(d) {
                    const val = window.valorLinhaDesconto(d, sub);
                    h += `<div style="text-align:right; font-size:11px;">${window.rotuloLinhaDesconto(d)}: - R$ ${val.toFixed(2)}</div>`;
                });
                h += `<div style="text-align:right; font-size:14px;" class="bold">TOTAL: R$ ${parseFloat(doc.total).toFixed(2)}</div>`;
                return h;
            })()}
            ${window._htmlPagamentoNotaDoc(doc).replace(/font-size:15px/g, 'font-size:13px').replace(/font-size:10px/g, 'font-size:9px')}
            ${htmlTroco}
            <div class="line"></div>
            <div class="center" style="font-size:11px;">
                ${window._docQuitado(doc) ? 'PAGAMENTO: RECEBIDO' : (window._totalRecebidoDoc(doc) > 0 ? 'PAGAMENTO: PARCIAL' : 'PAGAMENTO: PENDENTE')}<br>
                ${doc.assinaturaBase64 ? 'Documento com Assinatura Digital Verificada.' : ''}
            </div>
            <div class="center" style="font-size:10px; margin-top: 15px; margin-bottom: 50px;">Obrigado pela preferência!</div>
            <button class="btn-imprimir-flutuante" onclick="window.print()">🖨️ Imprimir Cupom</button>
        </body>
        </html>
    `;
    let janela = window.open('', '', 'width=400,height=600');
    janela.document.write(htmlCupom);
    janela.document.close();
};

       // --- ENVIAR WHATSAPP / COPIAR LINK ---
       window.copiarLinkAssinatura = function(id) {
           const link = window.location.origin + window.location.pathname + "?assinar=" + id;
           navigator.clipboard.writeText(link).then(() => alert("Link copiado! Você já pode colar no WhatsApp.")).catch(() => alert("Erro ao copiar. O Link é: " + link));
       }

       window.enviarOSWhatsApp = function(id) {
           const v = (window.caixaGlobal || []).find(x => x.id === id);
           if (!v) return alert('Documento não encontrado.');
           const c = (window.clientesGlobais || []).find(x => x.id === v.clienteId);
           let tel = ''; if (c && c.telefone) { tel = c.telefone.replace(/\D/g, ''); if (tel.length === 11 || tel.length === 10) { tel = '55' + tel; } }
           let venc = v.vencimento ? v.vencimento.split('-').reverse().join('/') : 'À vista';

           let msg = `Olá *${v.clienteNome}*, tudo bem?\n\n`;
           let titulo = v.tipo === 'ORDEM DE SERVIÇO' ? 'sua ordem de serviço' : 'sua nota/orçamento';
           msg += `Aqui está ${titulo} *Nº ${v.os || 'S/N'}* com vencimento para o dia *${venc}*.\n\n`;
           
           if (v.tipo === 'ORDEM DE SERVIÇO') {
               msg += `*Equipe Executora:* ${v.equipe || 'Não informada'}\n`;
               if(v.kmTotal > 0) msg += `*Deslocamento:* ${v.kmTotal} km (R$ ${parseFloat(v.kmCusto).toFixed(2)})\n`;
               msg += `\n`;
           }

           msg += `*Resumo dos Itens/Serviços:*\n`;
           
           let itensGarantidos = v.itens ? (Array.isArray(v.itens) ? v.itens : Object.values(v.itens)) : [];
           if(itensGarantidos) itensGarantidos.forEach(i => {
               const d = window.dadosLinhaItem(i);
               const det = (d.qtd != null) ? ` (${window.formatQtdEstoque(d.qtd)} ${d.un} × R$ ${(Number(d.precoUn)||0).toFixed(2)})` : '';
               msg += `- ${d.nome}${det}: R$ ${i.valor.toFixed(2)}\n`;
           });
           
           const linhasDescWa = window.descontosEfetivosDoc ? window.descontosEfetivosDoc(v) : [];
           if (linhasDescWa.length) {
               const subWa = window.subtotalDoc ? window.subtotalDoc(v) : (parseFloat(v.total) || 0);
               msg += `\n*Subtotal: R$ ${subWa.toFixed(2)}*\n`;
               linhasDescWa.forEach(function(d) {
                   const val = window.valorLinhaDesconto(d, subWa);
                   msg += `*${window.rotuloLinhaDesconto(d)}:* - R$ ${val.toFixed(2)}\n`;
               });
           }
           msg += `\n*Valor Total: R$ ${parseFloat(v.total).toFixed(2)}*\n`;
           const recebidoWa = window._totalRecebidoDoc(v);
           const saldoWa = window._saldoDevedorDoc(v);
           if (recebidoWa > 0) {
               msg += `*Recebido:* R$ ${recebidoWa.toFixed(2)}\n`;
               if (saldoWa > 0.009) msg += `*Saldo devedor:* R$ ${saldoWa.toFixed(2)}\n`;
           }
           msg += `\n`;
           
           if(v.observacao) {
               msg += `*Observações:* ${v.observacao}\n\n`;
           }

           if (!v.assinaturaBase64 && (v.tipo === 'VENDA' || v.tipo === 'ORDEM DE SERVIÇO')) {
               const link = window.location.origin + window.location.pathname + "?assinar=" + v.id;
               msg += `⚠️ Solicitamos por gentileza que confirme a ciência deste documento acessando o link seguro abaixo e realizando sua assinatura digital:\n\n${link}\n\n`;
           } else if (v.assinaturaBase64) { 
               msg += `✅ Documento confirmado com assinatura digital do cliente.\n\n`; 
           }

           msg += `Agradecemos a preferência! *${(window.nomeEmpresaEfetivo && window.nomeEmpresaEfetivo()) || window.empresaGlobal.nome}*`;
           window.open(`https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(msg)}`, '_blank');
       }
