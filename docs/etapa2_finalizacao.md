# Orebound - Finalização da Etapa 2

## Arquivos modificados

- `development/Orebound_BP/scripts/rapier.js`: nova integração da Rapieira.
- `development/Orebound_BP/scripts/main.js`: registro da Rapieira e remoção do bloco antigo duplicado.
- `development/Orebound_BP/scripts/weapons.js`: Adagas e Espadas Pesadas consolidadas.
- `development/Orebound_BP/scripts/gems.js`: removida implementação duplicada de penetração da Adaga.
- `tools/test_stage2_rapier.mjs`: testes da Rapieira.
- `tools/test_stage2_weapons.mjs`: testes estáticos da Adaga e da Espada Pesada.
- `tools/test_stage2_weapons.py`: validação dos registros e recursos das três famílias de armas.

## Mecânicas

### Rapieira

- Ativação pela interação de uso da Script API (`world.afterEvents.itemUse`).
- Exige que o mesmo ID esteja equipado na mão principal.
- Impulso horizontal na direção da visão e componente vertical compatível com chão, corrida, salto e ar.
- Cooldown de oito ticks para evitar ativações consecutivas.
- O botão esquerdo não participa desta implementação.
- Não há detecção de plataforma ou duração de pressão disponível na API utilizada; a continuidade enquanto o botão é mantido não é garantida.

### Adaga

- 19 variantes existentes validadas.
- Penetração explícita por variante registrada em `weapons.js`.
- Sem alterações em receitas ou texturas.

### Espada Pesada

- 19 variantes existentes validadas.
- Tomos de Decapitação continuam aplicando níveis I a V.
- Chance base por variante e chance máxima limitada a 50%.
- Cabeças vanilla e `gto:trophy_head` preservadas.

## Testes executados

- `node tools/test_stage2_rapier.mjs`: aprovado.
- `node tools/test_stage2_weapons.mjs`: aprovado.
- `python tools/test_stage2_weapons.py`: aprovado.
- `python tools/test_lumberjack_axe.py`: aprovado.
- `python tools/test_scythe_harvest.py`: aprovado.
- `python tools/test_gem_tools_removed.py`: aprovado após nova execução.
- `python tools/validate_project.py`: aprovado.
- Sintaxe de `main.js`, `rapier.js`, `weapons.js` e `gems.js`: aprovada.

## Limitações

- Não foi realizado teste dentro do Minecraft Bedrock.
- A API não oferece identificação direta de celular/PC nem evento de liberação/pressão contínua em todos os usos.
- O impulso real no chão, durante corrida/salto e no ar precisa ser confirmado no jogo.
- A entrega de cabeças, dano da Adaga e durabilidade precisam de validação em combate real.

## Pendências

- Nenhuma implementação da Etapa 3 foi iniciada.
- Nenhum `.mcaddon` foi criado ou sobrescrito nesta etapa.
