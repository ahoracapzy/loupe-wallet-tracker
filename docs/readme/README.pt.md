# Loupe: rastreador de carteiras cripto gratuito com detector de tokens golpe e verificação de aprovações

<div align="center">

[English](../../README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Português** · [Русский](README.ru.md) · [Türkçe](README.tr.md) · [العربية](README.ar.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: Painel: tudo de relance" width="900"></p>

> Veja o que realmente há em qualquer carteira cripto e identifique tokens golpe e aprovações arriscadas antes de perder dinheiro. Somente leitura: sem frase secreta e sem conta.

**Loupe** é um aplicativo de desktop gratuito e privado para Windows que permite acompanhar qualquer carteira cripto pública (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain e Solana). Mostra o que a carteira contém, avisa sobre tokens golpe (honeypots, tokens falsos, quase sem liquidez), lista as aprovações de tokens que poderiam permitir que um golpista esvazie a carteira e consulta um endereço em uma base pública de golpes denunciados antes de você enviar dinheiro. É um **rastreador de carteiras somente leitura**: você só cola um endereço público, então não há frase secreta, chave privada nem botão de "conectar carteira".

## Por que o Loupe

- **Somente leitura e privado.** Sem frase secreta, sem chave privada, sem conta. Sua lista de carteiras fica no seu computador.
- **Proteção contra golpes integrada.** Verificação de tokens, de aprovações (allowances) e de endereços golpistas, explicadas em linguagem simples.
- **Feito para acompanhar carteiras.** Siga baleias, amigos, suas carteiras ou endereços suspeitos e receba alertas no desktop quando algo mudar.
- **Grátis, sem anúncios, em 10 idiomas.** O app se atualiza pelo próprio servidor.

## Recursos

- Acompanhe qualquer carteira em Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain e Solana: valor total, cada token e sua fatia do portfólio.
- Verificação de golpe e risco de cada token: honeypots, tokens impossíveis de vender, taxas altas, liquidez muito baixa, pools novíssimos, poderes perigosos do contrato.
- **Verificação de aprovações:** veja quais apps podem gastar os tokens de uma carteira, com as arriscadas e ilimitadas primeiro e um link direto para o Revoke.cash.
- **Verificação de endereço antes de enviar dinheiro:** consulta uma base pública de endereços de golpe denunciados (phishing, roubo, honeypots, misturadores, sanções).
- **Verificador de tokens:** cole o endereço de qualquer contrato de token e receba um relatório de segurança antes de comprar.
- Feed de atividade e alertas no desktop para compras, vendas, grandes movimentos e novos tokens arriscados, com ícone na bandeja para continuar vigiando em segundo plano.
- **Modo privacidade:** desfoque todos os valores com um clique (Ctrl+Shift+H) para compartilhar a tela.
- **Bloqueio do app:** PIN opcional, bloqueio automático por inatividade e botão Bloquear agora.
- Importe listas de carteiras de CSV ou texto, exporte sua lista ou os ativos de uma carteira em CSV e salve ou restaure um backup.
- Temas escuro e claro, suporte à escrita da direita para a esquerda e 10 idiomas: English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Atualizações dentro do app a partir do nosso próprio servidor, verificadas por assinatura digital.

## Tour com capturas de tela

Todas as telas do app, com marcadores numerados. As capturas usam carteiras e saldos de exemplo inventados, feitas na versão de prévia.

### 1. Comece em segundos

![Comece em segundos - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. Adicione um endereço de carteira
2. Carregue duas carteiras de exemplo para ver o Loupe funcionando
3. Importe uma lista inteira de uma vez

### 2. Painel: tudo de relance

![Painel: tudo de relance - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. Valor total de todas as carteiras que você acompanha
2. Variação nos últimos 7 dias
3. Quantos tokens arriscados foram encontrados
4. Mude o período do gráfico
5. Suas maiores posições em todas as carteiras
6. Últimas compras, vendas e novos riscos
7. Botão de privacidade: desfoca os valores
8. Menu: Painel, Lista de acompanhamento, Atividade, Verificador

### 3. Lista de acompanhamento: todas as suas carteiras

![Lista de acompanhamento: todas as suas carteiras - Loupe](../images/loupe-wallet-watchlist.png)

1. Exporte a lista para um arquivo CSV
2. Importe uma lista de endereços
3. Atualize todas as carteiras agora
4. Adicione um novo endereço
5. Cartão da carteira: clique para ver detalhes
6. Número de tokens arriscados nessa carteira

### 4. Adicionar uma carteira

![Adicionar uma carteira - Loupe](../images/loupe-add-wallet-address.png)

1. Cole um endereço público (tipo Ethereum 0x… ou Solana)
2. Dê um nome (opcional)
3. Comece a acompanhar: sem conexão nem assinatura

### 5. Importar várias carteiras de uma vez

![Importar várias carteiras de uma vez - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. Cole um endereço por linha, com nome opcional
2. Ou escolha um arquivo CSV ou de texto
3. Mostra quantos endereços válidos foram encontrados
4. Adicione todos com um clique

### 6. Detalhes da carteira: o que ela realmente contém

![Detalhes da carteira: o que ela realmente contém - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. Voltar à lista
2. Valor total da carteira
3. Número de tokens arriscados
4. Exporte os ativos para CSV
5. Veredito de segurança de cada token (Parece OK, Atenção, Perigo)
6. Liquidez: quanto dinheiro sustenta o token nos pools

### 7. Aprovações: quem pode gastar os tokens desta carteira

![Aprovações: quem pode gastar os tokens desta carteira - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. Escolha a rede
2. Verificar aprovações
3. As aprovações arriscadas aparecem primeiro
4. Um motivo em linguagem simples para o risco
5. As aprovações com aparência normal ficam recolhidas
6. Abra o Revoke.cash para remover uma aprovação com a sua própria carteira
7. O que são aprovações, em uma frase

### 8. Verificador de tokens: este token é golpe?

![Verificador de tokens: este token é golpe? - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. Escolha a rede
2. Cole o endereço do contrato do token
3. Execute a verificação
4. Mude para o verificador de endereços
5. Taxas e fatos principais (taxa de venda de 99% quase impede de vender)
6. Resultados em linguagem simples

### 9. Verificador de endereços: é seguro enviar dinheiro para lá?

![Verificador de endereços: é seguro enviar dinheiro para lá? - Loupe](../images/loupe-scam-address-checker.png)

1. Abra a aba Endereço
2. Cole o endereço para o qual quer enviar dinheiro
3. Execute a verificação
4. O veredito de uma base pública de golpes
5. Por que foi denunciado

### 10. Atividade: o que mudou

![Atividade: o que mudou - Loupe](../images/loupe-wallet-activity-feed.png)

1. Filtro: tudo, compras, vendas ou riscos
2. Mostre uma carteira ou todas
3. Apareceu um novo token arriscado
4. Estimado a partir das mudanças de saldo entre atualizações

### 11. Configurações: idioma, dados e alertas

![Configurações: idioma, dados e alertas - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. Idioma (10 disponíveis)
2. Tema escuro ou claro
3. Teste a conexão com os servidores de dados
4. Com que frequência as carteiras são relidas em segundo plano
5. Notificações no desktop
6. Continuar na bandeja para os alertas funcionarem

### 12. Bloqueio, backup e atualizações

![Bloqueio, backup e atualizações - Loupe](../images/loupe-app-lock-backup-updates.png)

1. Bloquear o app automaticamente após inatividade
2. Remover o bloqueio
3. Salvar um arquivo de backup
4. Restaurar de um backup
5. Procurar atualizações agora
6. Procurar atualizações automaticamente

### 13. Bloqueio por PIN

![Bloqueio por PIN - Loupe](../images/loupe-pin-lock-screen.png)

1. Digite seu PIN
2. Desbloquear

### 14. Modo privacidade: ocultar saldos

![Modo privacidade: ocultar saldos - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. Ocultar ou mostrar valores (Ctrl+Shift+H)
2. Os valores aparecem desfocados
3. Bloquear agora (se houver PIN)
4. Os ativos também ficam desfocados

### 15. Atualizações dentro do app

![Atualizações dentro do app - Loupe](../images/loupe-in-app-update-bar.png)

1. Instalar a nova versão (verificada por assinatura)
2. Depois

### 16. 10 idiomas, escrita da direita para a esquerda, tema claro e escuro

Árabe (da direita para a esquerda), japonês, alemão e o tema claro. Também disponíveis: English, Español, Français, Português, Русский, Türkçe e 简体中文.

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## Download e instalação

1. Abra a [versão mais recente](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) e baixe o instalador do Windows (o arquivo que termina em `-setup.exe`).
2. Execute-o. Como o app é novo e ainda não é assinado por um editor, o Windows pode mostrar "O Windows protegeu o computador": escolha **Mais informações** e depois **Executar assim mesmo**.
3. Abra o Loupe, clique em **Adicionar endereço** (ou **Experimentar com carteiras de exemplo**) e cole um endereço público.
4. As próximas versões chegam dentro do app: aparece uma barra no topo, clique em **Atualizar agora**.

O Windows é a versão compilada oficialmente. macOS e Linux podem ser compilados a partir do código-fonte (veja abaixo).

## Privacidade e segurança

- O Loupe não tem conta, anúncios nem rastreamento.
- Nunca pede frase secreta ou chave privada e não consegue mover dinheiro.
- Os endereços acompanhados são enviados apenas aos serviços públicos de dados necessários para lê-los (servidor do Loupe, Blockscout, DexScreener, GoPlus, RugCheck e Solana RPC). O servidor do Loupe não guarda registro dos endereços.
- Sua lista de carteiras, configurações e PIN (guardado embaralhado) ficam no seu computador. Chaves de API nunca entram nos backups.
- As atualizações vêm do nosso próprio servidor e só são instaladas se a assinatura digital conferir.

## Perguntas frequentes

### O que é o Loupe?

O Loupe é um rastreador de carteiras cripto gratuito, somente leitura, e verificador de golpes para Windows. Você cola endereços públicos e ele mostra saldos, tokens arriscados, aprovações de tokens e atividade. Nunca precisa da sua frase secreta.

### Como verificar se um token cripto é golpe?

Abra o **Verificador de tokens**, escolha a rede, cole o endereço do contrato do token e clique em **Verificar**. O Loupe procura honeypots, taxas de compra ou venda muito altas, liquidez minúscula, pools novíssimos, donos ocultos e outros sinais de alerta, e explica cada achado em linguagem simples.

### Como ver quais apps podem gastar meus tokens (aprovações de tokens)?

Abra a carteira na sua lista e use o cartão **Aprovações**. O Loupe lista os apps autorizados a mover os tokens, com as arriscadas e ilimitadas primeiro. Para remover uma, use o link do Revoke.cash com a sua própria carteira, pois o Loupe só lê.

### Como verificar se um endereço é seguro antes de enviar cripto?

Abra o **Verificador de tokens**, mude para a aba **Endereço**, cole o endereço e clique em **Verificar endereço**. O Loupe consulta uma base pública de endereços de golpe denunciados. Não constar na lista não prova que o endereço é seguro.

### Posso acompanhar uma carteira sem conectá-la nem compartilhar a frase secreta?

Sim. O Loupe é uma ferramenta de observação: precisa apenas do endereço público, que qualquer pessoa pode consultar em um explorador de blocos.

### Quais redes são compatíveis?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain e Solana. Dependem de serviços públicos gratuitos, então uma rede pode ficar lenta ou indisponível. Nesse caso o Loupe mostra "Alguns dados não puderam ser carregados" em vez de um total errado.

### O Loupe é gratuito? Tem anúncios?

É gratuito e não tem anúncios. O código-fonte é público neste repositório.

### É seguro colar o endereço da minha carteira no app?

Endereços são públicos nas blockchains. O Loupe só os envia aos serviços de dados citados para ler os saldos, e o servidor do Loupe não guarda registros. Se você valoriza muito a privacidade, use uma VPN.

## Redes compatíveis

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Aviso importante

Os resultados de segurança vêm de verificações automáticas e bases públicas (GoPlus, DexScreener, RugCheck, Blockscout). Podem estar errados ou atrasados e não são aconselhamento financeiro. Pesquise sempre por conta própria.

## Executar a partir do código-fonte

Você precisa do [Node.js](https://nodejs.org) 20 ou superior, do [Rust](https://www.rust-lang.org/tools/install) e de um compilador C++ (no Windows: Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

Mais: [docs/UPDATES.md](../UPDATES.md) explica versões e atualizações a partir do seu próprio servidor, e [docs/SERVER.md](../SERVER.md) o servidor de dados opcional somente leitura.
