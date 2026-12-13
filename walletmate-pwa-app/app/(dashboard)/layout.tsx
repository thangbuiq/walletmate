import { BottomNav } from "@/components/shared/BottomNav";
import { CurrencyOnboarding } from "@/components/shared/CurrencyOnboarding";
import { IncomeVisibilityBoundary } from "@/components/shared/IncomeVisibility";
import { InstallBanner } from "@/components/shared/InstallBanner";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { Sidebar } from "@/components/shared/Sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="md:flex">
      <Sidebar />
      {/* The translucent iOS status bar draws over the page: keep clear of it. */}
      <div className="flex min-h-screen flex-1 flex-col pb-28 pt-[env(safe-area-inset-top)] md:pb-0">
        <OfflineBanner />
        <InstallBanner />
        <main className="mx-auto w-full max-w-[940px] flex-1 px-4 py-8 sm:px-6 md:px-8 md:py-16">
          <IncomeVisibilityBoundary>{children}</IncomeVisibilityBoundary>
        </main>
      </div>
      <BottomNav />
      <CurrencyOnboarding />
    </div>
  );
}
