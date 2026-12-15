import React from 'react';
import clsx from 'clsx';
import './Input.css';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className,
  id,
  ...props
}, ref) => {
  const generatedId = React.useId();
  const inputId = id || generatedId;

  return (
    <div className={clsx('shoky-input-group', error && 'has-error', className)}>
      {label && <label htmlFor={inputId} className="input-label">{label}</label>}
      <div className="input-wrapper">
        {leftIcon && <span className="input-icon left">{leftIcon}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helperText ? inputId + '-hint' : undefined}
          className={clsx('shoky-input', leftIcon && 'has-left-icon', rightIcon && 'has-right-icon')}
          {...props}
        />
        {rightIcon && <span className="input-icon right">{rightIcon}</span>}
      </div>
      {error ? (
        <span id={inputId + '-hint'} className="input-error-msg">{error}</span>
      ) : helperText ? (
        <span id={inputId + '-hint'} className="input-helper-msg">{helperText}</span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
