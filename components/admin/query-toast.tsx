"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

export function QueryToast({
  param,
  message,
  description,
}: {
  param: string;
  message: string;
  description?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get(param) !== "1") return;
    toast.success(message, description ? { description } : undefined);

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete(param);
    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [message, description, param, pathname, router, searchParams]);

  return null;
}
