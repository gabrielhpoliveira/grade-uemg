// Plano do aluno em uma folha, para imprimir ou salvar em PDF. So monta o texto: quem imprime e o app.js.
// Tudo que chega aqui ja passou por esc(...)
const lista = (l, vazio) => l.length ? `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${vazio}</p>`;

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
  <p>Site feito por alunos, sem vínculo oficial com a UEMG. Na matrícula, vale o que a coordenação confirmar.</p>`;
}
