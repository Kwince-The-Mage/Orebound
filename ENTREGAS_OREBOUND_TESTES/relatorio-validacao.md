# Orebound 1.0.8 — Versão experimental de teste

## Pacote

- Arquivo: `Orebound-1.0.8-test-20261217-021043.mcaddon`
- SHA-256: `64e4e7213b41a00c9818864a4ba3c1bae3ae4a37bae64940ff912c6b5515bf05`
- Tamanho: 734.695 bytes
- Origem: `development/Orebound_BP/` e `development/Orebound_RP/`
- Classificação: experimental, destinada a testes no Minecraft Bedrock; não é uma versão de lançamento.

## Validação

- Os manifests dos dois pacotes são JSON válido, UUIDs únicos, versão `1.0.8` e engine mínima `1.21.50`.
- O Behavior Pack depende do UUID e da versão do Resource Pack incluído.
- A dependência `@minecraft/server` `1.15.0` e o script de entrada `scripts/main.js` estão registrados.
- O `.mcaddon` é um ZIP íntegro contendo exatamente `Orebound_BP.mcpack` e `Orebound_RP.mcpack`.
- Cada `.mcpack` tem seu `manifest.json` na raiz e passou pela verificação CRC.
- Os conteúdos empacotados correspondem byte a byte aos pacotes atuais em `development/`.
- O Behavior Pack contém 1.207 arquivos e o Resource Pack contém 564 arquivos.
- O backup `development/Orebound_BP/scripts/main.js.before_mechanics_fix` foi preservado na origem e excluído do pacote.
- Nenhum script, textura, receita ou mecânica foi alterado para gerar esta entrega.

## Limitações

O pacote foi estruturalmente validado, mas não foi instalado ou testado dentro do Minecraft Bedrock neste ambiente.
