import { Landing } from "@/components/landing/Landing";

export default function LandingPage() {
  const githubOAuthEnabled = Boolean(
    process.env.GITHUB_ID && process.env.GITHUB_SECRET,
  );

  return <Landing githubOAuthEnabled={githubOAuthEnabled} />;
}
