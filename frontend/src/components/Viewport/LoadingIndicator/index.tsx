import {
  selectActiveViewport,
  selectDataMetadata,
  selectDocumentById,
  useAppSelector,
} from "shared/store";
import type { VolumeDocument } from "shared/types/document";
import {
  Container,
  Label,
  ProgressBarContainer,
  ProgressBarFill,
  ProgressBarIndeterminate,
} from "./styled";

export function LoadingIndicator() {
  // Get active document via viewport
  const activeViewport = useAppSelector(selectActiveViewport);
  const documentId = activeViewport?.documentId;
  const document = useAppSelector((state) =>
    selectDocumentById(state, documentId ?? null)
  ) as VolumeDocument | undefined;
  const dataId = document?.dataId;
  const dataMetadata = useAppSelector((state) =>
    dataId ? selectDataMetadata(state, dataId) : undefined
  );

  const isLoading = dataMetadata?.status === "loading";
  const gradientStatus = dataMetadata?.gradientStatus;
  const isOptimizing = dataId && gradientStatus?.computing;

  if (!isLoading && !isOptimizing) return null;

  return (
    <Container>
      <Label>{isLoading ? "Loading" : "Optimizing"}</Label>
      <ProgressBarContainer>
        {isLoading ? (
          <ProgressBarIndeterminate />
        ) : (
          <ProgressBarFill $progress={gradientStatus?.progress ?? 0} />
        )}
      </ProgressBarContainer>
    </Container>
  );
}
