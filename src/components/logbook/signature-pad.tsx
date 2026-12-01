"use client";

import { useRef, useState, type PointerEvent } from "react";
export function SignaturePad() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [value, setValue] = useState("");
  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * event.currentTarget.width / rect.width, y: (event.clientY - rect.top) * event.currentTarget.height / rect.height };
  }
  return <div className="signature-pad"><div className="signature-pad__heading"><span>Draw your signature <small>(optional)</small></span><button type="button" onClick={() => { canvas.current?.getContext("2d")?.clearRect(0, 0, 760, 160); setValue(""); }}>Clear</button></div>
    <canvas ref={canvas} width={760} height={160} role="img" aria-label="Optional signature drawing pad. You can type your signature in the full name field instead."
      onPointerDown={(event) => { drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); const ctx = event.currentTarget.getContext("2d"); const p = point(event); if (ctx) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#191a23"; } }}
      onPointerMove={(event) => { if (!drawing.current) return; const p = point(event); const ctx = event.currentTarget.getContext("2d"); ctx?.lineTo(p.x, p.y); ctx?.stroke(); }}
      onPointerUp={(event) => { drawing.current = false; setValue(event.currentTarget.toDataURL("image/png")); }}
      onPointerCancel={() => { drawing.current = false; }}
    /><input type="hidden" name="signatureImage" value={value} />
  </div>;
}
