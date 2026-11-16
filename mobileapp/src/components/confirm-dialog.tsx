import React from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";
import { Button } from "@/components/ui/button";
import { usePalette } from "@/hooks/use-palette";

/**
 * Dialog heading with its close button on the same row, vertically centred
 * on the title (not floating in the corner above it).
 */
export function DialogHeader({ title, description, onClose }: { title: string; description?: string; onClose?: () => void }) {
  const p = usePalette();
  return (
    <View className="mb-4 gap-1.5">
      <View className="flex-row items-center gap-3">
        <Dialog.Title className="flex-1 text-[17px] leading-[22px]">{title}</Dialog.Title>
        {onClose ? (
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} className="-mr-1.5 h-8 w-8 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name="close" size={20} color={p.muted} />
          </Pressable>
        ) : null}
      </View>
      {description ? <Dialog.Description className="text-[13px] leading-[18px]">{description}</Dialog.Description> : null}
    </View>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Destructive confirm action (danger variant). */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}

/** Centered confirmation dialog with cancel/confirm actions. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onOpenChange,
}: ConfirmDialogProps) {
  return (
    <Dialog isOpen={open} onOpenChange={(next) => { if (!loading) onOpenChange(next); }}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="mx-4 rounded-3xl bg-surface p-5">
          <DialogHeader title={title} description={description} onClose={loading ? undefined : () => onOpenChange(false)} />
          <View className="flex-row gap-2">
            <Button size="sm" className="flex-1" variant="secondary" disabled={loading} onPress={() => onOpenChange(false)}>
              {cancelLabel}
            </Button>
            <Button
              size="sm"
              className="flex-1"
              variant={destructive ? "danger" : "primary"}
              loading={loading}
              onPress={onConfirm}
            >
              {confirmLabel}
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
