// Folhas para imprimir ou salvar em PDF e a janela que as oferece. So monta o texto: quem imprime e o app.js.
// Tudo que chega aqui ja passou por esc(...)
const lista = (l, vazio) => l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${vazio}</p>`;
const RODAPE = '<p>Site feito por alunos, sem vínculo oficial com a UEMG. Vale o que a coordenação confirmar.</p>';
const tabela = (nomes, linhas) => `<table><thead><tr>${nomes.map(n => `<th>${n}</th>`).join('')}</tr></thead>
    <tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export function montarRelatorio({ curso, data, turno, resumo, cursando, semestre, plano, creditos, avisos, caminho }) {
  const linhas = plano.map(m => `<tr><td>${m.nome}</td><td>${m.creditos}</td><td>${m.turma}</td></tr>`).join('');
  return `<h1>Meu plano em ${curso}</h1>
  <p>Feito em ${data}. Turno: ${turno}.</p>
  <h2>Situação</h2>${lista(resumo, '')}
  <h2>Cursando agora</h2>${lista(cursando, 'Nenhuma matéria marcada.')}
  <h2>Plano para o ${semestre}</h2>
  ${linhas ? `<table><thead><tr><th>Matéria</th><th>Créditos</th><th>Turma</th></tr></thead>
    <tbody>${linhas}</tbody></table><p>Total: ${creditos} créditos.</p>` : '<p>Nenhuma matéria escolhida.</p>'}
  ${avisos.length ? `<h2>Conferir antes da matrícula</h2>${lista(avisos, '')}` : ''}
  ${caminho.length ? `<h2>Caminho estimado até a formatura</h2>
    ${lista(caminho.map(c => `<b>${c.semestre}:</b> ${c.materias} (${c.creditos} créditos)`), '')}` : ''}
  ${RODAPE}`;
}

// O que falta para formar. materias: [[periodo, nome, creditos, situacao]]; horas: [[conta, tem, pede, falta]]
export function montarFalta({ curso, data, turno, resumo, cursando, materias, horas, atividades }) {
  return `<h1>O que falta em ${curso}</h1>
  <p>Feito em ${data}. Turno: ${turno}.</p>
  <h2>Situação</h2>${lista(resumo, '')}
  <h2>Horas</h2>${tabela(['Conta', 'Tem', 'Pede', 'Falta'], horas)}
  <h2>Cursando agora</h2>${lista(cursando, 'Nenhuma matéria marcada.')}
  <h2>Matérias que faltam</h2>${materias.length ? tabela(['Período', 'Matéria', 'Créditos', 'Situação'], materias)
    : '<p>Nenhuma.</p>'}
  ${atividades.length ? `<h2>Atividades registradas</h2>
    ${tabela(['Atividade', 'Tipo', 'Data', 'Informado', 'Vale'], atividades)}
    <p>O que cada uma vale é uma estimativa pela tabela do PPC.</p>` : ''}
  ${RODAPE}`;
}

// ---------- janela ----------
const FECHAR = '<button class="btn fechar" data-acao="fecharrelatorios">Fechar</button>';
export const janelaRelatorios = () => `<div class="janela"><h2 id="t-relatorios">Relatório e planilha</h2>
  <p>Os dois funcionam sem conta e sem internet.</p>
  <section><h3>O que falta para formar</h3>
    <p class="suave">Matérias, horas e atividades em uma folha, para imprimir ou salvar em PDF.</p>
    <button class="btn principal" data-acao="imprimirfalta">Imprimir ou salvar em PDF</button></section>
  <section><h3>Planilha</h3>
    <p class="suave">Baixe, preencha no Excel, no LibreOffice ou no Google Planilhas, salve como .xlsx
      e abra aqui de novo.</p>
    <div class="botoes"><button class="btn" data-acao="baixarplanilha">Baixar planilha</button>
      <label class="btn arquivo">Abrir planilha
        <input type="file" id="abrir-planilha" accept=".xlsx"></label></div></section>
  ${FECHAR}</div>`;

// Mostra o que vai mudar antes de mudar. avisos: linhas que nao entram; nada: a planilha e igual ao site
export const janelaConferir = ({ mudancas, avisos, nada }) => `<div class="janela">
  <h2 id="t-relatorios">Conferir a planilha</h2>
  ${nada ? '<p>Ela não muda nada do que está no site.</p>' : `<section><h3>O que muda</h3>
    <ul>${mudancas.map(m => `<li>${m}</li>`).join('')}</ul></section>`}
  ${avisos.length ? `<section><h3>Precisa de atenção</h3>
    <ul>${avisos.map(a => `<li>${a}</li>`).join('')}</ul></section>` : ''}
  <div class="botoes">${nada ? ''
    : '<button class="btn principal" data-acao="usarplanilha">Usar esta planilha</button>'}
    <button class="btn" data-acao="relatorios">Voltar</button></div>
  ${FECHAR}</div>`;
