"use client";

import type { FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { FormMessage } from "@/components/ui/field";

export function CancelOrder({ orderNumber, quantity, isUnpaid }: { orderNumber: string; quantity: number; isUnpaid: boolean }) {
  const title = isUnpaid ? "Batalkan pesanan" : "Batalkan pendaftaran";
  const [ref, request] = useDialogRequest();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await request.send("PATCH", `/api/orders/${orderNumber}`, { action: "cancel" });
  }

  return (
    <>
      <button type="button" className={buttonClass({ variant: "outline", size: "small" })} onClick={request.open}>
        {title}
      </button>
      <Dialog title={title} dialogRef={ref} onClose={request.clear}>
        <form method="post" onSubmit={submit} className="grid gap-5">
          <p>
            {isUnpaid
              ? `${quantity} tiket yang ditahan untukmu bisa dipesan orang lain. Kamu tetap bisa membuat pesanan baru selama masih ada tiket.`
              : `${quantity} tiket di pesanan ini langsung tidak berlaku, dan tempatnya bisa diambil orang lain. Ini tidak bisa dikembalikan.`}
          </p>
          <FormMessage error={request.errors?.message} />
          <DialogButtons request={request} label="Ya, batalkan" danger back="Kembali" />
        </form>
      </Dialog>
    </>
  );
}
