# InstaCard Generator - Documentação Técnica

## 1. Visão Geral
O **InstaCard Generator** é uma aplicação web Full-Stack (atualmente rodando client-side com persistência local) projetada para Pequenas e Médias Empresas (PMEs). O objetivo é permitir que empreendedores gerem cards profissionais para Instagram (Feed, Stories e Carrosséis) utilizando Inteligência Artificial Generativa para criar tanto o visual (imagem) quanto o texto (legenda, hashtags e manchetes).

## 2. Stack Tecnológica

### Frontend
- **Framework:** React 18+ (via Vite)
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS (com suporte a Dark Mode)
- **Ícones:** Lucide React
- **Fontes:** Google Fonts (Inter, Anton, Bebas Neue, Montserrat, etc.)

### Inteligência Artificial
- **SDK:** `@google/genai` (Google GenAI SDK)
- **Geração de Texto/Roteiros:** Modelo `gemini-3-flash-preview`
- **Geração de Imagens:** Modelo `gemini-2.5-flash-image`

### Utilitários
- **Captura de Tela:** `html2canvas` (para converter os componentes DOM em imagens para download)
- **Compactação:** `JSZip` (via CDN) para baixar carrosséis em formato .zip
- **Build Tool:** Vite

## 3. Estrutura do Projeto

```
/
├── components/          # Componentes React da UI
│   ├── Generator.tsx    # Núcleo da aplicação: controla o fluxo de geração e preview
│   ├── Sidebar.tsx      # Navegação lateral
│   ├── ProfileForm.tsx  # Formulário de cadastro da identidade da marca
│   ├── History.tsx      # Exibição dos cards gerados anteriormente
│   ├── LandingPage.tsx  # Página inicial para usuários não logados
│   └── ...
├── services/
│   └── geminiService.ts # Camada de serviço que comunica com a API do Google Gemini
├── hooks/
│   └── useAutoResizeTextarea.ts # Hook para UX de inputs de texto
├── types.ts             # Definições de tipos TypeScript globais (BusinessProfile, GeneratedContent, etc.)
├── constants.ts         # Constantes como perfis padrão, tons de voz e formatos
├── App.tsx              # Componente raiz, gerenciamento de rotas simples e estado global
└── index.html           # Ponto de entrada, configuração de fontes e scripts CDN
```

## 4. Funcionalidades Principais

### A. Modos de Geração (`Generator.tsx`)
1.  **Auto (IA):** O usuário fornece apenas um tópico. A IA gera o prompt da imagem e todo o texto.
2.  **Descrição (Prompt):** O usuário descreve manualmente como quer a imagem. A IA gera a imagem baseada nisso e o texto baseado no tópico.
3.  **Foto (Upload):** O usuário faz upload de uma imagem própria. A IA analisa o contexto (implícito pelo tópico) e gera apenas os textos e overlays.

### B. Identidade Visual (`ProfileForm.tsx`)
O app persiste um objeto `BusinessProfile` contendo:
-   Cores da marca (Primária/Secundária).
-   Logotipo.
-   Ramo de atividade e descrição de contexto (usado no System Prompt da IA).
-   Estilo de texto preferido.

### C. Geração de Carrosséis
O sistema suporta a criação de carrosséis de múltiplos slides.
-   Gera um roteiro JSON estruturado via `gemini-3-flash-preview`.
-   Gera múltiplas imagens em paralelo via `gemini-2.5-flash-image`.
-   Permite download em lote (ZIP).

### D. Customização Visual
O usuário pode alterar em tempo real no preview:
-   **Estilos de Texto:** Moderno, Varejo, Luxo, Viral, Neon, Manual, Minimalista, Selo, Aviso.
-   **Posicionamento:** Topo, Centro, Base.
-   **Cores do Texto:** Branco, Preto, Cor da Marca.

## 5. Integração com Gemini API (`services/geminiService.ts`)

A lógica de IA está centralizada neste serviço.

-   **Autenticação:** Utiliza `process.env.API_KEY`.
-   **generateCardText:** Cria manchetes, legendas e prompts de imagem. Retorna JSON estrito.
-   **generateCardImage:** Cria imagens baseadas no prompt gerado ou fornecido. Aplica "atmosferas" baseadas no tom de voz (ex: Luxuoso = Golden Hour).
-   **generateCards:** Orquestrador que decide se gera um card único ou um carrossel.

## 6. Dados e Persistência

Atualmente, o aplicativo opera sem um banco de dados backend tradicional. A persistência é feita via `localStorage` do navegador:
-   `instacard_auth`: Estado de login simples (booleano).
-   `instacard_profile`: Dados da empresa.
-   `instacard_theme`: Preferência de tema (Dark/Light).
-   `instacard_generatorState`: Estado do último card criado.

## 7. Como Atualizar e Manter

1.  **Adicionar novos Estilos de Texto:**
    -   Atualize `types.ts` (`TextStyleId`).
    -   Adicione a lógica de renderização em `components/Generator.tsx` (função `renderTextOverlay`).
    -   Adicione o botão no array `TEXT_STYLES`.

2.  **Alterar Modelos de IA:**
    -   Vá para `services/geminiService.ts`.
    -   Altere as strings do modelo (ex: de `'gemini-3-flash-preview'` para uma versão mais nova).

3.  **Configuração de Ambiente:**
    -   O projeto espera que a chave da API seja injetada via variável de ambiente `API_KEY` no processo de build (definido no `vite.config.ts`).

## 8. Problemas Conhecidos / Melhorias Futuras

-   **Proxy de Imagens:** Imagens geradas pelo Gemini ou Placehold podem ter problemas de CORS ao usar `html2canvas`. O código atual tenta mitigar isso, mas uma solução via Proxy Server seria ideal para produção.
-   **Autenticação Real:** Implementar Firebase Auth ou Supabase.
-   **Histórico Persistente:** Mover o histórico do LocalStorage para um banco de dados.
