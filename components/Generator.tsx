import React, { useState, useRef, useEffect } from 'react';
import { BusinessProfile, GeneratedContent, GeneratorState, TextStyleId } from '../types';
import { FORMATS, TONES, LANGUAGES } from '../constants';
import { generateCards, generateCardText, regenerateTextOnly, getDefaultTextStyle } from '../services/geminiService';
import { Sparkles, Download, Copy, RefreshCw, Share2, Type, Palette, Pencil, Image as ImageIcon, Upload, X, PenTool, ArrowUpToLine, ArrowDownToLine, AlignVerticalJustifyCenter, ArrowUpDown, Hand, Shuffle, Highlighter, BoxSelect, AlertCircle, LayoutTemplate, AlertTriangle, Eye, ArrowUpLeft, ArrowUpRight, ArrowDownRight, ArrowDownLeft, Info, ChevronLeft, ChevronRight, Tag, Circle, Pipette } from 'lucide-react';
// @ts-ignore
import html2canvas from 'html2canvas';
import useAutoResizeTextarea from '../hooks/useAutoResizeTextarea';

// Declara JSZip para o TypeScript, pois é carregado via CDN
declare const JSZip: any;


interface GeneratorProps {
  profile: BusinessProfile;
  generatorState: GeneratorState;
  setGeneratorState: React.Dispatch<React.SetStateAction<GeneratorState>>;
}

const TEXT_STYLES: { id: TextStyleId; label: string; icon: any }[] = [
  { id: 'modern', label: 'Moderno', icon: Type },
  { id: 'retail', label: 'Varejo', icon: BoxSelect },
  { id: 'luxury', label: 'Luxo', icon: Sparkles },
  { id: 'viral', label: 'Viral', icon: Highlighter },
  { id: 'neon', label: 'Neon', icon: ZapIcon }, // Placeholder icon
  { id: 'handwritten', label: 'Manual', icon: PenTool },
  { id: 'minimal', label: 'Minimal', icon: AlignVerticalJustifyCenter },
  { id: 'badge', label: 'Selo', icon: LayoutTemplate },
  { id: 'sign', label: 'Aviso', icon: AlertTriangle },
  { id: 'signTransparent', label: 'Aviso Transparente', icon: Eye },
];

function ZapIcon(props: any) {
    return <svg {...props} xmlns="http://www.w.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
}

const InfoIcon = ({ text }: { text: string }) => (
  <div className="group relative flex items-center">
    <Info size={14} className="text-slate-400 cursor-help" />
    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block w-72 p-3 bg-slate-800 text-white text-xs rounded-lg shadow-lg z-10 leading-relaxed transition-opacity duration-300 pointer-events-none">
      {text}
    </div>
  </div>
);

