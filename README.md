# AquaLog

Aplicativo móvel (**PWA**) para acompanhamento completo de aquários de água doce e salgada — com gestão de rotinas de manutenção, evolução de parâmetros da água, registro de fauna e flora e armazenamento local offline.

> **Versão:** 1.0.0 (Dezembro 2026)  
> **Desenvolvedor:** Marcelo Lopes  
> **Publicação (GitHub Pages):** [https://marceloglopes-stack.github.io/AquaLog/](https://marceloglopes-stack.github.io/AquaLog/)

---

## Principais funcionalidades

- **Meus Aquários:** lista vertical de aquários cadastrados com criação, edição e exclusão, além de **status automático** calculado em tempo real:
  1. **Fora da faixa** — quando o alerta está ativo e a última medição de algum parâmetro está fora dos limites definidos.
  2. **Medir hoje** — quando existe rotina de medição atrasada.
  3. **Rotina atrasada** — quando existe qualquer outra rotina atrasada.
  4. **Estável** — quando parâmetros e rotinas estão em dia.
- **Rotinas de manutenção:** filtro entre **Rotinas de hoje** e **Todas** na tela de detalhes do aquário, além da visão consolidada de rotinas. Rotinas do tipo **medição** abrem diretamente a tela de registro de parâmetros já vinculada ao aquário e à data da rotina, concluindo-a automaticamente ao salvar.
- **Parâmetros da água:** histórico tabular, gráficos de evolução e faixas ideais configuráveis por parâmetro.
- **Fauna e flora:** cadastro e gerenciamento dos habitantes de cada aquário.
- **Cadastros base:** telas dedicadas para gerenciar estilos de aquário, modelos de parâmetros, unidades de medida, categorias e modelos de rotina.
- **Segurança e dados:** armazenamento 100% local no navegador com exportação e importação de backup (JSON e banco SQLite).
- **Experiência PWA:** tema claro/escuro, instalação na tela inicial e funcionamento offline (incluindo o módulo WebAssembly do SQLite).

---

## Tecnologias utilizadas

- **React 19** + **TypeScript**
- **Vite 8** + **vite-plugin-pwa**
- **Tailwind CSS 4**
- **SQLite local (`sql.js` WebAssembly)** persistido no `localStorage`
- **Lucide React** (ícones)

---

## Estrutura do projeto

```text
AquaLog/
├── .github/workflows/deploy.yml   # Deploy automático no GitHub Pages
├── design/                        # Protótipos HTML de referência visual
├── public/                        # Ícones PWA e sql-wasm.wasm
├── src/
│   ├── assets/                    # Imagens dos aquários (importadas via ES)
│   ├── components/                # Shell, modais, gráficos, tabelas e ícones
│   ├── config/                    # Informações da aplicação
│   ├── context/                   # Estado global e ações (AquaLogContext)
│   ├── data/                      # Dados iniciais (seed) e mapeamento de imagens
│   ├── db/                        # Camada SQLite (sql.js) e migrações
│   ├── hooks/                     # Tema, status online e instalação PWA
│   ├── screens/                   # Telas do app (Galeria, Detalhes, Rotinas etc.)
│   ├── types/                     # Definições de tipos TypeScript
│   └── utils/                     # Formatação e cálculo de status do aquário
├── .gitattributes                 # Ignora design/ na estatística de linguagem
├── index.html
├── package.json
└── vite.config.ts
```

---

## Como executar localmente

**Pré-requisito:** Node.js 22 ou superior.

```bash
# 1. Instale as dependências
npm install

# 2. Inicie o servidor de desenvolvimento (porta 3000)
npm run dev
```

Outros scripts disponíveis:

```bash
npm run lint     # Verifica tipos TypeScript (tsc --noEmit)
npm run build    # Gera a versão de produção em dist/
npm run preview  # Pré-visualiza o build gerado
npm run clean    # Remove dist/ e arquivos temporários de build
```

---

## Deploy no GitHub Pages

O repositório já está configurado com o workflow `.github/workflows/deploy.yml`:

- A cada `push` na branch `main` (ou disparo manual em *Actions*), o GitHub executa o build com `GITHUB_PAGES=true npm run build` — ajustando automaticamente o `base` e o manifesto PWA para `/AquaLog/`.
- Certifique-se de que, em **Settings → Pages → Build and deployment**, a origem esteja configurada como **GitHub Actions**.

---

## Dados e backup

Todos os dados do AquaLog são armazenados localmente no navegador (`sql.js` + `localStorage`).  
Para não perder registros ao trocar de dispositivo ou limpar os dados do navegador, utilize a seção **Segurança e dados** no menu do app para exportar e restaurar backups.
