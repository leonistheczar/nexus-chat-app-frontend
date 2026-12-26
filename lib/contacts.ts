import api from "@/lib/baseApi";

export async function removeContact(token: string, contactUserId: string): Promise<void> {
  await api.delete(`/contacts/${contactUserId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}
