import * as Dialog from "@radix-ui/react-dialog";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { toIsoDate } from "../dates";
import { toShareCycle, shareUrl } from "../features/share";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import { Button } from "./ui";

export function ShareDialog() {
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
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="secondary"><Share2 aria-hidden size={18} />{t("nav.share")}</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-40 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-xl bg-white p-5">
          <Dialog.Title className="text-xl font-bold">{t("share.title")}</Dialog.Title>
          <Dialog.Description className="font-semibold text-red-800">{t("share.warning")}</Dialog.Description>
          <input readOnly aria-label={t("share.title")} value={url()} onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-slate-400 px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <Button onClick={copy}>{t("share.copy")}</Button>
            <Dialog.Close asChild><Button variant="secondary">{t("common.close")}</Button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
