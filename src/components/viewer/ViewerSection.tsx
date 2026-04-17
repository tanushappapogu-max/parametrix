import { ImageGallery } from './ImageGallery';
import { useCurrentMessage } from '@/contexts/CurrentMessageContext';
import Loader from './Loader';
import { OpenSCADViewer } from './OpenSCADViewer';
import { useIsLoading } from '@/services/messageService';
import { FloorPlanViewer } from '@/components/FloorPlanViewer';
import { ElevationViewer } from '@/components/ElevationViewer';
import { SectionViewer } from '@/components/SectionViewer';
import { DetailViewer } from '@/components/DetailViewer';

export function ViewerSection() {
  const isLoading = useIsLoading();
  const { currentMessage: message } = useCurrentMessage();

  // Priority order for the TSA CAD Architecture drawing set:
  // details > foundation > site > elevations > sections > floor plan >
  // 3D > images. A single chat turn may produce any of these, and the
  // "most recent + most specific" takes top billing in the viewer.
  const content = message?.content;
  const hasDetails = !!content?.details?.length;
  const hasFoundation = !!content?.foundationPlan;
  const hasSite = !!content?.sitePlan;
  const hasElevations = !!content?.elevations?.length;
  const hasSections = !!content?.sections?.length;
  const hasFloorPlan = !!content?.floorPlan;

  return (
    <div className="flex h-full w-full items-center justify-center bg-adam-neutral-700">
      {isLoading ? (
        <div className="flex h-full items-center justify-center">
          <Loader message="Generating model" />
        </div>
      ) : (
        <div className="flex h-full w-full flex-1 flex-col items-center justify-center gap-2">
          {hasDetails ? (
            <div className="h-full w-full p-4">
              <DetailViewer
                details={content!.details!}
                projectTitle={content?.artifact?.title}
              />
            </div>
          ) : hasFoundation ? (
            <div className="h-full w-full p-4">
              <FloorPlanViewer
                svg={content!.foundationPlan!}
                title={`${content?.artifact?.title ?? ''} — Foundation Plan`}
              />
            </div>
          ) : hasSite ? (
            <div className="h-full w-full p-4">
              <FloorPlanViewer
                svg={content!.sitePlan!}
                title={`${content?.artifact?.title ?? ''} — Site Plan`}
              />
            </div>
          ) : hasElevations ? (
            <div className="h-full w-full p-4">
              <ElevationViewer
                elevations={content!.elevations!}
                projectTitle={content?.artifact?.title}
              />
            </div>
          ) : hasSections ? (
            <div className="h-full w-full p-4">
              <SectionViewer
                sections={content!.sections!}
                projectTitle={content?.artifact?.title}
              />
            </div>
          ) : hasFloorPlan ? (
            <div className="h-full w-full p-4">
              <FloorPlanViewer
                svg={content!.floorPlan!}
                title={content?.artifact?.title}
              />
            </div>
          ) : (
            <>
              {content?.images && Array.isArray(content.images) && (
                <ImageGallery imageIds={content.images} />
              )}
              {content?.artifact?.code && <OpenSCADViewer />}
            </>
          )}
        </div>
      )}
    </div>
  );
}
