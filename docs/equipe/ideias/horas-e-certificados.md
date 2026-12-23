# Ideia: horas complementares com certificados

Situação: em uso desde 23/12/2026, menos a ficha oficial preenchida (etapa 7). O anexo ficou só no aparelho do aluno, e não na VPS. O texto abaixo é a ideia original.
Fonte das regras: PPC 2019, lido em 21/12/2026. As páginas citadas são as impressas no documento.

## O que é

O aluno registra cada atividade, guarda o certificado e vê quanto ela vale de verdade, quanto falta e o que ainda precisa cumprir. No fim do curso, sai com a ficha preenchida e os comprovantes organizados para entregar.

Problema que resolve: hoje o aluno junta certificado em e-mail, celular e Drive, só faz a conta no último semestre e descobre tarde que parte das horas não vale.

## O que já existe

A aba Atividades já tem uma primeira versão: tabela do PPC, cálculo com percentual e limites, barra de progresso, contas e **link** para o certificado. Os percentuais e limites foram conferidos com o PPC e batem.

Esta ideia parte dessa versão.

## Como a conta funciona

1. Horas feitas × percentual do tipo.
2. Corta no limite do tipo.
3. Corta no limite da modalidade: 90 h em cada uma (ensino, pesquisa, extensão).
4. Soma até as 150 h exigidas.

Exemplo: 200 h de Empresa Júnior, que aproveita 20%, dão 40 h. O limite do tipo é 20 h, então **valem 20 h**.

A tela precisa mostrar esse caminho, e não só o resultado: "200 h feitas → 20% = 40 h → limite de 20 h → valem 20 h". É a dúvida mais provável do aluno.

## Regras do PPC que a tela precisa cobrir

| Regra | Página | Já existe? |
|---|---|---|
| Mínimo de 150 h complementares e 405 h de extensão | 119, 129 | Sim |
| Percentual e limite por tipo | 122 a 124, 132, 133 | Sim |
| Máximo de 90 h por modalidade | 122, 123 | Sim |
| Ter atividade nas três modalidades | 120 | Só como texto. Falta avisar qual está sem nada |
| 20% do total (30 h) fora da instituição | 32 | **Não** |
| Só vale o que foi feito durante o curso | 119, 130 | **Não** |
| Extensão complementar também pode contar como extensão do curso, com comprovante entregue nas duas | 130 | **Não** |
| Ficha de Avaliação entregue no último semestre | 119, 130 | **Não** |
| Transferência: horas da outra instituição podem ser validadas | 120, 130 | Em parte, pelo tipo "já validadas" |

### Perguntar à coordenação antes de programar

- **Duas ou três modalidades?** A página 32 pede pelo menos duas; a 120 pede todas. Até a resposta, a tela segue a mais exigente.
- **O limite de cada tipo é da soma ou de cada atividade?** A tabela só diz "limite (horas)". O cálculo atual usa a soma, que é a leitura mais segura.
- **As 30 h fora da instituição são contadas antes ou depois do percentual?**
- **O PPC de 2019 ainda é o que vale para todas as turmas?**
- Existe modelo editável das fichas dos apêndices D e G?

## A tela

### 1. Painel

- Duas barras: complementares (150 h) e extensão (405 h). A barra tem dois tons: horas já validadas e horas só registradas.
- Barras menores para ensino, pesquisa e extensão, até 90 h cada, e uma para as 30 h fora da UEMG.
- **O que falta**, em frases: "Faltam 42 h", "Você ainda não tem nada em pesquisa", "Faltam 12 h fora da UEMG", "3 atividades estão sem certificado".
- **Ritmo**: horas que faltam divididas pelos semestres que restam.

### 2. Registrar atividade

Campos: nome, tipo, horas, data de início e fim, instituição, dentro ou fora da UEMG, certificado e observação.

- O valor aparece enquanto a pessoa digita, com o caminho da conta.
- Aviso antes de salvar quando o tipo ou a modalidade já está no limite.
- Aviso se a data for anterior à entrada no curso.
- Em extensão, a opção "usar também nas horas de extensão do curso", escolhendo o tipo equivalente. A mesma atividade aparece nas duas contas sem cadastrar duas vezes.
- Ajuda para escolher o tipo, por busca: "hackathon", "curso online", "palestra".

### 3. Lista

- Filtro por modalidade, semestre e situação.
- Situação de cada uma: sem certificado, pronta para entregar, entregue, validada ou recusada, com o motivo.
- Na validada, o número de horas que a coordenação aceitou substitui a estimativa.

