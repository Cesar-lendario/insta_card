import React, { useEffect } from 'react';

/**
 * Hook personalizado para redimensionar automaticamente um textarea com base em seu conteúdo.
 * @param ref - A ref do React para o elemento textarea.
 * @param value - O valor (conteúdo) atual do textarea.
 */
const useAutoResizeTextarea = (
  ref: React.RefObject<HTMLTextAreaElement>,
  value: string
) => {
  useEffect(() => {
    const textarea = ref.current;
    if (textarea) {
      // Redefine a altura para 'auto' para recalcular corretamente a altura de rolagem
      // caso o texto seja excluído.
      textarea.style.height = 'auto';
      
      // Define a altura para a altura de rolagem do conteúdo.
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value, ref]);
};

export default useAutoResizeTextarea;