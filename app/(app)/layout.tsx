import Header from "@/components/header";

// Layout only, not an auth guard: each page calls requireUser() itself.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
