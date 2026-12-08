import { Compass } from 'lucide-react';
import PrimaryButton from '../components/common/PrimaryButton';
import SecondaryButton from '../components/common/SecondaryButton';
import Logo from '../components/common/Logo';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <div className="section flex h-16 items-center">
        <Logo />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="card w-full max-w-md p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Compass className="h-6 w-6" />
          </span>
          <p className="mt-5 text-sm font-semibold text-primary">404</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Page not found</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The page you are looking for does not exist. Try your dashboard or head back home.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <PrimaryButton to="/dashboard">Go to dashboard</PrimaryButton>
            <SecondaryButton to="/">Back to home</SecondaryButton>
          </div>
        </div>
      </main>
    </div>
  );
}
