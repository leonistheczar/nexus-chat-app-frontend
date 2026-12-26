"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Contact } from "@/app/types/types";
import ContactLeft from "@/components/ChatPage/ContactsLeft/ContactLeft";
import MainChat from "@/components/ChatPage/MainChat/MainChat";
import UserProfileRight from "@/components/ChatPage/UserProfileRight/UserProfileRight";
import Settings from "@/components/ChatPage/ContactsLeft/DropDown/DropDownSettings/Settings";
import { useChatContacts } from "@/lib/providers/ChatUIProvider";
import NewUser from "@/components/ChatPage/ContactsLeft/AddNew/NewUser";
import NewGroup from "@/components/ChatPage/ContactsLeft/AddNew/NewGroup";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import { AnimatePresence, motion } from "framer-motion";
import { useClerk } from "@clerk/nextjs";
import useContacts from "@/hooks/chat/contacts/useContacts";
import useCurrentUser from "@/hooks/useCurrentUser";
import { resetUserPreferences } from "./ContactsLeft/DropDown/DropDownSettings/userPreferencesStore";
import NotificationsOverview from "@/components/ChatPage/ContactsLeft/DropDown/DropDownSettings/Notifications/NotificationsOverview";
import { createDirectConversation } from "@/lib/conversations";
import { removeContact } from "@/lib/contacts";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function ChatClient() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { signOut } = useClerk();
  const { data: currentUser } = useCurrentUser();

  // Calling "contacts" from "useQuery hook"
  const { data: contacts, isPending, isError, error: contactsError, refetch: retryContacts } = useContacts();
  // Provider states for UI
  const { showContacts, setShowContacts, open, setOpen } = useChatContacts();
  const [selectedContactId, setSelectedContactId] = useState<number | string | null>(
    null,
  );
  const [showProfileOnTablet, setShowProfileOnTablet] = useState(false);
  const [isSelfChat, setIsSelfChat] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isConversationOpening, setIsConversationOpening] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const openingConversationRef = useRef(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const contactList = useMemo(() => contacts ?? [], [contacts]);

  const openNotifications = useCallback((trigger: HTMLButtonElement) => {
    notificationTriggerRef.current = trigger;
    setNotificationsOpen(true);
  }, []);
  const closeNotifications = useCallback(() => {
    setNotificationsOpen(false);
    notificationTriggerRef.current?.focus();
  }, []);

  const selfChatContact = useMemo<Contact>(
    () => ({
      id: -1,
      first_name: currentUser?.firstName ?? "Notes",
      last_name: currentUser?.lastName ?? "to self",
      contact: "Private space for yourself",
      profile_pic: currentUser?.avatarUrl ?? "",
      message: "Only you can see these messages",
      isContact: false,
    }),
    [currentUser?.avatarUrl, currentUser?.firstName, currentUser?.lastName],
  );

  // Commented for actual data module, disable the current
  const selectedContact =
    contactList.find(({ id }) => id === selectedContactId) ?? null;

  // Reset profile view when selecting a new contact
  const handleContactSelect = useCallback(async (contact: Contact) => {
    const operation = ++openingConversationRef.current;
    setIsSelfChat(false);
    setSelectedContactId(contact.id);
    setSelectedConversationId(null);
    setConversationError(null);
    setIsConversationOpening(true);
    setShowProfileOnTablet(false);
    try {
      const token = await getToken();
      if (!token) throw new Error("Your session has expired. Please sign in again.");
      const conversation = await createDirectConversation(token, String(contact.id));
      if (openingConversationRef.current === operation) {
        setSelectedConversationId(conversation.id);
      }
    } catch (error) {
      if (openingConversationRef.current === operation) {
        setConversationError(error instanceof Error ? error.message : "Could not open this conversation.");
      }
    } finally {
      if (openingConversationRef.current === operation) setIsConversationOpening(false);
    }
  }, [getToken]);

  const handleSelfChatSelect = useCallback(() => {
    openingConversationRef.current += 1;
    setIsSelfChat(true);
    setSelectedContactId(selfChatContact.id);
    setSelectedConversationId(null);
    setConversationError(null);
    setIsConversationOpening(false);
    setShowProfileOnTablet(false);
  }, [selfChatContact.id]);

  const removeContactMutation = useMutation({
    mutationFn: async (contactUserId: string) => {
      const token = await getToken();
      if (!token) throw new Error("Your session has expired. Please sign in again.");
      await removeContact(token, contactUserId);
    },
    onSuccess: async (_data, contactUserId) => {
      if (selectedContactId === contactUserId) {
        openingConversationRef.current += 1;
        setSelectedContactId(null);
        setSelectedConversationId(null);
      }
      await queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });

  // Handle avatar click for tablet
  const handleAvatarClick = useCallback(() => {
    if (window.innerWidth < 1024) {
      setShowProfileOnTablet(true);
    }
  }, []);

  // Handle back from profile on tablet
  const handleBackToChat = useCallback(() => {
    setShowProfileOnTablet(false);
  }, []);
  const handleLogoutCancel = useCallback(() => setOpen(false), [setOpen]);
  const handleLogoutConfirm = useCallback(() => {
    resetUserPreferences();
    void signOut({ redirectUrl: "/" });
  }, [signOut]);

  return (
    <div className="relative grid h-full grid-cols-1 md:grid-cols-[0.8fr_1.2fr] lg:grid-cols-[0.8fr_1.4fr_0.8fr] xl:grid-cols-[0.7fr_1.6fr_0.7fr]">
      {/* Modals and Overlays */}
      <NewUser />
      <NewGroup contacts={contactList} />
      <Settings />
      <NotificationsOverview
        open={notificationsOpen}
        onClose={closeNotifications}
      />
      <ConfirmationDialog
        isOpen={open}
        setOpen={setOpen}
        title="Logout"
        description="Are you sure you want to logout from your account?"
        confirmText="Logout"
        onCancel={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
      />

      {/* Contact List Sidebar */}
      <section className="relative z-20 md:col-span-1 min-w-0">
        <ContactLeft
          contacts={contactList}
          isPending={isPending}
          isError={isError}
          error={contactsError}
          onRetry={() => void retryContacts()}
          selectedContact={isSelfChat ? selfChatContact : selectedContact}
          onSelectContact={handleContactSelect}
          onSelectSelfChat={handleSelfChatSelect}
          isSelfChatSelected={isSelfChat}
          showContacts={showContacts}
          setShowContacts={setShowContacts}
          setOpen={setOpen}
          onOpenNotifications={openNotifications}
        />
      </section>

      <section className="md:col-span-1 lg:col-span-1 relative overflow-hidden min-w-0">
        {showProfileOnTablet ? (
          <AnimatePresence mode="wait">
            <motion.div
              key="profile-view"
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="h-full lg:hidden"
            >
              <UserProfileRight
                selectedContact={isSelfChat ? null : selectedContact}
                onBack={handleBackToChat}
                isPending={isPending}
                onRemoveContact={!isSelfChat && selectedContact ? () => removeContactMutation.mutate(String(selectedContact.id)) : undefined}
                isRemovingContact={removeContactMutation.isPending}
                removeContactError={removeContactMutation.error instanceof Error ? removeContactMutation.error.message : null}
              />
            </motion.div>
          </AnimatePresence>
        ) : selectedContact ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`chat-${selectedContact.id}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="h-full"
            >
              <MainChat
                selectedContact={isSelfChat ? selfChatContact : selectedContact}
                isSelfChat={isSelfChat}
                conversationId={isSelfChat ? currentUser?.selfChat?.id ?? null : selectedConversationId}
                isConversationOpening={isConversationOpening}
                conversationError={conversationError}
                showContacts={showContacts}
                setShowContacts={setShowContacts}
                onAvatarClick={isSelfChat ? undefined : handleAvatarClick}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="h-full">
            <MainChat
              selectedContact={isSelfChat ? selfChatContact : selectedContact}
              isSelfChat={isSelfChat}
              conversationId={isSelfChat ? currentUser?.selfChat?.id ?? null : selectedConversationId}
              isConversationOpening={isConversationOpening}
              conversationError={conversationError}
              isContactsPending={isPending}
              showContacts={showContacts}
              setShowContacts={setShowContacts}
              onAvatarClick={isSelfChat ? undefined : handleAvatarClick}
            />
          </div>
        )}
      </section>

      {/* User Profile - Always visible */}
      <section className="hidden lg:block lg:col-span-1 min-w-0">
        <UserProfileRight
          selectedContact={isSelfChat ? null : selectedContact}
          isPending={isPending}
          onRemoveContact={!isSelfChat && selectedContact ? () => removeContactMutation.mutate(String(selectedContact.id)) : undefined}
          isRemovingContact={removeContactMutation.isPending}
          removeContactError={removeContactMutation.error instanceof Error ? removeContactMutation.error.message : null}
        />
      </section>
    </div>
  );
}
