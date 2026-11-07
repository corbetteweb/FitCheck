import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { keepPhoto, resolvePhoto } from '@/features/photos/photoStore';
import { PORTRAIT_BROWN } from '@/features/photos/portrait';

type Point = { x: number; y: number };
type Stroke = { points: Point[]; width: number };

function erase(context: CanvasRenderingContext2D, start: Point, end: Point, width: number) {
  context.globalCompositeOperation = 'destination-out';
  context.lineWidth = width;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(start.x, start.y);
  context.lineTo(end.x, end.y);
  context.stroke();
  context.beginPath();
  context.arc(end.x, end.y, width / 2, 0, Math.PI * 2);
  context.fill();
}

export function PortraitTouchUp({ uri, onApply, onCancel }: { uri: string; onApply: (uri: string) => void; onCancel: () => void }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const original = useRef<HTMLImageElement | null>(null);
  const strokes = useRef<Stroke[]>([]);
  const pointer = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [width, setWidth] = useState(16);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = resolvePhoto(uri);
    image.decode().then(() => {
      const canvas = surface.current;
      if (!active || !canvas) return;
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error();
      ctx.drawImage(image, 0, 0);
      original.current = image;
      setReady(true);
    }).catch(() => { if (active) setError('Could not open this portrait for touch-up.'); });
    return () => { active = false; };
  }, [uri]);

  function draw(event: PointerEvent<HTMLCanvasElement>, start: boolean) {
    const canvas = event.currentTarget;
    const ctx = canvas.getContext('2d');
    if (!ready || saving || !ctx || (start ? pointer.current !== null : pointer.current !== event.pointerId)) return;
    const bounds = canvas.getBoundingClientRect();
    const scale = canvas.width / bounds.width;
    const point = { x: (event.clientX - bounds.left) * scale, y: (event.clientY - bounds.top) * canvas.height / bounds.height };
    if (start) {
      pointer.current = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      strokes.current.push({ width: width * scale, points: [] });
      setCount(strokes.current.length);
    }
    const stroke = strokes.current[strokes.current.length - 1];
    erase(ctx, stroke.points[stroke.points.length - 1] ?? point, point, stroke.width);
    stroke.points.push(point);
  }

  function undo() {
    const canvas = surface.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !original.current) return;
    strokes.current.pop();
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(original.current, 0, 0);
    for (const stroke of strokes.current) {
      stroke.points.forEach((point, i) => erase(ctx, stroke.points[Math.max(0, i - 1)], point, stroke.width));
    }
    setCount(strokes.current.length);
  }

  async function apply() {
    const canvas = surface.current;
    if (!canvas || saving) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error()), 'image/png'));
      const url = URL.createObjectURL(blob);
      try { onApply(await keepPhoto(url, 'image/png')); }
      finally { URL.revokeObjectURL(url); }
    } catch {
      setSaving(false);
      setError('Could not save the touch-up. Try again.');
    }
  }

  return <div style={{ display: 'grid', gap: 12, color: '#38202F' }}>
    <p>Brush over leftover background. Use a smaller brush near hair and clothing.</p>
    <canvas ref={surface} aria-label="Erase leftover portrait background" onPointerDown={e => draw(e, true)} onPointerMove={e => draw(e, false)}
      onLostPointerCapture={e => { if (pointer.current === e.pointerId) pointer.current = null; }}
      style={{ alignSelf: 'center', justifySelf: 'center', maxWidth: '100%', maxHeight: '55vh', touchAction: 'none', cursor: 'crosshair', backgroundColor: PORTRAIT_BROWN }} />
    <label>Brush size <input type="range" min="2" max="64" value={width} onChange={e => setWidth(Number(e.target.value))} /> {width} px</label>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <button disabled={!count || saving} onClick={undo}>Undo stroke</button>
      <button disabled={!count || saving} onClick={() => void apply()}>Apply touch-up</button>
      <button disabled={saving} onClick={onCancel}>Discard touch-up</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </div>;
}
