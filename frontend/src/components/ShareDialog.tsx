import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { toIsoDate } from "../dates";
import { shareUrl, toShareCycle } from "../features/share";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import { Button } from "./ui";

/** Controlled so the bottom navigation's Share item can open it from any screen. */
export function ShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const s = useCycleStore();
  const url = () => shareUrl(toShareCycle(s, toIsoDate(new Date())));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      toast.success(t("share.copied"));
    } catch {
      toast.error(url());
    }
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-40 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-3xl bg-white p-6">
          <Dialog.Title className="text-xl font-extrabold">{t("share.title")}</Dialog.Title>
          <Dialog.Description className="font-semibold text-avoid">{t("share.warning")}</Dialog.Description>
          <input readOnly aria-label={t("share.title")} value={open ? url() : ""} onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-xl border-2 border-ink px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <Button onClick={copy}>{t("share.copy")}</Button>
            <Dialog.Close asChild><Button variant="secondary">{t("common.close")}</Button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
