import { Outlet } from "react-router";
import { Navigation } from "./navigation";
import { AnimatedShaderBackground } from "./ui/animated-shader-background";
import { CursorGlow } from "./cursor-glow";
import { ThemeProvider } from "./theme-provider";

export function Layout() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="veritas-theme">
      <div className="min-h-screen bg-transparent text-slate-900 dark:text-white transition-colors duration-300">
        <CursorGlow />
        {/* WebGL Aurora Shader Background */}
        <AnimatedShaderBackground />
        <Navigation />
        <main>
          <Outlet />
        </main>
      </div>
    </ThemeProvider>
  );
}