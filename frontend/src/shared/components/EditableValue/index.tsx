import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Display, Input, Wrapper } from "./styled";

export interface EditableValueProps {
  /** Display text when not editing */
  displayValue: string;
  /** Current numeric value for the input */
  value: number;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Called with validated value on blur/enter */
  onChange: (value: number) => void;
}

/**
 * An inline editable numeric value.
 * Double-click to edit, validates on blur or Enter.
 * Designed to feel like it was always editable.
 */
export const EditableValue = memo(function EditableValue({
  displayValue,
  value,
  min = 0,
  max = 1,
  onChange,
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
    // Round to 2 decimal places to avoid floating point display issues
    const rounded = Math.round(value * 100) / 100;
    setInputValue(rounded.toString());
    setIsEditing(true);
  }, [value]);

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
    <Wrapper>
      {/* Display always renders to maintain size; hidden when editing */}
      <Display $hidden={isEditing} onDoubleClick={startEditing}>
        {displayValue}
      </Display>
      {/* Input overlays when editing */}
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
