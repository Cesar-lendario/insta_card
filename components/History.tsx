import React from 'react';
import { GeneratedContent } from '../types';
import { Download, Calendar, Copy } from 'lucide-react';

interface HistoryProps {
  items: GeneratedContent[];
}

const History: React.FC<HistoryProps> = ({ items }) => {
  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">Sem histórico ainda</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Comece a gerar cards para vê-los aqui.</p>
      </div>
    );
  }

  const handleDownload = (item: GeneratedContent) => {
    const link = document.createElement('a');
    link.href = item.imageUrl;
    link.download = `instacard-history-${item.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopy = (item: GeneratedContent) => {
      const fullText = `${item.caption}\n\n${item.hashtags.join(' ')}`;
      navigator.clipboard.writeText(fullText);
      alert("Legenda copiada!");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <div key={item.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden group hover:shadow-md transition-shadow">
          <div className="relative aspect-square overflow-hidden bg-slate-900">
            <img 
              src={item.imageUrl} 
              alt="Generated Content" 
              className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${item.format === 'story' ? 'object-contain' : ''}`} 
            />
            
            {/* Visual Overlay for History - Simulates the card look */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                <h3 className="text-white font-bold text-lg leading-tight drop-shadow-md line-clamp-2">
                    {item.headline}
                </h3>
                {item.subHeadline && (
                    <p className="text-white/90 text-xs font-medium mt-1 drop-shadow-md line-clamp-1">
                        {item.subHeadline}
                    </p>
                )}
            </div>

            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 z-10">
                <button 
                  onClick={() => handleDownload(item)}
                  className="bg-white text-slate-900 p-2 rounded-full hover:bg-blue-50"
                  title="Baixar Imagem Original"
                >
                  <Download size={20} />
                </button>
                <button 
                  onClick={() => handleCopy(item)}
                  className="bg-white text-slate-900 p-2 rounded-full hover:bg-blue-50"
                  title="Copiar Legenda"
                >
                  <Copy size={20} />
                </button>
            </div>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500 mb-2">
              <Calendar size={12} />
              <span>{new Date(item.timestamp).toLocaleDateString()}</span>
              <span className="uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-bold text-[10px] tracking-wide">
                {item.format}
              </span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-sm line-clamp-2 mb-2 font-medium">
              {item.caption}
            </p>
            <div className="flex flex-wrap gap-1 h-6 overflow-hidden">
                {item.hashtags.slice(0, 3).map(t => (
                    <span key={t} className="text-xs text-blue-500 dark:text-blue-400">{t}</span>
                ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default History;