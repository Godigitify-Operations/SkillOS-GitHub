export default function ContestDetailsLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="h-[106px] w-full border-b border-[#DEDEDE] bg-[#F6F9FE]" />
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-12 lg:px-[168px]">
        <div className="space-y-6 lg:col-span-7">
          <div className="h-[344px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          <div className="h-[282px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          <div className="h-[192px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <div className="h-[118px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          <div className="h-[724px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}
