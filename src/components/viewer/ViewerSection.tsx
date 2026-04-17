import { useState, useEffect } from 'react';
import { ImageGallery } from './ImageGallery';
import { useCurrentMessage } from '@/contexts/CurrentMessageContext';
import Loader from './Loader';
import { OpenSCADViewer } from './OpenSCADViewer';
import { useIsLoading } from '@/services/messageService';
import { FloorPlanViewer } from '@/components/FloorPlanViewer';
import { ElevationViewer } from '@/components/ElevationViewer';
import { SectionViewer } from '@/components/SectionViewer';
import { DetailViewer } from '@/components/DetailViewer';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

type TabId =
  | '3d'
  | 'floor-plan'
  | 'elev-north'
  | 'elev-south'
  | 'elev-east'
  | 'elev-west'
  | 'section'
  | 'site-plan'
  | 'foundation'
  | 'detail';

export function ViewerSection() {
  const isLoading = useIsLoading();
  const { currentMessage: message } = useCurrentMessage();
  const content = message?.content;

  // Determine which tabs are available
  const has3D = !!content?.artifact?.code;
  const hasFloorPlan = !!content?.floorPlan;
  const hasNElev = !!content?.elevations?.find((e) => e.facade === 'north');
  const hasSElev = !!content?.elevations?.find((e) => e.facade === 'south');
  const hasEElev = !!content?.elevations?.find((e) => e.facade === 'east');
  const hasWElev = !!content?.elevations?.find((e) => e.facade === 'west');
  const hasSection = !!content?.sections?.length;
  const hasSitePlan = !!content?.sitePlan;
  const hasFoundation = !!content?.foundationPlan;
  const hasDetail = !!content?.details?.length;

  // Compute ordered list of available tab ids
  const availableTabs: TabId[] = [];
  if (has3D) availableTabs.push('3d');
  if (hasFloorPlan) availableTabs.push('floor-plan');
  if (hasSElev) availableTabs.push('elev-south');
  if (hasNElev) availableTabs.push('elev-north');
  if (hasEElev) availableTabs.push('elev-east');
  if (hasWElev) availableTabs.push('elev-west');
  if (hasSection) availableTabs.push('section');
  if (hasSitePlan) availableTabs.push('site-plan');
  if (hasFoundation) availableTabs.push('foundation');
  if (hasDetail) availableTabs.push('detail');

  const [activeTab, setActiveTab] = useState<TabId | null>(null);

  // When available tabs change (drawings stream in), keep the active tab valid.
  // If there's no active tab yet, default to the first available.
  useEffect(() => {
    if (availableTabs.length === 0) {
      setActiveTab(null);
      return;
    }
    if (!activeTab || !availableTabs.includes(activeTab)) {
      setActiveTab(availableTabs[0]);
    }
  }, [availableTabs.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const tabLabel: Record<TabId, string> = {
    '3d': '3D',
    'floor-plan': 'Floor Plan',
    'elev-north': 'N Elevation',
    'elev-south': 'S Elevation',
    'elev-east': 'E Elevation',
    'elev-west': 'W Elevation',
    section: 'Section',
    'site-plan': 'Site Plan',
    foundation: 'Foundation',
    detail: 'Detail',
  };

  // Fallback: if there are no tabs at all (no model, no drawings), show images
  if (availableTabs.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-adam-neutral-700">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader message="Generating model" />
          </div>
        ) : (
          <div className="flex h-full w-full flex-1 flex-col items-center justify-center gap-2">
            {content?.images && Array.isArray(content.images) && (
              <ImageGallery imageIds={content.images} />
            )}
          </div>
        )}
      </div>
    );
  }

  // Helper to get elevation by facade
  const getElev = (facade: string) =>
    content?.elevations?.find((e) => e.facade === facade);

  return (
    <div className="flex h-full w-full flex-col bg-adam-neutral-700">
      {isLoading && (
        <div className="flex items-center justify-center py-2">
          <Loader message="Generating model" />
        </div>
      )}
      <Tabs
        value={activeTab ?? availableTabs[0]}
        onValueChange={(v) => setActiveTab(v as TabId)}
        className="flex h-full flex-col"
      >
        {/* Tab bar — scrollable so it fits many tabs */}
        <div className="flex-shrink-0 overflow-x-auto px-3 pb-1 pt-3">
          <TabsList className="h-auto gap-1 rounded-full p-1">
            {availableTabs.map((id) => (
              <TabsTrigger key={id} value={id} className="px-3 py-1 text-xs">
                {tabLabel[id]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Tab contents — each fills remaining height */}
        <div className="min-h-0 flex-1">
          {has3D && (
            <TabsContent value="3d" className="mt-0 h-full">
              <div className="flex h-full w-full flex-col items-center justify-center gap-2">
                {content?.images && Array.isArray(content.images) && (
                  <ImageGallery imageIds={content.images} />
                )}
                <OpenSCADViewer />
              </div>
            </TabsContent>
          )}

          {hasFloorPlan && (
            <TabsContent value="floor-plan" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <FloorPlanViewer
                  svg={content!.floorPlan!}
                  title={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasSElev && (
            <TabsContent value="elev-south" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <ElevationViewer
                  elevations={[getElev('south')!]}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasNElev && (
            <TabsContent value="elev-north" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <ElevationViewer
                  elevations={[getElev('north')!]}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasEElev && (
            <TabsContent value="elev-east" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <ElevationViewer
                  elevations={[getElev('east')!]}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasWElev && (
            <TabsContent value="elev-west" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <ElevationViewer
                  elevations={[getElev('west')!]}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasSection && (
            <TabsContent value="section" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <SectionViewer
                  sections={content!.sections!}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}

          {hasSitePlan && (
            <TabsContent value="site-plan" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <FloorPlanViewer
                  svg={content!.sitePlan!}
                  title={`${content?.artifact?.title ?? ''} — Site Plan`}
                />
              </div>
            </TabsContent>
          )}

          {hasFoundation && (
            <TabsContent value="foundation" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <FloorPlanViewer
                  svg={content!.foundationPlan!}
                  title={`${content?.artifact?.title ?? ''} — Foundation Plan`}
                />
              </div>
            </TabsContent>
          )}

          {hasDetail && (
            <TabsContent value="detail" className="mt-0 h-full">
              <div className="h-full w-full p-4">
                <DetailViewer
                  details={content!.details!}
                  projectTitle={content?.artifact?.title}
                />
              </div>
            </TabsContent>
          )}
        </div>
      </Tabs>
    </div>
  );
}