const Generator: React.FC<GeneratorProps> = ({ profile, generatorState, setGeneratorState }) => {
  const {
    mode,
    topic,
    customImagePrompt,
    format,
    carouselSlidesCount,
    tone,
    language,
    isGenerating,
    isTextGenerating,
    result,
    errorMsg,
    uploadedImage,
    editableHeadline,
    editableSubHeadline,
    editableCta,
    editableCaption,
    // The following are now just for the UI controls, the source of truth is in result[i]
    textColor,
    subHeadlineColor,
    ctaColor,
    textPosition,
    textStyle,
    logoPosition,
    logoDisplayMode,
  } = generatorState;

  const [isDownloading, setIsDownloading] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [downloadProgress, setDownloadProgress] = useState<{current: number; total: number} | null>(null);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [showSubColorPalette, setShowSubColorPalette] = useState(false);
  const [showCtaColorPalette, setShowCtaColorPalette] = useState(false);
  const [previewColor, setPreviewColor] = useState<string | null>(null);
  const [previewSubColor, setPreviewSubColor] = useState<string | null>(null);
  const [previewCtaColor, setPreviewCtaColor] = useState<string | null>(null);
  
  // Touch state for swipe navigation
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  
  const cardRef = useRef<HTMLDivElement>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const customImagePromptRef = useRef<HTMLTextAreaElement>(null);
  const editableCaptionRef = useRef<HTMLTextAreaElement>(null);
  const editableHeadlineRef = useRef<HTMLTextAreaElement>(null);
  const editableSubHeadlineRef = useRef<HTMLTextAreaElement>(null);
  const editableCtaRef = useRef<HTMLTextAreaElement>(null);
  const colorPickerRef = useRef<HTMLInputElement>(null);
  const subColorPickerRef = useRef<HTMLInputElement>(null);
  const ctaColorPickerRef = useRef<HTMLInputElement>(null);
  const colorPaletteRef = useRef<HTMLDivElement>(null);
  const subColorPaletteRef = useRef<HTMLDivElement>(null);
  const ctaColorPaletteRef = useRef<HTMLDivElement>(null);
  const splitOverlayRef = useRef<HTMLDivElement>(null);

  type SplitDragBlock = 'title' | 'bottom';
  const [splitDragState, setSplitDragState] = useState<{
    block: SplitDragBlock;
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    touchId?: number;
  } | null>(null);
  /** Liga/desliga o modo de arrastar título e subtítulo+CTA com o mouse/toque (só no posicionamento split). */
  const [splitDragEnabled, setSplitDragEnabled] = useState(false);

  const handleSplitDragStart = (
    block: SplitDragBlock,
    clientX: number,
    clientY: number,
    currentOffsetX: number,
    currentOffsetY: number,
    touchId?: number
  ) => {
    setSplitDragState({ block, startX: clientX, startY: clientY, startOffsetX: currentOffsetX, startOffsetY: currentOffsetY, touchId });
  };

  useEffect(() => {
    if (!splitDragState) return;
    const overlayEl = splitOverlayRef.current;
    const getCoords = (e: MouseEvent | TouchEvent): { x: number; y: number } => {
      if ('touches' in e && e.touches.length > 0) {
        const touch = splitDragState.touchId !== undefined
          ? Array.from(e.touches).find(t => t.identifier === splitDragState.touchId)
          : e.touches[0];
        return touch ? { x: touch.clientX, y: touch.clientY } : { x: splitDragState.startX, y: splitDragState.startY };
      }
      return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
    };
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!overlayEl) return;
      if ('touches' in e) {
        if (splitDragState.touchId === undefined) return;
        e.preventDefault();
        e.stopPropagation();
      } else if (splitDragState.touchId !== undefined) {
        return;
      }
      const { x: clientX, y: clientY } = getCoords(e);
      const rect = overlayEl.getBoundingClientRect();
      const { width, height } = rect;
      if (height <= 0 || width <= 0) return;
      const deltaX = clientX - splitDragState.startX;
      const deltaY = clientY - splitDragState.startY;
      const percentDeltaX = (deltaX / width) * 100;
      const percentDeltaY = (deltaY / height) * 100;
      const rawX = splitDragState.startOffsetX + percentDeltaX;
      const rawY = splitDragState.startOffsetY + percentDeltaY;
      const clampedX = Math.max(-50, Math.min(50, rawX));
      const clampedY = Math.max(-80, Math.min(80, rawY));
      const round = (v: number) => Math.round(v * 10) / 10;
      const prefix = splitDragState.block === 'title' ? 'splitTitle' : 'splitBottom';
      handleDesignChange(`${prefix}OffsetX` as keyof GeneratedContent, round(clampedX));
      handleDesignChange(`${prefix}OffsetY` as keyof GeneratedContent, round(clampedY));
    };
    const onUp = () => setSplitDragState(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    window.addEventListener('touchcancel', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      window.removeEventListener('touchcancel', onUp);
    };
  }, [splitDragState]);

  useEffect(() => {
    setSplitDragState(null);
  }, [activeSlideIndex]);

  useEffect(() => {
    if (textPosition !== 'split') setSplitDragEnabled(false);
  }, [textPosition]);

  // Paleta de cores Material Design UX/UI
  const COLOR_PALETTE = [
    // Row 1 - Reds
    ['#FFEBEE', '#FFCDD2', '#EF9A9A', '#E57373', '#EF5350', '#F44336', '#E53935', '#D32F2F', '#C62828', '#B71C1C'],
    // Row 2 - Pinks
    ['#FCE4EC', '#F8BBD9', '#F48FB1', '#F06292', '#EC407A', '#E91E63', '#D81B60', '#C2185B', '#AD1457', '#880E4F'],
    // Row 3 - Purples
    ['#F3E5F5', '#E1BEE7', '#CE93D8', '#BA68C8', '#AB47BC', '#9C27B0', '#8E24AA', '#7B1FA2', '#6A1B9A', '#4A148C'],
    // Row 4 - Deep Purples
    ['#EDE7F6', '#D1C4E9', '#B39DDB', '#9575CD', '#7E57C2', '#673AB7', '#5E35B1', '#512DA8', '#4527A0', '#311B92'],
    // Row 5 - Indigos
    ['#E8EAF6', '#C5CAE9', '#9FA8DA', '#7986CB', '#5C6BC0', '#3F51B5', '#3949AB', '#303F9F', '#283593', '#1A237E'],
    // Row 6 - Blues
    ['#E3F2FD', '#BBDEFB', '#90CAF9', '#64B5F6', '#42A5F5', '#2196F3', '#1E88E5', '#1976D2', '#1565C0', '#0D47A1'],
    // Row 7 - Cyans
    ['#E0F7FA', '#B2EBF2', '#80DEEA', '#4DD0E1', '#26C6DA', '#00BCD4', '#00ACC1', '#0097A7', '#00838F', '#006064'],
    // Row 8 - Teals
    ['#E0F2F1', '#B2DFDB', '#80CBC4', '#4DB6AC', '#26A69A', '#009688', '#00897B', '#00796B', '#00695C', '#004D40'],
    // Row 9 - Greens
    ['#E8F5E9', '#C8E6C9', '#A5D6A7', '#81C784', '#66BB6A', '#4CAF50', '#43A047', '#388E3C', '#2E7D32', '#1B5E20'],
    // Row 10 - Yellows
    ['#FFFDE7', '#FFF9C4', '#FFF59D', '#FFF176', '#FFEE58', '#FFEB3B', '#FDD835', '#FBC02D', '#F9A825', '#F57F17'],
    // Row 11 - Oranges
    ['#FFF3E0', '#FFE0B2', '#FFCC80', '#FFB74D', '#FFA726', '#FF9800', '#FB8C00', '#F57C00', '#EF6C00', '#E65100'],
    // Row 12 - Deep Oranges
    ['#FBE9E7', '#FFCCBC', '#FFAB91', '#FF8A65', '#FF7043', '#FF5722', '#F4511E', '#E64A19', '#D84315', '#BF360C'],
    // Row 13 - Browns
    ['#EFEBE9', '#D7CCC8', '#BCAAA4', '#A1887F', '#8D6E63', '#795548', '#6D4C41', '#5D4037', '#4E342E', '#3E2723'],
    // Row 14 - Grays
    ['#FAFAFA', '#F5F5F5', '#EEEEEE', '#E0E0E0', '#BDBDBD', '#9E9E9E', '#757575', '#616161', '#424242', '#212121'],
  ];
  
  // Fechar paleta ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (colorPaletteRef.current && !colorPaletteRef.current.contains(event.target as Node)) {
        setShowColorPalette(false);
        setPreviewColor(null);
      }
      if (subColorPaletteRef.current && !subColorPaletteRef.current.contains(event.target as Node)) {
        setShowSubColorPalette(false);
        setPreviewSubColor(null);
      }
      if (ctaColorPaletteRef.current && !ctaColorPaletteRef.current.contains(event.target as Node)) {
        setShowCtaColorPalette(false);
        setPreviewCtaColor(null);
      }
    };
    
    if (showColorPalette || showSubColorPalette || showCtaColorPalette) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      setPreviewColor(null);
      setPreviewSubColor(null);
      setPreviewCtaColor(null);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showColorPalette, showSubColorPalette, showCtaColorPalette]);

  useAutoResizeTextarea(topicRef, topic);
  useAutoResizeTextarea(customImagePromptRef, customImagePrompt);
  useAutoResizeTextarea(editableCaptionRef, editableCaption);
  useAutoResizeTextarea(editableHeadlineRef, editableHeadline);
  useAutoResizeTextarea(editableSubHeadlineRef, editableSubHeadline);
  useAutoResizeTextarea(editableCtaRef, editableCta);

  // When result is created, or when slide changes, sync the UI controls
  useEffect(() => {
    if (result && result[activeSlideIndex]) {
      const activeSlide = result[activeSlideIndex];
      setGeneratorState(s => ({
        ...s,
        // Sync text fields
        editableHeadline: activeSlide.headline,
        editableSubHeadline: activeSlide.subHeadline || '',
        editableCta: activeSlide.cta || '',
        editableCaption: activeSlide.caption,
        // Sync design controls
        textColor: activeSlide.textColor,
        subHeadlineColor: activeSlide.subHeadlineColor || activeSlide.textColor,
        ctaColor: activeSlide.ctaColor || 'white',
        textPosition: activeSlide.textPosition,
        textStyle: activeSlide.textStyle,
        logoPosition: activeSlide.logoPosition,
        logoDisplayMode: activeSlide.logoDisplayMode || 'logo-name',
      }));
    } else if (result && result.length > 0) { // If result exists but index is out of bounds
      setActiveSlideIndex(0);
    }
  }, [activeSlideIndex, result]);

  // Swipe Handlers
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null); // Reset
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    
    if (result && result.length > 1) {
        if (isLeftSwipe) {
            // Next Slide
            setActiveSlideIndex(prev => (prev === result.length - 1 ? 0 : prev + 1));
        }
        if (isRightSwipe) {
            // Previous Slide
            setActiveSlideIndex(prev => (prev === 0 ? result.length - 1 : prev - 1));
        }
    }
  };

  const handleGenerate = async (isVariation: boolean = false) => {
    if (!topic.trim()) {
        alert("Por favor, preencha o campo 'O que você está divulgando'.");
        return;
    }
    if (mode === 'upload' && !uploadedImage) {
        alert("Por favor, carregue uma imagem primeiro.");
        return;
    }
    if (mode === 'prompt' && !customImagePrompt.trim()) {
        alert("Por favor, descreva como deve ser a imagem.");
        return;
    }
    
    setGeneratorState(s => ({ ...s, isGenerating: true, errorMsg: null, result: null }));
    setIsImageLoading(true);
    
    try {
      // Determinar o prompt de imagem baseado no modo
      let finalCustomPrompt: string | undefined = undefined;
      
      if (mode === 'upload' && uploadedImage) {
        // Modo upload: usar a imagem carregada pelo usuário
        finalCustomPrompt = `manual_upload:${uploadedImage}`;
      } else if (mode === 'prompt' && customImagePrompt.trim()) {
        // Modo descrição: usar o prompt customizado do usuário
        finalCustomPrompt = customImagePrompt;
      }
      // Modo 'ai': finalCustomPrompt fica undefined, para usar o imagePrompt gerado pela IA

      const generatedCards = await generateCards(
        profile,
        topic,
        format,
        tone,
        language,
        carouselSlidesCount,
        finalCustomPrompt,
        isVariation
      );

      setGeneratorState(s => ({
        ...s,
        result: generatedCards,
      }));

    } catch (error: any) {
      console.error(error);
      const msg = error?.message?.includes("API") || error?.message?.includes("key") || error?.message?.includes("OPENAI")
        ? error.message
        : "Falha ao gerar o card. Verifique sua conexão ou tente novamente.";
      setGeneratorState(s => ({ ...s, errorMsg: msg }));
    } finally {
      setGeneratorState(s => ({ ...s, isGenerating: false }));
    }
  };

  // Regenerar apenas o texto, mantendo a imagem atual
  const handleRegenerateTextOnly = async () => {
    if (!result || result.length === 0) return;
    if (!topic.trim()) {
      alert("Por favor, preencha o tópico.");
      return;
    }

    setGeneratorState(s => ({ ...s, isTextGenerating: true, errorMsg: null }));

    try {
      const updatedCards = await regenerateTextOnly(
        profile,
        topic,
        format,
        tone,
        language,
        result
      );

      setGeneratorState(s => ({
        ...s,
        result: updatedCards,
        editableHeadline: updatedCards[activeSlideIndex]?.headline || '',
        editableSubHeadline: updatedCards[activeSlideIndex]?.subHeadline || '',
        editableCta: updatedCards[activeSlideIndex]?.cta || '',
        editableCaption: updatedCards[activeSlideIndex]?.caption || '',
      }));
    } catch (error: any) {
      console.error(error);
      const msg = error?.message?.includes("API") || error?.message?.includes("key")
        ? error.message
        : "Falha ao regenerar o texto. Verifique XAI_API_KEY e tente novamente.";
      setGeneratorState(s => ({ ...s, errorMsg: msg }));
    } finally {
      setGeneratorState(s => ({ ...s, isTextGenerating: false }));
    }
  };

  const copyCaption = () => {
    if (result && result.length > 0) {
      const card = result[activeSlideIndex];
      const parts: string[] = [];
      if (editableHeadline) parts.push(editableHeadline);
      if (editableSubHeadline) parts.push(editableSubHeadline);
      if (editableCaption) parts.push(editableCaption);
      if (editableCta) parts.push(editableCta);
      if (card.hashtags.length > 0) parts.push(card.hashtags.join(' '));
      const fullText = parts.join('\n\n');
      navigator.clipboard.writeText(fullText);
      alert("Texto copiado para a área de transferência!");
    }
  };

  const resizeCanvasToFeed = (sourceCanvas: HTMLCanvasElement): HTMLCanvasElement => {
    const targetWidth = 1080;
    const targetHeight = 1350;
    const targetCanvas = document.createElement('canvas');
    targetCanvas.width = targetWidth;
    targetCanvas.height = targetHeight;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return sourceCanvas;
    ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
    return targetCanvas;
  };

  const downloadSingleImage = async (filename: string) => {
    if (!cardRef.current) return;
    try {
        // #region agent log
        const capCard = result?.[activeSlideIndex];
        const signEl = cardRef.current.querySelector('[data-debug-sign-box]');
        const rect = signEl ? (signEl as HTMLElement).getBoundingClientRect() : null;
        const compWidth = signEl ? window.getComputedStyle(signEl as Element).width : null;
        fetch('http://127.0.0.1:7243/ingest/cd8fde45-2163-49f7-9806-f80163f0603c',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'Generator.tsx:downloadSingleImage',message:'before html2canvas',data:{activeSlideIndex,capturingCardStyle:capCard?.textStyle,signBoxFound:!!signEl,signBoxWidth:rect?.width,computedWidth:compWidth},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1_H2_H3'})}).catch(()=>{});
        // #endregion
        const originalRadius = cardRef.current.style.borderRadius;
        const hadClass = cardRef.current.classList.contains('rounded-xl');
        
        if (hadClass) cardRef.current.classList.remove('rounded-xl');
        cardRef.current.style.borderRadius = '0px';

        const canvas = await html2canvas(cardRef.current, {
            useCORS: true, 
            scale: 2, 
            backgroundColor: null,
            logging: false, 
            allowTaint: false,
        });

        if (hadClass) cardRef.current.classList.add('rounded-xl');
        cardRef.current.style.borderRadius = originalRadius;

        const finalCanvas = resizeCanvasToFeed(canvas);

        const link = document.createElement('a');
        link.download = filename;
        link.href = finalCanvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (err) {
        console.error("Erro ao baixar a imagem:", err);
        alert(`Não foi possível baixar a imagem: ${filename}.`);
    }
  };
  
  const captureSlideAsBlob = (): Promise<Blob> => {
    return new Promise(async (resolve, reject) => {
        if (!cardRef.current) return reject(new Error("Referência do card não encontrada."));
        
        try {
            const cardElement = cardRef.current;
            const originalRadius = cardElement.style.borderRadius;
            const hadClass = cardElement.classList.contains('rounded-xl');
            
            if (hadClass) cardElement.classList.remove('rounded-xl');
            cardElement.style.borderRadius = '0px';

            const canvas = await html2canvas(cardElement, {
                useCORS: true, 
                scale: 2, 
                backgroundColor: null,
                logging: false, 
                allowTaint: false,
            });

            if (hadClass) cardElement.classList.add('rounded-xl');
            cardElement.style.borderRadius = originalRadius;

            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error("Falha ao converter o canvas para blob."));
                }
            }, 'image/png');

        } catch (err) {
            console.error("Erro ao capturar o slide como blob:", err);
            reject(err);
        }
    });
  };

  const downloadAllImages = async () => {
    if (!result || !cardRef.current) return;
    if (typeof JSZip === 'undefined') {
        alert("A biblioteca de compactação não pôde ser carregada. Verifique sua conexão com a internet.");
        console.error("JSZip library not found.");
        return;
    }

    setIsDownloading(true);
    const originalSlideIndex = activeSlideIndex;
    const zip = new JSZip();

    try {
        for (let i = 0; i < result.length; i++) {
            setDownloadProgress({ current: i + 1, total: result.length });
            setActiveSlideIndex(i);

            // Give React a moment to update the DOM and start image loading
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const imageElement = cardRef.current?.querySelector('img');
            if (imageElement) {
                await new Promise<void>(resolve => {
                    // Check if image is loaded and valid
                    if (imageElement.complete && imageElement.naturalHeight > 0) {
                        resolve();
                    } else {
                        const loadHandler = () => {
                            cleanup();
                            resolve();
                        };
                        const errorHandler = () => {
                             cleanup();
                             resolve();
                        };
                        const cleanup = () => {
                            imageElement.removeEventListener('load', loadHandler);
                            imageElement.removeEventListener('error', errorHandler);
                        };
                        imageElement.addEventListener('load', loadHandler);
                        imageElement.addEventListener('error', errorHandler);
                    }
                });
            }

            // Extra buffer for rendering
            await new Promise(resolve => setTimeout(resolve, 150));
            const imageBlob = await captureSlideAsBlob();
            zip.file(`instacard-slide-${i + 1}.png`, imageBlob);
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });

        const link = document.createElement('a');
        link.download = "instacard-carousel.zip";
        link.href = URL.createObjectURL(zipBlob);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

    } catch (error) {
        console.error("Falha ao criar ou baixar o arquivo zip:", error);
        alert("Ocorreu um erro ao criar o arquivo ZIP do carrossel.");
    } finally {
        setActiveSlideIndex(originalSlideIndex);
        setIsDownloading(false);
        setDownloadProgress(null);
    }
  };

  const handleEditableTextChange = (field: 'headline' | 'subHeadline' | 'cta' | 'caption', value: string) => {
    setGeneratorState(s => {
        if (!s.result) return s;
        const newResult = [...s.result];
        if (field === 'caption') {
            s.result.forEach((_, i) => newResult[i].caption = value);
            return { ...s, editableCaption: value, result: newResult };
        } else {
            newResult[activeSlideIndex] = { ...newResult[activeSlideIndex], [field]: value };
            const stateUpdate = { ...s, result: newResult };
            if (field === 'headline') stateUpdate.editableHeadline = value;
            if (field === 'subHeadline') stateUpdate.editableSubHeadline = value;
            if (field === 'cta') stateUpdate.editableCta = value;
            return stateUpdate;
        }
    });
  };

  const handleDesignChange = (property: keyof GeneratedContent, value: any) => {
    setGeneratorState(s => {
      if (!s.result) return s;
      const newResult = s.result.map((card, index) => 
        index === activeSlideIndex ? { ...card, [property]: value } : card
      );
      return { ...s, [property]: value, result: newResult };
    });
  };

  const activeCard = result?.[activeSlideIndex];
  if (result && !activeCard && result.length > 0) {
      // This case handles when a slide is removed, and index is out of bounds
      setActiveSlideIndex(0);
      return null;
  }

  const getBrandColor = () => profile.primaryColor;

  const getLogoPositionClass = (card: GeneratedContent) => {
    switch(card.logoPosition) {
      case 'top-left': return 'top-[15%] left-[15%]';
      case 'top-right': return 'top-[15%] right-[15%]';
      case 'bottom-left': return 'bottom-[15%] left-[15%]';
      case 'bottom-right': return 'bottom-[15%] right-[15%]';
      default: return 'top-[15%] left-[15%]';
    }
  };

  const renderTextOverlay = (
    card: GeneratedContent,
    splitDragOptions?: {
      overlayRef: React.RefObject<HTMLDivElement | null>;
      onSplitDragStart: (block: 'title' | 'bottom', clientX: number, clientY: number, currentOffsetX: number, currentOffsetY: number) => void;
      splitDragState: { block: SplitDragBlock; startX: number; startY: number; startOffsetX: number; startOffsetY: number } | null;
    }
  ) => {
    // #region agent log
    fetch('http://127.0.0.1:7243/ingest/cd8fde45-2163-49f7-9806-f80163f0603c',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'Generator.tsx:renderTextOverlay',message:'renderTextOverlay entry',data:{cardTextStyle:card.textStyle,cardTextPosition:card.textPosition},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2_H4'})}).catch(()=>{});
    // #endregion
    const primaryColor = getBrandColor();
    // Calcula a cor do título: predefinidas (white, black, brand) ou cor personalizada (hex)
    // Se houver previewColor, usa ela para pré-visualização
    const mainColor = (() => {
      if (previewColor) return previewColor;
      if (card.textColor === 'black') return '#000';
      if (card.textColor === 'brand') return primaryColor;
      if (card.textColor === 'white') return '#fff';
      // Cor personalizada (hex)
      return card.textColor;
    })();
    
    // Calcula a cor do subtítulo: usa subHeadlineColor ou fallback para textColor
    const subColor = (() => {
      const subHeadlineColorValue = card.subHeadlineColor || card.textColor;
      if (previewSubColor) return previewSubColor;
      if (subHeadlineColorValue === 'black') return '#000';
      if (subHeadlineColorValue === 'brand') return primaryColor;
      if (subHeadlineColorValue === 'white') return '#fff';
      // Cor personalizada (hex)
      return subHeadlineColorValue;
    })();
    
    // Calcula a cor do CTA: usa ctaColor ou fallback para white
    const ctaTextColor = (() => {
      const ctaColorValue = card.ctaColor || 'white';
      if (previewCtaColor) return previewCtaColor;
      if (ctaColorValue === 'black') return '#000';
      if (ctaColorValue === 'brand') return primaryColor;
      if (ctaColorValue === 'white') return '#fff';
      // Cor personalizada (hex)
      return ctaColorValue;
    })();

    const textPositionClass = (() => {
      switch(card.textPosition) {
        case 'top': return 'top-10 pt-14 px-8 items-center justify-start';
        case 'center': return 'top-0 h-full items-center justify-center';
        case 'bottom': return 'bottom-0 pb-16 px-8 items-center justify-end';
        case 'split': return 'inset-0 flex flex-col justify-between py-14 px-8';
        default: return 'bottom-0 pb-16 px-8 items-center justify-end';
      }
    })();

    const gradientClass = (() => {
        const opacity = card.textStyle === 'minimal' ? 'from-black/20' : 'from-black/80';
        if (['retail', 'viral', 'sign', 'signTransparent'].includes(card.textStyle)) return '';
        switch(card.textPosition) {
            case 'top': return `bg-gradient-to-b ${opacity} via-black/20 to-transparent top-0 h-2/3`;
            case 'center': return 'bg-black/40 inset-0 h-full';
            case 'bottom': return `bg-gradient-to-t ${opacity} via-black/40 to-transparent bottom-0 h-2/3`;
            case 'split': return `bg-gradient-to-b ${opacity} via-transparent to-black/80 top-0 h-full`;
            default: return `bg-gradient-to-t ${opacity} via-black/40 to-transparent bottom-0 h-2/3`;
        }
    })();
    
    let textContent: React.ReactNode;
    let splitTitlePart: React.ReactNode = null;
    let splitBottomPart: React.ReactNode = null;
    switch (card.textStyle) {
        case 'retail':
            splitTitlePart = (
                <div className="flex flex-col items-center transform -rotate-2">
                    <div className="bg-red-600 px-8 py-3 shadow-lg skew-x-[-5deg]">
                         <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-wide whitespace-pre-line leading-tight pointer-events-none" style={{ fontFamily: '"Anton", sans-serif' }}>
                             {card.headline}
                         </h2>
                    </div>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center gap-2 transform -rotate-2">
                    {card.subHeadline && (
                        <div className="bg-white px-6 py-2 shadow-md skew-x-[-5deg]">
                            <h3 className="text-lg md:text-xl font-bold text-red-600 uppercase tracking-wider whitespace-pre-line pointer-events-none" style={{ fontFamily: '"Bebas Neue", sans-serif' }}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className="bg-yellow-400 px-6 py-2 shadow-md skew-x-[-5deg] animate-pulse">
                            <span className="text-sm font-black text-black uppercase tracking-wider whitespace-pre-line pointer-events-none" style={{ fontFamily: '"Anton", sans-serif' }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center gap-3 transform -rotate-2">
                    <div className="bg-red-600 px-8 py-3 shadow-lg skew-x-[-5deg]">
                         <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-wide whitespace-pre-line leading-tight" style={{ fontFamily: '"Anton", sans-serif' }}>
                             {card.headline}
                         </h2>
                    </div>
                    {card.subHeadline && (
                        <div className="bg-white px-6 py-2 shadow-md skew-x-[-5deg]">
                            <h3 className="text-lg md:text-xl font-bold text-red-600 uppercase tracking-wider whitespace-pre-line" style={{ fontFamily: '"Bebas Neue", sans-serif' }}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className="bg-yellow-400 px-6 py-2 shadow-md skew-x-[-5deg] animate-pulse">
                            <span className="text-sm font-black text-black uppercase tracking-wider whitespace-pre-line" style={{ fontFamily: '"Anton", sans-serif' }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            ); break;
        case 'luxury':
            splitTitlePart = (
                <div className="flex flex-col items-center text-center">
                    <div className="border-t border-b border-white/60 py-4 px-2">
                        <h2 className="text-3xl md:text-5xl italic font-serif whitespace-pre-line pointer-events-none" style={{ color: mainColor, fontFamily: '"Playfair Display", serif' }}>
                            {card.headline}
                        </h2>
                    </div>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center text-center">
                    {card.subHeadline && (
                        <h3 className="text-sm md:text-base tracking-[0.2em] uppercase font-light whitespace-pre-line pointer-events-none" style={{ color: subColor, fontFamily: '"Montserrat", sans-serif' }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <div className="mt-4 px-8 py-2 border whitespace-pre-line pointer-events-none" style={{ borderColor: ctaTextColor }}>
                            <span className="text-xs tracking-[0.3em] uppercase font-light" style={{ color: ctaTextColor, fontFamily: '"Montserrat", sans-serif' }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center text-center p-6">
                    <div className="border-t border-b border-white/60 py-4 px-2 mb-2">
                        <h2 className="text-3xl md:text-5xl italic font-serif whitespace-pre-line" style={{ color: mainColor, fontFamily: '"Playfair Display", serif' }}>
                            {card.headline}
                        </h2>
                    </div>
                    {card.subHeadline && (
                        <h3 className="text-sm md:text-base tracking-[0.2em] uppercase font-light mt-2 whitespace-pre-line" style={{ color: subColor, fontFamily: '"Montserrat", sans-serif' }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <div className="mt-4 px-8 py-2 border whitespace-pre-line" style={{ borderColor: ctaTextColor }}>
                            <span className="text-xs tracking-[0.3em] uppercase font-light" style={{ color: ctaTextColor, fontFamily: '"Montserrat", sans-serif' }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            ); break;
        case 'viral':
            splitTitlePart = (
                <div className="flex flex-col items-center">
                     <div className="px-4 py-2 rounded-lg" style={{ backgroundColor: card.textColor === 'brand' ? primaryColor : '#FFE800' }}>
                         <h2 className="text-2xl md:text-4xl font-extrabold text-black leading-tight text-center whitespace-pre-line pointer-events-none" style={{ fontFamily: '"Montserrat", sans-serif' }}>
                             {card.headline}
                         </h2>
                     </div>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center gap-1">
                     <div className="bg-white px-3 py-1 rounded-md shadow-sm">
                         <h3 className="text-sm font-bold text-black uppercase tracking-wider whitespace-pre-line pointer-events-none">{card.subHeadline || 'CONFIRA'}</h3>
                     </div>
                     {card.cta && (
                         <div className="mt-2 bg-black px-4 py-1.5 rounded-md shadow-sm">
                             <span className="text-sm font-bold uppercase tracking-wider whitespace-pre-line pointer-events-none" style={{ color: ctaTextColor }}>{card.cta}</span>
                         </div>
                     )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center gap-1">
                     <div className="bg-white px-3 py-1 rounded-md shadow-sm mb-1">
                         <h3 className="text-sm font-bold text-black uppercase tracking-wider whitespace-pre-line">{card.subHeadline || 'CONFIRA'}</h3>
                     </div>
                     <div className="px-4 py-2 rounded-lg" style={{ backgroundColor: card.textColor === 'brand' ? primaryColor : '#FFE800' }}>
                         <h2 className="text-2xl md:text-4xl font-extrabold text-black leading-tight text-center whitespace-pre-line" style={{ fontFamily: '"Montserrat", sans-serif' }}>
                             {card.headline}
                         </h2>
                     </div>
                     {card.cta && (
                         <div className="mt-2 bg-black px-4 py-1.5 rounded-md shadow-sm">
                             <span className="text-sm font-bold uppercase tracking-wider whitespace-pre-line" style={{ color: ctaTextColor }}>{card.cta}</span>
                         </div>
                     )}
                </div>
            ); break;
        case 'neon': {
            const neonShadow = card.textColor === 'brand'
                ? `0 0 4px ${primaryColor}, 0 0 13px ${primaryColor}, 0 0 27px ${primaryColor}40`
                : `0 0 4px ${mainColor}, 0 0 13px ${mainColor}`;
            const subNeonShadow = (card.subHeadlineColor || card.textColor) === 'brand'
                ? `0 0 5px ${primaryColor}, 0 0 15px ${primaryColor}`
                : `0 0 5px ${subColor}, 0 0 15px ${subColor}`;
            const ctaNeonShadow = (card.ctaColor || 'white') === 'brand'
                ? `0 0 3px ${primaryColor}, 0 0 10px ${primaryColor}`
                : `0 0 3px ${ctaTextColor}, 0 0 10px ${ctaTextColor}`;
            splitTitlePart = (
                <div className="flex flex-col items-center text-center">
                    <h2 className="text-4xl md:text-6xl font-bold whitespace-pre-line pointer-events-none"
                        style={{ color: mainColor, fontFamily: '"Bebas Neue", sans-serif', textShadow: neonShadow }}>
                        {card.headline}
                    </h2>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center text-center">
                    {card.subHeadline && (
                        <div className="border border-white/50 px-4 py-1 rounded-full bg-black/30 backdrop-blur-sm">
                             <h3 className="text-lg font-medium tracking-widest uppercase whitespace-pre-line pointer-events-none" style={{ color: subColor, textShadow: subNeonShadow }}>
                                 {card.subHeadline}
                             </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className="mt-3 px-6 py-1.5 rounded-full border-2 bg-black/40 backdrop-blur-sm whitespace-pre-line pointer-events-none" style={{ borderColor: ctaTextColor }}>
                             <span className="text-sm font-bold uppercase tracking-wider" style={{ color: ctaTextColor, textShadow: ctaNeonShadow }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center text-center">
                    <h2 className="text-4xl md:text-6xl font-bold whitespace-pre-line"
                        style={{ color: mainColor, fontFamily: '"Bebas Neue", sans-serif', textShadow: neonShadow }}>
                        {card.headline}
                    </h2>
                    {card.subHeadline && (
                        <div className="mt-2 border border-white/50 px-4 py-1 rounded-full bg-black/30 backdrop-blur-sm">
                             <h3 className="text-lg font-medium tracking-widest uppercase whitespace-pre-line" style={{ color: subColor, textShadow: subNeonShadow }}>
                                 {card.subHeadline}
                             </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className="mt-3 px-6 py-1.5 rounded-full border-2 bg-black/40 backdrop-blur-sm whitespace-pre-line" style={{ borderColor: ctaTextColor }}>
                             <span className="text-sm font-bold uppercase tracking-wider" style={{ color: ctaTextColor, textShadow: ctaNeonShadow }}>{card.cta}</span>
                        </div>
                    )}
                </div>
            ); break;
        }
        case 'handwritten':
            splitTitlePart = (
                <div className="flex flex-col items-center text-center transform -rotate-1">
                    <h2 className="text-4xl md:text-5xl leading-tight whitespace-pre-line pointer-events-none"
                        style={{ color: mainColor, fontFamily: '"Permanent Marker", cursive' }}>
                        {card.headline}
                    </h2>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center text-center transform -rotate-1">
                    {card.subHeadline && (
                         <h3 className="text-2xl whitespace-pre-line pointer-events-none" style={{ color: subColor, fontFamily: '"Pacifico", cursive' }}>
                             {card.subHeadline}
                         </h3>
                    )}
                    {card.cta && (
                         <div className="mt-3 transform rotate-2 whitespace-pre-line pointer-events-none">
                             <span className="text-xl underline decoration-wavy" style={{ color: ctaTextColor, fontFamily: '"Pacifico", cursive' }}>{card.cta}</span>
                         </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center text-center transform -rotate-1">
                    <h2 className="text-4xl md:text-5xl leading-tight whitespace-pre-line"
                        style={{ color: mainColor, fontFamily: '"Permanent Marker", cursive' }}>
                        {card.headline}
                    </h2>
                    {card.subHeadline && (
                         <h3 className="text-2xl mt-2 whitespace-pre-line" style={{ color: subColor, fontFamily: '"Pacifico", cursive' }}>
                             {card.subHeadline}
                         </h3>
                    )}
                    {card.cta && (
                         <div className="mt-3 transform rotate-2 whitespace-pre-line">
                             <span className="text-xl underline decoration-wavy" style={{ color: ctaTextColor, fontFamily: '"Pacifico", cursive' }}>{card.cta}</span>
                         </div>
                    )}
                </div>
            ); break;
        case 'minimal':
            splitTitlePart = (
                <div className="flex flex-col items-start text-left pl-8 border-l-4" style={{ borderColor: primaryColor }}>
                    <h2 className="text-4xl md:text-5xl font-light leading-tight whitespace-pre-line pointer-events-none"
                        style={{ color: mainColor, fontFamily: '"Inter", sans-serif' }}>
                        {card.headline}
                    </h2>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-start text-left pl-8 border-l-4" style={{ borderColor: primaryColor }}>
                    {card.subHeadline && (
                        <h3 className="text-base font-bold uppercase tracking-widest whitespace-pre-line pointer-events-none" style={{ color: subColor }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <div className="mt-4 whitespace-pre-line pointer-events-none">
                            <span className="text-sm font-medium" style={{ color: ctaTextColor }}>{card.cta} →</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-start text-left pl-8 border-l-4" style={{ borderColor: primaryColor }}>
                    <h2 className="text-4xl md:text-5xl font-light leading-tight whitespace-pre-line"
                        style={{ color: mainColor, fontFamily: '"Inter", sans-serif' }}>
                        {card.headline}
                    </h2>
                    {card.subHeadline && (
                        <h3 className="text-base font-bold uppercase tracking-widest mt-2 whitespace-pre-line" style={{ color: subColor }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <div className="mt-4 whitespace-pre-line">
                            <span className="text-sm font-medium" style={{ color: ctaTextColor }}>{card.cta} →</span>
                        </div>
                    )}
                </div>
            ); break;
        case 'badge':
            splitTitlePart = (
                <div className="relative flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/50 animate-spin-slow pointer-events-none" style={{ animationDuration: '20s' }}></div>
                    <div className="bg-transparent p-6 rounded-full border border-white/20 flex flex-col items-center justify-center text-center shadow-xl bg-black/10 backdrop-blur-[2px]">
                        <h2 className="text-4xl md:text-6xl font-black leading-none whitespace-pre-line pointer-events-none" style={{ fontFamily: '"Montserrat", sans-serif', color: mainColor }}>
                            {card.headline}
                        </h2>
                    </div>
                </div>
            );
            splitBottomPart = (
                <div className="relative flex flex-col items-center justify-center text-center">
                    {card.subHeadline && <div className="h-0.5 w-1/2 bg-white/50 my-2 pointer-events-none"></div>}
                    {card.subHeadline && <h3 className="text-lg md:text-xl font-bold uppercase tracking-wide whitespace-pre-line pointer-events-none" style={{ color: subColor }}>{card.subHeadline}</h3>}
                    {card.cta && <span className="mt-2 text-sm font-bold uppercase tracking-wider whitespace-pre-line pointer-events-none" style={{ color: ctaTextColor }}>{card.cta}</span>}
                </div>
            );
            textContent = (
                <div className="relative flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/50 animate-spin-slow" style={{ animationDuration: '20s' }}></div>
                    <div className="bg-transparent p-10 rounded-full border border-white/20 flex flex-col items-center justify-center aspect-square text-center shadow-xl bg-black/10 backdrop-blur-[2px]">
                        <h2 className="text-4xl md:text-6xl font-black leading-none mb-2 whitespace-pre-line" style={{ fontFamily: '"Montserrat", sans-serif', color: mainColor }}>
                            {card.headline}
                        </h2>
                        {card.subHeadline && <div className="h-0.5 w-1/2 bg-white/50 my-2"></div>}
                        {card.subHeadline && <h3 className="text-lg md:text-xl font-bold uppercase tracking-wide whitespace-pre-line" style={{ color: subColor }}>{card.subHeadline}</h3>}
                        {card.cta && <span className="mt-2 text-sm font-bold uppercase tracking-wider whitespace-pre-line" style={{ color: ctaTextColor }}>{card.cta}</span>}
                    </div>
                </div>
            ); break;
        case 'sign': {
            // Caixa colada ao texto: largura max-content limitada pelo wrapper; padding-bottom maior para fundo
            // estender para baixo e dar aparência de centralização vertical no export
            const signBox = 'px-2 pt-1 pb-3 rounded-md flex items-center justify-center';
            const signBoxStyle: React.CSSProperties = {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                width: 'max-content',
                maxWidth: '100%',
                boxSizing: 'border-box',
            };
            const signTextStyle: React.CSSProperties = {
                fontFamily: '"Montserrat", sans-serif',
                margin: 0,
                padding: 0,
                lineHeight: 1.25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            };
            // #region agent log
            fetch('http://127.0.0.1:7243/ingest/cd8fde45-2163-49f7-9806-f80163f0603c',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'Generator.tsx:sign case',message:'sign style branch',data:{signBoxClass:signBox},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'H3_H5'})}).catch(()=>{});
            // #endregion
            const signBoxSecondary = { ...signBoxStyle, backgroundColor: profile.secondaryColor };
            const signBoxCta = { ...signBoxStyle, backgroundColor: ctaTextColor === '#fff' || ctaTextColor === 'white' ? profile.primaryColor : ctaTextColor };
            splitTitlePart = (
                <div className="flex flex-col items-center min-w-0 max-w-full">
                    <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                         <h2 className="text-2xl md:text-3xl font-black text-white leading-tight whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>
                             {card.headline}
                         </h2>
                    </div>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center gap-2 min-w-0 max-w-full">
                    {card.subHeadline && (
                        <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className={`${signBox}`} style={signBoxCta} data-debug-sign-box="1">
                            <span className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>{card.cta}</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center gap-2 w-full min-w-0 max-w-full">
                    <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                         <h2 className="text-2xl md:text-3xl font-black text-white leading-tight whitespace-pre-line block text-center" style={signTextStyle}>
                             {card.headline}
                         </h2>
                    </div>
                    {card.subHeadline && (
                        <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line block text-center" style={signTextStyle}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className={signBox} style={signBoxCta} data-debug-sign-box="1">
                            <span className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line block text-center" style={signTextStyle}>{card.cta}</span>
                        </div>
                    )}
                </div>
            ); break;
        }
        case 'signTransparent': {
            const hexToRgba = (hex: string, alpha: number): string => {
                let h = hex.replace('#', '');
                if (h.length === 3) h = h.split('').map(c => c + c).join('');
                const r = parseInt(h.substring(0, 2), 16);
                const g = parseInt(h.substring(2, 4), 16);
                const b = parseInt(h.substring(4, 6), 16);
                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
            };
            const signBox = 'px-2 pt-1 pb-3 rounded-md flex items-center justify-center';
            const signBoxStyle: React.CSSProperties = {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                width: 'max-content',
                maxWidth: '100%',
                boxSizing: 'border-box',
            };
            const signTextStyle: React.CSSProperties = {
                fontFamily: '"Montserrat", sans-serif',
                margin: 0,
                padding: 0,
                lineHeight: 1.25,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            };
            const signBoxSecondary = { ...signBoxStyle, backgroundColor: hexToRgba(profile.secondaryColor, 0.35) };
            const signBoxCta = { ...signBoxStyle, backgroundColor: hexToRgba(ctaTextColor === '#fff' || ctaTextColor === 'white' ? profile.primaryColor : ctaTextColor, 0.35) };
            splitTitlePart = (
                <div className="flex flex-col items-center min-w-0 max-w-full">
                    <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                         <h2 className="text-2xl md:text-3xl font-black text-white leading-tight whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>
                             {card.headline}
                         </h2>
                    </div>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center gap-2 min-w-0 max-w-full">
                    {card.subHeadline && (
                        <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className={signBox} style={signBoxCta} data-debug-sign-box="1">
                            <span className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line pointer-events-none block text-center" style={signTextStyle}>{card.cta}</span>
                        </div>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center gap-2 w-full min-w-0 max-w-full">
                    <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                         <h2 className="text-2xl md:text-3xl font-black text-white leading-tight whitespace-pre-line block text-center" style={signTextStyle}>
                             {card.headline}
                         </h2>
                    </div>
                    {card.subHeadline && (
                        <div className={signBox} style={signBoxSecondary} data-debug-sign-box="1">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line block text-center" style={signTextStyle}>
                                {card.subHeadline}
                            </h3>
                        </div>
                    )}
                    {card.cta && (
                        <div className={signBox} style={signBoxCta} data-debug-sign-box="1">
                            <span className="text-sm font-bold text-white uppercase tracking-wide whitespace-pre-line block text-center" style={signTextStyle}>{card.cta}</span>
                        </div>
                    )}
                </div>
            ); break;
        }
        case 'modern':
        default:
            splitTitlePart = (
                <div className="flex flex-col items-center text-center px-4">
                    <h2 className="text-3xl md:text-4xl font-extrabold leading-tight whitespace-pre-line pointer-events-none"
                        style={{ color: mainColor, fontFamily: '"Inter", sans-serif' }}>
                        {card.headline}
                    </h2>
                </div>
            );
            splitBottomPart = (
                <div className="flex flex-col items-center text-center px-4">
                    {card.subHeadline && (
                        <h3 className="text-lg md:text-xl font-semibold whitespace-pre-line pointer-events-none" style={{ color: subColor }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <p className="text-base font-semibold mt-2 whitespace-pre-line pointer-events-none" style={{ color: ctaTextColor }}>
                            {card.cta}
                        </p>
                    )}
                </div>
            );
            textContent = (
                <div className="flex flex-col items-center text-center px-4">
                    <h2 className="text-3xl md:text-4xl font-extrabold leading-tight whitespace-pre-line"
                        style={{ color: mainColor, fontFamily: '"Inter", sans-serif' }}>
                        {card.headline}
                    </h2>
                    {card.subHeadline && (
                        <h3 className="text-lg md:text-xl font-semibold mt-2 whitespace-pre-line" style={{ color: subColor }}>
                            {card.subHeadline}
                        </h3>
                    )}
                    {card.cta && (
                        <p className="text-base font-semibold mt-2 whitespace-pre-line" style={{ color: ctaTextColor }}>
                            {card.cta}
                        </p>
                    )}
                </div>
            ); break;
    }
    
    const isSplit = card.textPosition === 'split';
    const titleOffsetX = card.splitTitleOffsetX ?? 0;
    const titleOffsetY = card.splitTitleOffsetY ?? -20;
    const bottomOffsetX = card.splitBottomOffsetX ?? 0;
    const bottomOffsetY = card.splitBottomOffsetY ?? 20;
    const canDrag = isSplit && splitDragOptions;
    const splitContent = isSplit && (
      <>
        <div
          className={`flex flex-col items-center justify-start pt-8 px-4 transition-transform ${canDrag ? 'cursor-grab active:cursor-grabbing pointer-events-auto select-none touch-none' : ''} ${splitDragOptions?.splitDragState?.block === 'title' ? 'cursor-grabbing' : ''}`}
          style={{ transform: `translate(${titleOffsetX}%, ${titleOffsetY}%)` }}
          onMouseDown={canDrag ? (e) => { e.preventDefault(); splitDragOptions!.onSplitDragStart('title', e.clientX, e.clientY, titleOffsetX, titleOffsetY); } : undefined}
          onTouchStart={canDrag ? (e) => { e.preventDefault(); e.stopPropagation(); const t = e.touches[0]; splitDragOptions!.onSplitDragStart('title', t.clientX, t.clientY, titleOffsetX, titleOffsetY, t.identifier); } : undefined}
        >
          {splitTitlePart}
        </div>
        <div
          className={`flex flex-col items-center justify-end pb-16 px-4 text-center transition-transform ${canDrag ? 'cursor-grab active:cursor-grabbing pointer-events-auto select-none touch-none' : ''} ${splitDragOptions?.splitDragState?.block === 'bottom' ? 'cursor-grabbing' : ''}`}
          style={{ transform: `translate(${bottomOffsetX}%, ${bottomOffsetY}%)` }}
          onMouseDown={canDrag ? (e) => { e.preventDefault(); splitDragOptions!.onSplitDragStart('bottom', e.clientX, e.clientY, bottomOffsetX, bottomOffsetY); } : undefined}
          onTouchStart={canDrag ? (e) => { e.preventDefault(); e.stopPropagation(); const t = e.touches[0]; splitDragOptions!.onSplitDragStart('bottom', t.clientX, t.clientY, bottomOffsetX, bottomOffsetY, t.identifier); } : undefined}
        >
          {splitBottomPart}
        </div>
      </>
    );

    return (
        <>
            <div className={`absolute w-full pointer-events-none transition-all duration-300 ${gradientClass}`}></div>
            <div
              ref={isSplit && splitDragOptions ? splitDragOptions.overlayRef : undefined}
              className={`absolute left-0 right-0 px-8 flex flex-col pointer-events-none z-10 transition-all duration-300 ${textPositionClass}`}
            >
                {isSplit ? splitContent : textContent}
            </div>
        </>
    );
  };
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      {/* Left: Controls */}
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="text-blue-600" size={24} />
              Criar Novo Card
            </h2>
          </div>
          
          <div className="space-y-8">
            {errorMsg && (
                <div className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 p-3 rounded-lg flex items-center gap-2 text-sm border border-red-200 dark:border-red-900">
                    <AlertCircle size={16} />
                    {errorMsg}
                </div>
            )}
            
            {/* Step 1: Mode */}
            <div className="space-y-3 animate-in fade-in duration-300">
              <label className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-200">
                <span className="flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-xs font-bold">1</span>
                Escolha o Modo de Criação
                <InfoIcon text="Auto: IA cria tudo (imagem e texto). Descrição: Você descreve a imagem que a IA deve criar. Foto: Você envia sua própria imagem e a IA cria o texto." />
              </label>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-start md:self-auto">
                  <button 
                     onClick={() => setGeneratorState(s => ({ ...s, mode: 'ai' }))}
                     className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs md:text-sm font-medium transition-all w-full justify-center ${mode === 'ai' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                  >
                     <Sparkles size={16} /> Auto (IA)
                  </button>
                  <button 
                     onClick={() => setGeneratorState(s => ({ ...s, mode: 'prompt' }))}
                     className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs md:text-sm font-medium transition-all w-full justify-center ${mode === 'prompt' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                  >
                     <PenTool size={16} /> Descrição
                  </button>
                  <button 
                     onClick={() => setGeneratorState(s => ({ ...s, mode: 'upload' }))}
                     className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs md:text-sm font-medium transition-all w-full justify-center ${mode === 'upload' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                  >
                     <ImageIcon size={16} /> Foto
                  </button>
              </div>
            </div>

            {/* Step 2: Content */}
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-300 delay-100">
              <label className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-200">
                <span className="flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-xs font-bold">2</span>
                Defina o Conteúdo do Post
              </label>

              {mode === 'upload' && (
                  <div className="animate-in fade-in zoom-in duration-300">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Sua Foto</label>
                      {!uploadedImage ? (
                          <label className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-blue-400 transition-colors group">
                              <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:text-blue-500 mb-3 transition-colors">
                                  <Upload size={24} />
                              </div>
                              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Clique para carregar imagem</span>
                              <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">PNG, JPG (Recomendado Alta Resolução)</span>
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => setGeneratorState(s => ({ ...s, uploadedImage: reader.result as string }));
                                      reader.readAsDataURL(file);
                                  }
                              }} />
                          </label>
                      ) : (
                          <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group">
                              <img src={uploadedImage} alt="Upload" className="w-full h-48 object-cover" />
                              <button 
                                  onClick={() => setGeneratorState(s => ({ ...s, uploadedImage: null }))}
                                  className="absolute top-2 right-2 bg-black/50 hover:bg-red-500 text-white p-1.5 rounded-full transition-colors"
                              >
                                  <X size={16} />
                              </button>
                              <div className="absolute bottom-0 w-full bg-black/50 text-white text-xs py-1 px-3">
                                  Imagem carregada
                              </div>
                          </div>
                      )}
                  </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  O que você está divulgando? (Tópico Principal)
                </label>
                <textarea
                  ref={topicRef}
                  value={topic}
                  onChange={(e) => setGeneratorState(s => ({ ...s, topic: e.target.value }))}
                  placeholder="ex: Promoção de troca de óleo, inauguração da nova filial, ou dica de segurança."
                  className={`w-full min-h-[80px] px-4 py-3 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200 overflow-hidden transition-all duration-300 ${!topic.trim() && !result ? 'border-blue-400 ring-2 ring-blue-500/20 animate-pulse' : 'border-slate-300 dark:border-slate-700'}`}
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Seja claro e direto. Este é o coração do seu post.</p>
              </div>

              {mode === 'prompt' && (
                   <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                         <PenTool size={14} className="text-blue-500"/>
                         Descrição Visual da Imagem
                         <InfoIcon text="Dica: Descreva o objeto principal, o ambiente, e o estilo de iluminação para melhores resultados. Ex: 'Um caminhão basculante amarelo em um canteiro de obras, iluminação cinematográfica'." />
                      </label>
                      <textarea
                          ref={customImagePromptRef}
                          value={customImagePrompt}
                          onChange={(e) => setGeneratorState(s => ({ ...s, customImagePrompt: e.target.value }))}
                          placeholder="Ex: Um mecânico sorrindo segurando uma chave inglesa em uma oficina moderna, iluminação dramática, fundo desfocado."
                          className="w-full min-h-[96px] px-4 py-3 rounded-xl border-2 border-blue-100 dark:border-blue-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none bg-blue-50/30 dark:bg-blue-950/20 text-slate-900 dark:text-slate-200 overflow-hidden"
                      />
                   </div>
              )}
            </div>
            
            {/* Step 3: Style */}
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-300 delay-200">
              <label className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-200">
                <span className="flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-xs font-bold">3</span>
                Ajuste o Estilo da IA (Opcional)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Formato</label>
                  <div className="flex flex-wrap gap-2">
                    {FORMATS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setGeneratorState(s => ({ ...s, format: f.id as any, result: null }))}
                        className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all border flex-1 min-w-0 sm:flex-initial ${
                          format === f.id
                            ? 'bg-blue-50 dark:bg-blue-600/20 border-blue-500 text-blue-700 dark:text-blue-300'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Tom de Voz
                        <InfoIcon text="O 'Tom de Voz' define a personalidade do seu texto. 'Profissional' é mais sério, enquanto 'Divertido' usa uma linguagem mais casual e emojis." />
                      </label>
                      <select
                      value={tone}
                      onChange={(e) => {
                        const newTone = e.target.value;
                        const newTextStyle = getDefaultTextStyle(newTone);
                        setGeneratorState(s => {
                          const next = { ...s, tone: newTone, textStyle: newTextStyle };
                          if (s.result && s.result.length > 0) {
                            next.result = s.result.map(card => ({ ...card, textStyle: newTextStyle }));
                          }
                          return next;
                        });
                      }}
                      className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200 disabled:opacity-50"
                      disabled={isGenerating || isTextGenerating}
                      >
                      {TONES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      
                      {/* Botão para regenerar apenas o texto (mantém a imagem) */}
                      {result && result.length > 0 && (
                        <button
                          onClick={handleRegenerateTextOnly}
                          disabled={isGenerating || isTextGenerating}
                          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg border border-blue-200 dark:border-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Gera novo texto mantendo a imagem atual"
                        >
                          {isTextGenerating ? (
                            <>
                              <RefreshCw size={14} className="animate-spin" />
                              Gerando...
                            </>
                          ) : (
                            <>
                              <Shuffle size={14} />
                              Regenerar Texto
                            </>
                          )}
                        </button>
                      )}
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Idioma</label>
                      <select
                      value={language}
                      onChange={(e) => setGeneratorState(s => ({ ...s, language: e.target.value }))}
                      className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200"
                      >
                      {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                      </select>
                  </div>
                </div>

                {format === 'carousel' && (
                  <div className="sm:col-span-2 animate-in fade-in duration-300">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Nº de Slides</label>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                      {[2, 3].map(count => (
                        <button
                          key={count}
                          onClick={() => setGeneratorState(s => ({ ...s, carouselSlidesCount: count }))}
                          className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-all ${carouselSlidesCount === count ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                        >
                          {count} Slides
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step 4: Generate Button */}
            <div className="pt-8 border-t border-slate-200 dark:border-slate-800 animate-in fade-in duration-300 delay-300">
               <label className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-200 mb-3">
                <span className="flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-xs font-bold">4</span>
                Gere seu Conteúdo
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => handleGenerate(false)}
                  disabled={isGenerating || !topic.trim() || (mode === 'upload' && !uploadedImage) || (mode === 'prompt' && !customImagePrompt.trim())}
                  className={`flex-1 py-4 rounded-xl font-bold text-lg text-white shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 transition-all ${
                    isGenerating || !topic.trim() || (mode === 'upload' && !uploadedImage) || (mode === 'prompt' && !customImagePrompt.trim())
                      ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-[1.02] hover:shadow-xl'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="animate-spin" /> Processando...
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} /> 
                      Gerar {format === 'carousel' ? 'Carrossel' : 'Card'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden border dark:border-slate-700"
              style={{ backgroundColor: profile.primaryColor }}
            >
              {profile.logoUrl ? (
                <img
                  src={profile.logoUrl}
                  alt="Logo"
                  className="w-full h-full object-cover"
                  style={{ transform: `scale(${profile.logoScale ?? 1})` }}
                />
              ) : (
                <span className="text-white text-xs font-bold">{profile.name ? profile.name.substring(0, 2) : 'ME'}</span>
              )}
            </div>
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100 text-sm">{profile.name || 'Sua Empresa'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{profile.industry || 'Ramo de Atividade'}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm" style={{ background: profile.primaryColor }} title="Primária"></div>
            <div className="w-6 h-6 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm" style={{ background: profile.secondaryColor }} title="Secundária"></div>
          </div>
        </div>
      </div>

      {/* Right: Preview */}
      <div className="flex flex-col h-full min-h-[500px] min-w-0 w-full">
        {activeCard ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 min-w-0 w-full">
            
            {/* Seletor de Formato - visível no mobile para aplicar formato sem rolar */}
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
                  <div className="grid grid-cols-3 sm:flex gap-2">
                    {FORMATS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setGeneratorState(s => ({ ...s, format: f.id as any }))}
                        className={`px-2 sm:px-3 py-2 rounded-lg text-xs font-medium transition-all border truncate ${
                          format === f.id
                            ? 'bg-blue-50 dark:bg-blue-600/20 border-blue-500 text-blue-700 dark:text-blue-300'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-700'
                        }`}
                        title={f.label}
                      >
                        <span className="sm:hidden">{f.id === 'feed' ? 'Feed' : f.id === 'story' ? 'Story' : 'Carrossel'}</span>
                        <span className="hidden sm:inline">{f.label}</span>
                      </button>
                    ))}
                  </div>
                  {format === 'carousel' && (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-slate-500 dark:text-slate-400">Slides:</span>
                      <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md">
                        {[2, 3].map(count => (
                          <button
                            key={count}
                            onClick={() => setGeneratorState(s => ({ ...s, carouselSlidesCount: count }))}
                            className={`px-2 py-1 rounded text-xs font-medium ${carouselSlidesCount === count ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                          >
                            {count}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleGenerate(false)}
                  disabled={isGenerating || !topic.trim() || (mode === 'upload' && !uploadedImage) || (mode === 'prompt' && !customImagePrompt.trim())}
                  className="w-full sm:w-auto py-2.5 px-4 rounded-lg text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Gerando...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Gerar com este formato
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Altere o formato e gere novamente para aplicar.</p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
               <div className="flex flex-col gap-2 w-full">
                   <div className="flex items-start gap-2">
                       <Type className="text-slate-400 dark:text-slate-500 shrink-0 mt-1" size={16}/>
                       <textarea 
                          ref={editableHeadlineRef}
                          value={editableHeadline}
                          onChange={(e) => handleEditableTextChange('headline', e.target.value)}
                          className="flex-1 outline-none text-slate-700 dark:text-slate-200 font-bold bg-transparent min-w-0 border-b border-transparent focus:border-blue-200 dark:focus:border-blue-800 resize-none overflow-hidden"
                          placeholder="Editar título da imagem (Manchete)..."
                          rows={1}
                       />
                   </div>
                   <div className="flex items-start gap-2">
                       <Type className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" size={14}/>
                       <textarea 
                          ref={editableSubHeadlineRef}
                          value={editableSubHeadline}
                          onChange={(e) => handleEditableTextChange('subHeadline', e.target.value)}
                          className="flex-1 outline-none text-slate-500 dark:text-slate-400 font-medium text-sm bg-transparent min-w-0 border-b border-transparent focus:border-blue-200 dark:focus:border-blue-800 resize-none overflow-hidden"
                          placeholder="Editar subtítulo da imagem..."
                          rows={1}
                       />
                   </div>
                   <div className="flex items-start gap-2">
                       <Type className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" size={12}/>
                       <textarea 
                          ref={editableCtaRef}
                          value={editableCta}
                          onChange={(e) => handleEditableTextChange('cta', e.target.value)}
                          className="flex-1 outline-none text-slate-400 dark:text-slate-500 font-medium text-xs bg-transparent min-w-0 border-b border-transparent focus:border-blue-200 dark:focus:border-blue-800 resize-none overflow-hidden"
                          placeholder="CTA (ex: Saiba Mais, Compre Agora)..."
                          rows={1}
                       />
                   </div>
               </div>
               
               <div className="flex flex-col gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                   <div className="w-full overflow-x-auto pb-2 -mb-2">
                      <div className="flex gap-2">
                          {TEXT_STYLES.map((style) => (
                              <button
                                key={style.id}
                                onClick={() => handleDesignChange('textStyle', style.id)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${
                                    textStyle === style.id 
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                              >
                                  <style.icon size={14} />
                                  {style.label}
                              </button>
                          ))}
                      </div>
                   </div>

                   {/* Seletores de Cor para Título e Subtítulo */}
                   <div className="flex flex-col gap-2 w-full">
                       {/* Cor do Título */}
                       <div className="flex items-center gap-2 relative">
                           <span className="text-xs text-slate-500 dark:text-slate-400 w-16 shrink-0">Título:</span>
                           <div className="flex gap-1 items-center">
                               <button onClick={() => handleDesignChange('textColor', 'white')} className={`w-5 h-5 rounded-full border ${textColor === 'white' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-white`} title="Título Branco"></button>
                               <button onClick={() => handleDesignChange('textColor', 'black')} className={`w-5 h-5 rounded-full border ${textColor === 'black' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-black`} title="Título Preto"></button>
                               <button onClick={() => handleDesignChange('textColor', 'brand')} className={`w-5 h-5 rounded-full border ${textColor === 'brand' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'}`} style={{background: profile.primaryColor}} title="Título Cor da Marca"></button>
                               {!['white', 'black', 'brand'].includes(textColor) && (
                                   <div className="w-5 h-5 rounded-full border ring-2 ring-blue-400" style={{ background: textColor }} title={`Cor atual: ${textColor}`} />
                               )}
                               <button 
                                   onClick={() => { setShowColorPalette(!showColorPalette); setShowSubColorPalette(false); setShowCtaColorPalette(false); }}
                                   className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 ${showColorPalette ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border-blue-300' : ''}`}
                                   title="Abrir paleta de cores do título"
                               >
                                   <Pipette size={12} />
                               </button>
                           </div>
                           
                           {/* Paleta de cores Material Design - Título */}
                           {showColorPalette && (
                               <div 
                                   ref={colorPaletteRef}
                                   className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 animate-in fade-in zoom-in-95 duration-200"
                               >
                                   <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">Cor do Título</p>
                                   <div className="flex flex-col gap-1" onMouseLeave={() => setPreviewColor(null)}>
                                       {COLOR_PALETTE.map((row, rowIndex) => (
                                           <div key={rowIndex} className="flex gap-0.5">
                                               {row.map((color, colIndex) => (
                                                   <button
                                                       key={`title-${rowIndex}-${colIndex}`}
                                                       onClick={() => { handleDesignChange('textColor', color); setPreviewColor(null); setShowColorPalette(false); }}
                                                       onMouseEnter={() => setPreviewColor(color)}
                                                       className={`w-5 h-5 rounded-sm hover:scale-125 hover:z-10 transition-transform ${textColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                                                       style={{ backgroundColor: color }}
                                                       title={color}
                                                   />
                                               ))}
                                           </div>
                                       ))}
                                   </div>
                                   <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
                                       <span className="text-xs text-slate-500 dark:text-slate-400">Personalizada:</span>
                                       <input ref={colorPickerRef} type="color" value={textColor.startsWith('#') ? textColor : '#ffffff'} onChange={(e) => handleDesignChange('textColor', e.target.value)} className="w-8 h-6 rounded cursor-pointer border border-slate-300 dark:border-slate-600" />
                                       <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">{textColor.startsWith('#') ? textColor : ''}</span>
                                   </div>
                               </div>
                           )}
                       </div>
                       
                       {/* Cor do Subtítulo */}
                       <div className="flex items-center gap-2 relative">
                           <span className="text-xs text-slate-500 dark:text-slate-400 w-16 shrink-0">Subtítulo:</span>
                           <div className="flex gap-1 items-center">
                               <button onClick={() => handleDesignChange('subHeadlineColor', 'white')} className={`w-5 h-5 rounded-full border ${subHeadlineColor === 'white' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-white`} title="Subtítulo Branco"></button>
                               <button onClick={() => handleDesignChange('subHeadlineColor', 'black')} className={`w-5 h-5 rounded-full border ${subHeadlineColor === 'black' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-black`} title="Subtítulo Preto"></button>
                               <button onClick={() => handleDesignChange('subHeadlineColor', 'brand')} className={`w-5 h-5 rounded-full border ${subHeadlineColor === 'brand' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'}`} style={{background: profile.primaryColor}} title="Subtítulo Cor da Marca"></button>
                               {!['white', 'black', 'brand'].includes(subHeadlineColor) && (
                                   <div className="w-5 h-5 rounded-full border ring-2 ring-blue-400" style={{ background: subHeadlineColor }} title={`Cor atual: ${subHeadlineColor}`} />
                               )}
                               <button 
                                   onClick={() => { setShowSubColorPalette(!showSubColorPalette); setShowColorPalette(false); setShowCtaColorPalette(false); }}
                                   className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 ${showSubColorPalette ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border-blue-300' : ''}`}
                                   title="Abrir paleta de cores do subtítulo"
                               >
                                   <Pipette size={12} />
                               </button>
                           </div>
                           
                           {/* Paleta de cores Material Design - Subtítulo */}
                           {showSubColorPalette && (
                               <div 
                                   ref={subColorPaletteRef}
                                   className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 animate-in fade-in zoom-in-95 duration-200"
                               >
                                   <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">Cor do Subtítulo</p>
                                   <div className="flex flex-col gap-1" onMouseLeave={() => setPreviewSubColor(null)}>
                                       {COLOR_PALETTE.map((row, rowIndex) => (
                                           <div key={rowIndex} className="flex gap-0.5">
                                               {row.map((color, colIndex) => (
                                                   <button
                                                       key={`sub-${rowIndex}-${colIndex}`}
                                                       onClick={() => { handleDesignChange('subHeadlineColor', color); setPreviewSubColor(null); setShowSubColorPalette(false); }}
                                                       onMouseEnter={() => setPreviewSubColor(color)}
                                                       className={`w-5 h-5 rounded-sm hover:scale-125 hover:z-10 transition-transform ${subHeadlineColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                                                       style={{ backgroundColor: color }}
                                                       title={color}
                                                   />
                                               ))}
                                           </div>
                                       ))}
                                   </div>
                                   <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
                                       <span className="text-xs text-slate-500 dark:text-slate-400">Personalizada:</span>
                                       <input ref={subColorPickerRef} type="color" value={subHeadlineColor.startsWith('#') ? subHeadlineColor : '#ffffff'} onChange={(e) => handleDesignChange('subHeadlineColor', e.target.value)} className="w-8 h-6 rounded cursor-pointer border border-slate-300 dark:border-slate-600" />
                                       <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">{subHeadlineColor.startsWith('#') ? subHeadlineColor : ''}</span>
                                   </div>
                               </div>
                           )}
                       </div>
                       
                       {/* Cor do CTA */}
                       <div className="flex items-center gap-2 relative">
                           <span className="text-xs text-slate-500 dark:text-slate-400 w-16 shrink-0">CTA:</span>
                           <div className="flex gap-1 items-center">
                               <button onClick={() => handleDesignChange('ctaColor', 'white')} className={`w-5 h-5 rounded-full border ${ctaColor === 'white' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-white`} title="CTA Branco"></button>
                               <button onClick={() => handleDesignChange('ctaColor', 'black')} className={`w-5 h-5 rounded-full border ${ctaColor === 'black' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'} bg-black`} title="CTA Preto"></button>
                               <button onClick={() => handleDesignChange('ctaColor', 'brand')} className={`w-5 h-5 rounded-full border ${ctaColor === 'brand' ? 'ring-2 ring-blue-400' : 'border-slate-300 dark:border-slate-600'}`} style={{background: profile.primaryColor}} title="CTA Cor da Marca"></button>
                               {!['white', 'black', 'brand'].includes(ctaColor) && (
                                   <div className="w-5 h-5 rounded-full border ring-2 ring-blue-400" style={{ background: ctaColor }} title={`Cor atual: ${ctaColor}`} />
                               )}
                               <button 
                                   onClick={() => { setShowCtaColorPalette(!showCtaColorPalette); setShowColorPalette(false); setShowSubColorPalette(false); }}
                                   className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 ${showCtaColorPalette ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border-blue-300' : ''}`}
                                   title="Abrir paleta de cores do CTA"
                               >
                                   <Pipette size={12} />
                               </button>
                           </div>
                           
                           {/* Paleta de cores Material Design - CTA */}
                           {showCtaColorPalette && (
                               <div 
                                   ref={ctaColorPaletteRef}
                                   className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 animate-in fade-in zoom-in-95 duration-200"
                               >
                                   <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">Cor do CTA</p>
                                   <div className="flex flex-col gap-1" onMouseLeave={() => setPreviewCtaColor(null)}>
                                       {COLOR_PALETTE.map((row, rowIndex) => (
                                           <div key={rowIndex} className="flex gap-0.5">
                                               {row.map((color, colIndex) => (
                                                   <button
                                                       key={`cta-${rowIndex}-${colIndex}`}
                                                       onClick={() => { handleDesignChange('ctaColor', color); setPreviewCtaColor(null); setShowCtaColorPalette(false); }}
                                                       onMouseEnter={() => setPreviewCtaColor(color)}
                                                       className={`w-5 h-5 rounded-sm hover:scale-125 hover:z-10 transition-transform ${ctaColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                                                       style={{ backgroundColor: color }}
                                                       title={color}
                                                   />
                                               ))}
                                           </div>
                                       ))}
                                   </div>
                                   <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
                                       <span className="text-xs text-slate-500 dark:text-slate-400">Personalizada:</span>
                                       <input ref={ctaColorPickerRef} type="color" value={ctaColor.startsWith('#') ? ctaColor : '#ffffff'} onChange={(e) => handleDesignChange('ctaColor', e.target.value)} className="w-8 h-6 rounded cursor-pointer border border-slate-300 dark:border-slate-600" />
                                       <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">{ctaColor.startsWith('#') ? ctaColor : ''}</span>
                                   </div>
                               </div>
                           )}
                       </div>
                   </div>
                   
                   <div className="flex items-center justify-between flex-wrap gap-2">

                       <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-3">
                           <button 
                             onClick={() => handleDesignChange('textPosition', 'top')} 
                             className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${textPosition === 'top' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`}
                             title="Posição Texto: Topo"
                            >
                               <ArrowUpToLine size={18} />
                           </button>
                           <button 
                             onClick={() => handleDesignChange('textPosition', 'center')} 
                             className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${textPosition === 'center' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`}
                             title="Posição Texto: Centro"
                            >
                               <AlignVerticalJustifyCenter size={18} />
                           </button>
                           <button 
                             onClick={() => handleDesignChange('textPosition', 'bottom')}
                             className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${textPosition === 'bottom' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`}
                             title="Posição Texto: Base"
                            >
                               <ArrowDownToLine size={18} />
                           </button>
                           <button 
                             onClick={() => handleDesignChange('textPosition', 'split')}
                             className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${textPosition === 'split' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`}
                             title="Título em cima, Subtítulo e CTA embaixo"
                            >
                               <ArrowUpDown size={18} />
                           </button>
                           {textPosition === 'split' && (
                             <button
                               type="button"
                               onClick={() => setSplitDragEnabled(v => !v)}
                               className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium border transition-colors ${splitDragEnabled ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                               title={splitDragEnabled ? 'Desligar modo arrastar' : 'Ligar: arrastar título e subtítulo com o dedo ou mouse no card'}
                             >
                               <Hand size={16} />
                               <span className="hidden sm:inline">{splitDragEnabled ? 'Arrastar ligado' : 'Mover com mouse'}</span>
                             </button>
                           )}
                       </div>
                       
                       <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-3">
                          <button onClick={() => handleDesignChange('logoPosition', 'top-left')} className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoPosition === 'top-left' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} title="Logo: Canto Superior Esquerdo"><ArrowUpLeft size={18} /></button>
                          <button onClick={() => handleDesignChange('logoPosition', 'top-right')} className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoPosition === 'top-right' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} title="Logo: Canto Superior Direito"><ArrowUpRight size={18} /></button>
                          <button onClick={() => handleDesignChange('logoPosition', 'bottom-left')} className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoPosition === 'bottom-left' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} title="Logo: Canto Inferior Esquerdo"><ArrowDownLeft size={18} /></button>
                          <button onClick={() => handleDesignChange('logoPosition', 'bottom-right')} className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoPosition === 'bottom-right' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} title="Logo: Canto Inferior Direito"><ArrowDownRight size={18} /></button>
                       </div>

                       {/* Logo Display Mode Toggle */}
                       <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-3">
                          <button 
                            onClick={() => handleDesignChange('logoDisplayMode', 'logo-name')} 
                            className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoDisplayMode === 'logo-name' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} 
                            title="Logo + Nome da Empresa"
                          >
                            <Tag size={18} />
                          </button>
                          <button 
                            onClick={() => handleDesignChange('logoDisplayMode', 'logo-only')} 
                            className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${logoDisplayMode === 'logo-only' ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : ''}`} 
                            title="Apenas Logo"
                          >
                            <Circle size={18} />
                          </button>
                       </div>
                   </div>
               </div>
            </div>

            <div 
              className="w-full max-w-full min-w-0 rounded-xl overflow-hidden shadow-2xl bg-slate-900 group"
              style={{ 
                position: 'relative',
                paddingBottom: '100%',
                height: 0,
              }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {downloadProgress && (
                <div 
                  data-html2canvas-ignore="true" 
                  className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm z-40 text-white transition-opacity duration-300"
                >
                    <RefreshCw className="animate-spin mb-4" size={36} />
                    <span className="font-bold text-xl drop-shadow-md text-center px-4">
                        {downloadProgress.current < downloadProgress.total
                            ? `Capturando slide ${downloadProgress.current} de ${downloadProgress.total}...`
                            : `Compactando ${downloadProgress.total} arquivos...`
                        }
                    </span>
                    <span className="text-sm text-slate-300 mt-2">Por favor, aguarde.</span>
                </div>
              )}

              {/* Container 1:1 com imagem de fundo */}
              <div ref={cardRef} id="card-capture-target" className="absolute inset-0">
                {(isGenerating || isImageLoading) && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm z-30 text-white transition-opacity duration-300">
                        <RefreshCw className="animate-spin mb-3" size={32} />
                        <span className="font-bold text-lg drop-shadow-md">
                            {isGenerating ? 'Criando design...' : 'Renderizando imagem HD...'}
                        </span>
                        <span className="text-xs text-slate-300 mt-1">Isso pode levar alguns segundos</span>
                    </div>
                )}

                <img 
                  src={activeCard.imageUrl} 
                  alt="Card Gerado" 
                  className="w-full h-full object-cover select-none pointer-events-none"
                  crossOrigin="anonymous"
                  onLoad={() => setIsImageLoading(false)}
                  onError={(e) => {
                      setIsImageLoading(false);
                      const target = e.target as HTMLImageElement;
                      target.onerror = null; 
                      const bgColor = profile.primaryColor.replace('#', '');
                      const txt = encodeURIComponent(activeCard.headline || "InstaCard");
                      target.src = `https://placehold.co/1080x1080/${bgColor}/FFFFFF?text=${txt}`;
                  }}
                />
                
                {/* Logo com modo de exibição: logo-name ou logo-only */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="pointer-events-auto" style={{ transform: 'scale(0.85)', transformOrigin: 'center center' }}>
                    {renderTextOverlay(activeCard, activeCard?.textPosition === 'split' && splitDragEnabled ? { overlayRef: splitOverlayRef, onSplitDragStart: handleSplitDragStart, splitDragState } : undefined)}
                  </div>
                </div>
                
                {/* Logo wrapper for 10% smaller */}
                <div className={`absolute z-10 ${getLogoPositionClass(activeCard)}`} style={{ transform: 'scale(0.90)', transformOrigin: 'top left' }}>
                {(activeCard.logoDisplayMode || 'logo-name') === 'logo-name' ? (
                  <div className="bg-white/95 dark:bg-black/80 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg flex items-center gap-2.5">
                    {profile.logoUrl && (
                      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                        <img
                          src={profile.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                          style={{ transform: `scale(${profile.logoScale ?? 1})` }}
                        />
                      </div>
                    )}
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{profile.name || 'Sua Empresa'}</span>
                  </div>
                ) : (
                  <>
                    {profile.logoUrl ? (
                      <div
                        className="w-[72px] h-[72px] rounded-full overflow-hidden flex items-center justify-center"
                        style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))' }}
                      >
                        <img
                          src={profile.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                          style={{ transform: `scale(${profile.logoScale ?? 1})` }}
                        />
                      </div>
                    ) : (
                      <div 
                        className="w-[72px] h-[72px] rounded-full flex items-center justify-center text-white font-bold text-xl"
                        style={{ 
                          backgroundColor: profile.primaryColor,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
                        }}
                      >
                        {profile.name ? profile.name.substring(0, 2).toUpperCase() : 'ME'}
                      </div>
                    )}
                  </>
                )}
                </div>
              </div>
                {/* Logo wrapper for 25% smaller */}
                <div className={`absolute z-10 ${getLogoPositionClass(activeCard)}`} style={{ transform: 'scale(0.75)', transformOrigin: 'top left' }}>
                {(activeCard.logoDisplayMode || 'logo-name') === 'logo-name' ? (
                  <div className="bg-white/95 dark:bg-black/80 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg flex items-center gap-2.5">
                    {profile.logoUrl && (
                      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                        <img
                          src={profile.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                          style={{ transform: `scale(${profile.logoScale ?? 1})` }}
                        />
                      </div>
                    )}
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{profile.name || 'Sua Empresa'}</span>
                  </div>
                ) : (
                  <>
                    {profile.logoUrl ? (
                      <div
                        className="w-[72px] h-[72px] rounded-full overflow-hidden flex items-center justify-center"
                        style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))' }}
                      >
                        <img
                          src={profile.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                          style={{ transform: `scale(${profile.logoScale ?? 1})` }}
                        />
                      </div>
                    ) : (
                      <div 
                        className="w-[72px] h-[72px] rounded-full flex items-center justify-center text-white font-bold text-xl"
                        style={{ 
                          backgroundColor: profile.primaryColor,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
                        }}
                      >
                        {profile.name ? profile.name.substring(0, 2).toUpperCase() : 'ME'}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Mobile-only Download Button */}
              <button 
                data-html2canvas-ignore="true"
                onClick={result && result.length > 1 ? downloadAllImages : () => downloadSingleImage('instacard.png')}
                disabled={isDownloading}
                className="md:hidden absolute top-4 right-4 z-30 bg-white/80 dark:bg-black/60 backdrop-blur-sm text-slate-900 dark:text-white p-2.5 rounded-full shadow-md disabled:opacity-50 active:scale-95 transition-transform"
                title={result && result.length > 1 ? "Baixar Todos os Slides" : "Baixar Imagem"}
              >
                {isDownloading ? <RefreshCw className="animate-spin" size={20}/> : <Download size={20} />}
              </button>
              
              {/* Carousel Navigation */}
              {result && result.length > 1 && (
                <div data-html2canvas-ignore="true" className="z-50 pointer-events-none absolute inset-0">
                   {/* Left Arrow */}
                  <button 
                      onClick={() => setActiveSlideIndex(p => (p === 0 ? result.length - 1 : p - 1))} 
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 dark:bg-black/50 text-slate-800 dark:text-white p-2 rounded-full shadow-md hover:scale-110 transition-transform pointer-events-auto"
                      aria-label="Anterior"
                  >
                      <ChevronLeft/>
                  </button>

                  {/* Right Arrow */}
                  <button 
                      onClick={() => setActiveSlideIndex(p => (p === result.length - 1 ? 0 : p + 1))} 
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 dark:bg-black/50 text-slate-800 dark:text-white p-2 rounded-full shadow-md hover:scale-110 transition-transform pointer-events-auto"
                      aria-label="Próximo"
                  >
                      <ChevronRight/>
                  </button>

                  {/* Dots Indicator */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 pointer-events-auto">
                    {result.map((_, i) => (
                        <button 
                            key={i} 
                            onClick={() => setActiveSlideIndex(i)} 
                            className={`w-2 h-2 rounded-full transition-all ${activeSlideIndex === i ? 'bg-white scale-125' : 'bg-white/50'}`}
                            aria-label={`Ir para slide ${i + 1}`}
                        ></button>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Desktop-only Hover Overlay (oculto quando "Mover com mouse" está ligado para não atrapalhar o arraste) */}
              {!(textPosition === 'split' && splitDragEnabled) && (
              <div 
                 data-html2canvas-ignore="true"
                 className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex items-center justify-center gap-4 z-20"
              >
                <button 
                  onClick={result && result.length > 1 ? downloadAllImages : () => downloadSingleImage('instacard.png')}
                  disabled={isDownloading}
                  className="bg-white text-slate-900 p-3 rounded-full hover:scale-110 transition-transform shadow-lg disabled:opacity-50"
                  title={result && result.length > 1 ? "Baixar Todos os Slides" : "Baixar Imagem"}
                >
                  {isDownloading ? <RefreshCw className="animate-spin" size={24}/> : <Download size={24} />}
                </button>
              </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500 transition-shadow relative">
              {isTextGenerating && (
                <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-xl animate-in fade-in duration-300">
                    <RefreshCw size={24} className="animate-spin text-blue-500" />
                    <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                        Ajustando a legenda...
                    </p>
                </div>
              )}
              
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Legenda Principal do Post</p>
                <button 
                  onClick={copyCaption}
                  disabled={isTextGenerating}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium flex items-center gap-1 bg-blue-50 dark:bg-blue-950/50 px-2 py-1 rounded-md transition-colors disabled:opacity-50"
                >
                  <Copy size={14} /> Copiar Texto
                </button>
              </div>
              
              <textarea
                ref={editableCaptionRef}
                value={editableCaption}
                onChange={(e) => handleEditableTextChange('caption', e.target.value)}
                className="w-full text-slate-600 dark:text-slate-300 text-sm leading-relaxed border-none focus:ring-0 p-0 resize-none min-h-[100px] bg-transparent outline-none overflow-hidden disabled:cursor-not-allowed"
                placeholder="Edite sua legenda aqui..."
                disabled={isTextGenerating}
              />

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1">
                {activeCard.hashtags.map((tag, idx) => (
                  <span key={idx} className="text-xs text-blue-500 dark:text-blue-400">{tag}</span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 p-8 text-center">
            {isGenerating ? (
              <div className="space-y-4">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="font-medium text-slate-600 dark:text-slate-300">
                    {format === 'carousel' ? 'Criando roteiro...' : 'Projetando visual...'}
                </p>
                <p className="text-sm max-w-xs mx-auto">
                    {format === 'carousel'
                      ? `Gerando ${carouselSlidesCount} slides para sua campanha...`
                      : 'Criando conteúdo para seu negócio...'
                    }
                </p>
              </div>
            ) : (
              <div className="animate-in fade-in duration-500">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-blue-500/20">
                  <Sparkles size={48} />
                </div>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Seu conteúdo aparecerá aqui!</h3>
                <p className="max-w-md mt-3 text-lg leading-relaxed">
                    Siga os passos ao lado para criar seu primeiro post profissional com Inteligência Artificial.
                </p>
                <div className="mt-8 text-left bg-white dark:bg-slate-800 p-6 rounded-xl space-y-4 border border-slate-200 dark:border-slate-700">
                  <p className="flex items-start gap-3"><strong className="text-blue-600 dark:text-blue-400">1. Defina o Tópico:</strong> Sobre o que é o seu post?</p>
                  <p className="flex items-start gap-3"><strong className="text-blue-600 dark:text-blue-400">2. Escolha o Modo:</strong> Deixe a IA criar tudo, descreva a imagem ou use sua própria foto.</p>
                  <p className="flex items-start gap-3"><strong className="text-blue-600 dark:text-blue-400">3. Clique em Gerar:</strong> Veja a mágica acontecer em segundos!</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Generator;