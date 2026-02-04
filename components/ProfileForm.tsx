import React, { useState, useEffect, useRef } from 'react';
import { BusinessProfile } from '../types';
import { Save, Upload, Palette, Info, CheckCircle, Link, Mic } from 'lucide-react';
import useAutoResizeTextarea from '../hooks/useAutoResizeTextarea';

interface ProfileFormProps {
  profile: BusinessProfile;
  onSave: (profile: BusinessProfile) => void;
}

const PRESET_COLORS = [
  "#2563EB", // Blue
  "#DC2626", // Red
  "#EA580C", // Orange
  "#D97706", // Amber
  "#16A34A", // Green
  "#0D9488", // Teal
  "#0891B2", // Cyan
  "#4F46E5", // Indigo
  "#7C3AED", // Violet
  "#DB2777", // Pink
  "#E11D48", // Rose
  "#0F172A", // Slate/Dark
];

const ProfileForm: React.FC<ProfileFormProps> = ({ profile, onSave }) => {
  const [formData, setFormData] = useState<BusinessProfile>(profile);
  const [message, setMessage] = useState<string>('');
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useAutoResizeTextarea(descriptionRef, formData.description || '');

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleColorChange = (field: 'primaryColor' | 'secondaryColor', color: string) => {
    setFormData(prev => ({ ...prev, [field]: color }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...formData, logoScale: formData.logoScale ?? 1 });
    setMessage('Perfil salvo com sucesso!');
    setTimeout(() => setMessage(''), 3000);
  };

  const ColorPicker = ({ label, field, value }: { label: string, field: 'primaryColor' | 'secondaryColor', value: string }) => (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
        <Palette size={16} className="text-slate-400" />
        {label}
      </label>
      <div className="flex flex-wrap gap-3 items-center">
        {/* Presets */}
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => handleColorChange(field, color)}
            className={`w-8 h-8 rounded-full shadow-sm transition-all duration-200 border-2 ${
              value.toLowerCase() === color.toLowerCase() 
                ? 'border-slate-800 dark:border-slate-200 scale-110 ring-2 ring-slate-200 dark:ring-slate-700' 
                : 'border-white dark:border-slate-800 hover:scale-110'
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Selecionar cor ${color}`}
          />
        ))}
        
        {/* Custom Picker (Hidden Input style) */}
        <div className="relative group ml-2">
          <input
            type="color"
            value={value}
            onChange={(e) => handleColorChange(field, e.target.value)}
            className="w-10 h-10 rounded-full overflow-hidden cursor-pointer border-0 p-0 absolute opacity-0"
            title="Cor Personalizada"
          />
          <div 
             className="w-10 h-10 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400 group-hover:border-blue-400 group-hover:text-blue-500 transition-colors bg-white dark:bg-slate-800"
             style={{ backgroundColor: PRESET_COLORS.includes(value.toUpperCase()) ? '' : value }}
          >
             {!PRESET_COLORS.includes(value.toUpperCase()) ? '' : <span className="text-lg">+</span>}
          </div>
        </div>
      </div>
      <div className="mt-2 text-xs text-slate-400 dark:text-slate-500">
         Cor selecionada: <span className="uppercase font-mono">{value}</span>
      </div>
    </div>
  );

  return (
    <>
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Perfil da Empresa</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Nome da Empresa</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ex: Auto Center Silva"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-slate-900 dark:text-slate-200"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Ramo de Atividade</label>
                <input
                  type="text"
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  placeholder="Ex: Oficina Mecânica, Varejo, Estética..."
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-slate-900 dark:text-slate-200"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Slogan / Frase de Efeito</label>
                <div className="relative">
                  <Mic size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    name="slogan"
                    value={formData.slogan || ''}
                    onChange={handleChange}
                    placeholder="Ex: Qualidade e confiança"
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-slate-900 dark:text-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Site da Empresa</label>
                <div className="relative">
                  <Link size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="url"
                    name="website"
                    value={formData.website || ''}
                    onChange={handleChange}
                    placeholder="https://suaempresa.com.br"
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-slate-900 dark:text-slate-200"
                  />
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                Contexto da Empresa <span className="text-red-500">*</span>
                <div className="group relative">
                  <Info size={14} className="text-slate-400 cursor-help" />
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded shadow-lg z-10 leading-relaxed">
                    Fundamental para a IA! Descreva seus diferenciais, público-alvo e estilo. Quanto mais detalhes, mais exclusivos serão seus posts.
                  </div>
                </div>
              </label>
              <textarea
                ref={descriptionRef}
                name="description"
                value={formData.description || ''}
                onChange={handleChange}
                placeholder="Ex: Somos especializados em funilaria e pintura de carros clássicos, com foco em restauração de alta qualidade. Nosso público ama nostalgia e perfeição."
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none min-h-[80px] overflow-hidden text-slate-900 dark:text-slate-200"
                required
              />
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-xl space-y-6">
               <ColorPicker label="Cor da Marca (Primária)" field="primaryColor" value={formData.primaryColor} />
               <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
               <ColorPicker label="Cor da Marca (Secundária)" field="secondaryColor" value={formData.secondaryColor} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Logotipo</label>
              <div className="flex items-start gap-6 flex-wrap">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center bg-slate-100/50 dark:bg-slate-800/50 relative group hover:border-blue-400 transition-colors shrink-0">
                  {formData.logoUrl ? (
                    <div className="w-full h-full flex items-center justify-center overflow-hidden">
                      <img
                        src={formData.logoUrl}
                        alt="Logo"
                        className="w-full h-full object-cover"
                        style={{ transform: `scale(${formData.logoScale ?? 1})` }}
                      />
                    </div>
                  ) : (
                    <span className="text-slate-400 text-xs text-center px-2">Sem Logo</span>
                  )}
                </div>
                <div className="flex flex-col gap-3 flex-1 min-w-[200px]">
                  <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg transition-colors shadow-sm font-medium w-fit">
                    <Upload size={18} />
                    Carregar Imagem
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {formData.logoUrl && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ajustar zoom do logo</label>
                      <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.1}
                        value={formData.logoScale ?? 1}
                        onChange={(e) => setFormData(prev => ({ ...prev, logoScale: Number(e.target.value) }))}
                        className="w-full h-2 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-blue-600"
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400">{Math.round((formData.logoScale ?? 1) * 100)}%</span>
                    </div>
                  )}
                  <span className="text-xs text-slate-500 dark:text-slate-400">Recomendado: PNG com fundo transparente. O logo será exibido em círculo (avatar).</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                <Save size={18} />
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Confirmation Toast */}
      {message && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-3 bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl shadow-slate-900/20 border border-slate-700">
            <CheckCircle size={20} className="text-green-400" />
            <span className="font-medium text-base">{message}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfileForm;