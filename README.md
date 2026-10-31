# Banca

A feira cabe na sua sacola. Uma experiência de escolha por peso, com alimentos e fotografias reais, em uma loja inteiramente simulada.

**[Abrir demonstração](https://gustapaz.github.io/banca/)** · jQuery 4 + Bootstrap 5 + TypeScript + Vite

![Banca](docs/banca.jpg)

## Uma feira completa no navegador

- Seis alimentos fotografados, filtros por categoria, busca sem acentos e ordenação.
- Escolha de 250 g a 3 kg por alimento, em passos de 250 g; valores em centavos, arredondados por linha.
- Sacola editável, retirada ou entrega fictícia, cupom FEIRA10 e revisão do total.
- Entrega simulada de R$ 7, gratuita a partir de R$ 60 em alimentos antes do desconto; FEIRA10 reduz 10% dos alimentos.
- Confirmação explícita da natureza simulada, comprovante TXT e histórico das últimas dez simulações.
- Detalhes dos alimentos, sugestões de aproveitamento, créditos das fotografias e explicação de privacidade.

Sem conta, endereço, senha, cartão, backend, API ou banco. Preços, disponibilidade, horários e logística são mockados. Nenhum pedido, pagamento ou reserva real acontece. Sacola e histórico ficam somente neste navegador, sem sincronização; limpar os dados do site apaga o registro. O TXT é um comprovante legível, sem importação.

## Executar

Node.js 24.

```sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

A aplicação estática usa `/banca/` como base. O GitHub Actions executa verificações e publica `dist` no GitHub Pages, sem serviço pago. jQuery cuida dos eventos delegados e atualizações; Bootstrap fornece formulários e utilitários, com direção visual própria. Diálogos nativos mantêm foco e fechamento por Escape.

## Fotografias e licenças

As seis fotografias reais são do Pexels, com autor, página de origem, licença, alterações e hash do arquivo original em [docs/assets.json](docs/assets.json). Não há imagens geradas por IA. As imagens são referências dos alimentos, sem representar lotes à venda ou parcerias.

Código MIT, © Gustavo Paz. Licenças de jQuery, Bootstrap, DM Sans e Bowlby One SC em `docs/`. Fotografias seguem sua licença própria, separada da licença do código. A identidade visual é autoral e não representa um estabelecimento existente.

[Direção visual](docs/design.md) · [Validação](docs/validacao.md)
