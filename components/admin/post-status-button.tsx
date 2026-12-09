"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { PostStatus } from "@prisma/client";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { setPostStatusAction } from "@/app/actions/posts";
import { Button } from "@/components/ui/button";

export function PostStatusButton({
  postId,
  status,
  compact = false,
}: {
  postId: string;
  status: PostStatus;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isPublished = status === "PUBLISHED";
  const nextStatus: PostStatus = isPublished ? "UNPUBLISHED" : "PUBLISHED";

  function handleClick() {
    startTransition(async () => {
      const result = await setPostStatusAction(postId, nextStatus);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "sm" : "default"}
      onClick={handleClick}
      disabled={pending}
      title={isPublished ? "Unpublish this post" : "Publish this post"}
    >
      {isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      {pending ? "Saving…" : isPublished ? "Unpublish" : "Publish"}
    </Button>
  );
}
