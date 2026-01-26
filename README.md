# InstaCard Generator 🎨

Gerador de cards profissionais para Instagram usando IA (Google Gemini). Crie posts para Feed, Stories e Carrosséis com textos e imagens gerados automaticamente.

## 🚀 Deploy na Vercel

### Opção 1: Deploy com um clique

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/seu-usuario/instacard-generator)

### Opção 2: Deploy manual via CLI

1. **Instale a Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Faça login na Vercel:**
   ```bash
   vercel login
   ```

3. **Deploy:**
   ```bash
   vercel
   ```

### Configuração das Variáveis de Ambiente na Vercel

Após o deploy, vá em **Settings > Environment Variables** no dashboard da Vercel e adicione:

| Variável | Descrição | Obrigatória |
|----------|-----------|-------------|
| `API_KEY` | Chave da API do Google Gemini | ✅ Sim |
| `XAI_API_KEY` | Chave da API xAI (para chat) | ❌ Opcional |

> 💡 Obtenha sua chave do Gemini em: https://aistudio.google.com/app/apikey

## 💻 Desenvolvimento Local

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### Instalação

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/seu-usuario/instacard-generator.git
   cd instacard-generator
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**
   
   Crie um arquivo `.env.local` na raiz do projeto:
   ```env
   API_KEY=sua_chave_api_gemini_aqui
   XAI_API_KEY=sua_chave_xai_aqui  # opcional
   ```

4. **Execute o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

5. **Acesse no navegador:**
   ```
   http://localhost:5173
   ```

## 🏗️ Build para Produção

```bash
npm run build
npm run preview  # para testar o build localmente
```

## 📁 Estrutura do Projeto

```
├── api/                 # Serverless Functions (Vercel)
│   └── chat.js          # Endpoint para chat com xAI
├── components/          # Componentes React
│   ├── Generator.tsx    # Gerador de cards
│   ├── ProfileForm.tsx  # Formulário de perfil
│   ├── Sidebar.tsx      # Navegação lateral
│   └── ...
├── services/
│   └── geminiService.ts # Integração com Google Gemini
├── hooks/               # React Hooks customizados
├── types.ts             # Definições TypeScript
├── constants.ts         # Constantes do app
├── App.tsx              # Componente raiz
├── index.tsx            # Entry point
└── index.html           # HTML template
```

## 🎯 Funcionalidades

- **Modos de Geração:**
  - 🤖 **Auto (IA):** IA gera tudo automaticamente
  - 📝 **Descrição:** Você descreve a imagem
  - 📷 **Foto:** Upload de imagem própria

- **Formatos Suportados:**
  - 📱 Feed (1:1)
  - 📲 Stories (9:16)
  - 🎠 Carrossel (múltiplos slides)

- **Customização Visual:**
  - 9 estilos de texto
  - Posicionamento flexível
  - Cores da marca

## 🛠️ Stack Tecnológica

- **Frontend:** React 18 + TypeScript + Vite
- **Estilização:** Tailwind CSS
- **IA:** Google Gemini (texto + imagem)
- **Ícones:** Lucide React
- **Deploy:** Vercel

## 📄 Licença

MIT © 2024
