// Privacidade e termos de uso. Mudou o que o site guarda? Mude aqui e a data no mesmo PR.
const DATA = '23/12/2026';
const REPO = 'https://github.com/grade-uemg/grade-uemg';
const EMAIL = 'gradeuemg.suporte@gmail.com';
const fora = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const parte = (t, ...ps) => `<section><h3>${t}</h3>${ps.map(p => `<p>${p}</p>`).join('')}</section>`;

const PRIVACIDADE = [
  parte('Sem conta', 'O que você marca fica só neste navegador. Nada é enviado para o site.',
    'O link do seu progresso leva as matérias e o total de horas. Quem receber o link vê isso.'),
  parte('Arquivos', 'O que você guarda na aba Arquivos ou anexa a uma atividade fica só neste navegador, '
    + 'mesmo com conta. O site não recebe '
    + 'nem consegue ver. Quem usa o mesmo aparelho consegue, e sair da conta não apaga.'),
  parte('Com conta', 'O site guarda seu nome, seu e-mail, a data de criação e o que você preencher: matérias, '
    + 'planos, semestre de entrada e atividades, com os links dos certificados. '
    + 'A senha é guardada embaralhada, e ninguém consegue ler.',
  'Isso serve só para você abrir seu progresso em outro aparelho. O e-mail serve para entrar e para criar uma '
    + 'senha nova. O link de senha é enviado pelo Gmail, do Google.'),
  parte('Cookies', 'Ao entrar na conta, o site usa um cookie para manter você conectado, por até 180 dias. '
    + 'Não há cookie de propaganda nem de medição de acesso. Como só existe o necessário, não há aviso para aceitar.'),
  parte('Quem vê', 'Outros alunos não veem seus dados. Eles não são vendidos nem usados em propaganda. '
    + 'Quem cuida do servidor, em São Paulo, tem acesso técnico ao banco.',
  'Seu endereço de internet é usado na hora para barrar excesso de tentativas e não fica guardado.'),
  parte('Por quanto tempo', 'Até você apagar a conta. As cópias de segurança do servidor somem em até 14 dias. '
    + 'Pode existir uma cópia fora dele, só para emergência, trocada por uma mais nova.'),
  parte('Seus direitos', 'Pela LGPD, você pode ver, corrigir, levar e apagar seus dados. Em "Sua conta", '
    + 'você baixa tudo em um arquivo e apaga a conta na hora.',
  `Para corrigir o nome ou o e-mail, ou tirar uma dúvida, escreva para <a href="mailto:${EMAIL}">${EMAIL}</a>.`),
];
const TERMOS = [
  parte('O que é', 'Um site gratuito, feito por alunos, sem vínculo oficial com a UEMG. Ele ajuda a planejar o curso '
    + 'e não faz matrícula.'),
  parte('Confira antes de decidir', 'Horários, pré-requisitos, sugestões e somas de horas podem ter erro ou ficar '
    + 'desatualizados. Na matrícula e na validação das horas, vale o que a coordenação confirmar.'),
  parte('Sua conta', 'Use o seu próprio e-mail e guarde bem a senha. Se você tem menos de 18 anos, '
    + 'combine o uso com seu responsável.',
  'Não tente entrar na conta de outra pessoa nem derrubar o site. Contas usadas para isso podem ser apagadas.'),
  parte('Mudanças', 'O site pode mudar, sair do ar ou terminar. Baixe uma cópia do seu progresso de vez em quando. '
    + 'Se estes textos mudarem, a data no fim muda junto.'),
  parte('Código aberto', `O código é público e está no ${fora(REPO, 'GitHub')}.`),
];
export const TEXTOS = { privacidade: ['Privacidade', PRIVACIDADE], termos: ['Termos de uso', TERMOS] };

export const janelaTexto = qual => `<div class="janela texto"><h2 id="t-textos">${TEXTOS[qual][0]}</h2>
  ${TEXTOS[qual][1].join('')}
  <p class="suave">Atualizado em ${DATA}.</p>
  <button class="btn fechar" data-acao="fechartexto">Fechar</button></div>`;
