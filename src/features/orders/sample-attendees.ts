import { randomInt, randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { randomCode } from "../../lib/random-code.ts";
import { DAY, HOUR } from "../events/time.ts";
import { DEMO_DOMAIN } from "../users/schema.ts";
import { holdsQuota } from "./removal.ts";

// Dipakai aplikasi dan `scripts/demo.mjs`, jadi impornya relatif dan memakai `.ts`.

/** Pemilik semua pesanan rekaan. Tidak punya password, jadi tidak ada yang bisa masuk sebagai akun ini. */
export const SAMPLE_BUYER_EMAIL = `peserta${DEMO_DOMAIN}`;

/** Bagian peserta yang sudah datang saat event contoh berakhir. */
const TURNOUT = 0.85;

const firstNames =
  "Adi Agus Aisyah Anggun Arif Ayu Bagas Bayu Cahya Citra Dian Dimas Eka Fajar Farah Fitri Galih Gita Hana Hendra Indah Intan Joko Kartika Lestari Maya Nabila Nanda Putri Rahma Rangga Ratna Reza Rizki Sekar Surya Tari Wahyu Wulan Yoga".split(" ");
const lastNames =
  "Anjani Firmansyah Gunawan Halim Handayani Hidayat Irawan Kurniawan Kusuma Laksana Maharani Nugroho Pertiwi Pradana Prasetyo Purnama Puspita Rahayu Ramadhan Santoso Saputra Setiawan Siregar Sitompul Suryani Susanto Utami Wibowo Wijaya Yulianti".split(" ");

const pick = (list: string[]) => list[randomInt(list.length)];

function randomPerson() {
  const [first, last] = [pick(firstNames), pick(lastNames)];
  return { attendeeName: `${first} ${last}`, attendeeEmail: `${first}.${last}@example.com`.toLowerCase() };
}

/** Waktu acak selama event buka: hari mana pun yang sudah lewat, dalam 9 jam pertama hari itu. */
export function arrivalTime(startsAt: Date, now: Date) {
  const elapsed = now.getTime() - startsAt.getTime();
  const opened = startsAt.getTime() + randomInt(Math.floor(elapsed / DAY) + 1) * DAY;
  return new Date(opened + randomInt(Math.min(9 * HOUR, now.getTime() - opened) + 1));
}

type EmptySeats = { id: string; name: string; price: number; event_id: string; starts_at: Date; missing: number };

/**
 * Angka terpesan di event contoh awalnya hanya angka. Setiap kursi yang belum punya tiket diberi
 * peserta rekaan, sehingga daftar peserta cocok dengan kuotanya. Kuotanya sendiri tidak berubah.
 */
async function fillSeats(db: PrismaClient, now: Date) {
  return db.$transaction(
    async (tx) => {
      const { id: userId } = await tx.user.upsert({
        where: { email: SAMPLE_BUYER_EMAIL },
        create: { id: randomUUID(), name: "Peserta Contoh", email: SAMPLE_BUYER_EMAIL, isDemo: true },
        update: {},
        select: { id: true },
      });
      // Urutan kunci sama dengan pesanan biasa. Dua tugas bersamaan tidak mengisi kursi yang sama.
      await tx.$queryRaw`SELECT 1 FROM users WHERE id = ${userId} FOR NO KEY UPDATE`;
      await tx.$queryRaw`
        SELECT 1 FROM events WHERE is_sample AND status = 'PUBLISHED' AND ends_at > ${now} ORDER BY id FOR UPDATE`;
      const seats = await tx.$queryRaw<EmptySeats[]>`
        SELECT * FROM (
          SELECT t.id, t.name, t.price, e.id AS event_id, e.starts_at, t.reserved_count - (
            SELECT COALESCE(SUM(i.quantity), 0)::int FROM order_items i JOIN orders o ON o.id = i.order_id
            WHERE i.ticket_type_id = t.id AND o.status::text = ANY(${holdsQuota.in})) AS missing
          FROM ticket_types t JOIN events e ON e.id = t.event_id
          WHERE e.is_sample AND e.status = 'PUBLISHED' AND e.ends_at > ${now}
        ) seats WHERE missing > 0`;

      const orders = [];
      const items = [];
      const tickets = [];
      for (const { id: ticketTypeId, name, price, event_id: eventId, starts_at: startsAt, missing } of seats) {
        for (let left = missing; left > 0; ) {
          const quantity = Math.min(left, randomInt(1, 5));
          left -= quantity;
          const [orderId, orderItemId] = [randomUUID(), randomUUID()];
          const createdAt = new Date(Math.min(now.getTime(), startsAt.getTime()) - randomInt(DAY));
          orders.push({
            id: orderId,
            orderNumber: `EVT-${randomCode(8)}`,
            userId,
            eventId,
            idempotencyKey: randomUUID(),
            status: "CONFIRMED" as const,
            totalAmount: price * quantity,
            confirmedAt: createdAt,
            createdAt,
          });
          items.push({ id: orderItemId, orderId, ticketTypeId, ticketName: name, unitPrice: price, quantity });
          for (let sequence = 1; sequence <= quantity; sequence++) {
            tickets.push({ code: randomCode(10), orderItemId, eventId, sequence, createdAt, ...randomPerson() });
          }
        }
      }
      if (tickets.length === 0) return;
      await tx.order.createMany({ data: orders });
      await tx.orderItem.createMany({ data: items });
      await tx.ticket.createMany({ data: tickets });
    },
    { timeout: 30_000 },
  );
}

/** Selama event contoh berlangsung, pesertanya datang sedikit demi sedikit. Tiket pengunjung tidak disentuh. */
async function admitArrivals(db: PrismaClient, now: Date) {
  const tickets = await db.ticket.findMany({
    where: {
      status: "ACTIVE",
      orderItem: { order: { user: { email: SAMPLE_BUYER_EMAIL } } },
      event: { isSample: true, status: "PUBLISHED", startsAt: { lte: now }, endsAt: { gt: now } },
    },
    select: { id: true, eventId: true, checkedInAt: true, event: { select: { startsAt: true, endsAt: true } } },
  });
  const ids: string[] = [];
  const times: string[] = [];
  for (const group of Map.groupBy(tickets, ({ eventId }) => eventId).values()) {
    const { startsAt, endsAt } = group[0].event;
    const progress = (now.getTime() - startsAt.getTime()) / (endsAt.getTime() - startsAt.getTime());
    const waiting = group.filter(({ checkedInAt }) => !checkedInAt);
    const present = group.length - waiting.length;
    for (let due = Math.floor(group.length * TURNOUT * progress) - present; due > 0 && waiting.length > 0; due--) {
      ids.push(waiting.splice(randomInt(waiting.length), 1)[0].id);
      times.push(arrivalTime(startsAt, now).toISOString());
    }
  }
  if (ids.length === 0) return;
  await db.$executeRaw`
    UPDATE tickets SET checked_in_at = arrivals.at, updated_at = now()
    FROM unnest(${ids}::uuid[], ${times}::timestamptz[]) AS arrivals(id, at)
    WHERE tickets.id = arrivals.id AND tickets.status = 'ACTIVE' AND tickets.checked_in_at IS NULL`;
}

/** Aman diulang: hanya melengkapi yang kurang. */
export async function updateSampleAttendees(db: PrismaClient, now: Date) {
  await fillSeats(db, now);
  await admitArrivals(db, now);
}
