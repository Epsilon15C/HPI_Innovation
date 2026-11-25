import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, X } from 'lucide-react';
import type { PhotoDetailProps } from '../types/hpi';
import { DialogFrame } from '../components/DialogFrame';
import { photoDisplayRotation } from '../../../shared/photo-presentation';

export function ClientPhotoDetail({ photo, onClose }: PhotoDetailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  const rotation = photoDisplayRotation(photo);

  // Render high-res image to canvas with correct rotation
  useEffect(() => {
    let active = true;
    const img = new Image();

    img.onload = () => {
      if (!active) return;
      try {
        const turned = rotation % 180 !== 0;
        const w = turned ? img.naturalHeight : img.naturalWidth;
        const h = turned ? img.naturalWidth : img.naturalHeight;

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.translate(w / 2, h / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(
          img,
          -(turned ? h : w) / 2,
          -(turned ? w : h) / 2,
          turned ? h : w,
          turned ? w : h,
        );

        setLoaded(true);
      } catch {
        setError('No se pudo procesar la fotografía.');
      }
    };

    img.onerror = () => {
      if (active) setError('No se pudo cargar la imagen.');
    };

    img.src = photo.dataUrl;

    return () => {
      active = false;
      img.onload = null;
      img.onerror = null;
    };
  }, [photo.dataUrl, rotation]);

  // Wheel zoom handler with passive: false to prevent outer scrolling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setScale((prev) => {
        const next = Math.min(Math.max(prev * zoomFactor, 1), 6);
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
        }
        return next;
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev * 1.25, 6));
  };

  const handleZoomOut = () => {
    setScale((prev) => {
      const next = Math.max(prev / 1.25, 1);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleDoubleClick = () => {
    if (scale > 1) {
      handleResetZoom();
    } else {
      setScale(2.5);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && scale > 1) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  // Touch support for mobile / tablet
  const touchState = useRef({ dist: 0, startPan: { x: 0, y: 0 }, startTouch: { x: 0, y: 0 } });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && scale > 1) {
      setIsDragging(true);
      touchState.current.startTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      touchState.current.startPan = { ...pan };
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      touchState.current.dist = dist;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging && scale > 1) {
      const dx = e.touches[0].clientX - touchState.current.startTouch.x;
      const dy = e.touches[0].clientY - touchState.current.startTouch.y;
      setPan({
        x: touchState.current.startPan.x + dx,
        y: touchState.current.startPan.y + dy,
      });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      if (touchState.current.dist > 0) {
        const factor = dist / touchState.current.dist;
        setScale((prev) => {
          const next = Math.min(Math.max(prev * factor, 1), 6);
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      }
      touchState.current.dist = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    touchState.current.dist = 0;
  };

  return (
    <DialogFrame label="Fotografía de inspección" onClose={onClose}>
      <section
        style={{
          width: 'min(780px, 92vw)',
          maxHeight: '82vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: '10px',
          padding: '14px 18px',
          boxShadow: '0 16px 40px rgba(17, 47, 59, 0.18)',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <strong style={{ fontSize: '14px', color: '#112f3b' }}>
              {photo.nombre || 'Fotografía de inspección'}
            </strong>
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '10px',
                background: '#e5f4f6',
                color: '#007e91',
                fontWeight: 600,
              }}
            >
              {Math.round(scale * 100)}%
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Zoom Controls */}
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={scale <= 1}
              title="Reducir zoom"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                padding: 0,
                border: '1px solid #cbdde2',
                borderRadius: '5px',
                background: '#ffffff',
                color: '#165768',
                cursor: scale <= 1 ? 'not-allowed' : 'pointer',
                opacity: scale <= 1 ? 0.45 : 1,
              }}
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={scale >= 6}
              title="Aumentar zoom"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                padding: 0,
                border: '1px solid #cbdde2',
                borderRadius: '5px',
                background: '#ffffff',
                color: '#165768',
                cursor: scale >= 6 ? 'not-allowed' : 'pointer',
                opacity: scale >= 6 ? 0.45 : 1,
              }}
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              title="Restablecer tamaño (100%)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                height: '30px',
                padding: '0 8px',
                border: '1px solid #cbdde2',
                borderRadius: '5px',
                background: '#ffffff',
                color: '#165768',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={13} /> 100%
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Cerrar fotografía"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                height: '30px',
                padding: '0 12px',
                border: '1px solid #cbdde2',
                borderRadius: '5px',
                background: '#f4f9fa',
                color: '#165768',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                marginLeft: '6px',
              }}
            >
              <X size={15} /> Cerrar fotografía
            </button>
          </div>
        </header>

        {/* Viewer Box */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            position: 'relative',
            width: '100%',
            height: '52vh',
            minHeight: '320px',
            maxHeight: '520px',
            background: '#f4f7f8',
            border: '1px solid #dce7ea',
            borderRadius: '6px',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
            userSelect: 'none',
          }}
        >
          {error ? (
            <p style={{ color: '#b91c1c', fontSize: '13px' }}>{error}</p>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label={photo.nombre || 'Fotografía de inspección'}
              style={{
                maxWidth: '96%',
                maxHeight: '96%',
                objectFit: 'contain',
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 0.12s ease-out',
                visibility: loaded ? 'visible' : 'hidden',
                pointerEvents: 'none',
                boxShadow: scale > 1 ? 'none' : '0 2px 10px rgba(0,0,0,0.06)',
                borderRadius: '4px',
              }}
            />
          )}

          {/* Helper hint overlay */}
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(255, 255, 255, 0.92)',
              color: '#526e79',
              fontSize: '11px',
              padding: '3px 10px',
              borderRadius: '16px',
              border: '1px solid #cbdde2',
              boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
              pointerEvents: 'none',
              backdropFilter: 'blur(3px)',
              letterSpacing: '0.1px',
            }}
          >
            {scale > 1
              ? 'Rueda: zoom · Arrastra: mover imagen · Doble clic: restablecer'
              : 'Gira la rueda del mouse o haz doble clic para ampliar'}
          </div>
        </div>
      </section>
    </DialogFrame>
  );
}
