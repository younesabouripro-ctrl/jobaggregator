"use client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { createApiClient } from "@/lib/api";

export function useOffers({ skills, title, enabled = true }) {
  const { getToken } = useAuth();

  return useQuery({
    queryKey: ["offers", skills, title],
    queryFn: async () => {
      const api = createApiClient(getToken);
      const { data } = await api.get("/offers/search", {
        params: { skills, title, page: 0, size: 100 },
      });
      return data;
    },
    enabled: enabled && !!skills && !!title,
  });
}
