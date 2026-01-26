import React, { useState, useEffect } from 'react';
import { Sparkles, Zap, Smartphone, CheckCircle, ArrowRight, Instagram, Image as ImageIcon, Layout, X, Palette, Type, Share2, Heart, MessageCircle, Send, Bookmark, MoreHorizontal, PenTool, Sun, Moon } from 'lucide-react';
import Logo from './Logo';

interface LandingPageProps {
  onLogin: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('instacard_theme')) {
      return localStorage.getItem('instacard_theme') as 'light' | 'dark';
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('instacard_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeInfoModal, setActiveInfoModal] = useState<'privacy' | 'terms' | null>(null);
  const [isLoginMode, setIsLoginMode] = useState(true); // true = Login, false = Signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulação de delay de rede
    setTimeout(() => {
      setIsLoading(false);
      onLogin();
    }, 1500);
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 100; // 80px header + 20px breathing room
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-200">
      {/* Header */}
      <header className="fixed top-0 w-full bg-white/80 dark:bg-slate-950/80 backdrop-blur-md z-40 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <Logo className="w-10 h-10 shadow-lg shadow-blue-500/20 rounded-xl" />
            <span className="font-bold text-2xl tracking-tight text-slate-900 dark:text-white">InstaCard</span>
          </div>
          <nav className="hidden md:flex items-center gap-10 text-base font-medium text-slate-600 dark:text-slate-400">
            <button onClick={() => scrollToSection('como-funciona')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Como Funciona</button>
            <button onClick={() => scrollToSection('vantagens')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Vantagens</button>
            <button onClick={() => scrollToSection('planos')} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Planos</button>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button 
              onClick={() => { setIsLoginMode(true); setShowLoginModal(true); }}
              className="text-base font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-4 py-2 hidden sm:block"
            >
              Entrar
            </button>
            <button 
              onClick={() => { setIsLoginMode(false); setShowLoginModal(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full text-base font-bold shadow-lg shadow-blue-900/20 transition-all hover:scale-105"
            >
              Começar Grátis
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-40 pb-24 px-6 bg-slate-900 text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
            <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
          <div className="space-y-10 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm font-bold uppercase tracking-wider">
              <Sparkles size={14} /> Inteligência Artificial Generativa
            </div>
            <h1 className="text-5xl lg:text-7xl font-black leading-tight tracking-tight">
              Crie Posts de Instagram <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">em Segundos.</span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              O InstaCard Generator cria imagens, legendas, hashtags e designs profissionais para sua empresa automaticamente. Pare de perder horas no Canva.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-6 justify-center lg:justify-start">
              <button 
                onClick={() => { setIsLoginMode(false); setShowLoginModal(true); }}
                className="w-full sm:w-auto px-10 py-5 bg-white text-slate-900 rounded-xl font-bold text-xl hover:bg-blue-50 transition-colors shadow-xl"
              >
                Criar Meu Primeiro Card
              </button>
              <button 
                onClick={() => scrollToSection('como-funciona')}
                className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-base font-medium px-6"
              >
                Ver como funciona <ArrowRight size={18} />
              </button>
            </div>
            <div className="pt-8 flex items-center justify-center lg:justify-start gap-4 text-sm text-slate-500 font-medium">
              <div className="flex -space-x-2">
                 {[1,2,3,4].map(i => <div key={i} className={`w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-700 flex items-center justify-center text-xs`}>User</div>)}
              </div>
              <p className="text-base">+1.000 PMEs usam hoje</p>
            </div>
          </div>

          {/* Visual Mockup - 100% Melhorado */}
          <div className="relative mx-auto lg:ml-auto w-full max-w-[420px] perspective-1000 group">
             {/* Phone Container / App UI */}
             <div className="relative bg-white rounded-[2.5rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] border-8 border-slate-800 rotate-y-6 rotate-z-2 transform transition-transform duration-700 hover:rotate-0 hover:scale-[1.02] overflow-hidden">
                
                {/* Instagram Header Mockup */}
                <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 bg-white">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 to-orange-500 p-[2px]">
                        <div className="w-full h-full bg-white rounded-full p-[2px]">
                          {/* Logo BK Personalizado */}
                          <div className="w-full h-full rounded-full bg-red-600 flex items-center justify-center overflow-hidden">
                             <span className="text-white font-black text-[12px] leading-none transform -rotate-3">BK</span>
                          </div>
                        </div>
                      </div>
                      <div>
                         <p className="text-sm font-bold text-slate-900 leading-none">burger.king.grill</p>
                         <p className="text-xs text-slate-500">São Paulo, SP</p>
                      </div>
                   </div>
                   <MoreHorizontal size={20} className="text-slate-400" />
                </div>

                {/* Main Content (The Generated Card) */}
                <div className="relative aspect-square bg-slate-100 overflow-hidden">
                    <img src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" alt="Burger" className="w-full h-full object-cover" />
                    
                    {/* The Overlay Design Created by App */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex flex-col justify-end items-center pb-8 px-4 text-center">
                       <h2 className="text-white text-4xl font-black drop-shadow-xl tracking-tight mb-1" style={{ textShadow: '2px 2px 0px #000' }}>
                          SABOR SUPREMO
                       </h2>
                       <div className="bg-orange-500 text-white font-bold text-sm px-4 py-1.5 rounded-full shadow-lg transform rotate-[-2deg]">
                          2x1 SÓ HOJE - PEÇA JÁ!
                       </div>
                    </div>
                </div>

                {/* Instagram Actions Mockup */}
                <div className="p-4 bg-white">
                   <div className="flex justify-between items-center mb-3">
                      <div className="flex gap-4">
                         <Heart size={26} className="text-red-500 fill-red-500" />
                         <MessageCircle size={26} className="text-slate-800" />
                         <Send size={26} className="text-slate-800" />
                      </div>
                      <Bookmark size={26} className="text-slate-800" />
                   </div>
                   <p className="text-sm text-slate-900">
                      <span className="font-bold mr-2">burger.king.grill</span>
                      Bateu aquela fome de leão? 🦁🍔 A promoção que você esperava chegou! Marque o @ que vai te pagar esse lanche hoje. #BurgerLovers #Promoção...
                   </p>
                   <p className="text-xs text-slate-400 mt-2 uppercase">Há 2 horas</p>
                </div>

             </div>

             {/* Floating Badge 1 - AI Indicator */}
             <div className="absolute -right-8 top-32 bg-slate-900 text-white p-4 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce border border-slate-700 delay-100">
                 <div className="bg-blue-600 p-2 rounded-lg">
                    <Sparkles size={20} className="text-white" />
                 </div>
                 <div>
                    <p className="text-xs text-slate-400 font-bold uppercase">Gerado por IA</p>
                    <p className="text-sm font-bold">100% Automático</p>
                 </div>
             </div>

             {/* Floating Badge 2 - Success Indicator */}
             <div className="absolute -left-6 bottom-40 bg-white p-4 rounded-2xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.2)] flex items-center gap-3 border border-slate-100">
                 <div className="bg-green-100 p-2 rounded-lg text-green-600">
                    <CheckCircle size={20} />
                 </div>
                 <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Resultado</p>
                    <p className="text-sm font-bold text-slate-900">Post Pronto!</p>
                 </div>
             </div>

          </div>
        </div>
      </section>

      {/* NEW SECTION: 3 Ways to Create */}
      <section className="py-20 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
           <div className="text-center mb-16">
              <span className="text-blue-600 dark:text-blue-400 font-bold tracking-wider uppercase text-sm">Versatilidade Total</span>
              <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mt-2">3 Formas de Criar</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xl mt-4 max-w-2xl mx-auto">Escolha o método que melhor se adapta à sua necessidade no momento.</p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature 1: Tópico */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] p-10 hover:bg-blue-50 dark:hover:bg-blue-900/40 transition-colors group cursor-default border border-slate-100 dark:border-slate-800 hover:border-blue-100 dark:hover:border-blue-800">
                 <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl shadow-sm flex items-center justify-center text-blue-600 mb-8 group-hover:scale-110 transition-transform">
                    <Sparkles size={32} />
                 </div>
                 <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">1. Apenas o Tópico</h3>
                 <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-lg">
                    Sem ideias? Digite o tema (ex: "Promoção de Natal") e a IA gera a imagem, o texto persuasivo e o design do zero.
                 </p>
              </div>

              {/* Feature 2: Descrição Visual */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] p-10 hover:bg-purple-50 dark:hover:bg-purple-900/40 transition-colors group cursor-default border border-slate-100 dark:border-slate-800 hover:border-purple-100 dark:hover:border-purple-800">
                 <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl shadow-sm flex items-center justify-center text-purple-600 mb-8 group-hover:scale-110 transition-transform">
                    <PenTool size={32} />
                 </div>
                 <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">2. Descrição Visual</h3>
                 <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-lg">
                    Quer algo específico? Descreva a cena (ex: "Um mecânico sorrindo com iluminação dramática") e a IA cria a foto para você.
                 </p>
              </div>

              {/* Feature 3: Upload */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] p-10 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 transition-colors group cursor-default border border-slate-100 dark:border-slate-800 hover:border-emerald-100 dark:hover:border-emerald-800">
                 <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl shadow-sm flex items-center justify-center text-emerald-600 mb-8 group-hover:scale-110 transition-transform">
                    <ImageIcon size={32} />
                 </div>
                 <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">3. Sua Própria Foto</h3>
                 <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-lg">
                    Já tem a foto do produto? Faça o upload e a IA cria instantaneamente o design profissional, o título chamativo e a legenda viral.
                 </p>
              </div>
           </div>
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="py-32 px-6 relative overflow-hidden bg-white dark:bg-slate-950">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:20px_20px] opacity-50 dark:opacity-20"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-blue-100/50 dark:bg-blue-900/20 blur-[100px] rounded-full pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-24 max-w-3xl mx-auto">
             <div className="inline-block px-5 py-2 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 font-bold text-base mb-6 border border-blue-100 dark:border-blue-900">
                Simples e Poderoso
             </div>
             <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white mb-8 tracking-tight">Fluxo de Trabalho Inteligente</h2>
             <p className="text-xl md:text-2xl text-slate-500 dark:text-slate-400 leading-relaxed">
                Nossa inteligência artificial cuida de tudo: desde a escolha das cores baseada na sua marca até a redação da legenda persuasiva.
             </p>
          </div>

          {/* Steps Container */}
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16">
             
             {/* Connecting Line (Desktop Only) */}
             <div className="hidden md:block absolute top-16 left-[16%] right-[16%] h-0.5 border-t-2 border-dashed border-slate-200 dark:border-slate-800 z-0"></div>

             {[
               { 
                 icon: <Palette className="text-white" size={36} />, 
                 color: "from-pink-500 to-rose-500",
                 shadow: "shadow-pink-500/30",
                 step: "01",
                 title: 'Perfil da Marca', 
                 desc: 'Cadastre sua logo, cores e tom de voz. O sistema aprende a identidade visual da sua empresa instantaneamente.' 
               },
               { 
                 icon: <Sparkles className="text-white" size={36} />, 
                 color: "from-blue-500 to-indigo-600",
                 shadow: "shadow-blue-500/30",
                 step: "02",
                 title: 'Gere com IA', 
                 desc: 'Utilize um dos 3 métodos de criação acima. A IA processa e entrega o resultado em segundos.' 
               },
               { 
                 icon: <Share2 className="text-white" size={36} />, 
                 color: "from-green-500 to-emerald-600",
                 shadow: "shadow-green-500/30",
                 step: "03",
                 title: 'Publique', 
                 desc: 'Baixe a imagem em alta resolução pronta para o Instagram e copie as hashtags virais geradas para você.' 
               }
             ].map((step, idx) => (
               <div key={idx} className="relative z-10 flex flex-col items-center text-center group">
                  
                  {/* Icon Card */}
                  <div className={`w-32 h-32 rounded-[2rem] bg-gradient-to-br ${step.color} flex items-center justify-center mb-10 shadow-2xl ${step.shadow} group-hover:scale-110 group-hover:-translate-y-2 transition-all duration-300 relative`}>
                     {step.icon}
                     <div className="absolute -top-4 -right-4 w-10 h-10 bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-full flex items-center justify-center text-sm font-bold text-slate-700 dark:text-slate-200 shadow-sm">
                        {step.step}
                     </div>
                  </div>

                  {/* Content Card */}
                  <div className="bg-white dark:bg-slate-900 p-10 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-black/20 hover:shadow-2xl transition-shadow w-full h-full relative overflow-hidden">
                     <div className={`absolute top-0 left-0 w-full h-2 bg-gradient-to-r ${step.color}`}></div>
                     <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{step.title}</h3>
                     <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-lg">{step.desc}</p>
                  </div>
               </div>
             ))}
          </div>
        </div>
      </section>

      {/* Vantagens */}
      <section id="vantagens" className="py-32 px-6 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
         <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <div>
               <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-10 leading-tight">Produtividade Máxima para sua Equipe</h2>
               <div className="space-y-8">
                  {[
                    { title: 'Economia de Tempo', desc: 'O que levava 1 hora no designer agora leva 30 segundos.' },
                    { title: 'Qualidade Consistente', desc: 'Mantenha a identidade visual da marca em todos os posts.' },
                    { title: 'Criatividade Infinita', desc: 'Nunca mais tenha bloqueio criativo para legendas ou ideias.' },
                    { title: 'Mobile First', desc: 'Crie posts direto do seu celular, onde você estiver.' }
                  ].map((item, idx) => (
                    <div key={idx} className="flex gap-6">
                       <div className="mt-1 bg-blue-100 dark:bg-blue-900/50 p-2 rounded-full text-blue-600 dark:text-blue-400 h-fit">
                          <CheckCircle size={24} />
                       </div>
                       <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-xl md:text-2xl mb-2">{item.title}</h4>
                          <p className="text-base md:text-lg text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                       </div>
                    </div>
                  ))}
               </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-800/50 p-8 rounded-3xl shadow-sm space-y-6 translate-y-12">
                   <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/50 rounded-full flex items-center justify-center text-orange-600 dark:text-orange-400"><Zap size={32} /></div>
                   <h3 className="font-bold text-5xl md:text-6xl text-slate-900 dark:text-white">10x</h3>
                   <p className="text-slate-500 dark:text-slate-400 text-lg">Mais rápido que designers tradicionais</p>
                </div>
                <div className="bg-white dark:bg-slate-800/50 p-8 rounded-3xl shadow-sm space-y-6">
                   <div className="w-16 h-16 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center text-green-600 dark:text-green-400"><Smartphone size={32} /></div>
                   <h3 className="font-bold text-5xl md:text-6xl text-slate-900 dark:text-white">100%</h3>
                   <p className="text-slate-500 dark:text-slate-400 text-lg">Otimizado para Telas de Celular</p>
                </div>
            </div>
         </div>
      </section>

      {/* Pricing */}
      <section id="planos" className="py-32 px-6 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
             <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">Escolha seu Plano</h2>
             <p className="text-slate-500 dark:text-slate-400 text-xl md:text-2xl">Comece grátis e escale conforme sua empresa cresce.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 max-w-6xl mx-auto">
             {/* Free Plan (Trial) */}
             <div className="border border-slate-200 dark:border-slate-800 rounded-[2rem] p-10 hover:border-blue-200 dark:hover:border-blue-800 transition-colors relative flex flex-col">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Teste Grátis</h3>
                <div className="my-6">
                   <span className="text-5xl font-black text-slate-900 dark:text-white">R$ 0</span>
                   <span className="text-slate-500 dark:text-slate-400 text-lg">/7 dias</span>
                </div>
                <p className="text-base text-slate-500 dark:text-slate-400 mb-8">Teste todas as funcionalidades Pro.</p>
                <button onClick={() => { setIsLoginMode(false); setShowLoginModal(true); }} className="w-full py-4 rounded-xl border-2 border-slate-900 dark:border-slate-200 text-slate-900 dark:text-slate-200 font-bold text-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Começar Grátis</button>
                <div className="mt-10 space-y-5 text-base text-slate-600 dark:text-slate-300">
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> 3 Gerações / dia</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Todos os Modelos (Feed/Story)</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Alta Resolução (4K)</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Com Marca d'água</p>
                </div>
             </div>

             {/* Pro Plan */}
             <div className="bg-slate-900 dark:bg-slate-800 rounded-[2rem] p-10 shadow-2xl relative transform md:-translate-y-6 flex flex-col">
                <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-sm font-bold px-4 py-2 rounded-bl-2xl rounded-tr-[1.8rem]">MAIS POPULAR</div>
                <h3 className="text-xl font-bold text-white">Profissional</h3>
                <div className="my-6">
                   <span className="text-5xl font-black text-white">R$ 29,90</span>
                   <span className="text-slate-400 text-lg">/mês</span>
                </div>
                <p className="text-base text-slate-400 mb-8">Para empresas que postam todo dia.</p>
                <button onClick={() => { setIsLoginMode(false); setShowLoginModal(true); }} className="w-full py-4 rounded-xl bg-blue-600 text-white font-bold text-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-900/50">Assinar Agora</button>
                <div className="mt-10 space-y-5 text-base text-slate-300">
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-blue-400" /> 100 Gerações / dia</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-blue-400" /> Todos os Modelos (Feed/Story)</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-blue-400" /> Alta Resolução (4K)</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-blue-400" /> Sem Marca d'água</p>
                </div>
             </div>

             {/* Enterprise */}
             <div className="border border-slate-200 dark:border-slate-800 rounded-[2rem] p-10 hover:border-blue-200 dark:hover:border-blue-800 transition-colors relative flex flex-col">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Agência</h3>
                <div className="my-6">
                   <span className="text-5xl font-black text-slate-900 dark:text-white">R$ 99,90</span>
                   <span className="text-slate-500 dark:text-slate-400 text-lg">/mês</span>
                </div>
                <p className="text-base text-slate-500 dark:text-slate-400 mb-8">Para gestão de múltiplas marcas.</p>
                <button onClick={() => { setIsLoginMode(false); setShowLoginModal(true); }} className="w-full py-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Falar com Vendas</button>
                <div className="mt-10 space-y-5 text-base text-slate-600 dark:text-slate-300">
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Gerações Ilimitadas</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Múltiplos Perfis de Empresa</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> API Access</p>
                   <p className="flex items-center gap-3"><CheckCircle size={20} className="text-slate-400" /> Suporte Prioritário</p>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-16 px-6 border-t border-slate-800 text-base">
         <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3">
               <Logo className="w-8 h-8 rounded-lg" />
               <span className="font-bold text-white text-xl">InstaCard</span>
            </div>
            <div>
               © 2024 InstaCard Generator. Todos os direitos reservados.
            </div>
            <div className="flex gap-8">
               <button onClick={() => setActiveInfoModal('privacy')} className="hover:text-white transition-colors">Privacidade</button>
               <button onClick={() => setActiveInfoModal('terms')} className="hover:text-white transition-colors">Termos</button>
               <a href="mailto:instacard@gmail.com" className="hover:text-white transition-colors">Contato</a>
            </div>
         </div>
      </footer>

      {/* Login Modal Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowLoginModal(false)}></div>
           <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-lg p-10 relative z-10 animate-in fade-in zoom-in duration-300 border dark:border-slate-800">
              <button onClick={() => setShowLoginModal(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                 <X size={28} />
              </button>
              
              <div className="text-center mb-10">
                 <div className="w-16 h-16 mx-auto mb-6">
                    <Logo className="w-full h-full rounded-2xl shadow-lg shadow-blue-500/30" />
                 </div>
                 <h2 className="text-3xl font-bold text-slate-900 dark:text-white">{isLoginMode ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
                 <p className="text-slate-500 dark:text-slate-400 text-lg mt-2">{isLoginMode ? 'Entre para continuar criando' : 'Comece a gerar cards em segundos'}</p>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-6">
                 <div>
                    <label className="block text-base font-medium text-slate-700 dark:text-slate-300 mb-2">Email</label>
                    <input 
                      type="email" 
                      required 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-5 py-4 rounded-xl border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none text-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200" 
                      placeholder="seu@email.com"
                    />
                 </div>
                 <div>
                    <label className="block text-base font-medium text-slate-700 dark:text-slate-300 mb-2">Senha</label>
                    <input 
                      type="password" 
                      required 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-5 py-4 rounded-xl border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none text-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200" 
                      placeholder="••••••••"
                    />
                 </div>
                 
                 <button 
                   type="submit" 
                   disabled={isLoading}
                   className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-900/20 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-3"
                 >
                   {isLoading ? (
                     <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                   ) : (
                     isLoginMode ? 'Entrar' : 'Criar Conta Grátis'
                   )}
                 </button>
              </form>

              <div className="mt-8 text-center text-base text-slate-500 dark:text-slate-400">
                 {isLoginMode ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
                 <button onClick={() => setIsLoginMode(!isLoginMode)} className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
                    {isLoginMode ? 'Cadastre-se' : 'Fazer Login'}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Info Modal Overlay (Privacy/Terms) */}
      {activeInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setActiveInfoModal(null)}></div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl p-8 relative z-10 max-h-[80vh] overflow-y-auto animate-in fade-in zoom-in duration-200 border dark:border-slate-800">
                <button onClick={() => setActiveInfoModal(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <X size={24} />
                </button>
                
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
                    {activeInfoModal === 'privacy' ? 'Política de Privacidade' : 'Termos de Uso'}
                </h2>
                
                <div className="prose prose-slate dark:prose-invert text-slate-600 dark:text-slate-300 max-w-none">
                    {activeInfoModal === 'privacy' ? (
                        <>
                            <p className="mb-4">A sua privacidade é importante para nós. É política do InstaCard Generator respeitar a sua privacidade em relação a qualquer informação sua que possamos coletar no site InstaCard Generator.</p>
                            <h3 className="font-bold text-slate-800 dark:text-slate-100 mt-4 mb-2">Coleta de Dados</h3>
                            <p className="mb-4">Solicitamos informações pessoais apenas quando realmente precisamos delas para lhe fornecer um serviço. Fazemo-lo por meios justos e legais, com o seu conhecimento e consentimento. Também informamos por que estamos coletando e como será usado.</p>
                            <h3 className="font-bold text-slate-800 dark:text-slate-100 mt-4 mb-2">Uso de Dados</h3>
                            <p className="mb-4">Apenas retemos as informações coletadas pelo tempo necessário para fornecer o serviço solicitado. Quando armazenamos dados, protegemos dentro de meios comercialmente aceitáveis para evitar perdas e roubos, bem como acesso, divulgação, cópia, uso ou modificação não autorizados.</p>
                            <p>Não compartilhamos informações de identificação pessoal publicamente ou com terceiros, exceto quando exigido por lei.</p>
                        </>
                    ) : (
                        <>
                            <p className="mb-4">Ao acessar ao site InstaCard Generator, concorda em cumprir estes termos de serviço, todas as leis e regulamentos aplicáveis e concorda que é responsável pelo cumprimento de todas as leis locais aplicáveis.</p>
                            <h3 className="font-bold text-slate-800 dark:text-slate-100 mt-4 mb-2">Uso de Licença</h3>
                            <p className="mb-4">É concedida permissão para baixar temporariamente uma cópia dos materiais (informações ou software) no site InstaCard Generator, apenas para visualização transitória pessoal e não comercial.</p>
                            <h3 className="font-bold text-slate-800 dark:text-slate-100 mt-4 mb-2">Isenção de responsabilidade</h3>
                            <p className="mb-4">Os materiais no site da InstaCard Generator são fornecidos 'como estão'. InstaCard Generator não oferece garantias, expressas ou implícitas, e, por este meio, isenta e nega todas as outras garantias, incluindo, sem limitação, garantias implícitas ou condições de comercialização, adequação a um fim específico ou não violação de propriedade intelectual ou outra violação de direitos.</p>
                        </>
                    )}
                </div>
                
                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <button onClick={() => setActiveInfoModal(null)} className="px-6 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors font-medium">
                        Fechar
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;