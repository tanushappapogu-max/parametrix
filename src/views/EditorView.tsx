import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ParametricEditor } from '../components/ParametricEditor';
import { Message } from '@shared/types';
import { MessageItem, MeshUploadState } from '@/types/misc';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ZoneMaterialOverrides,
  DetectedZone,
} from '@/contexts/MaterialContext';
import { CurrentMessageContext } from '@/contexts/CurrentMessageContext';
import { SelectedItemsContext } from '@/contexts/SelectedItemsContext';
import { useConversation } from '@/services/conversationService';
import { useMessagesQuery } from '@/services/messageService';
import { BlobContext } from '@/contexts/BlobContext';
import { ColorContext } from '@/contexts/ColorContext';
import { MaterialContext } from '@/contexts/MaterialContext';

export default function EditorView() {
  const { id: conversationId } = useParams();
  const [currentMessage, setCurrentMessage] = useState<Message | null>(null);
  const [images, setImages] = useState<MessageItem[]>([]);
  const [meshUpload, setMeshUpload] = useState<MeshUploadState | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [color, setColor] = useState<string>('#C77DFF');
  const [isRealView, setIsRealView] = useState(false);
  const [surfaceMaterial, setSurfaceMaterial] = useState('concrete');
  const [viewMode, setViewMode] = useState<'realistic' | 'wireframe' | 'xray'>(
    'realistic',
  );
  const [zoneMaterials, setZoneMaterials] = useState<ZoneMaterialOverrides>({});
  const setZoneMaterial = useCallback((zone: string, materialKey: string) => {
    setZoneMaterials((prev) => ({ ...prev, [zone]: materialKey }));
  }, []);
  const clearZoneMaterials = useCallback(() => setZoneMaterials({}), []);
  const [detectedZones, setDetectedZones] = useState<DetectedZone[]>([]);
  const navigate = useNavigate();
  const { conversation, isConversationLoading } = useConversation();
  const { data: messages } = useMessagesQuery();
  const lastAutoSelectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!conversationId) {
      navigate('/');
    }
  }, [conversationId, navigate]);

  // Auto-select the latest assistant message that has an artifact (model code)
  // so the viewer always shows the most recent model without requiring a click.
  useEffect(() => {
    if (!messages || messages.length === 0) return;

    const leafId = conversation.current_message_leaf_id;

    // Build a flat map of id → message
    const msgMap = new Map<string, Message>();
    messages.forEach((m) => msgMap.set(m.id, m));

    // Walk from leaf → root via parent_message_id, find first assistant artifact
    let candidate: Message | null = null;
    if (leafId) {
      let cur: Message | undefined = msgMap.get(leafId);
      while (cur) {
        if (cur.role === 'assistant' && cur.content?.artifact?.code) {
          candidate = cur;
          break;
        }
        const parentId = cur.parent_message_id as string | null;
        cur = parentId ? msgMap.get(parentId) : undefined;
      }
    }

    // Fallback: last assistant message with an artifact in the flat list
    if (!candidate) {
      const withArtifact = messages.filter(
        (m) => m.role === 'assistant' && m.content?.artifact?.code,
      );
      if (withArtifact.length > 0) {
        candidate = withArtifact[withArtifact.length - 1];
      }
    }

    if (candidate && candidate.id !== lastAutoSelectedIdRef.current) {
      lastAutoSelectedIdRef.current = candidate.id;
      setCurrentMessage(candidate);
    }
  }, [messages, conversation.current_message_leaf_id]);

  if (isConversationLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-adam-bg-secondary-dark text-adam-text-primary">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (!conversation.id) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-adam-bg-secondary-dark text-adam-text-primary">
        <span className="text-2xl font-medium">404</span>
        <span className="text-sm">Conversation not found</span>
      </div>
    );
  }

  return (
    <CurrentMessageContext.Provider
      value={{
        currentMessage,
        setCurrentMessage,
      }}
    >
      <BlobContext.Provider value={{ blob, setBlob }}>
        <ColorContext.Provider value={{ color, setColor }}>
          <MaterialContext.Provider
            value={{
              isRealView,
              setIsRealView,
              surfaceMaterial,
              setSurfaceMaterial,
              viewMode,
              setViewMode,
              zoneMaterials,
              setZoneMaterial,
              clearZoneMaterials,
              detectedZones,
              setDetectedZones,
            }}
          >
            <SelectedItemsContext.Provider
              value={{ images, setImages, meshUpload, setMeshUpload }}
            >
              <ParametricEditor />
            </SelectedItemsContext.Provider>
          </MaterialContext.Provider>
        </ColorContext.Provider>
      </BlobContext.Provider>
    </CurrentMessageContext.Provider>
  );
}
