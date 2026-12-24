import type { PrismaClient } from "@/generated/prisma/client";
import { removeOrders } from "../orders/removal.ts";
import { covers } from "./covers.ts";
import { samples, sampleSchedule } from "./samples.ts";

// Dipakai aplikasi dan `scripts/demo.mjs`, jadi impornya relatif dan memakai `.ts`.

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Membuat event contoh yang belum ada. Yang sudah ada tidak diubah. */
export async function seedSamples(db: PrismaClient, now = new Date()) {
  let created = 0;
  for (const sample of samples) {
    const exists = await db.event.count({ where: { slug: sample.slug } });
    if (exists) continue;
    const { startsAt, endsAt, ...sales } = sampleSchedule(sample, now, true);
    await db.event.create({
      data: {
        slug: sample.slug,
        title: sample.title,
        summary: sample.summary,
        description: sample.description,
        coverImageUrl: sample.cover,
        coverImageAlt: covers[sample.cover],
        venueType: sample.city ? "OFFLINE" : "ONLINE",
        venueName: sample.venue,
        city: sample.city,
        onlineUrl: sample.city ? null : "https://example.com/ruang-daring",
        startsAt,
        endsAt,
        timezone: sample.timezone,
        status: "PUBLISHED",
        publishedAt: now,
        isSample: true,
        category: {
          connectOrCreate: {
            where: { slug: slugify(sample.category) },
            create: { name: sample.category, slug: slugify(sample.category) },
          },
        },
        ticketTypes: {
          create: sample.tickets.map(({ reserved, ...ticket }) => ({ ...ticket, ...sales, reservedCount: reserved })),
        },
      },
    });
    created++;
  }
  return created;
}

/**
 * Menjadwalkan ulang event contoh yang sudah selesai dan menghapus pesanan lamanya (BR-14).
 * Event yang dibatalkan, ditarik ke draf, atau dibuat admin tidak disentuh.
 */
export async function refreshSamples(db: PrismaClient, now = new Date()) {
  const ended = await db.event.findMany({
    where: { isSample: true, status: "PUBLISHED", endsAt: { lte: now } },
    select: { id: true, slug: true },
  });
  let refreshed = 0;
  for (const { id, slug } of ended) {
    const sample = samples.find((item) => item.slug === slug);
    if (!sample) continue;
    const { startsAt, endsAt, ...sales } = sampleSchedule(sample, now, false);
    // `endsAt` diperiksa lagi: jika tugas berjalan dua kali, yang kedua tidak mengubah apa pun.
    refreshed += await db.$transaction(async (tx) => {
      const { count } = await tx.event.updateMany({
        where: { id, endsAt: { lte: now } },
        data: { startsAt, endsAt },
      });
      if (count) {
        await removeOrders(tx, { eventId: id });
        await tx.ticketType.updateMany({ where: { eventId: id }, data: sales });
      }
      return count;
    });
  }
  return refreshed;
}
