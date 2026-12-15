import LoginForm from '@/components/LoginForm';
import SiteHeader from '@/components/SiteHeader';

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <SiteHeader />
      <main className="mx-auto w-full max-w-md pt-12">
        <h1 className="mb-6 font-display text-6xl font-black uppercase leading-none">Sua conta</h1>
        <LoginForm />
      </main>
    </div>
  );
}
