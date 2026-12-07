import { ShellProvider } from "@/components/shell/ShellProvider";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { MobileNav } from "@/components/shell/MobileNav";
import { getDictionary } from "@/i18n";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const t = getDictionary();
  return (
    <ShellProvider>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:border focus:border-accent focus:bg-elevated focus:px-3 focus:py-2 focus:text-sm"
      >
        {t.common.skipToContent}
      </a>
      <div className="flex min-h-dvh">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main id="content" className="flex-1 px-4 pb-28 pt-6 lg:px-6 lg:pb-10">
            <div className="shell-content mx-auto">{children}</div>
          </main>
        </div>
      </div>
      <MobileNav />
    </ShellProvider>
  );
}
