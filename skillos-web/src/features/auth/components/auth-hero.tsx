"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

interface AuthHeroProps {
  illustrationSrc?: string;
  mode?: "signin" | "signup" | "forgot" | "create-password";
}

const AUTH_CAROUSEL_SLIDES = [
  {
    src: "/auth/Side1.svg",
    alt: "SkillOS for Campus and Faculty - Run, Teach, Track, Scale",
  },
  {
    src: "/auth/Side2.svg",
    alt: "SkillOS for Students - Learn to Code, Practice, Get Job Ready",
  },
];

export function AuthHero({ illustrationSrc, mode }: AuthHeroProps) {
  const isSvg = illustrationSrc?.endsWith(".svg");
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Sync active slide index with Embla Carousel state
  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setSelectedIndex(api.selectedScrollSnap());
    };

    api.on("select", onSelect);
    api.on("reInit", onSelect);
    queueMicrotask(onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  // Initial slide matching current mode (Signup -> Student slide, Signin -> Campus slide)
  useEffect(() => {
    if (!api) return;
    if (mode === "signup") {
      api.scrollTo(1, true);
    } else {
      api.scrollTo(0, true);
    }
  }, [api, mode]);

  // Autoplay rotation every 5 seconds (pauses on hover)
  useEffect(() => {
    if (!api || isPaused) return;

    const timer = setInterval(() => {
      api.scrollNext();
    }, 5000);

    return () => clearInterval(timer);
  }, [api, isPaused]);

  if (isSvg && illustrationSrc) {
    const isCreatePassword = mode === "create-password";
    const title = isCreatePassword
      ? "Create a Strong New Password"
      : "Safe, Secure Password Reset";
    const subtitle = isCreatePassword
      ? "Set up a new secure password to protect your SkillOS account and progress."
      : "Verify your registered email to regain access to your workspace.";

    return (
      <div className="relative flex h-full w-full flex-col items-center justify-between p-6 sm:p-8 xl:p-10 text-center select-none overflow-hidden bg-gradient-to-br from-[#1C2EB8] via-[#16279E] to-[#0A1660]">
        {/* Layered decorative ambient color theme shades */}
        <div className="pointer-events-none absolute -top-20 -right-20 size-80 rounded-full bg-indigo-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 size-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-blue-500/15 blur-3xl" />

        {/* Subtle Tech Pattern: SVG Dot Grid Matrix */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="recovery-grid-dots" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="#FFFFFF" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#recovery-grid-dots)" />
        </svg>

        {/* Subtle Binary Code patterns on edges matching main brand cards */}
        <div className="pointer-events-none absolute left-4 xl:left-6 top-1/3 flex flex-col gap-1 text-[11px] font-mono font-semibold tracking-widest text-white/15 select-none hidden sm:flex">
          <span>0 1 1 0</span>
          <span>1 0 0 1</span>
          <span>0 1 0 1</span>
          <span>1 1 1 0</span>
        </div>
        <div className="pointer-events-none absolute right-4 xl:right-6 top-1/4 flex flex-col gap-1 text-[11px] font-mono font-semibold tracking-widest text-white/15 select-none hidden sm:flex">
          <span>1 0 1 0</span>
          <span>0 1 0 1</span>
          <span>1 1 0 0</span>
          <span>0 0 1 1</span>
        </div>

        {/* Subtle floating code tag */}
        <div className="pointer-events-none absolute right-10 bottom-16 text-lg font-mono font-bold text-white/10 select-none hidden xl:block">
          &lt;/&gt;
        </div>

        {/* Top Header Typography (No pill badges) */}
        <div className="relative z-10 flex flex-col items-center pt-2 sm:pt-4 max-w-[480px] xl:max-w-[520px]">
          <h2 className="text-2xl sm:text-3xl xl:text-[34px] font-bold tracking-tight text-white leading-tight">
            {title}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-white/80 leading-relaxed font-normal">
            {subtitle}
          </p>
        </div>

        {/* Center Illustration */}
        <div className="relative z-10 flex w-full flex-1 items-center justify-center py-2">
          {/* Main Illustration */}
          <div className="relative flex w-full max-w-[420px] xl:max-w-[460px] items-center justify-center">
            <Image
              src={illustrationSrc}
              alt="SkillOS Authentication Hero"
              width={520}
              height={460}
              unoptimized
              priority
              className="h-auto max-h-[300px] sm:max-h-[340px] xl:max-h-[380px] w-full object-contain object-center drop-shadow-[0_16px_36px_rgba(0,0,0,0.28)]"
            />
          </div>
        </div>

        {/* Bottom subtle balancing space */}
        <div className="h-2 sm:h-4 w-full shrink-0" />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Embla Carousel viewport */}
      <Carousel
        opts={{
          loop: true,
        }}
        setApi={setApi}
        className="relative h-full w-full [&_[data-slot=carousel-content]]:h-full [&_[data-slot=carousel-content]>div]:h-full"
      >
        <CarouselContent className="ml-0 h-full">
          {AUTH_CAROUSEL_SLIDES.map((slide, index) => (
            <CarouselItem key={slide.src} className="relative h-full w-full pl-0">
              <div className="relative h-full w-full">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  unoptimized
                  priority={index === 0}
                  className="select-none object-cover object-center"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Dot carousel indicators at the bottom */}
      <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/25 backdrop-blur-sm">
        {AUTH_CAROUSEL_SLIDES.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => api?.scrollTo(index)}
            className={cn(
              "transition-all duration-300 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer",
              selectedIndex === index
                ? "w-6 h-2 bg-white shadow-sm"
                : "size-2 bg-white/50 hover:bg-white/80"
            )}
            aria-label={`Go to slide ${index + 1}`}
            aria-current={selectedIndex === index ? "true" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
