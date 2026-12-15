import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Threat Terminal — Can You Spot AI-Generated Phishing?',
  description: 'Test your phishing detection skills. A live research study measuring how humans detect AI-generated email threats. Free, takes 5 minutes.',
  openGraph: {
    title: 'Can You Spot AI-Generated Phishing?',
    description: 'Grammar is perfect. Spelling is flawless. The only way to catch modern phishing is forensic analysis. Test your skills and contribute to real research.',
    type: 'website',
  },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
