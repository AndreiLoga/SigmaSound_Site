import { DOCUMENT } from '@angular/common';
import { Injectable, Pipe, PipeTransform, effect, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { legalDocuments } from './legal/legal-documents';
import { english } from './translations';

export type Language = 'ro' | 'en';

const siteUrl = 'https://www.sigmasound.ro';

// Search titles and descriptions per route. Romanian is the key; English comes from translations.ts.
const pageMeta: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Închiriere scenă, sonorizare și lumini în Satu Mare | Sigma Sound',
    description: 'Scenă, sonorizare și lumini pentru concerte, festivaluri și evenimente corporate, indoor și outdoor, în Satu Mare și în județ. Montaj, probe și operare live.'
  },
  '/galerie': {
    title: 'Galerie evenimente: concerte și festivaluri | Sigma Sound',
    description: 'Fotografii de la concerte, festivaluri și zile ale orașului la care Sigma Sound a asigurat scena, sunetul și luminile, în Satu Mare și în județ.'
  }
};

@Injectable({ providedIn: 'root' })
export class LocaleService {
  readonly language = signal<Language>('ro');
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly router = inject(Router);

  constructor() {
    effect(() => this.updateMetadata());
    this.router.events.subscribe(event => {
      if (!(event instanceof NavigationEnd)) return;
      // ?lang=en gives the English version its own crawlable URL; without it the current choice is kept.
      const requested = new URLSearchParams(this.document.location.search).get('lang');
      if (requested === 'en' || requested === 'ro') this.language.set(requested);
      this.syncAddress();
      this.updateMetadata();
    });
  }

  t(value: string): string {
    return this.language() === 'en' ? english[value] ?? value : value;
  }

  setLanguage(language: Language): void {
    this.language.set(language);
    this.syncAddress();
  }

  // Keeps ?lang=en in the address bar without a router navigation, so the page does not scroll.
  private syncAddress(): void {
    const view = this.document.defaultView;
    if (!view) return;
    const url = new URL(view.location.href);
    if (this.language() === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    const next = url.pathname + url.search + url.hash;
    if (next !== view.location.pathname + view.location.search + view.location.hash) view.history.replaceState(view.history.state, '', next);
  }

  private setLink(selector: string, attributes: Record<string, string>): void {
    let link = this.document.head.querySelector<HTMLLinkElement>(selector);
    if (!link) {
      link = this.document.createElement('link');
      this.document.head.appendChild(link);
    }
    Object.entries(attributes).forEach(([name, value]) => link!.setAttribute(name, value));
  }

  private updateMetadata(): void {
    const language = this.language();
    const path = this.router.url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    const roUrl = `${siteUrl}${path}`;
    const enUrl = `${roUrl}?lang=en`;
    const canonical = language === 'en' ? enUrl : roUrl;
    this.setLink('link[rel="canonical"]', { rel: 'canonical', href: canonical });
    this.setLink('link[rel="alternate"][hreflang="ro"]', { rel: 'alternate', hreflang: 'ro', href: roUrl });
    this.setLink('link[rel="alternate"][hreflang="en"]', { rel: 'alternate', hreflang: 'en', href: enUrl });
    this.setLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: roUrl });

    const legal = legalDocuments.find(item => item.path === path);
    const page = pageMeta[path] ?? pageMeta['/'];
    const title = legal ? `${legal.title[language]} | Sigma Sound` : this.t(page.title);
    const description = legal ? legal.description[language] : this.t(page.description);
    this.document.documentElement.lang = language;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:locale', content: language === 'ro' ? 'ro_RO' : 'en_GB' });
    this.meta.updateTag({ property: 'og:locale:alternate', content: language === 'ro' ? 'en_GB' : 'ro_RO' });
  }
}

@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly locale = inject(LocaleService);
  transform(value: string): string { return this.locale.t(value); }
}
