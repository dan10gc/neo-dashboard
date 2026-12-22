import { Footer } from "./footer";
import { SiteNav } from "./site-nav";

export const PageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <div className="max-w-7xl mx-auto">
        {children}
        <Footer />
      </div>
    </div>
  );
};
