// app/dashboard/login/set-password/page.tsx
import SetPasswordClient from "./SetPasswordClient";

export default function Page({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = searchParams?.token ?? "";
  return <SetPasswordClient token={token} />;
}