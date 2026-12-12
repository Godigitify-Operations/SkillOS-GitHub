export default function ContestWorkspaceLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="h-[84px] w-full border-b border-[#DEDEDE] bg-[#F6F9FE]" />
      <div className="grid min-h-[calc(100vh-84px)] grid-cols-1 lg:grid-cols-12">
        <div className="border-r border-[#E2E8F0] bg-white p-4 lg:col-span-2" />
        <div className="p-6 lg:col-span-10" />
      </div>
    </div>
  );
}
