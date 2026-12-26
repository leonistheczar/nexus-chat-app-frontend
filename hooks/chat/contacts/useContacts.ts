"use client";
import { fetchContacts } from "@/lib/fetchContacts";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";

export default function useContacts() {
    const { getToken, isLoaded, isSignedIn, userId } = useAuth();
    return useQuery({
        queryKey: ["contacts", userId],
        queryFn: async () => {
            const token = await getToken();
            if (!token) throw new Error("Your session has expired. Please sign in again.");
            return fetchContacts(token);
        },
        enabled: isLoaded && isSignedIn && Boolean(userId),
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    });
}
