"use client";

import { Component, useSyncExternalStore, type ReactNode } from "react";
import { useReducedMotionPreference } from "./motion-control";

/**
 * Tidak membuat konteks WebGL percobaan karena itu lambat. Jika ternyata gagal
 * dibuat, SceneBoundary yang menampilkan gambar pengganti.
 */
function canRender3d() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  return "WebGL2RenderingContext" in window && !connection?.saveData;
}

const noSubscription = () => () => {};

/** 3D dilewati jika WebGL tidak ada, hemat data aktif, atau gerakan dikurangi. */
export function use3d() {
  const reduced = useReducedMotionPreference();
  const available = useSyncExternalStore(noSubscription, canRender3d, () => false);
  return available && !reduced;
}

/**
 * Bawaannya, Canvas menunggu semua guliran di halaman berhenti sebelum mulai
 * menggambar. Deretan event bergulir terus, jadi pengukuran saat gulir dimatikan.
 */
export const canvasResize = { scroll: false, debounce: 0 };

/** Jika adegan 3D gagal, gambar pengganti tetap tampil dan halaman tidak ikut rusak. */
export class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
