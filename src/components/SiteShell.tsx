"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";
import StarsAmbientBackground from "@/components/StarsAmbientBackground";
import PostHogProvider from "@/components/PostHogProvider";

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isBlog = pathname.startsWith("/blog");
  const isContact = pathname === "/contact";
  const isShelf = pathname.startsWith("/shelf");
  const isAbout = pathname.startsWith("/about");
  const isProjects = pathname.startsWith("/projects");
  const isHome = pathname === "/";

  if (isBlog) {
    return (
      <PostHogProvider>
        <div className="site-grid-bg" aria-hidden />
        <StarsAmbientBackground />
        <div className="relative z-10 bg-transparent">{children}</div>
        <ChatWidget />
      </PostHogProvider>
    );
  }

  return (
    <PostHogProvider>
      <div className="site-grid-bg" aria-hidden />
      <StarsAmbientBackground />
      <main
        className={`${
          isContact
            ? "max-w-[1100px]"
            : isShelf
              ? "max-w-none"
              : isAbout
                ? "max-w-[1150px]"
                : isProjects
                  ? "max-w-[1150px]"
                  : isHome
                    ? "max-w-[760px]"
                    : "max-w-[680px]"
        } relative z-10 mx-auto w-full min-w-0 bg-transparent overflow-x-clip overflow-y-visible px-4 pt-[4.25rem] sm:px-6 ${isShelf ? "pb-24 md:pb-6" : "pb-16 md:pb-12"} animate-fade-in`}
      >
        {children}
      </main>
      <Footer />
      <Navbar />
      <ChatWidget />
    </PostHogProvider>
  );
}
