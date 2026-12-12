export default function WaitingRoomLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="h-[84px] w-full border-b border-[#DEDEDE] bg-[#F6F9FE]" />
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-12 lg:px-12 xl:px-[104px]">
        <div className="h-[580px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-[280px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          <div className="h-[260px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}
