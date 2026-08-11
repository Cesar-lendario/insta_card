# InstaCard Generator - Documentação Técnica

## 1. Visão Geral
O **InstaCard Generator** é uma aplicação web Full-Stack projetada para Pequenas e Médias Empresas (PMEs). O objetivo é permitir que empreendedores gerem cards profissionais para Instagram (Feed, Stories e Carrosséis) utilizando Inteligência Artificial Generativa para criar tanto o visual (imagem) quanto o texto (legenda, hashtags e manchetes).

## 2. Stack Tecnológica

### Frontend
- **Framework:** React 18+ (via Vite)
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS (com suporte a Dark Mode via PostCSS)
- **Ícones:** Lucide React
- **Fontes:** Google Fonts (Inter, Anton, Bebas Neue, Montserrat, etc.)

### Inteligência Artificial (OpenAI)
- **Geração de Texto:** Modelo `gpt-4o-mini` via API `/v1/chat/completions`
- **Geração de Imagens:** Modelo `dall-e-3` via API `/v1/images/generations` com qualidade HD
- **Formato de Imagem:** Base64 (evita problemas de CORS)
- **Formatos suportados pela API:** 1:1 (1024x1024), 9:16 (1024x1792), 16:9 (1792x1024)
- **Nota:** DALL-E 3 não suporta 4:5 nativamente. O app utiliza 1:1 para testes.
- **Prompts Fotorrealistas:** Sistema de geração de prompts otimizado para fotorrealismo com especificações técnicas de câmera, estilo RAW photo, iluminação cinematográfica e detalhes autênticos.

### Backend (Vercel Serverless Functions)
- **`/api/generate-text.js`:** Proxy para API de texto da OpenAI (evita CORS)
- **`/api/generate-image.js`:** Proxy para API de imagens da OpenAI (retorna base64)

### Utilitários
- **Captura de Tela:** `html2canvas` (para converter os componentes DOM em imagens para download)
- **Compactação:** `JSZip` (via CDN) para baixar carrosséis em formato .zip
- **Build Tool:** Vite
- **Deploy:** Vercel

### 3. Estrutura do Projeto

```
/
├── api/                     # Vercel Serverless Functions
│   ├── generate-text.js     # Proxy para API de texto (gpt-4o-mini)
│   └── generate-image.js    # Proxy para API de imagens (dall-e-3)
├── components/              # Componentes React da UI
│   ├── Generator.tsx        # Núcleo da aplicação: controla o fluxo de geração e preview
│   ├── Sidebar.tsx          # Navegação lateral
│   ├── ProfileForm.tsx      # Formulário de cadastro da identidade da marca
│   ├── History.tsx          # Exibição dos cards gerados anteriormente
│   ├── LandingPage.tsx      # Página inicial para usuários não logados
│   └── Logo.tsx             # Componente de logo
├── services/
│   └── geminiService.ts     # Camada de serviço que comunica com as APIs via Vercel
├── hooks/
│   └── useAutoResizeTextarea.ts # Hook para auto-resize de textareas
├── Docs/
│   └── APP_OVERVIEW.md      # Documentação técnica do projeto
├── public/
│   └── favicon.svg          # Ícone do app
├── types.ts                 # Definições de tipos TypeScript globais
├── constants.ts             # Constantes como perfis padrão, tons de voz e formatos
├── App.tsx                  # Componente raiz, gerenciamento de rotas e estado global
├── index.tsx                # Entry point da aplicação
├── index.css                # Estilos base do Tailwind
├── index.html               # Template HTML
├── tailwind.config.js       # Configuração do Tailwind CSS
├── postcss.config.js        # Configuração do PostCSS
├── vite.config.ts           # Configuração do Vite
├── vercel.json              # Configuração do deploy na Vercel
└── env.example              # Exemplo de variáveis de ambiente
```

## 4. Funcionalidades Principais

