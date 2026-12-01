# MotoGestor

App para motoboys controlarem **lucro real**, **despesas** (diárias, semanais e mensais), **gasolina** e **manutenção da moto**, com alertas de troca que aprendem com o uso de cada pessoa.

- **Front-end:** React 18 + Vite, mobile-first, tema rubi/preto fosco com modo claro.
- **Back-end:** Supabase (Postgres + Auth + Storage), com Row Level Security em todas as tabelas.
- **Offline:** os lançamentos ficam numa fila no aparelho e são enviados quando a internet volta.

---

## Usar agora, sem instalar nada

Abra `pronto-para-usar/motogestor.html` no navegador do celular ou do computador. É o app completo num arquivo só, já ligado ao Supabase.

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) 18 ou mais novo.

```bash
npm install
cp .env.example .env      # já vem preenchido com o projeto Supabase "motogestor"
npm run dev               # abre em http://localhost:5173
```

### Gerar a versão para publicar

```bash
npm run build                 # pasta dist/ → publique na Vercel, Netlify, Cloudflare Pages etc.
npm run build:arquivo-unico   # dist-arquivo-unico/index.html → um único arquivo que abre direto no celular
```

`npm run preview` serve a pasta `dist/` localmente para conferir antes de publicar.

---

## Estrutura de pastas

```
motogestor/
├─ index.html                  Página base (fontes, tema salvo, manifest PWA)
├─ vite.config.js              Configuração do Vite (+ modo arquivo único)
├─ .env.example                URL e chave pública do Supabase
├─ public/                     Ícone e manifest (instalar como app no celular)
├─ pronto-para-usar/           App já compilado num único arquivo HTML
├─ supabase/
│  └─ migrations/              Esquema do banco, versionado em SQL (na ordem)
└─ src/
   ├─ main.jsx                 Ponto de entrada
   ├─ App.jsx                  Abertura → configuração → login → app
   ├─ AppShell.jsx             App logado: cabeçalho, navegação, sincronização, conta, alertas
   ├─ pages/                   Uma tela por arquivo
   │  ├─ Inicio.jsx            Lucro real do dia, ações rápidas, metas, alertas
   │  ├─ Ganhos.jsx            Lançamentos por aplicativo
   │  ├─ Despesas.jsx          Diárias, semanais e mensais
   │  ├─ Gasolina.jsx          Litros, valor, km rodados, consumo
   │  ├─ Moto.jsx              Km atual, situação das peças, registrar manutenção
   │  ├─ Agenda.jsx            Calendário + históricos de lucro, despesas e revisões
   │  ├─ Relatorios.jsx        Gráfico por dia/semana/mês, gastos por categoria
   │  └─ auth/
   │     ├─ Autenticacao.jsx   Alterna entre as telas abaixo
   │     ├─ Login.jsx
   │     ├─ Cadastro.jsx
   │     ├─ ConfirmarEmail.jsx
   │     ├─ RecuperarSenha.jsx
   │     └─ Configuracao.jsx   Conectar a outro projeto Supabase (sem .env)
   ├─ components/              Peças reutilizáveis
   │  ├─ Card.jsx, Formulario.jsx, Lista.jsx, Sheet.jsx, Money.jsx
   │  ├─ Grafico.jsx           Gráfico de linhas com tooltip
   │  ├─ Alertas.jsx, MotoSVG.jsx, Splash.jsx
   │  ├─ sheets/               Painéis: km, metas, motos, peça, detalhes do dia
   │  └─ auth/                 Moldura e campos das telas de login
   ├─ lib/                     Regras e serviços (sem interface)
   │  ├─ supabase.js           Conexão e tradução de erros
   │  ├─ sync.js               App ↔ tabelas, diferença de estado, fila offline
   │  ├─ calculos.js           Lucro diário com rateios, km atual, intervalos das peças
   │  ├─ relatorios.js         Relatórios calculados no banco (RPC)
   │  ├─ estado.js             Estado inicial e migração de versões antigas
   │  ├─ fotos.js              Fotos do odômetro (compressão, cache, Storage)
   │  ├─ formato.js            Moeda, datas, números
   │  ├─ constantes.js         Aplicativos, categorias, peças, abas
   │  ├─ efeitos.js            Contagem animada e confete
   │  └─ icones-jsx-*.js       Troca emojis por ícones Lucide automaticamente
   └─ styles/
      ├─ tema.css              Tema rubi/preto, modo claro, animações
      └─ estilos.js            Estilos em objeto usados pelos componentes
```

