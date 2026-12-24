import Image from "next/image";
import styles from "./landing.module.css";

/** Tiket 2D: pengganti saat 3D tidak dimuat, dan peraga di bagian cara kerja. */
export function FlatTicket() {
  return (
    <div className={styles.ticket} aria-hidden="true">
      <div className={styles.body}>
        <p className="font-display text-[clamp(1.3rem,2.2vw,1.7rem)] leading-tight font-extrabold [font-stretch:112%]">
          Senja Bersuara
        </p>
        <p className="mt-2 text-sm font-semibold">Amfiteater Bukit Utara</p>
        <p className="text-sm">16.00 WIB</p>
        <p className="mt-5 text-sm font-semibold">Tiket masuk</p>
      </div>
      <div className={styles.stub}>
        <Image src="/qr-contoh.svg" alt="" width={120} height={120} />
      </div>
    </div>
  );
}
