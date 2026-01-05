import React, { useRef, useEffect } from 'react';

interface HighlightableTextProps {
  content: string;
  onContentChange: (newContent: string) => void;
  className?: string;
  tagName?: 'div' | 'span' | 'p';
}

export const HighlightableText: React.FC<HighlightableTextProps> = ({ 
  content, 
  onContentChange, 
  className = '',
  tagName: Tag = 'div' 
}) => {
  const containerRef = useRef<HTMLElement>(null);

  // Sync content updates from props if they change externally (though typically we drive changes from here)
  useEffect(() => {
    if (containerRef.current && containerRef.current.innerHTML !== content) {
       containerRef.current.innerHTML = content;
    }
  }, [content]);

  const handleMouseUp = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);

    // Ensure selection is strictly within this component
    if (!containerRef.current?.contains(range.commonAncestorContainer)) return;

    try {
      // Create the highlight span
      const span = document.createElement('span');
      span.className = 'bg-yellow-200 dark:bg-yellow-600/60 text-gray-900 dark:text-white rounded px-0.5 cursor-pointer shadow-sm mx-0.5 border-b-2 border-yellow-300 dark:border-yellow-500';
      span.dataset.highlight = 'true';
      span.title = 'Click to remove highlight';

      range.surroundContents(span);
      selection.removeAllRanges();

      // Notify parent of change
      if (containerRef.current) {
        onContentChange(containerRef.current.innerHTML);
      }
    } catch (e) {
      console.warn('Cannot highlight across block boundaries. Try selecting within a single paragraph.');
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    // Check if clicked element is a highlight span
    if (target.tagName === 'SPAN' && target.dataset.highlight === 'true') {
      // Unwrap the span (remove highlight)
      const parent = target.parentNode;
      if (parent) {
        while (target.firstChild) {
          parent.insertBefore(target.firstChild, target);
        }
        parent.removeChild(target);
        
        // Notify parent of change
        if (containerRef.current) {
          onContentChange(containerRef.current.innerHTML);
        }
      }
    }
  };

  return (
    <Tag
      ref={containerRef as any}
      className={className}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
};