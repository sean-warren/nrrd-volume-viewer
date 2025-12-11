import { useVolumeStore } from "store/volumeStore";
import styled from "styled-components";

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

const Label = styled.span`
  opacity: 0.8;
`;

export function GradientProgressIndicator() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const gradientStatus = useVolumeStore((state) =>
    state.activeVolumeId
      ? state.volumes[state.activeVolumeId]?.gradientStatus
      : null
  );

  // Don't show if no volume or not computing
  if (!activeVolumeId || !gradientStatus?.computing) {
    return null;
  }

  return (
    <Container>
      <Label>Optimizing</Label>
      <ProgressBarContainer>
        <ProgressBarFill $progress={gradientStatus.progress} />
      </ProgressBarContainer>
    </Container>
  );
}
