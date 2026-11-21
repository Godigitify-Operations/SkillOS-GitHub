"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
    src: "/auth/Side1.jpeg",
    alt: "SkillOS for Campus and Faculty - Run, Teach, Track, Scale",
  },
  {
    src: "/auth/Side2.jpeg",
    alt: "SkillOS for Students - Learn to Code, Practice, Get Job Ready",
  },
];

export function AuthHero({ illustrationSrc }: AuthHeroProps) {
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

    setSelectedIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  // Autoplay rotation every 5 seconds (pauses on hover)
  useEffect(() => {
    if (!api || isPaused) return;

    const timer = setInterval(() => {
      api.scrollNext();
    }, 5000);

    return () => clearInterval(timer);
  }, [api, isPaused]);

  if (isSvg && illustrationSrc) {
    return (
      <div className="relative hidden h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#3148D5] via-[#283EB8] to-[#1A2980] p-8 lg:flex xl:p-12">
        {/* Subtle decorative glowing ambient orbs */}
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-indigo-300/15 blur-3xl" />

        {/* Central ambient luminous glow to give contrast to SVG elements */}
        <div className="pointer-events-none absolute size-[440px] rounded-full bg-white/15 blur-2xl" />

        {/* Properly centered, scaled and contained SVG illustration */}
        <div className="relative z-10 flex w-full max-w-[480px] xl:max-w-[540px] items-center justify-center">
          <Image
            src={illustrationSrc}
            alt="SkillOS Authentication Hero"
            width={520}
            height={460}
            unoptimized
            priority
            className="h-auto max-h-[420px] xl:max-h-[480px] w-full object-contain object-center drop-shadow-[0_16px_36px_rgba(0,0,0,0.22)]"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="group relative hidden h-full w-full items-center justify-center overflow-hidden bg-[#00248F] lg:flex"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Subtle ambient lighting for premium depth */}
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-blue-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-indigo-500/10 blur-3xl" />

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
              <div className="relative flex h-full w-full items-center justify-center p-4 xl:p-8">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority={index === 0}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="select-none object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.25)]"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Left/Right manual slide controls on hover */}
      <button
        type="button"
        onClick={() => api?.scrollPrev()}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 size-10 rounded-full bg-black/25 hover:bg-black/50 text-white/80 hover:text-white backdrop-blur-md border border-white/10 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
        aria-label="Previous slide"
      >
        <ChevronLeft className="size-5" />
      </button>

      <button
        type="button"
        onClick={() => api?.scrollNext()}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 size-10 rounded-full bg-black/25 hover:bg-black/50 text-white/80 hover:text-white backdrop-blur-md border border-white/10 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
        aria-label="Next slide"
      >
        <ChevronRight className="size-5" />
      </button>

      {/* Pagination indicators */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/10 shadow-lg">
        {AUTH_CAROUSEL_SLIDES.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => api?.scrollTo(index)}
            className={cn(
              "transition-all duration-300 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer",
              selectedIndex === index
                ? "w-7 h-2 bg-white shadow-sm"
                : "size-2 bg-white/40 hover:bg-white/80"
            )}
            aria-label={`Go to slide ${index + 1}`}
            aria-current={selectedIndex === index ? "true" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
