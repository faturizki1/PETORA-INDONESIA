import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  CalendarDays,
  Heart,
  PawPrint,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";

async function CopyrightYear() {
  await connection();
  return new Date().getFullYear();
}

const platformAreas = [
  {
    icon: PawPrint,
    title: "Profil hewan terpusat",
    description:
      "Informasi pemilik, hewan, dan riwayat layanan tersusun dalam satu alur.",
  },
  {
    icon: CalendarDays,
    title: "Layanan dan jadwal",
    description:
      "Kelola layanan pet care dan jadwal kunjungan dengan konteks yang jelas.",
  },
  {
    icon: Store,
    title: "Petshop dan operasional",
    description:
      "Hubungkan katalog, transaksi, stok, dan cabang dalam satu platform.",
  },
  {
    icon: Heart,
    title: "Perawatan berkelanjutan",
    description:
      "Dukung pengalaman perawatan yang konsisten bagi pelanggan dan tim.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f4] text-[#173c35]">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a
          className="flex items-center gap-3 font-semibold tracking-tight"
          href="#beranda"
          aria-label="PETORA INDONESIA, beranda"
        >
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#d6eee0] text-[#24765c]">
            <PawPrint aria-hidden="true" size={22} />
          </span>
          <span className="text-lg">PETORA INDONESIA</span>
        </a>
        <nav aria-label="Navigasi akun" className="flex items-center gap-3">
          <a
            className="rounded-full px-3 py-2 text-sm font-medium text-[#526c63] transition hover:text-[#24765c]"
            href="/auth/sign-in"
          >
            Masuk
          </a>
          <a
            className="rounded-full bg-[#1f7057] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#185c47]"
            href="/auth/sign-up"
          >
            Daftar
          </a>
          <a
            className="hidden items-center gap-2 rounded-full border border-[#d6e2d9] px-4 py-2 text-sm font-medium transition hover:border-[#24765c] hover:text-[#24765c] lg:inline-flex"
            href="#platform"
          >
            Kenali platform
            <ArrowRight aria-hidden="true" size={16} />
          </a>
        </nav>
      </header>

      <section
        id="beranda"
        className="mx-auto grid w-full max-w-7xl gap-12 px-6 pb-20 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-10 lg:pb-28 lg:pt-20"
      >
        <div className="max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d6e2d9] bg-white/70 px-4 py-2 text-sm font-medium text-[#24765c]">
            <ShieldCheck aria-hidden="true" size={17} />
            Satu ekosistem perawatan hewan
          </p>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            Semua kebutuhan{" "}
            <span className="text-[#31906a]">hewan kesayangan</span>, terhubung.
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-[#526c63]">
            PETORA menyatukan operasional petshop, layanan pet care, dan
            informasi kesehatan dalam platform yang dirancang untuk pelanggan
            dan tim bisnis.
          </p>
          <Button
            className="mt-9 h-auto rounded-full bg-[#1f7057] px-6 py-3.5 font-medium text-white transition hover:bg-[#185c47]"
            render={<a href="#platform" />}
            nativeButton={false}
          >
            Jelajahi ekosistem
            <ArrowRight aria-hidden="true" size={18} />
          </Button>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div
            aria-hidden="true"
            className="absolute -left-8 top-8 size-36 rounded-full bg-[#d6eee0] blur-2xl"
          />
          <div className="relative rounded-[2rem] border border-white bg-white/80 p-6 shadow-[0_30px_90px_-45px_rgba(23,60,53,0.35)] sm:p-8">
            <div className="flex items-center justify-between border-b border-[#e5ece6] pb-5">
              <div>
                <p className="text-sm text-[#668076]">Ekosistem terintegrasi</p>
                <p className="mt-1 text-xl font-semibold">Satu platform</p>
              </div>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#edf7ef] text-[#31906a]">
                <PawPrint aria-hidden="true" size={25} />
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-5">
              {[
                ["Petshop", "Produk & stok"],
                ["Pet care", "Layanan & jadwal"],
                ["Pelanggan", "Profil & aktivitas"],
                ["Kesehatan", "Riwayat terstruktur"],
              ].map(([title, detail]) => (
                <div
                  className="rounded-2xl bg-[#f5f8f4] p-4"
                  key={title}
                >
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-[#668076]">{detail}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#1f7057] p-4 text-white">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Heart aria-hidden="true" size={20} />
              </span>
              <p className="text-sm leading-6">
                Pengalaman yang lebih terhubung untuk setiap tahap perawatan.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="platform"
        className="border-t border-[#e1e9e1] bg-white/60 py-20"
      >
        <div className="mx-auto w-full max-w-7xl px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#31906a]">
              Saling terhubung
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Operasional yang mendukung perawatan lebih baik.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {platformAreas.map(({ icon: Icon, title, description }) => (
              <article
                className="rounded-3xl border border-[#e1e9e1] bg-white p-6"
                key={title}
              >
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[#edf7ef] text-[#24765c]">
                  <Icon aria-hidden="true" size={21} />
                </span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#668076]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-6 py-8 text-sm text-[#668076] sm:flex-row sm:items-center sm:justify-between lg:px-10">
        <p>
          © <Suspense fallback="2026"><CopyrightYear /></Suspense> PETORA
          INDONESIA
        </p>
        <p>One Platform. Complete Pet Care Ecosystem.</p>
      </footer>
    </main>
  );
}
