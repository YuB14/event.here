import "server-only";
import { randomBytes } from "node:crypto";
import { writeAudit } from "@/features/audit/log";
import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { parseId } from "@/lib/ids";
import type { CurrentUser } from "@/lib/session";
import { expireEvents } from "./cache";
import { covers } from "./covers";
import { publishProblems, type EventAction, type EventInput, type TicketTypeInput } from "./schema";
import { fromLocalInput } from "./time";

type Tx = Prisma.TransactionClient;
type Actor = Pick<CurrentUser, "id">;

/** Menjalankan perubahan dalam satu transaksi, lalu memperbarui halaman publik. */
async function change<T>(run: (tx: Tx) => Promise<T>) {
  const result = await getDb().$transaction(run).catch(explain);
  expireEvents();
  return result;
}

function explain(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") throw new AppError("INVALID_STATE", "Nama ini sudah dipakai.", { name: ["Nama ini sudah dipakai."] });
    if (error.code === "P2003") throw new AppError("VALIDATION_ERROR", "Kategori tidak ditemukan.", { categoryId: ["Pilih kategori."] });
  }
  throw error;
}

/** Mengunci baris event agar dua perubahan bersamaan tidak saling melewati pemeriksaan. */
async function lockEvent(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT 1 FROM events WHERE id = ${parseId(id)}::uuid FOR UPDATE`;
  const event = await tx.event.findUnique({ where: { id }, include: { ticketTypes: true } });
  if (!event) throw new AppError("NOT_FOUND", "Event tidak ditemukan.");
  return event;
}

type LockedEvent = Awaited<ReturnType<typeof lockEvent>>;

function rejectCancelled(event: LockedEvent) {
  if (event.status === "CANCELLED") throw new AppError("INVALID_STATE", "Event yang dibatalkan tidak bisa diubah.");
}

function rejectReserved(event: LockedEvent, message: string) {
  if (event.ticketTypes.some((ticket) => ticket.reservedCount > 0)) throw new AppError("INVALID_STATE", message);
}

/** Dipakai saat menerbitkan dan saat mengubah event yang sudah terbit. */
function checkPublishable(event: Parameters<typeof publishProblems>[0], activeTickets: number) {
  const problems = publishProblems(event, activeTickets, new Date());
  const [first] = Object.values(problems);
  if (first) throw new AppError("INVALID_STATE", `Belum bisa terbit. ${Object.values(problems).flat().join(" ")}`, problems);
}

function toColumns({ cover, ...input }: EventInput) {
  return { ...input, coverImageUrl: cover, coverImageAlt: cover && covers[cover] };
}

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

export function createEvent(actor: Actor, input: EventInput) {
  return change(async (tx) => {
    const base = slugify(input.title) || "event";
    const taken = await tx.event.count({ where: { slug: base } });
    const slug = taken ? `${base}-${randomBytes(3).toString("hex")}` : base;
    const event = await tx.event.create({ data: { ...toColumns(input), slug, createdById: actor.id } });
    await writeAudit(tx, { actorId: actor.id, action: "event.create", entityId: event.id, label: event.title });
    return event;
  });
}

export function updateEvent(actor: Actor, id: string, input: EventInput) {
  return change(async (tx) => {
    const event = await lockEvent(tx, id);
    rejectCancelled(event);
    const data = toColumns(input);
    if (event.status === "PUBLISHED") {
      checkPublishable(data, event.ticketTypes.filter((ticket) => ticket.isActive).length);
    }
    const updated = await tx.event.update({ where: { id }, data });
    await writeAudit(tx, { actorId: actor.id, action: "event.update", entityId: id, label: updated.title });
    return updated;
  });
}

export function runEventAction(actor: Actor, id: string, input: EventAction) {
  return change(async (tx) => {
    const event = await lockEvent(tx, id);
    const now = new Date();
    let data: Prisma.EventUpdateInput;
    if (input.action === "publish") {
      if (event.status !== "DRAFT") throw new AppError("INVALID_STATE", "Hanya draf yang bisa diterbitkan.");
      checkPublishable(event, event.ticketTypes.filter((ticket) => ticket.isActive).length);
      data = { status: "PUBLISHED", publishedAt: now };
    } else if (event.status !== "PUBLISHED") {
      throw new AppError("INVALID_STATE", "Event ini tidak sedang terbit.");
    } else if (input.action === "unpublish") {
      rejectReserved(event, "Sudah ada tiket terpesan. Batalkan event jika tidak jadi.");
      data = { status: "DRAFT", publishedAt: null };
    } else {
      if (input.confirmTitle.trim() !== event.title) {
        throw new AppError("VALIDATION_ERROR", "Judul belum cocok.", { confirmTitle: ["Ketik judul event dengan tepat."] });
      }
      data = { status: "CANCELLED", cancelledAt: now, cancelReason: input.reason };
    }
    const updated = await tx.event.update({ where: { id }, data });
    await writeAudit(tx, { actorId: actor.id, action: `event.${input.action}`, entityId: id, label: event.title });
    return updated;
  });
}

export function deleteEvent(actor: Actor, id: string) {
  return change(async (tx) => {
    const event = await lockEvent(tx, id);
    const message = "Event yang sudah punya pesanan tidak bisa dihapus, hanya dibatalkan.";
    rejectReserved(event, message);
    // Pesanan yang sudah batal tidak menempati kuota, tetapi tetap menjadi riwayat customer.
    if (await tx.order.count({ where: { eventId: id } })) throw new AppError("INVALID_STATE", message);
    await tx.event.delete({ where: { id } });
    await writeAudit(tx, { actorId: actor.id, action: "event.delete", entityId: id, label: event.title });
  });
}

// ---------- Jenis tiket ----------

function ticketColumns({ salesStartAt, salesEndAt, ...input }: TicketTypeInput, timezone: string) {
  return {
    ...input,
    salesStartAt: fromLocalInput(salesStartAt, timezone),
    salesEndAt: fromLocalInput(salesEndAt, timezone),
  };
}

export function createTicketType(actor: Actor, eventId: string, input: TicketTypeInput) {
  return change(async (tx) => {
    const event = await lockEvent(tx, eventId);
    rejectCancelled(event);
    const ticket = await tx.ticketType.create({ data: { ...ticketColumns(input, event.timezone), eventId } });
    await writeAudit(tx, { actorId: actor.id, action: "ticket.create", entityId: eventId, label: event.title });
    return ticket;
  });
}

async function lockTicket(tx: Tx, id: string) {
  const found = await tx.ticketType.findUnique({ where: { id: parseId(id) }, select: { eventId: true } });
  if (!found) throw new AppError("NOT_FOUND", "Jenis tiket tidak ditemukan.");
  const event = await lockEvent(tx, found.eventId);
  const ticket = event.ticketTypes.find((item) => item.id === id);
  if (!ticket) throw new AppError("NOT_FOUND", "Jenis tiket tidak ditemukan.");
  rejectCancelled(event);
  const others = event.ticketTypes.filter((item) => item.isActive && item.id !== id).length;
  return { event, ticket, isLastActive: event.status === "PUBLISHED" && ticket.isActive && others === 0 };
}

const LAST_TICKET = "Event yang terbit harus punya minimal satu jenis tiket aktif.";

export function updateTicketType(actor: Actor, id: string, input: TicketTypeInput) {
  return change(async (tx) => {
    const { event, isLastActive } = await lockTicket(tx, id);
    if (isLastActive && !input.isActive) throw new AppError("INVALID_STATE", LAST_TICKET);
    // Kuota diperiksa di dalam UPDATE, karena pesanan bisa masuk pada saat yang sama.
    const { count } = await tx.ticketType.updateMany({
      where: { id, reservedCount: { lte: input.quota } },
      data: ticketColumns(input, event.timezone),
    });
    if (count === 0) {
      const message = "Kuota tidak bisa di bawah jumlah yang sudah terpesan.";
      throw new AppError("INVALID_STATE", message, { quota: [message] });
    }
    await writeAudit(tx, { actorId: actor.id, action: "ticket.update", entityId: event.id, label: event.title });
    return tx.ticketType.findUniqueOrThrow({ where: { id } });
  });
}

export function deleteTicketType(actor: Actor, id: string) {
  return change(async (tx) => {
    const { event, isLastActive } = await lockTicket(tx, id);
    if (isLastActive) throw new AppError("INVALID_STATE", LAST_TICKET);
    const { count } = await tx.ticketType.deleteMany({ where: { id, reservedCount: 0, orderItems: { none: {} } } });
    if (count === 0) throw new AppError("INVALID_STATE", "Sudah ada pesanan. Nonaktifkan saja jenis tiket ini.");
    await writeAudit(tx, { actorId: actor.id, action: "ticket.delete", entityId: event.id, label: event.title });
  });
}

// ---------- Kategori ----------

export function createCategory(actor: Actor, name: string) {
  return change(async (tx) => {
    const category = await tx.category.create({ data: { name, slug: slugify(name) || randomBytes(4).toString("hex") } });
    await writeAudit(tx, { actorId: actor.id, action: "category.create", entityId: category.id, label: name });
    return category;
  });
}

/** Slug tidak ikut berubah agar tautan filter yang sudah dibagikan tetap berlaku. */
export function updateCategory(actor: Actor, id: string, name: string) {
  return change(async (tx) => {
    const { count } = await tx.category.updateMany({ where: { id: parseId(id) }, data: { name } });
    if (count === 0) throw new AppError("NOT_FOUND", "Kategori tidak ditemukan.");
    await writeAudit(tx, { actorId: actor.id, action: "category.update", entityId: id, label: name });
    return tx.category.findUniqueOrThrow({ where: { id } });
  });
}

export function deleteCategory(actor: Actor, id: string) {
  return change(async (tx) => {
    const category = await tx.category.findUnique({ where: { id: parseId(id) }, include: { _count: true } });
    if (!category) throw new AppError("NOT_FOUND", "Kategori tidak ditemukan.");
    if (category._count.events > 0) throw new AppError("INVALID_STATE", "Kategori ini masih dipakai event.");
    await tx.category.delete({ where: { id } });
    await writeAudit(tx, { actorId: actor.id, action: "category.delete", entityId: id, label: category.name });
  });
}
