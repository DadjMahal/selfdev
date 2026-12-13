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
      <div className="ms-app">
        <Sidebar />
        <div className="ms-main">
          <Topbar />
          <main id="content" className="ms-page">
            {children}
          </main>
        </div>
      </div>
      <MobileNav />
    </ShellProvider>
  );
}