### 4. Simulador

"Se eu fizer um curso de 40 h na área, quanto entra?" Usa a mesma conta sem salvar. Também sugere os tipos que ainda têm espaço.

### 5. Entrega

- Ficha dos apêndices D e G preenchida, pronta para imprimir ou salvar em PDF pelo navegador.
- Todos os certificados em um arquivo só, com nomes padronizados e na ordem da ficha.
- Lista de conferência: três modalidades, 30 h fora, tudo com comprovante.
- Aviso no começo do último semestre, que é o prazo da ficha das complementares. A de extensão é no fim dele.

## Onde guardar os certificados

Certificado tem nome completo e às vezes CPF, então esta é a decisão mais séria da ideia.

| Opção | A favor | Contra |
|---|---|---|
| Link do Drive (já existe) | Não ocupa a VPS nem guarda documento de ninguém | O aluno organiza sozinho, o link pode quebrar ou ficar público |
| Só no navegador | Nada sai do aparelho | Some ao limpar o navegador e não abre em outro aparelho |
| Na VPS, junto da conta | É o que o aluno espera: anexa uma vez e abre em qualquer lugar | Espaço, cópia de segurança e responsabilidade com dados pessoais |

**Sugestão:** manter o link e acrescentar o anexo na VPS, só para quem tem conta. O Gabriel decide, porque a VPS é dele.

Condições para o anexo entrar:

- Cópia de segurança funcionando e testada **antes**. Perder certificado é pior do que não guardar.
- Só PDF, JPG e PNG, conferindo o conteúdo e não só o nome. Até 5 MB por arquivo e 50 MB por conta, com um teto geral para não encher a VPS. Foto grande é reduzida no navegador antes do envio.
- Arquivo fora da pasta do site, com nome sorteado. Só o dono baixa, com a sessão aberta. Nunca por link público.
- Envio separado do progresso: hoje o servidor aceita até 200 KB por pedido, e isso deve continuar valendo para o resto.
- Baixar tudo e apagar tudo a qualquer momento. Apagar a conta apaga os arquivos.
- Texto curto e claro sobre o que é guardado, onde e quem administra o servidor.
- Lembrete na tela: guarde também o original. O site não substitui o sistema acadêmico, onde o PPC manda anexar o comprovante (página 119).

## Dados

Cada atividade ganha: `inicio`, `fim`, `instituicao`, `fora` (sim ou não), `situacao`, `horasValidadas`, `tambemExtensao` (tipo equivalente) e `arquivos` (códigos dos anexos). O aluno ganha `entrada` (semestre em que começou).

Tudo opcional, para quem já registrou não perder nada. O campo `data` atual vira `inicio`.

## Etapas

Cada linha é um PR pequeno. A ordem importa.

1. `pequena` Mostrar o caminho da conta em cada atividade.
2. `pequena` Avisos do que falta: modalidade vazia, sem certificado, limite atingido.
3. `média` Dentro ou fora da UEMG, com a barra das 30 h.
4. `média` Situação de cada atividade e horas validadas, com os dois tons na barra.
5. `média` Usar a mesma atividade também na extensão do curso.
6. `pequena` Semestre de entrada e aviso de atividade anterior ao curso.
7. `média` Ficha preenchida para imprimir.
8. `pequena` Simulador e sugestão de tipos com espaço.
9. `grande` Anexo na VPS, depois da cópia de segurança e do ok dos dois.
10. `média` Baixar todos os certificados em um arquivo.

### Quem faz o quê (sugestão)

- **Junior:** tela, avisos, simulador e ficha (`site/`).
- **Gabriel:** anexo, cópia de segurança e servidor (`servidor/`, `vps/`).
- **Combinar antes:** o formato dos dados acima, porque os dois lados usam.

Hoje quase tudo fica em `site/app.js`, que só uma pessoa por vez pode mexer. Vale começar passando a aba Atividades para um arquivo próprio, `site/atividades.js`. Assim os dois trabalham juntos sem conflito.

## Pronto quando

- O exemplo das 200 h dá 20 h e a tela explica por quê.
- Um aluno com 150 h, mas sem pesquisa ou sem as 30 h fora, vê que ainda não terminou.
- Quem já tinha atividades registradas não perde nada.
- Um aluno não consegue abrir o arquivo de outro. Tem que haver teste para isso.
- Funciona bem no celular, onde a foto do certificado costuma estar.
