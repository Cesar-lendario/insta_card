import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ProfileForm from './components/ProfileForm';
import Generator from './components/Generator';
import LandingPage from './components/LandingPage';
import { BusinessProfile, GeneratorState } from './types';
import { DEFAULT_PROFILE, TONES, LANGUAGES } from './constants';
import { ArrowRight } from 'lucide-react';

const initialGeneratorState: GeneratorState = {
  mode: 'ai',
  topic: '',
  customImagePrompt: '',
  format: 'feed',
  carouselSlidesCount: 3,
  tone: TONES[0],
  language: LANGUAGES[0].id,
  isGenerating: false,
  isTextGenerating: false,
  result: null,
  errorMsg: null,
  uploadedImage: null,
  editableHeadline: '',
  editableSubHeadline: '',
  editableCta: '',
  editableCaption: '',
  textColor: 'white',
  subHeadlineColor: 'white',
  ctaColor: 'white',
  textPosition: 'bottom',
  textStyle: 'modern',
  logoPosition: 'top-left',
  logoDisplayMode: 'logo-name',
};


const App: React.FC = () => {
  /**
   * Carrega o estado do gerador do localStorage.
   * Se um card foi salvo anteriormente, restaura-o, mas limpa o campo do tópico
   * para facilitar a criação de um novo card.
   */
  const loadAndResetGeneratorState = (): GeneratorState => {
    try {
      const saved = localStorage.getItem('instacard_generatorState');
       if (saved) {
        const parsedState = JSON.parse(saved);
        // Only restore if there was a result.
        if (parsedState.result) {
            return { 
              ...initialGeneratorState, // Start with defaults to ensure new fields are present
              ...parsedState, 
              topic: '', // Reset main topic field as requested
              isGenerating: false, 
              isTextGenerating: false 
            };
        }
      }
      return initialGeneratorState;
    } catch (e) {
      console.warn("Failed to load generator state from storage", e);
      return initialGeneratorState;
    }
  };

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('instacard_theme')) {
      return localStorage.getItem('instacard_theme') as 'light' | 'dark';
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  // Persisted State
  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_PROFILE);

  // Generator State - Now persisted
  const [generatorState, setGeneratorState] = useState<GeneratorState>(loadAndResetGeneratorState);


  // Check for auth status and load profile on initial mount
  useEffect(() => {
    const authStatus = localStorage.getItem('instacard_auth');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
    }

    try {
      const savedProfile = localStorage.getItem('instacard_profile');
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }
    } catch (e) {
      console.warn("Failed to load profile from storage", e);
    }
  }, []);

  // Effect to apply theme class and save preference
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('instacard_theme', theme);
  }, [theme]);


  // Effects to save state to localStorage
  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      localStorage.setItem('instacard_profile', JSON.stringify(profile));
    } catch (e) {
      console.error("Profile storage failed", e);
    }
  }, [profile, isAuthenticated]);
  
  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      // Only save generator state if there's a result to show next time.
      if (generatorState.result && generatorState.result.length > 0) {
        localStorage.setItem('instacard_generatorState', JSON.stringify(generatorState));
      }
    } catch (e) {
      console.error("Generator state storage failed", e);
    }
  }, [generatorState, isAuthenticated]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem('instacard_auth', 'true');
    // Recarrega o estado do gerador para limpar o campo de tópico ao fazer login.
    // Isso corrige o caso em que o usuário faz logout e login novamente na mesma sessão.
    setGeneratorState(loadAndResetGeneratorState());
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    // Remove only the authentication flag. Profile data is kept for the next login.
    localStorage.removeItem('instacard_auth');
    setCurrentView('dashboard');
  };

  const handleProfileSave = (newProfile: BusinessProfile) => {
    setProfile(newProfile);
  };

  // Helper to check if profile is ready
  const isProfileComplete = Boolean(profile.name && profile.industry);

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              <h1 className="text-3xl font-bold mb-2">Bem-vindo(a){profile.name ? `, ${profile.name}` : ', Empreendedor'}!</h1>
              <p className="text-blue-100 dark:text-blue-200 max-w-xl text-lg">
                {isProfileComplete 
                  ? `Pronto para criar conteúdo incrível para ${profile.name} hoje?`
                  : "Vamos começar configurando a identidade visual da sua marca."}
              </p>
              <button 
                onClick={() => setCurrentView(isProfileComplete ? 'generate' : 'profile')}
                className="mt-6 bg-white text-blue-600 px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-blue-50 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
              >
                {isProfileComplete ? 'Criar Novo Card' : 'Configurar Perfil Primeiro'}
                {!isProfileComplete && <ArrowRight size={18} />}
              </button>
            </div>
          </div>
        );
      case 'generate':
        return <Generator profile={profile} generatorState={generatorState} setGeneratorState={setGeneratorState} />;
      case 'profile':
        return <ProfileForm profile={profile} onSave={handleProfileSave} />;
      default:
        return <div>Página não encontrada</div>;
    }
  };

  // If not authenticated, show Landing Page
  if (!isAuthenticated) {
    return <LandingPage onLogin={handleLogin} />;
  }

  // If authenticated, show Dashboard App
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex text-slate-900 dark:text-slate-200">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        onLogout={handleLogout} 
        isProfileComplete={isProfileComplete}
        theme={theme}
        setTheme={setTheme}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed(c => !c)}
      />
      
      <main className={`flex-1 ml-0 p-4 md:p-8 pt-20 md:pt-8 overflow-y-auto h-screen transition-all duration-300 ${sidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <div className="max-w-6xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;