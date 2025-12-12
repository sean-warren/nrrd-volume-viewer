import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Display, Input, Wrapper } from "./styled";

export interface EditableValueProps {
  /** Text shown when not editing (can include formatting/units) */
  displayValue: string;
  /** Numeric value used when entering edit mode */
  value: number;
  /** Minimum allowed value (default: 0) */
  min?: number;
  /** Maximum allowed value (default: 1) */
  max?: number;
  /** Decimal places for rounding when entering edit mode (default: 2) */
  precision?: number;
  /** Called with clamped value on blur or Enter */
  onChange: (value: number) => void;
  /** CSS class for styled-component composition */
  className?: string;
}

/**
 * Inline editable numeric value. Double-click to edit, Enter/blur to commit.
 */
export const EditableValue = memo(function EditableValue({
  displayValue,
  value,
  min = 0,
  max = 1,
  precision = 2,
  onChange,
  className,
}: EditableValueProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus and select all when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = useCallback(() => {
    const rounded = Math.round(value * 10 ** precision) / 10 ** precision;
    setInputValue(rounded.toString());
    setIsEditing(true);
  }, [value, precision]);

  const commitValue = useCallback(() => {
    const parsed = parseFloat(inputValue);
    if (!isNaN(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      onChange(clamped);
    }
    setIsEditing(false);
  }, [inputValue, min, max, onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        commitValue();
      } else if (e.key === "Escape") {
        setIsEditing(false);
      }
    },
    [commitValue]
  );

  return (
    <Wrapper className={className}>
      <Display $hidden={isEditing} onDoubleClick={startEditing}>
        {displayValue}
      </Display>
      {isEditing && (
        <Input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={commitValue}
          onKeyDown={handleKeyDown}
        />
      )}
    </Wrapper>
  );
});
