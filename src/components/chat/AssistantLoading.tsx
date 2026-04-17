import { Avatar, AvatarImage } from '@/components/ui/avatar';
import { AnimatedEllipsis } from '@/components/chat/AnimatedEllipsis';

export function AssistantLoading() {
  return (
    <div className="flex w-full p-1">
      <div className="mr-2 mt-1">
        <Avatar
          className="h-9 w-9 border bg-adam-neutral-950"
          style={{ borderColor: '#C77DFF', padding: '0.15rem' }}
        >
          <AvatarImage
            src={`${import.meta.env.BASE_URL}logos/parametrix-logo.svg`}
            alt="Parametrix"
            className="rounded-sm object-contain"
          />
        </Avatar>
      </div>
      <div className="flex max-w-[80%] flex-col items-center justify-center gap-2 rounded-lg bg-adam-neutral-800 p-3">
        <AnimatedEllipsis color="adam-neutral" />
      </div>
    </div>
  );
}
