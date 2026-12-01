import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ callbackUrl?: string; passwordChanged?: string; signedOut?: string }>;
}) {
  const { callbackUrl, passwordChanged, signedOut } = await searchParams;
  return (
    <main className="site-container auth-layout">
      <div className="auth-form-panel">
        <div>
          <h1><span className="highlight">Sign in</span></h1>
          <p className="auth-intro">Welcome back to Attaché.</p>
        </div>
        {passwordChanged === "1" && <p className="form-message form-message--success" role="status">Password changed. All devices have been signed out. Sign in with your new password.</p>}
        {signedOut === "1" && <p className="form-message form-message--success" role="status">All devices have been signed out.</p>}
        <LoginForm callbackUrl={callbackUrl} />
        <p className="auth-form-panel__foot">New here? <Link href="/register" className="text-link text-foreground">Create an account</Link></p>
      </div>
      <div className="auth-art-panel" aria-hidden="true">
        <Image src="/attachment-journey.png" alt="" width={1360} height={1136} sizes="(max-width: 767px) 1px, 42vw" className="journey-illustration" />
        <p>A shared journey.<br />A stronger start.</p>
      </div>
    </main>
  );
}
