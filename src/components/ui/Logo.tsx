import Link from "next/link";
import { brand } from "@/lib/brand";

export function Logo({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label={`${brand.name} home`}
      className={`group inline-flex items-center gap-2 font-display text-[19px] font-bold uppercase leading-none tracking-tightest ${className}`}
    >
      <span className="inline-block h-2.5 w-2.5 bg-signal transition-transform duration-300 group-hover:rotate-45" aria-hidden="true" />
      <span>{brand.name}</span>
    </Link>
  );
}
