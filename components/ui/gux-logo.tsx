"use client";

import Image from "next/image";

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
}

export function GuxLogo({ className, width = 300, height = 112 }: LogoProps) {
  return (
    <Image
      src="/LogoGUX-White.png"
      alt="GUX Logo"
      width={width}
      height={height}
      priority
      loading="eager"
      sizes={`${width}px`}
      className={className}
      style={{
        objectFit: "contain",
      }}
    />
  );
}
