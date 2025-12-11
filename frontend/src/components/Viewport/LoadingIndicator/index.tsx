import { useVolumeStore } from "store/volumeStore";
import styled, { keyframes } from "styled-components";

const Container = styled.div`
  position: absolute;
  bottom: 12px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.7);
  pointer-events: none;
  user-select: none;
`;

const ProgressBarContainer = styled.div`
  width: 60px;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: hidden;
`;

const ProgressBarFill = styled.div<{ $progress: number }>`
  height: 100%;
  width: ${(p) => p.$progress * 100}%;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 2px;
  transition: width 0.1s ease-out;
`;

const indeterminateAnimation = keyframes`
  0% {
    left: -30%;
    width: 30%;
  }
  50% {
    width: 40%;
  }
  100% {
    left: 100%;
    width: 30%;
  }
`;

const IndeterminateBar = styled.div`
  position: relative;
  height: 100%;
  width: 30%;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 2px;
  animation: ${indeterminateAnimation} 1.2s ease-in-out infinite;
`;

const Label = styled.span`
  opacity: 0.8;
`;

export function LoadingIndicator() {
  const loadingStatus = useVolumeStore((state) => state.loadingStatus);
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const gradientStatus = useVolumeStore((state) =>
    state.activeVolumeId
      ? state.volumes[state.activeVolumeId]?.gradientStatus
      : null
  );

  // Determine what to show - loading takes priority over gradient computation
  let label: string | null = null;
  let progress = 0;

  if (loadingStatus?.active) {
    label = loadingStatus.stage;
    progress = loadingStatus.progress;
  } else if (activeVolumeId && gradientStatus?.computing) {
    label = "Computing gradients";
    progress = gradientStatus.progress;
  }

  if (!label) {
    return null;
  }

  return (
    <Container>
      <Label>{label}</Label>
      <ProgressBarContainer>
        <ProgressBarFill $progress={progress} />
      </ProgressBarContainer>
    </Container>
  );
}
