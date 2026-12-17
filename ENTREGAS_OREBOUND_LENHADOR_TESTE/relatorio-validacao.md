# Orebound 1.0.9 — pacote experimental

## Entrega

- Pacote: `Orebound.mcaddon`
- SHA-256: `140de2dc72f30e39aa3accfa0bab4ca666e0891ae7b610597b0e607aea8e9bfd`
- Tamanho: 736.138 bytes
- Inclui `Orebound_BP.mcpack` (1.207 arquivos) e `Orebound_RP.mcpack` (564 arquivos).
- Classificação: versão experimental para testes no Minecraft Bedrock; não é uma versão de lançamento.

## Auditoria dos machados e texturas

- Foram confirmadas 19 variantes, cada uma com definição, resultado de receita, ícone, atlas, tradução e role `lumberjack_axe`.
- As 19 imagens do pacote anterior foram encontradas e comparadas com as atuais, uma a uma. Todas têm SHA-256 idêntico.
- A falha da comparação anterior ocorreu porque o script duplicou o trecho `textures/items/` ao montar o caminho. A comparação corrigida passou em 19/19 imagens; nenhuma textura de machado foi alterada.
- Os identificadores de item `gto:<material>_battle_axe` são mantidos deliberadamente para compatibilidade com mundos e inventários existentes; nomes de arquivos, receitas, atlas, traduções e role usam `lumberjack_axe`.
- 319 referências de ícones do Behavior Pack resolvem para entradas e imagens existentes; não há arquivos ou chaves de atlas antigos para `_battle_axe`.

## Pulverização

- 13 mapeamentos de drops para pó foram validados, incluindo 9 matérias-primas Orebound, cobre, ouro, ferro e lápis-lazúli.
- 57 definições de blocos de minério compatíveis foram verificadas contra os loot tables.
- Redstone e minérios sem pó correspondente são excluídos. A proporção permanece 2 pós pequenos por item de drop, conforme as receitas existentes.
- O script tenta adicionar o pó ao inventário do jogador se houver espaço; quantidades são divididas em stacks de até 64. Se o inventário estiver cheio ou indisponível, gera o pó no local do drop. O item bruto só é removido após o destino do pó ser criado.
- Os 31 ícones de pó foram validados como imagens distintas de 16×16 RGBA com vínculos válidos.

## Testes executados

- `python tools/test_lumberjack_axe.py` — passou.
- `node tools/test_lumberjack_axe_powder.mjs` — passou.
- `python tools/test_scythe_harvest.py` — passou após atualizar a expectativa de versão dos manifests para 1.0.9.
- `python tools/test_gem_tools_removed.py` — passou.
- `python tools/validate_project.py` — passou.
- Sintaxe de todos os scripts JavaScript do Behavior Pack — passou.
- Parse de 1.254 arquivos JSON; manifests 1.0.9 e dependência UUID/versão BP→RP — passou.
- Verificação do `.mcaddon`: ZIP externo e os dois MCPACKs íntegros, manifests na raiz, conteúdo igual ao de `development/`, sem backup incluído — passou.

## Limitação

Não há runtime do Minecraft Bedrock disponível neste ambiente. Assim, a busca dos drops, a inserção no inventário, a coleta do fallback no chão e o corte de árvores foram validados por código, registros e testes automatizados/simulados, mas ainda precisam de teste real dentro do jogo. O pacote foi preparado para esse teste; não se declara a mecânica comprovada em jogo.
