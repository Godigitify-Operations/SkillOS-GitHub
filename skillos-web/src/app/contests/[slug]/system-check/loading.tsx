export default function SystemCheckLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="h-[84px] w-full border-b border-[#DEDEDE] bg-[#F6F9FE]" />
      <div className="mx-auto flex w-full max-w-[1024px] flex-col items-center px-4 py-8">
        <div className="mb-6 h-[110px] w-[420px] animate-pulse rounded-[16px] bg-white" />
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-[420px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
          <div className="h-[420px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}
