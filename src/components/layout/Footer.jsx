import { Link } from 'react-router-dom';
import { Github, Linkedin, Twitter } from 'lucide-react';
import Logo from '../common/Logo';

const PRODUCT_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

const ACCOUNT_LINKS = [
  { label: 'Sign In', to: '/login' },
  { label: 'Create Account', to: '/register' },
  { label: 'Reset Password', to: '/forgot-password' },
];

const SOCIAL_LINKS = [
  { label: 'InterviewAI on GitHub', href: 'https://github.com', Icon: Github },
  { label: 'InterviewAI on LinkedIn', href: 'https://www.linkedin.com', Icon: Linkedin },
  { label: 'InterviewAI on X', href: 'https://x.com', Icon: Twitter },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-card">
      <div className="section grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Practise realistic video interviews with an AI interviewer, get structured feedback and track how you
            improve over time.
          </p>
          <div className="mt-5 flex items-center gap-2">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="rounded-lg border border-line p-2 text-muted transition hover:border-primary/30 hover:text-primary"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Product</h3>
          <ul className="mt-4 space-y-2.5">
            {PRODUCT_LINKS.map((link) => (
              <li key={link.label}>
                <a href={link.href} className="text-sm text-muted transition hover:text-primary">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Account</h3>
          <ul className="mt-4 space-y-2.5">
            {ACCOUNT_LINKS.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="text-sm text-muted transition hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="section flex flex-col items-center justify-between gap-3 py-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} InterviewAI. AI-powered interview practice platform.</p>
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
            Connected to InterviewAI backend
          </p>
        </div>
      </div>
    </footer>
  );
}