### A. Modos de Geração (`Generator.tsx`)
1. **Auto (IA):** O usuário fornece apenas um tópico. A IA gera o prompt da imagem e todo o texto.
2. **Descrição (Prompt):** O usuário descreve manualmente como quer a imagem. A IA gera a imagem baseada nisso e o texto baseado no tópico.
3. **Foto (Upload):** O usuário faz upload de uma imagem própria. A IA gera apenas os textos e overlays.

### B. Identidade Visual (`ProfileForm.tsx`)
O app persiste um objeto `BusinessProfile` contendo:
- Nome da empresa e ramo de atividade.
- **Descrição/contexto do negócio** (`description`): Texto usado no System Prompt da IA para contextualizar conteúdo.
- **Website** (`website`): URL de referência para a IA entender identidade e serviços.
- **Slogan** (`slogan`): Frase de efeito incluída nos prompts de IA.
- Cores da marca (Primária/Secundária).
- Logotipo (URL base64 ou externa).
- **Zoom do logo** (`logoScale`): Ajuste de escala do logo dentro do círculo (1 = 100%).
- **Modo de exibição do logo** (`logoDisplayMode`): 'logo-name' (logo + nome) ou 'logo-only' (apenas logo).
- Estilo de texto preferido.

### C. Geração de Carrosséis
O sistema suporta a criação de carrosséis de múltiplos slides.
- Gera um roteiro JSON estruturado via `gpt-4o-mini`.
- Gera múltiplas imagens em paralelo via `dall-e-3`.
- Permite download em lote (ZIP).

### D. Customização Visual
O usuário pode alterar em tempo real no preview:
- **Estilos de Texto:** Moderno, Varejo, Luxo, Viral, Neon, Manual, Minimalista, Selo, Aviso, **Aviso Transparente** (`signTransparent`).
- **Posicionamento do texto:** Topo, Centro, Base e **Split** (título em cima, subtítulo e CTA embaixo).
- **Modo Split – ajuste com o mouse:** Quando o posicionamento Split está selecionado, um botão **"Mover com mouse"** (liga/desliga) permite arrastar o título e o bloco subtítulo+CTA no card. O arraste é vertical e horizontal; as posições são salvas por card (`splitTitleOffsetX/Y`, `splitBottomOffsetX/Y`). Com o modo ligado, o overlay de download no hover fica oculto para não atrapalhar o arraste.
- **Modo Split e estilos:** No posicionamento Split, o texto usa o mesmo estilo selecionado (Moderno, Varejo, Luxo, Viral, etc.); cada estilo define a aparência do bloco do título e do bloco subtítulo+CTA.
- **Posicionamento do Logo:** Topo-esquerda, Topo-direita, Base-esquerda, Base-direita.
- **Modo de exibição do Logo:** Com nome da empresa ou apenas logo.
- **Cores Independentes:** Título, Subtítulo e CTA podem ter cores diferentes.
- **Opções de Cor:** Branco, Preto, Cor da Marca, ou qualquer cor personalizada via paleta Material Design.

### E. Paleta de Cores Material Design
O sistema inclui uma paleta de cores UX/UI completa baseada no Material Design:
- **140 cores** organizadas em 14 categorias (Vermelhos, Rosas, Roxos, Índigos, Azuis, Cianos, Teais, Verdes, Amarelos, Laranjas, Marrons, Cinzas).
- **Preview em tempo real:** Ao passar o mouse sobre uma cor, o texto na imagem muda instantaneamente para visualização.
- **Color picker personalizado:** Para cores que não estão na paleta, o usuário pode usar o seletor de cor nativo.

### F. Edição de Texto Multilinha
Os campos de edição do título (headline) e subtítulo (subHeadline) suportam múltiplas linhas:
- O usuário pode pressionar Enter para criar quebras de linha.
- As quebras são refletidas na ilustração em tempo real.
- Textareas com auto-resize para melhor experiência.

