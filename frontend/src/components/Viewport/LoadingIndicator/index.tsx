import {
  selectActiveVolume,
  selectActiveVolumeId,
  selectLoadingVolume,
  useAppSelector,
} from "shared/store";
import {
  Container,
  Label,
  ProgressBarContainer,
  ProgressBarFill,
  ProgressBarIndeterminate,
} from "./styled";

export function LoadingIndicator() {
  const loadingVolume = useAppSelector(selectLoadingVolume);
  const activeVolumeId = useAppSelector(selectActiveVolumeId);
  const activeVolume = useAppSelector(selectActiveVolume);
  const gradientStatus = activeVolume?.gradientStatus ?? null;

  const isLoading = loadingVolume;
  const isOptimizing = activeVolumeId && gradientStatus?.computing;

  if (!isLoading && !isOptimizing) return null;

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
