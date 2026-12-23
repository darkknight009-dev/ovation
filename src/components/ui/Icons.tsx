// Custom icon set — 1.6px strokes, square joints. No emoji, no icon libraries.
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </Svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12h16M14 6l6 6-6 6" />
    </Svg>
  );
}

export function IconArrowUpRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 17L17 7M8 7h9v9" />
    </Svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20 12H4M10 6l-6 6 6 6" />
    </Svg>
  );
}

export function IconPin(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 21s7-6.1 7-11.5A7 7 0 105 9.5C5 14.9 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </Svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </Svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  );
}

export function IconUsers(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M16 5.2a3.2 3.2 0 010 5.9M17.5 14.9c2.1.7 3.5 2.4 3.5 5.1" />
    </Svg>
  );
}

export function IconTicket(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 8V5.5h17V8a2.2 2.2 0 000 4.4V15h-17v-2.6a2.2 2.2 0 000-4.4z" />
      <path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2" />
    </Svg>
  );
}

export function IconTrain(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="3.5" width="14" height="13" rx="2" />
      <path d="M5 10.5h14M9 20l-2 1.5M15 20l2 1.5M8.5 20h7M9 7h6" />
      <circle cx="9" cy="13.8" r="0.7" fill="currentColor" />
      <circle cx="15" cy="13.8" r="0.7" fill="currentColor" />
    </Svg>
  );
}

export function IconBus(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="3.5" width="16" height="14" rx="2" />
      <path d="M4 10.5h16M7 21v-2M17 21v-2" />
      <circle cx="8" cy="14.5" r="0.7" fill="currentColor" />
      <circle cx="16" cy="14.5" r="0.7" fill="currentColor" />
    </Svg>
  );
}

export function IconPlane(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M21 15.5l-8-4V5.5a1.5 1.5 0 00-3 0V11.5l-8 4v2l8-2.2v3.2L7.5 20v1.5L11.5 21l4-.5V19L13 18.5v-3.2l8 2.2z" />
    </Svg>
  );
}

export function IconBed(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 18V6M3 14h18v4M3 10h6v4M9 9h8a4 4 0 014 4" />
      <circle cx="6.5" cy="8.2" r="1.3" />
    </Svg>
  );
}

export function IconUtensils(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 3v6a2 2 0 004 0V3M9 3v18M17 3c-1.8 1.6-2.5 4-2.5 7 0 2 .8 3 2.5 3v8" />
    </Svg>
  );
}

export function IconCar(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 16v-3l2-6h12l2 6v3M3 16h18v4h-2.5v-2h-13v2H3z" />
      <circle cx="7.5" cy="13" r="0.8" fill="currentColor" />
      <circle cx="16.5" cy="13" r="0.8" fill="currentColor" />
    </Svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 12.5l5 5 10-11" />
    </Svg>
  );
}

export function IconMinus(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12h14" />
    </Svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function IconX(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </Svg>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" />
    </Svg>
  );
}

export function IconCompass(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2.2 5-5 2.2 2.2-5z" />
    </Svg>
  );
}

export function IconBookmark(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 3.5h12V21l-6-3.6L6 21z" />
    </Svg>
  );
}

export function IconWifiOff(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 3l18 18M8.5 15.5a5 5 0 017 0M5.5 12.5a9 9 0 013-.9M18.5 12.5a9 9 0 00-3.2-1M2.5 9.2a13 13 0 012.8-1.4M21.5 9.2a13 13 0 00-15.6-1.9M12 19.2h.01" />
    </Svg>
  );
}

export function IconPrinter(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 8V3.5h10V8M7 17H4V8h16v9h-3M7 14h10v6.5H7z" />
    </Svg>
  );
}

export function IconExternal(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13 5h6v6M19 5l-8 8M9 6H5v13h13v-3" />
    </Svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5L22 20.5H2zM12 10v4.5M12 17.5v.01" />
    </Svg>
  );
}
