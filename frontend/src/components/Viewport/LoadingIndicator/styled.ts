import styled, { keyframes } from "styled-components";

export const Container = styled.div`
  position: absolute;
  bottom: 12px;
  left: 12px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  color: rgba(255, 255, 255, 0.7);
  pointer-events: none;
  user-select: none;
`;

export const ProgressBarContainer = styled.div`
  width: 60px;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  overflow: hidden;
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

export const Label = styled.span`
  opacity: 0.8;
  font-size: 11px;
`;
