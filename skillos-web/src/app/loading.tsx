import Image from "next/image";

export default function RootLoading() {
  return (
    <div className="fixed inset-0 z-50 flex min-h-screen w-full flex-col items-center justify-center bg-white font-sans">
      <div className="flex flex-col items-center gap-4">
        {/* Official Techlearns Logo */}
        <div className="relative flex items-center justify-center">
          <Image
            src="/brand/techlearns-logo.svg"
            alt="Techlearns"
            width={180}
            height={36}
            priority
            className="h-8 sm:h-9 w-auto object-contain"
          />
        </div>

        {/* Branded Loading Spinner */}
        <div className="flex items-center gap-2 pt-2 text-xs font-medium text-[#64748B]">
          <div className="size-4 animate-spin rounded-full border-2 border-neutral-200 border-t-[#364DD2]" />
          <span>Loading...</span>
        </div>
      </div>
    </div>
  );
}
