import React, { useRef } from 'react';

interface OtpCodeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  onComplete?: (code: string) => void;
}

const CODE_LENGTH = 6;

export const OtpCodeInput: React.FC<OtpCodeInputProps> = ({
  value,
  onChange,
  disabled = false,
  hasError = false,
  onComplete,
}) => {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: CODE_LENGTH }, (_, idx) => value[idx] ?? '');

  const focusIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(CODE_LENGTH - 1, idx));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const commitDigits = (nextDigits: string[], nextFocusIndex?: number) => {
    const joined = nextDigits.join('').slice(0, CODE_LENGTH);
    onChange(joined);
    if (typeof nextFocusIndex === 'number') {
      focusIndex(nextFocusIndex);
    }
    if (joined.length === CODE_LENGTH && /^\d{6}$/.test(joined) && onComplete) {
      onComplete(joined);
    }
  };

  const handleChange = (index: number, raw: string) => {
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = [...digits];
      next[index] = '';
      commitDigits(next);
      return;
    }

    // Handle multi-character input (autofill / mobile paste into one slot)
    if (onlyDigits.length > 1) {
      const next = [...digits];
      for (let offset = 0; offset < onlyDigits.length && index + offset < CODE_LENGTH; offset += 1) {
        next[index + offset] = onlyDigits[offset];
      }
      const target = Math.min(CODE_LENGTH - 1, index + onlyDigits.length);
      commitDigits(next, target);
      return;
    }

    const next = [...digits];
    next[index] = onlyDigits;
    commitDigits(next, index < CODE_LENGTH - 1 ? index + 1 : undefined);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = '';
        commitDigits(next, index);
      } else if (index > 0) {
        next[index - 1] = '';
        commitDigits(next, index - 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusIndex(index - 1);
      return;
    }
    if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault();
      focusIndex(index + 1);
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      focusIndex(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      focusIndex(CODE_LENGTH - 1);
    }
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();

    const startIndex = pasted.length >= CODE_LENGTH ? 0 : index;
    const next = [...digits];
    for (let offset = 0; offset < pasted.length && startIndex + offset < CODE_LENGTH; offset += 1) {
      next[startIndex + offset] = pasted[offset];
    }
    const target = Math.min(CODE_LENGTH - 1, startIndex + pasted.length);
    commitDigits(next, target);
  };

  return (
    <div
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
      role="group"
      aria-label="6-digit verification code"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoFocus={index === 0}
          maxLength={CODE_LENGTH}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
          className={`w-full aspect-square max-h-14 text-center font-display text-xl sm:text-2xl font-bold rounded-lg bg-white dark:bg-[#151A2B] border text-[#151A2B] dark:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#7256E8] focus:border-[#7256E8] disabled:opacity-60 ${
            hasError
              ? 'border-rose-400 dark:border-rose-700'
              : digit
                ? 'border-[#7256E8]/70 dark:border-[#7256E8]/70'
                : 'border-slate-300 dark:border-slate-700'
          }`}
        />
      ))}
    </div>
  );
};
