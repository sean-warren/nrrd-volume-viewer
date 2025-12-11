import styled, { keyframes } from "styled-components";

export const Container = styled.div<{ $centered?: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: ${(p) => (p.$centered ? "12px" : "8px")};
  padding: ${(p) => (p.$centered ? "16px 24px" : "6px 10px")};
  background: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  color: rgba(255, 255, 255, 0.7);
  pointer-events: none;
  user-select: none;

  /*
   * Use calc() with container query units for smooth position interpolation.
   */
  transform: ${(p) =>
    p.$centered
      ? "translate(calc(50cqw - 50%), calc(50cqh - 50%))"
      : "translate(12px, calc(100cqh - 100% - 12px))"};

  transition: transform 0.3s ease-out, padding 0.3s ease-out, gap 0.3s ease-out;
`;

export const ProgressBarContainer = styled.div<{ $large?: boolean }>`
  width: ${(p) => (p.$large ? "120px" : "60px")};
  height: ${(p) => (p.$large ? "6px" : "4px")};
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  overflow: hidden;
  transition: width 0.3s ease-out, height 0.3s ease-out;
`;

export const ProgressBarFill = styled.div<{ $progress: number }>`
  height: 100%;
  width: ${(p) => p.$progress * 100}%;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  transition: width 0.1s ease-out;
`;

const indeterminateAnimation = keyframes`
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(200%);
  }
`;

export const ProgressBarIndeterminate = styled.div`
  height: 100%;
  width: 50%;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  animation: ${indeterminateAnimation} 1s ease-in-out infinite;
`;

export const Label = styled.span<{ $large?: boolean }>`
  opacity: 0.8;
  font-size: ${(p) => (p.$large ? "14px" : "11px")};
  transition: font-size 0.3s ease-out;
`;
