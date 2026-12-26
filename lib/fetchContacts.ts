import { Contact } from "@/app/types/types";
import api from "@/lib/baseApi";

type ContactApiItem = {
  id: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

type ContactsPage = { data: ContactApiItem[]; nextCursor: string | null };

export async function fetchContacts(token: string): Promise<Contact[]> {
  const rows: ContactApiItem[] = [];
  let before: string | undefined;

  do {
    const { data } = await api.get<ContactsPage>("/contacts", {
      params: { limit: 100, ...(before ? { before } : {}) },
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!Array.isArray(data.data)) {
      throw new Error("The contacts API returned an invalid contact list.");
    }
    rows.push(...data.data);
    const nextCursor = data.nextCursor;
    if (!nextCursor || nextCursor === before) break;
    before = nextCursor;
  } while (before);

  return rows.map(({ user }): Contact => {
    const [first_name, ...lastName] = user.displayName.trim().split(/\s+/);
    return {
      id: user.id,
      first_name: first_name || user.username,
      last_name: lastName.join(" "),
      contact: `@${user.username}`,
      profile_pic: user.avatarUrl ?? "",
      message: "",
      isContact: true,
    };
  });
}