### G. CTA (Call to Action)
O sistema permite adicionar um terceiro campo de texto chamado CTA:
- **Geração por IA:** A IA sugere CTAs como "Saiba Mais", "Compre Agora", "Confira", etc.
- **Editável:** O usuário pode alterar o texto do CTA manualmente.
- **Cor independente:** O CTA possui seletor de cor próprio (Branco, Preto, Marca ou personalizada).
- **Estilos adaptados:** Cada estilo de texto renderiza o CTA de forma única:
  | Estilo | Visual do CTA |
  |--------|---------------|
  | Modern | Botão com borda arredondada |
  | Retail | Badge amarelo com animação |
  | Luxury | Botão elegante com borda fina |
  | Viral | Botão preto sólido |
  | Neon | Botão com efeito glow |
  | Handwritten | Texto sublinhado ondulado |
  | Minimal | Texto com seta → |
  | Badge | Texto dentro do selo |
  | Sign | Botão colorido sólido |

### H. Download de Imagens (Instagram Feed 4:5)
- **Preview:** Exibição em 1:1 (quadrado) para visualização
- **Formato de download:** 1080x1350 pixels (proporção 4:5 ideal para Instagram Feed)
- **Método de conversão:** Crop centralizado - a imagem é recortada para 4:5 sem barras pretas
- **Margens seguras:** Logo e texto posicionados com 8% de margem das bordas
- **Alta qualidade:** Exportação em PNG com scale 2x
- **Carrosséis:** Download em ZIP também aplica o formato 4:5 a todos os slides

## 5. Integração com OpenAI API (`services/geminiService.ts`)

A lógica de IA está centralizada neste serviço, que se comunica via Vercel Serverless Functions para evitar problemas de CORS.

### Fluxo de Requisições
```
Frontend → Vercel Serverless Function → OpenAI API
                    ↓
              Resposta processada
                    ↓
                Frontend
```

### Funções Principais
- **`generateCardText`:** Chama `/api/generate-text` → `gpt-4o-mini` → Retorna JSON com manchetes, legendas, hashtags, prompt de imagem e CTA.
- **`generateCardImage`:** Chama `/api/generate-image` → `dall-e-3` → Retorna imagem em base64.
- **`generateCards`:** Orquestrador que decide se gera um card único ou um carrossel.
- **`regenerateTextOnly`:** Regenera apenas o texto (mane-chetes, subtítulos, CTA, legenda, hashtags) mantendo as imagens existentes. Usado pelo botão "Regenerar Texto".

### Modelos Utilizados
| Função | Modelo | Endpoint | Formato | Qualidade |
|--------|--------|----------|---------|-----------|
| Texto | `gpt-4o-mini` | `/v1/chat/completions` | - | - |
| Imagem | `dall-e-3` | `/v1/images/generations` | 1:1 (1024x1024), 9:16 (1024x1792), 16:9 (1792x1024) | HD |

## 6. Configuração de Ambiente

### Variáveis de Ambiente (Vercel)

| Variável | Descrição | Obrigatória |
|----------|-----------|-------------|
| `OPENAI_API_KEY` | Chave da API OpenAI | ✅ Sim |

### Como Configurar na Vercel
1. Acesse o dashboard do projeto na Vercel
2. Vá em **Settings** → **Environment Variables**
3. Adicione `OPENAI_API_KEY` com sua chave da OpenAI
4. Faça redeploy

### Obter API Key
- Acesse: https://platform.openai.com/api-keys
- Crie uma API Key com acesso aos modelos `gpt-4o-mini` e `dall-e-3`

## 7. Dados e Persistência

Atualmente, o aplicativo opera sem um banco de dados backend tradicional. A persistência é feita via `localStorage` do navegador:
- `instacard_auth`: Estado de login simples (booleano).
- `instacard_profile`: Dados da empresa.
- `instacard_theme`: Preferência de tema (Dark/Light).
- `instacard_generatorState`: Estado do último card criado.

## 8. Deploy

### Vercel (Recomendado)

1. **Via CLI:**
   ```bash
   npm i -g vercel
   vercel login
   vercel
   ```

