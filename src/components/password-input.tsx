"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { visibilityLabel?: string };
export function PasswordInput({ visibilityLabel = "password", className = "", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <input {...props} type={visible ? "text" : "password"} className={"field-input password-field " + className} />
    <button type="button" onClick={() => setVisible((value) => !value)} aria-label={(visible ? "Hide " : "Show ") + visibilityLabel} aria-pressed={visible} className="password-visibility">
      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  </div>;
}
