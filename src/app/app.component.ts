import { clearLegacyAnalyticsCookies } from './legacy-privacy';
import { Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { DOCUMENT, NgFor, ViewportScroller } from '@angular/common';
import { LocaleService, TranslatePipe } from './locale.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { contactChannels, primaryPhone, whatsappNumber } from './site-data';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgFor, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  @ViewChild('menuToggle') private menuToggle?: ElementRef<HTMLButtonElement>;
  menuOpen = false;
  quickContactVisible = false;
  readonly primaryPhone = primaryPhone;
  readonly whatsappNumber = whatsappNumber;
  readonly phones = contactChannels.find(channel => channel.label === 'Telefon')?.links ?? [];
  readonly locale = inject(LocaleService);
  private readonly document = inject(DOCUMENT);
  private readonly scroller = inject(ViewportScroller);

  constructor() {
    clearLegacyAnalyticsCookies(this.document);
    this.scroller.setOffset(() => [0, (this.document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0) + 24]);
  }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }

  closeMenu(): void { this.menuOpen = false; }

  onMenuEscape(event: Event): void {
    if (!this.menuOpen) return;
    event.preventDefault();
    this.closeMenu();
    this.menuToggle?.nativeElement.focus();
  }

  onHeaderFocusOut(event: FocusEvent): void {
    const destination = event.relatedTarget;
    if (destination instanceof Node && !(event.currentTarget as HTMLElement).contains(destination)) this.closeMenu();
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && event.target instanceof Node && !this.document.querySelector('.site-header')?.contains(event.target)) this.closeMenu();
  }

  // The mobile call/WhatsApp bar appears once the visitor has scrolled past the first screen,
  // and steps aside while the contact section itself is on screen.
  @HostListener('window:scroll')
  onScroll(): void {
    const contact = this.document.getElementById('contact')?.getBoundingClientRect();
    const contactOnScreen = !!contact && contact.top < window.innerHeight && contact.bottom > 0;
    const visible = window.scrollY > window.innerHeight * 0.6 && !contactOnScreen;
    if (visible !== this.quickContactVisible) this.quickContactVisible = visible;
  }

  @HostListener('window:resize')
  onResize(): void { if (window.innerWidth > 767) this.closeMenu(); }
}
