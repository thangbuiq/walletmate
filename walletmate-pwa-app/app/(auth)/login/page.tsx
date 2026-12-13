import { redirect } from "next/navigation";

// Sign-in lives at the bottom of the landing page.
export default function LoginPage() {
  redirect("/#login");
}
