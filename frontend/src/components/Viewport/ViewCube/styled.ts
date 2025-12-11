import styled from "styled-components";

export const Container = styled.div`
  position: absolute;
  top: 12px;
  right: var(--sidebar-offset, 48px);
  width: 100px;
  height: 100px;
  transition: right 0.2s ease-out;
  z-index: 1;
  user-select: none;
`;

export const CanvasWrapper = styled.div`
  position: absolute;
  top: 10px;
  left: 10px;
  width: 80px;
  height: 80px;
`;

export const RotateButton = styled.button`
  position: absolute;
  z-index: 1;
  width: 20px;
  height: 20px;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8c8c8c;
  opacity: 0.8;
  font-size: 18px;
  line-height: 1;
  transition: color 0.15s ease;
  user-select: none;

  &:hover {
    color: #fff;
  }

  &:active {
    color: rgba(140, 140, 140, 0.9);
  }
`;

export const RotateLeftButton = styled(RotateButton)`
  top: 10px;
  left: 10px;
  transform: rotate(-45deg);
`;

export const RotateRightButton = styled(RotateButton)`
  top: 10px;
  right: 10px;
  transform: rotate(45deg);
`;

export const ArrowButton = styled(RotateButton)`
  font-size: 14px;
`;

export const ArrowUp = styled(ArrowButton)`
  top: -2px;
  left: 50%;
  font-size: 18px;
  transform: translateX(-50%);
`;

export const ArrowDown = styled(ArrowButton)`
  bottom: -2px;
  left: 50%;
  font-size: 18px;
  transform: translateX(-50%);
`;

export const ArrowLeft = styled(ArrowButton)`
  top: 50%;
  left: -2px;
  transform: translateY(-50%);
`;

export const ArrowRight = styled(ArrowButton)`
  top: 50%;
  right: -2px;
  transform: translateY(-50%);
`;

export const SmallButton = styled.button`
  position: absolute;
  background: none;
  border: none;
  padding: 3px 4px;
  cursor: pointer;
  color: #8c8c8c;
  opacity: 0.8;
  font-size: 10px;
  line-height: 1;
  user-select: none;
  transition: color 0.15s ease;
  border-radius: 4px;
  z-index: 1;

  &:hover {
    color: #fff;
    background-color: rgba(140, 140, 140, 0.3);
  }
`;

export const IncrementToggle = styled(SmallButton)`
  bottom: 4px;
  right: 4px;
`;

export const FitButton = styled(SmallButton)`
  bottom: 4px;
  left: 4px;
`;