2. **Via Dashboard:**
   - Importe o repositório do GitHub
   - Configure a variável `OPENAI_API_KEY`
   - Deploy automático!

### Build Local
```bash
npm install
npm run build
npm run preview
```

## 9. Como Atualizar e Manter

### Adicionar novos Estilos de Texto
1. Atualize `types.ts` (`TextStyleId`): adicione o novo ID ao tipo union.
2. Adicione a lógica de renderização em `components/Generator.tsx` (função `renderTextOverlay`): defina `textContent` e, para o modo Split, `splitTitlePart` e `splitBottomPart`.
3. Adicione o botão no array `TEXT_STYLES` com label, icon e value.

### Posicionamento e Modo Split
- Os modos de posição do texto estão em `types.ts` em `GeneratedContent.textPosition` (`'top' | 'center' | 'bottom' | 'split'`).
- No modo Split, os offsets por card estão em `GeneratedContent`: `splitTitleOffsetX`, `splitTitleOffsetY`, `splitBottomOffsetX`, `splitBottomOffsetY` (percentuais). A lógica de arraste e o botão "Mover com mouse" estão em `Generator.tsx` (estado `splitDragEnabled`, `splitDragState`, ref `splitOverlayRef`).

### Customizar a Paleta de Cores
1. Localize o array `COLOR_PALETTE` em `components/Generator.tsx`.
2. Cada sub-array representa uma linha de cores (10 tons do claro ao escuro).
3. As cores estão em formato hexadecimal (`#RRGGBB`).

### Alterar Modelos de IA
1. Vá para `api/generate-text.js` e altere o modelo de texto.
2. Vá para `api/generate-image.js` e altere o modelo de imagem.

### Formato 'reel' (Reels Instagram)
O tipo `CardFormat` inclui `'reel'` (9:16 vertical), embora atualmente os formatos disponíveis na UI sejam Feed, Story e Carrossel. O formato Reel está preparado para uso futuro.

### Modelos Disponíveis na OpenAI
- **Texto:** `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`, `gpt-3.5-turbo`
- **Imagem:** `dall-e-3`, `dall-e-2`

## 10. Problemas Conhecidos / Melhorias Futuras

- ✅ ~~Proxy de Imagens (CORS)~~ - Resolvido usando base64
- ✅ ~~Migração para Vercel~~ - Concluída
- ✅ ~~Qualidade HD para DALL-E 3~~ - Implementado com parâmetro `quality: "hd"`
- ✅ ~~Prompts Fotorrealistas~~ - Sistema aprimorado com especificações técnicas
- ✅ ~~Download 4:5 para Instagram Feed~~ - Imagens redimensionadas para 1080x1350 no download
- ⚠️ **Formato 4:5:** DALL-E 3 não suporta 4:5 nativamente. Usando 1:1 para testes.
- **Autenticação Real:** Implementar Firebase Auth ou Supabase.
- **Histórico Persistente:** Mover o histórico do LocalStorage para um banco de dados.
- **Otimização de Imagens:** Comprimir imagens base64 para reduzir payload.

## 11. Download de Imagens (Instagram Feed 4:5)

O sistema converte automaticamente as imagens para o formato ideal do Instagram Feed:

### Especificações
- **Resolução:** 1080x1350 pixels (proporção 4:5)
- **Preview:** 1:1 (quadrado) para visualização no app
- **Método:** Crop centralizado - a imagem é recortada para 4:5 sem barras pretas
- **Margens seguras:** Logo (8%) e texto (8% px) posicionados internamente
- **Aplicação:** Downloads individuais e carrosséis (ZIP)

### Implementação (Generator.tsx)
```
Função: resizeCanvasToFeed()
- Captura o card via html2canvas em 1:1
- Calcula crop central baseado no aspect ratio 4:5
- Recorta a imagem mantendo proporção sem barras pretas
- Output em PNG de alta qualidade (1080x1350)
```

## 12. Geração de Imagens Fotorrealistas

