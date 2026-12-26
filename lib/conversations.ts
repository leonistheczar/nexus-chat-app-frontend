import api from "@/lib/baseApi";

export type ConversationParticipant = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  joinedAt: string;
  lastReadAt: string | null;
};

export type Conversation = {
  id: string;
  kind: "self" | "direct" | "group";
  title: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  participants: ConversationParticipant[];
};

export type DirectConversation = {
  id: string;
  kind: "direct";
  participants: ConversationParticipant[];
};

type ConversationPage = {
  items: Conversation[];
  nextCursor: string | null;
};

function parseConversationPage(payload: unknown): ConversationPage {
  if (Array.isArray(payload)) {
    return { items: payload as Conversation[], nextCursor: null };
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("The conversations API returned an invalid response.");
  }

  const response = payload as {
    data?: unknown;
    nextCursor?: unknown;
    message?: unknown;
  };
  if (Array.isArray(response.data)) {
    return {
      items: response.data as Conversation[],
      nextCursor: typeof response.nextCursor === "string" ? response.nextCursor : null,
    };
  }

  if (response.data && typeof response.data === "object") {
    const nested = response.data as { data?: unknown; nextCursor?: unknown };
    if (Array.isArray(nested.data)) {
      return {
        items: nested.data as Conversation[],
        nextCursor:
          typeof nested.nextCursor === "string"
            ? nested.nextCursor
            : typeof response.nextCursor === "string"
              ? response.nextCursor
              : null,
      };
    }
  }

  if (typeof response.message === "string") throw new Error(response.message);
  throw new Error("The conversations API response did not include a conversation list.");
}

export async function fetchConversations(token: string): Promise<Conversation[]> {
  const result: Conversation[] = [];
  let before: string | undefined;

  do {
    const { data } = await api.get<unknown>("/conversations", {
      params: { limit: 100, ...(before ? { before } : {}) },
      headers: { Authorization: `Bearer ${token}` },
    });
    const page = parseConversationPage(data);
    result.push(...page.items);
    before = page.nextCursor ?? undefined;
  } while (before);

  return result;
}

export async function createDirectConversation(token: string, userId: string): Promise<DirectConversation> {
  const { data } = await api.post<{ data: DirectConversation }>(
    "/conversations/direct",
    { userId },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data.data;
}

export async function createGroupConversation(token: string, title: string, participantIds: string[]) {
  const { data } = await api.post<{ data: Conversation }>(
    "/conversations/groups",
    { title, participantIds },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data.data;
}
