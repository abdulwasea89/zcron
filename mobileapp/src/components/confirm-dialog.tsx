import React from "react";
import { View } from "react-native";
import { Dialog } from "heroui-native";
import { Button } from "@/components/ui/button";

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
          {!loading ? <Dialog.Close variant="ghost" /> : null}
          <View className="mb-4 gap-2">
            <Dialog.Title className="text-[17px] leading-[22px]">{title}</Dialog.Title>
            {description ? <Dialog.Description className="text-[13px] leading-[18px]">{description}</Dialog.Description> : null}
          </View>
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
