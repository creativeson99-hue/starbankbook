import { logout } from "@/app/actions/auth";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">
        나가기
      </button>
    </form>
  );
}
