import { useVolumeStore } from "store/volumeStore";
import { Container, Label, ProgressBarContainer, ProgressBarFill } from "./styled";

export function GradientProgressIndicator() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const gradientStatus = useVolumeStore((state) =>
    state.activeVolumeId
      ? state.volumes[state.activeVolumeId]?.gradientStatus
      : null
  );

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