O sistema de geração de imagens foi aprimorado para produzir resultados mais realistas e profissionais:

### Especificações Técnicas de Câmera
- **Shot Types:** close-up, medium shot, wide shot, establishing shot
- **Lentes:** 35mm, 50mm, 85mm portrait
- **Depth of Field:** shallow DOF com bokeh, deep focus
- **Perspectivas:** eye level, low angle, high angle, bird's eye view

### Estilos de Iluminação por Tom
| Tom | Iluminação | Características |
|-----|------------|-----------------|
| Luxuoso | Golden hour, cinematic bokeh | Magazine cover, shallow DOF |
| Minimalista | Soft diffused, even lighting | Clean backgrounds, no harsh shadows |
| Divertido | Vibrant natural daylight | Warm golden tones, candid moments |
| Urgente | High contrast dramatic | Bold shadows, editorial style |
| Padrão | Natural daylight | Soft shadows, authentic moment |

### Padrões de Prompt (geminiService.ts)
O sistema gera prompts otimizados com:
- **Estilo RAW Photo:** unprocessed, authentic documentary photography
- **Texturas Naturais:** natural skin textures with pores and imperfections
- **Reflexos Realistas:** realistic reflections, subtle grain
- **Bokeh Cinematográfico:** shallow background bokeh, lens flare natural
- **Proibições:** no text, no watermarks, no logos, no overlays

### Modelos de Prompt
1. **Auto (IA):** Gera prompt detalhado incluindo cena, pessoas, objetos, iluminação, specifications técnicas
2. **Descrição:** Enriches o prompt do usuário com atmosfera e qualidade técnica
3. **Fallback:** Prompt genérico com "real people in professional attire, realistic textures"

## 13. Changelog

### v1.6.5 (Março 2026)
- **Correção de Posicionamento e Arraste (Split):** Resolvido bug onde a altura zero do container impedia o arraste e invertia as posições Topo/Base no preview.
- **Ajuste de Margens Seguras:** Margens de texto padronizadas em 8% para garantir que o conteúdo fique dentro da área visível do Instagram Feed (4:5).
- **Posicionamento de Logo:** Margens de logo reduzidas para 4% nos cantos (antes 25% lateral) para evitar sobreposição com o texto principal.
- **Otimização de Renderização:** Removido o `scale(0.85)` do wrapper global do overlay, melhorando a precisão das coordenadas de clique e arraste.

### v1.6.4 (Março 2026)
- **Download 4:5 para Instagram Feed:** Crop centralizado 1080x1350 sem barras pretas
- **Preview 1:1:** Visualização em quadrado, download em 4:5
- **Margens seguras:** Logo e texto com 8% de margem das bordas
- **Carrosséis:** Download em ZIP também aplica o crop 4:5

### v1.6.3 (Março 2026)
- **Download 4:5 para Instagram Feed:** Imagens redimensionadas automaticamente para 1080x1350 ao baixar
- **Carrosséis:** Download em ZIP também aplica o redimensionamento 4:5

### v1.6.2 (Março 2026)
- **Qualidade HD:** Adicionado parâmetro `quality: "hd"` às chamadas DALL-E 3
- **Prompts Fotorrealistas:** Sistema de prompts aprimorado com especificações técnicas de câmera
- **Estilo RAW Photo:** Implementado estilo documentary photography para autenticidade
- **Iluminação Cinematográfica:** Configurações por tom (luxury, minimal, fun, urgent)
- **Fallback Melhorado:** Prompt genérico com pessoas reais e momentos autênticos
- **Carrosséis:** Prompts de carrossel também aprimorados com as mesmas especificações

### v1.6.1 (Março 2026)
- **Teste com formato 1:1:** DALL-E 3 não suporta 4:5 nativamente
- **Formato atual:** 1:1 (1024x1024) para testes de qualidade
- Layout simplificado sem constraints de container