---

## Banco de dados (Supabase)

Projeto: `motogestor` (região São Paulo). O esquema completo está em `supabase/migrations/`.

**Autenticação:** cadastro, senha (criptografada) e códigos de recuperação ficam no esquema `auth` do próprio Supabase. Não há senhas nas tabelas do app.

**Padrão de todas as tabelas do app:** `id` sequencial (1, 2, 3...) na primeira coluna e `user_id` apontando para `usuarios.id`. A última coluna, `sync_id`, guarda o código que o celular gera para salvar offline sem duplicar. Nas tabelas ligadas a uma moto, o app envia `moto_sync_id` e o banco preenche sozinho o `moto_id` sequencial.

| Tabela | Conteúdo |
|---|---|
| `usuarios` | Nome, e-mail, fuso e metas. Criado automaticamente no cadastro; `auth_id` liga ao login do Supabase Auth. |
| `motos` | Apelido, modelo, placa. Várias por usuário, uma principal. A primeira é criada no cadastro. |
| `ganhos` | Valor por aplicativo e data. |
| `despesas` | Gastos do dia. |
| `despesas_fixas` | Semanais/mensais com início e fim; rateadas por dia no lucro. |
| `abastecimentos` | Litros, valor, km rodados; preço/litro e consumo são calculados pelo banco. |
| `leituras_odometro` | Atualizações manuais de km. |
| `manutencoes` | Peça, km, valor, dias de rateio, foto do odômetro (Storage `odometros`). |
| `intervalos_peca` | Modo de aviso por moto e peça: automático, km fixo ou desgaste. |
| `aplicativos`, `categorias_despesa`, `pecas` | Tabelas de referência (somente leitura), com IDs curtos como `ifood` e `oleo`. |

**Segurança:** RLS em todas as tabelas (cada usuário só acessa os próprios registros), FKs compostas `(moto_id, user_id)` impedem apontar para a moto de outra pessoa, `CHECK`s de valores e placa, exclusão em cascata ao apagar a conta.

**Funções de relatório** (`SECURITY INVOKER`, respeitam o RLS):

| Função | Retorna |
|---|---|
| `fn_resumo_diario(inicio, fim)` | Ganhos, gastos (com rateios) e lucro por dia |
| `fn_resumo_periodo('dia'\|'semana'\|'mes', inicio, fim)` | O mesmo agrupado por período |
| `fn_gastos_por_categoria(inicio, fim)` | Para onde foi o dinheiro |
| `fn_km_atual(moto_id)` (id sequencial) | Km estimado, km/dia, dias sem atualizar |
| `fn_status_pecas(moto_id)` (id sequencial) | Intervalo aprendido, km/dias restantes e status de cada peça |
| `fn_definir_moto_principal(sync_id)` | Troca a moto em uso |

### Configuração de e-mail (obrigatória para recuperar senha)

O app usa **código de 6 dígitos** (funciona mesmo sem o app estar publicado num site). No painel do Supabase:
**Authentication → Email Templates**, nos modelos **Reset Password** e **Confirm signup**, inclua `{{ .Token }}` no texto. Exemplo: `Seu código: {{ .Token }}`.

Opcional: para entrar sem confirmar o e-mail, desligue **Confirm email** em *Authentication → Sign In / Providers → Email*.

### Recriar o banco em outro projeto

```bash
npx supabase link --project-ref SEU_PROJETO
npx supabase db push
```

Ou rode os arquivos de `supabase/migrations/` em ordem no **SQL Editor**.

---

## Como a sincronização funciona

1. Ao entrar, o app baixa todas as tabelas do usuário e guarda uma cópia no aparelho.
2. Cada alteração (criar, editar, apagar) vira uma operação numa **fila** salva no aparelho.
3. A fila é enviada na hora; sem internet, ela espera e é reenviada quando a conexão volta (e a cada 30 s).
4. Cada registro leva um `sync_id` gerado no aparelho, então reenviar nunca duplica. O `id` sequencial é criado pelo banco.
5. Os **Relatórios** usam as funções do banco; se houver itens na fila, o app calcula no aparelho e avisa.
