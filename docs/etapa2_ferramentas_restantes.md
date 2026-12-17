# Orebound - Etapa 2

## Auditoria

- Adagas: 19 variantes existentes (`gto:<material>_dagger`) com identificadores, receitas, texturas, dano, durabilidade e encantamento de espada.
- Espadas Pesadas: 19 variantes existentes (`gto:<material>_greatsword`) com identificadores, receitas, texturas, dano, durabilidade e sistema de decapitação.
- Harpia: nenhum identificador `harpia`, `harpy` ou Harpia foi encontrado. Existe uma arma separada chamada Rapieira (`gto:<material>_rapier`) com 19 variantes e uma mecânica própria já registrada. Portanto, a Harpia não foi criada ou renomeada nesta etapa.

## Implementação

- `scripts/weapons.js` concentra a penetração de armadura das Adagas e o sistema de decapitação das Espadas Pesadas.
- Todas as 19 Adagas têm uma taxa explícita de penetração.
- Todas as 19 Espadas Pesadas estão registradas no cálculo de chance base de decapitação.
- Os Tomos de Decapitação continuam aplicando níveis I a V em Espadas Pesadas da mão secundária ou do inventário.
- A decapitação gera a cabeça correspondente ou `gto:trophy_head` para entidades sem cabeça registrada.
- `scripts/gems.js` deixou de conter uma implementação duplicada de penetração.
- `scripts/main.js` deixou de conter uma implementação duplicada de decapitação.

## Limitações

- Velocidade de ataque/uso das Adagas não pode ser declarada como inventada sem uma API ou componente específico confirmado no projeto atual.
- A cabeça do jogador e cabeças de blocos vanilla continuam dependentes dos nomes de cabeça disponíveis no runtime.
- A confirmação de dano, drops e velocidade em combate real depende de teste dentro do Minecraft Bedrock.