### v1.6.0 (Março 2026)
- **Migração de xAI/Grok para OpenAI:** Atualização completa da API
- **Texto/Legenda:** Novo modelo `gpt-4o-mini` via `/v1/chat/completions`
- **Imagens:** Novo modelo `dall-e-3` via `/v1/images/generations`
- Endpoint unificado: todas as APIs agora usam `api.openai.com`

### v1.5.0 (Março 2026)
- **Atualização de modelos de IA:** Migração para modelos mais recentes da xAI
- **Texto/Legenda:** Novo modelo `grok-4-1-fast-reasoning` via `/v1/chat/completions`
- **Imagens:** Novo modelo `grok-imagine-image` via `/v1/images/generations`
- Endpoint unificado: todas as APIs agora usam `api.x.ai`

### v1.4.0 (Fevereiro 2026)
- **Posicionamento Split:** Novo modo de posicionamento em que o título fica em cima e o subtítulo e o CTA embaixo (quarto botão na barra de posição, ícone de setas vertical).
- **Ajuste de posição com o mouse (Split):** Botão liga/desliga **"Mover com mouse"** (visível apenas quando Split está ativo). Quando ligado, o usuário pode arrastar o título e o bloco subtítulo+CTA no card, em vertical e horizontal; offsets salvos por card (`splitTitleOffsetX/Y`, `splitBottomOffsetX/Y` em `GeneratedContent`).
- **Overlay de download no Split:** Com "Mover com mouse" ligado, o overlay de download que aparece ao passar o mouse sobre o card fica oculto para não interferir no arraste.
- **Modo Split e estilos de texto:** No posicionamento Split, o texto passa a respeitar o estilo selecionado (Moderno, Varejo, Luxo, Viral, Neon, Manual, Minimal, Selo, Aviso); cada estilo define as partes "só título" e "subtítulo+CTA" (`splitTitlePart` / `splitBottomPart` em `renderTextOverlay`).

### v1.3.0 (Fevereiro 2026)
- **Campo CTA (Call to Action):** Novo campo de texto para chamadas de ação
- **Geração de CTA por IA:** A IA sugere CTAs contextualizados automaticamente
- **Cor independente para CTA:** Seletor de cor dedicado para o CTA
- **Cores independentes:** Título, Subtítulo e CTA agora possuem cores independentes
- **Estilos de CTA:** Cada estilo de texto renderiza o CTA de forma única e adaptada
- **Ajuste do efeito Neon:** Redução de 10% no brilho do título para melhor legibilidade
- **UI aprimorada:** Três linhas de seletores de cor (Título, Subtítulo, CTA)

### v1.2.0 (Janeiro 2026)
- **Paleta de Cores Material Design:** 140 cores UX/UI organizadas em 14 categorias
- **Preview de cor em tempo real:** Visualização instantânea ao passar mouse sobre as cores
- **Texto multilinha:** Campos de título e subtítulo agora suportam múltiplas linhas com Enter
- **Quebras de linha na ilustração:** As quebras de linha são exibidas corretamente na imagem
- **Cor personalizada para texto:** Além das cores predefinidas, o usuário pode escolher qualquer cor
- **Estilo Varejo melhorado:** Maior espaçamento entre letras para melhor legibilidade
- **Estilo Aviso ajustado:** Fundo colorido apenas no tamanho do texto, não mais em toda a largura
- **Remoção da sombra adaptativa:** Textos sem sombra automática para maior controle visual
- **Hook useAutoResizeTextarea:** Aplicado aos novos campos de edição

### v1.1.0 (Janeiro 2026)
- Migração completa de Google Gemini para xAI/Grok
- Implementação de Vercel Serverless Functions para evitar CORS
- Geração de imagens via `grok-2-image-1212` (FLUX.1)
- Geração de texto via `grok-3`
- Tailwind CSS via PostCSS (removido CDN)
- Code splitting para otimização de bundle
- Documentação atualizada

### v1.0.0 (Inicial)
- Versão inicial com Google Gemini
- Geração de cards para Feed, Stories e Carrosséis
- Customização visual em tempo real
