export interface NavItem {
  readonly id: string;
  readonly index: string;
  readonly swara: string;
  readonly label: string;
  readonly href: string;
}

export interface ContactLink {
  readonly id: 'email' | 'instagram' | 'whatsapp';
  readonly label: string;
  readonly handle: string;
  readonly href: string;
}

export interface SiteConfig {
  readonly name: string;
  readonly legalName: string;
  readonly city: string;
  readonly statusLabel: string;
  readonly region: string;
  readonly tagline: string;
  readonly description: string;
  readonly defaultRoom: 'control' | 'live';
  readonly contact: readonly ContactLink[];
  readonly nav: readonly NavItem[];
}

/**
 * Single source of truth for studio identity, contact placeholders, and navigation.
 * Rename navigation labels here so every header, footer, and route label updates in one edit.
 */
export const SITE: SiteConfig = {
  name: 'Meend',
  legalName: 'Meend Sound Room',
  city: 'Mumbai', // placeholder city — replace in v2
  statusLabel: 'Studio', // renders as "MUMBAI · STUDIO" in top bar
  region: 'India',
  tagline: 'Two ears, two rooms, one bend between the notes.',
  description:
    'A boutique two-producer music production studio pairing released solo craft with fresh university-room sketches.',
  defaultRoom: 'control',
  contact: [
    {
      id: 'email',
      label: 'Email',
      handle: 'hello@meend.studio',
      href: 'mailto:hello@meend.studio',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@meend.studio',
      href: 'https://instagram.com/meend.studio',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      handle: '+91 90000 00000',
      href: 'https://wa.me/919000000000',
    },
  ],
  nav: [
    { id: 'home', index: '01', swara: 'Sa', label: 'Home', href: '/' },
    { id: 'work', index: '02', swara: 'Ga', label: 'Work', href: '/work' },
    { id: 'studio', index: '03', swara: 'Pa', label: 'Studio', href: '/studio' },
    { id: 'book', index: '04', swara: 'Ni', label: 'Book', href: '/book' },
  ],
};
