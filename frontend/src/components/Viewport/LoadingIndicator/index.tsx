import { useVolumeStore } from "store/volumeStore";
import {
  Container,
  Label,
  ProgressBarContainer,
  ProgressBarFill,
  ProgressBarIndeterminate,
} from "./styled";

export function LoadingIndicator() {
  const loadingVolume = useVolumeStore((state) => state.loadingVolume);
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const gradientStatus = useVolumeStore((state) =>
    state.activeVolumeId
      ? state.volumes[state.activeVolumeId]?.gradientStatus
      : null
  );

  const isLoading = loadingVolume;
  const isOptimizing = activeVolumeId && gradientStatus?.computing;

  if (!isLoading && !isOptimizing) {
    return null;
  }

  return (
    <Container $centered={isLoading}>
      <Label $large={isLoading}>{isLoading ? "Loading" : "Optimizing"}</Label>
      <ProgressBarContainer $large={isLoading}>
        {isLoading ? (
          <ProgressBarIndeterminate />
        ) : (
          <ProgressBarFill $progress={gradientStatus?.progress ?? 0} />
        )}
      </ProgressBarContainer>
    </Container>
  );
}
