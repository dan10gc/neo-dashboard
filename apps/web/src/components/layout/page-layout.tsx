import { Footer } from "./footer";

export const PageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-7xl mx-auto">
        {children}
        <Footer />
      </div>
    </div>
  );
};
