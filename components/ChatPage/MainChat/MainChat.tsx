"use client";

import { Contact, ChatMessage, User } from "@/app/types/types";
import { memo, useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import useConversationMessages from "@/hooks/chat/useConversationMessages";
import type { TextMessageEvent } from "@/lib/socket/messageSocket";
import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import EmptyState from "./EmptyState";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import Skeleton from "@/components/SharedComponents/Skeleton";
import useCurrentUser from "@/hooks/useCurrentUser";

type MainChatProps = {
  selectedContact: Contact | null;
  isSelfChat?: boolean;
  conversationId?: string | null;
  isConversationOpening?: boolean;
  conversationError?: string | null;
  isContactsPending?: boolean;
  showContacts: boolean;
  setShowContacts: React.Dispatch<React.SetStateAction<boolean>>;
  onAvatarClick?: () => void;
};

function MainChat({
  selectedContact,
  isSelfChat = false,
  conversationId = null,
  isConversationOpening = false,
  conversationError = null,
  isContactsPending = false,
  showContacts,
  setShowContacts,
  onAvatarClick,
}: MainChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<number | string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { data: profile } = useCurrentUser();
  const currentUser: User = {
    id: profile?.id ?? "me",
    firstName: profile?.firstName ?? "You",
    lastName: profile?.lastName ?? "",
    contact: "",
    profilePic: profile?.avatarUrl ?? "",
  };
  const conversationQuery = useConversationMessages(conversationId);
  const sendConversationMessage = useMutation({ mutationFn: conversationQuery.sendMessage });

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(conversationQuery.connected && !conversationQuery.joined && !conversationQuery.joinError);
  }, [conversationId, conversationQuery.connected, conversationQuery.joined, conversationQuery.joinError]);

  useEffect(() => {
    const serverMessages = conversationQuery.data?.pages
      .flatMap((page) => page.data)
      .slice()
      .reverse()
      .map((message: TextMessageEvent): ChatMessage => {
        const isMine = message.senderId === profile?.id;
        const sender: User = isMine || isSelfChat ? currentUser : {
          id: selectedContact?.id ?? message.senderId,
          firstName: selectedContact?.first_name ?? "Contact",
          lastName: selectedContact?.last_name ?? "",
          contact: selectedContact?.contact ?? "",
          profilePic: selectedContact?.profile_pic ?? "",
        };
        return { id: message.id, sender, content: message.body, createdAt: new Date(message.createdAt), isRead: true };
      }) ?? [];
    setMessages(serverMessages);
    setIsLoading(Boolean(conversationId && conversationQuery.connected && !conversationQuery.joined && !conversationQuery.joinError));
  }, [conversationId, conversationQuery.data, conversationQuery.connected, conversationQuery.joined, conversationQuery.joinError, profile?.id, selectedContact, isSelfChat]);

  // Handle send message
  const handleSendMessage = useCallback(
    async (content: string) => {
      if (!selectedContact) return;

      if (!conversationId) return;
      await sendConversationMessage.mutateAsync(content);
    },
    [selectedContact, conversationId, sendConversationMessage]
  );

  // Handle delete message (shows confirmation)
  const handleDeleteRequest = useCallback((messageId: number | string) => {
    setSelectedMessage(messageId);
    setShowDeleteDialog(true);
  }, []);

  // Confirm delete
  const handleDeleteConfirm = useCallback(() => {
    if (selectedMessage !== null) {
      setMessages((prev) => prev.filter((msg) => msg.id !== selectedMessage));
      setShowDeleteDialog(false);
      setSelectedMessage(null);
    }
  }, [selectedMessage]);

  // Handle copy message
  const handleCopyMessage = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, []);

  return (
    <>
      <AnimatePresence>
        {!selectedContact && isContactsPending ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-dvh flex flex-col gap-6 border-r border-background-300 p-4 sm:p-6"
            role="status"
            aria-label="Loading conversations"
            aria-busy="true"
          >
            <div className="flex items-center gap-3 border-b border-background-200 pb-4">
              <Skeleton variant="circle" width={40} height={40} />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton width="42%" />
                <Skeleton width="26%" height={12} />
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-end gap-4 py-4">
              <Skeleton variant="rounded" width="66%" height={48} />
              <Skeleton
                variant="rounded"
                width="56%"
                height={48}
                className="self-end"
              />
              <Skeleton variant="rounded" width="62%" height={48} />
            </div>
            <Skeleton variant="rounded" height={48} />
          </motion.div>
        ) : !selectedContact ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-dvh"
          >
            <EmptyState
              showContacts={showContacts}
              setShowContacts={setShowContacts}
            />
          </motion.div>
        ) : (
          <motion.div
            key={selectedContact.id}
            initial={{ opacity: 0, x: 5 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -5 }}
            transition={{ duration: 0.15, ease: "easeIn" }}
            className="h-dvh flex flex-col justify-between border-r border-background-300"
          >
            <ChatHeader
              selectedContact={selectedContact}
              showContacts={showContacts}
              setShowContacts={setShowContacts}
              onAvatarClick={onAvatarClick}
            />

            <div id="chat" className="flex flex-col flex-1 justify-end min-h-0">
              {isLoading || isConversationOpening ? (
                <div
                  className="flex flex-1 flex-col justify-end gap-4 p-4"
                  role="status"
                  aria-label="Loading messages"
                  aria-busy="true"
                >
                  <Skeleton variant="rounded" width="68%" height={52} />
                  <Skeleton
                    variant="rounded"
                    width="54%"
                    height={48}
                    className="self-end"
                  />
                  <Skeleton variant="rounded" width="60%" height={48} />
                </div>
              ) : (
                <>
                  {conversationId && conversationQuery.isError && (
                    <p role="alert" className="px-4 py-2 text-sm text-red-600">
                      Could not load messages. {conversationQuery.error.message}
                    </p>
                  )}
                  {conversationId && conversationQuery.joinError && (
                    <p role="alert" className="px-4 py-2 text-sm text-red-600">
                      Could not open this conversation. {conversationQuery.joinError}
                    </p>
                  )}
                  {!isSelfChat && conversationError && (
                    <p role="alert" className="px-4 py-2 text-sm text-red-600">
                      Could not open this conversation. {conversationError}
                    </p>
                  )}
                  {isSelfChat && !conversationId && (
                    <p role="alert" className="px-4 py-2 text-sm text-red-600">
                      Your self chat is not available for this account yet.
                    </p>
                  )}
                  {conversationId && conversationQuery.isError &&
                    "code" in conversationQuery.error &&
                    conversationQuery.error.code === "INVALID_CURSOR" && (
                      <button
                        type="button"
                        className="mx-4 my-2 self-start text-sm text-primary-700 underline"
                        onClick={() => void conversationQuery.restartHistory()}
                      >
                        Refresh message history
                      </button>
                    )}
                  {conversationId && !conversationQuery.connected && (
                    <p role="status" className="px-4 py-2 text-sm text-text-500">
                      {conversationQuery.connectionError ??
                        "Reconnecting to chat… Your unsent draft will stay in the composer."}
                    </p>
                  )}
                  {conversationId && sendConversationMessage.isError && (
                    <p role="alert" className="px-4 py-2 text-sm text-red-600">
                      Message could not be sent. {sendConversationMessage.error.message}
                    </p>
                  )}
                  <MessageList
                    messages={messages}
                    currentUserId={currentUser.id}
                    onDeleteMessage={handleDeleteRequest}
                    onCopyMessage={handleCopyMessage}
                    canLoadOlder={Boolean(conversationId && conversationQuery.hasNextPage)}
                    isLoadingOlder={conversationQuery.isFetchingNextPage}
                    onLoadOlder={() => void conversationQuery.fetchNextPage()}
                    canDeleteMessages={false}
                  />

                  <MessageInput
                    onSendMessage={handleSendMessage}
                    disabled={isConversationOpening || !conversationId || !conversationQuery.connected || !conversationQuery.joined}
                    maxLength={10_000}
                    placeholder={isSelfChat ? "Write a note to yourself..." : `Message ${selectedContact.first_name}...`}
                  />
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmationDialog
        isOpen={showDeleteDialog}
        setOpen={setShowDeleteDialog}
        title="Delete Message"
        description="Are you sure you want to delete this message? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteDialog(false);
          setSelectedMessage(null);
        }}
      />
    </>
  );
}

export default memo(MainChat);
