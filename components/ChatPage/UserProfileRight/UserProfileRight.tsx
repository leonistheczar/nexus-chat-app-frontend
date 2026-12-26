"use client";

import { Contact } from "@/app/types/types";
import {
  Search,
  Image as ImageIcon,
  Phone,
  Video,
  Bell,
  BellOff,
  Star,
  FileText,
  Link2,
  Users,
  Ban,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import Image from "next/image";
import { memo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Skeleton from "@/components/SharedComponents/Skeleton";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";

type UserProfileRightProps = {
  selectedContact: Contact | null;
  isPending?: boolean;
  onBack?: () => void;
  onRemoveContact?: () => void;
  isRemovingContact?: boolean;
  removeContactError?: string | null;
};

// Feature configuration
const profileFeatures = [
  {
    key: "search",
    icon: Search,
    label: "Search",
    description: "Search messages",
  },
  {
    key: "media",
    icon: ImageIcon,
    label: "Media",
    description: "Shared photos & videos",
  },
  {
    key: "files",
    icon: FileText,
    label: "Files",
    description: "Shared documents",
  },
  {
    key: "links",
    icon: Link2,
    label: "Links",
    description: "Shared links",
  },
];

const preferenceFeatures = [
  {
    key: "mute",
    icon: Bell,
    activeIcon: BellOff,
    label: "Mute Notifications",
    activeLabel: "Unmute Notifications",
  },
  {
    key: "star",
    icon: Star,
    label: "Star Contact",
    activeLabel: "Unstar Contact",
  },
];

const dangerFeatures = [
  {
    key: "block",
    icon: Ban,
    label: "Block Contact",
  },
  {
    key: "delete",
    icon: Trash2,
    label: "Delete Chat",
  },
];

function UserProfileRight({
  selectedContact,
  isPending = false,
  onBack,
  onRemoveContact,
  isRemovingContact = false,
  removeContactError = null,
}: UserProfileRightProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isStarred, setIsStarred] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "overview" | "media" | "files" | "links"
  >("overview");
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const getInitials = useCallback((firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }, []);

  if (isPending) {
    return (
      <div
        className="flex h-dvh flex-col items-center gap-5 overflow-hidden p-4"
        role="status"
        aria-label="Loading contact profile"
        aria-busy="true"
      >
        <div className="flex w-full flex-col items-center gap-3 border-b border-background-200 pb-5 pt-4">
          <Skeleton variant="circle" width={64} height={64} />
          <Skeleton width="58%" height={20} />
          <Skeleton width="42%" height={14} />
          <div className="flex w-full justify-center gap-2 pt-2">
            <Skeleton variant="rounded" width={88} height={36} />
            <Skeleton variant="rounded" width={88} height={36} />
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={104} />
          ))}
        </div>
        <div className="w-full space-y-3 pt-2">
          <Skeleton width="38%" height={14} />
          <Skeleton variant="rounded" height={42} />
          <Skeleton variant="rounded" height={42} />
        </div>
      </div>
    );
  }

  // Empty state
  if (!selectedContact) {
    return (
      <div className="h-dvh flex flex-col items-center justify-center text-text-600 gap-3 p-4">
        <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
          <Users className="w-10 h-10 text-primary-300" />
        </div>
        <div className="text-center space-y-1">
          <h2 className="text-lg font-semibold text-text-800">
            No conversation selected
          </h2>
          <p className="text-sm text-text-500">
            Choose a contact to start messaging
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh flex flex-col">
      {/* Back Button - Only visible on tablet */}
      <AnimatePresence>
        {onBack && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-b border-background-200 p-2"
          >
            <button
              onClick={onBack}
              className="flex items-center w-fit gap-2 p-3 hover:bg-background-200 cursor-pointer"
              aria-label="Back to chat"
            >
              <ArrowLeft size={20} className="text-text-600" />
              <span className="text-sm font-medium text-text-700">
                Back to Chat
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Header */}
      <div className="p-4 border-b border-background-200">
        <div className="flex flex-col items-center gap-2">
          {/* Avatar */}
          <div className="relative">
            <div className="relative w-16 h-16 overflow-hidden rounded-full shadow-lg ring-2 ring-primary-200">
              {selectedContact.profile_pic ? (
                <Image
                  src={selectedContact.profile_pic}
                  alt={`${selectedContact.first_name} ${selectedContact.last_name}`}
                  fill
                  className="object-cover"
                  sizes="96px"
                />
              ) : (
                <div className="w-full h-full bg-primary-100 flex items-center justify-center">
                  <span className="text-xl font-medium text-primary-600">
                    {getInitials(
                      selectedContact.first_name,
                      selectedContact.last_name,
                    )}
                  </span>
                </div>
              )}
            </div>
            {/* Online status indicator */}
            <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-white" />
          </div>

          {/* User Info */}
          <div className="text-center">
            <h2 className="text-xl font-semibold text-text-800">
              {selectedContact.first_name} {selectedContact.last_name}
            </h2>
            <p className="text-sm text-text-500 flex items-center justify-center gap-1 mt-1">
              <Phone className="w-3.5 h-3.5" />
              {selectedContact.contact}
            </p>
          </div>

          {/* Quick Call Actions */}
          <div className="flex gap-1">
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-200 hover:bg-primary-300 transition-colors text-sm font-medium text-text-700 cursor-pointer"
              aria-label="Voice call"
            >
              <Phone size={18} strokeWidth={1.5} />
              <span>Call</span>
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-200 hover:bg-primary-300 transition-colors text-sm font-medium text-text-700 cursor-pointer"
              aria-label="Video call"
            >
              <Video size={18} strokeWidth={1.5} />
              <span>Video</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-background-300 scrollbar-track-transparent">
        {/* Profile Features Grid */}
        <div className="p-4">
          <h3 className="text-xs font-medium text-text-500 uppercase tracking-wider mb-3">
            Shared Content
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {profileFeatures.map((feature) => {
              const IconComponent = feature.icon;
              const isActive = activeTab === feature.key;
              
              return (
                <button
                  key={feature.key}
                  onClick={() => setActiveTab(feature.key as typeof activeTab)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all cursor-pointer ${
                    isActive
                      ? "border-primary-300 bg-primary-50"
                      : "border-background-200 hover:border-primary-200 hover:bg-primary-50/50"
                  }`}
                >
                  <IconComponent
                    size={24}
                    strokeWidth={1.5}
                    className="text-primary-500"
                  />
                  <span className="text-sm font-medium text-text-700">
                    {feature.label}
                  </span>
                  <span className="text-xs text-text-500 text-center">
                    {feature.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferences */}
        <div className="p-4 border-t border-background-200">
          <h3 className="text-xs font-medium text-text-500 uppercase tracking-wider mb-3">
            Preferences
          </h3>
          <div className="space-y-1">
            {preferenceFeatures.map((feature) => {
              const isActive = feature.key === "mute" ? isMuted : isStarred;
              const IconComponent =
                isActive && feature.activeIcon
                  ? feature.activeIcon
                  : feature.icon;
              const label =
                isActive && feature.activeLabel
                  ? feature.activeLabel
                  : feature.label;

              return (
                <button
                  key={feature.key}
                  onClick={() => {
                    if (feature.key === "mute") setIsMuted(!isMuted);
                    if (feature.key === "star") setIsStarred(!isStarred);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary-50 text-primary-600"
                      : "hover:bg-background-100 text-text-700"
                  }`}
                >
                  <IconComponent
                    size={18}
                    strokeWidth={1.5}
                    className={isStarred && feature.key === "star" ? "fill-primary-400 text-primary-400" : ""}
                  />
                  <span className="text-sm font-medium">{label}</span>
                </button>
              );
            })}
          </div>
          {onRemoveContact && (
            <>
              {removeContactError && (
                <p className="mt-2 text-xs text-red-600" role="alert">{removeContactError}</p>
              )}
              <button
                type="button"
                disabled={isRemovingContact}
                onClick={() => setConfirmRemoveOpen(true)}
                className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-60"
              >
                <Trash2 size={18} strokeWidth={1.5} />
                {isRemovingContact ? "Removing contact…" : "Remove contact"}
              </button>
              <ConfirmationDialog
                isOpen={confirmRemoveOpen}
                setOpen={setConfirmRemoveOpen}
                title="Remove contact"
                description={`Remove ${selectedContact.first_name} ${selectedContact.last_name} from your contacts?`}
                confirmText="Remove contact"
                cancelText="Keep contact"
                variant="danger"
                onConfirm={() => {
                  onRemoveContact();
                  setConfirmRemoveOpen(false);
                }}
                onCancel={() => setConfirmRemoveOpen(false)}
              />
            </>
          )}
        </div>

        {/* Danger Zone */}
        <div className="p-4 border-t border-background-200">
          <h3 className="text-xs font-medium text-text-500 uppercase tracking-wider mb-3">
            Danger Zone
          </h3>
          <div className="space-y-1">
            {dangerFeatures.map((feature) => {
              const IconComponent = feature.icon;
              
              return (
                <button
                  key={feature.key}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <IconComponent size={18} strokeWidth={1.5} />
                  <span className="text-sm font-medium">{feature.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(UserProfileRight);
