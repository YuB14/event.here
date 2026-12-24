"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/ui/button-link";
import { Dialog, DialogButtons, useDialogRequest } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";

type CategoryDialogProps = { category?: { id: string; name: string; isUsed: boolean }; disabled: boolean };

export function CategoryDialog({ category, disabled }: CategoryDialogProps) {
  const [ref, request] = useDialogRequest();
  const [confirming, setConfirming] = useState(false);
  const path = category ? `/api/admin/categories/${category.id}` : "/api/admin/categories";
  const title = category ? "Ubah kategori" : "Tambah kategori";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const saved = await request.send(category ? "PUT" : "POST", path, Object.fromEntries(new FormData(form)));
    if (saved && !category) form.reset();
  }

  return (
    <>
      <button
        type="button"
        className={buttonClass({ size: "small", variant: category ? "outline" : "accent" })}
        disabled={disabled}
        aria-label={category && `Ubah kategori ${category.name}`}
        onClick={() => {
          setConfirming(false);
          request.open();
        }}
      >
        {category ? "Ubah" : title}
      </button>
      <Dialog title={title} dialogRef={ref} onClose={request.clear}>
        <form method="post" onSubmit={submit} className="grid gap-5">
          <Field label="Nama" name="name" defaultValue={category?.name} maxLength={40} required errors={request.errors?.fields?.name} />
          <FormMessage error={request.errors?.fields ? null : request.errors?.message} />
          <DialogButtons request={request} label={category ? "Simpan" : "Tambah"} />
        </form>
        {category && !category.isUsed && (
          <div className="mt-6 border-t border-line pt-5">
            <button
              type="button"
              className={buttonClass({ variant: confirming ? "danger" : "outline", size: "small" })}
              disabled={request.pending}
              onClick={() => (confirming ? request.send("DELETE", path) : setConfirming(true))}
            >
              {confirming ? "Ya, hapus kategori ini" : "Hapus kategori"}
            </button>
          </div>
        )}
      </Dialog>
    </>
  );
}
