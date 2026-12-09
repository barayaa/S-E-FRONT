import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';
import { SidebarComponent } from './sidebar.component';

function setup(mobile: boolean) {
  const viewport = new BehaviorSubject({ matches: mobile, breakpoints: {} });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: BreakpointObserver, useValue: { observe: () => viewport } },
    ],
  });
  const fixture = TestBed.createComponent(SidebarComponent);
  fixture.componentRef.setInput('groups', [
    {
      label: 'Vue générale',
      items: [{ label: 'Tableau de bord', path: '/platform-admin', icon: 'grid' }],
    },
  ]);
  fixture.detectChanges();
  return { fixture, viewport };
}

describe('sidebar accessibility', () => {
  it('keeps closed mobile navigation outside keyboard and accessibility navigation', () => {
    const { fixture } = setup(true);
    const aside: HTMLElement = fixture.nativeElement.querySelector('aside');
    expect(aside.hasAttribute('inert')).toBe(true);
    expect(aside.getAttribute('aria-hidden')).toBe('true');
    fixture.componentRef.setInput('mobileOpen', true);
    fixture.detectChanges();
    expect(aside.hasAttribute('inert')).toBe(false);
    expect(aside.hasAttribute('aria-hidden')).toBe(false);
  });

  it('retains accessible link names when labels are visually collapsed', () => {
    const { fixture } = setup(false);
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('nav a').getAttribute('aria-label')).toBe(
      'Tableau de bord',
    );
    expect(fixture.nativeElement.querySelector('aside').hasAttribute('inert')).toBe(false);
  });

  it('closes the mobile overlay when returning to desktop width', () => {
    const { fixture, viewport } = setup(true);
    const closed = vi.fn();
    fixture.componentInstance.closeMenu.subscribe(closed);
    fixture.componentRef.setInput('mobileOpen', true);
    fixture.detectChanges();
    viewport.next({ matches: false, breakpoints: {} });
    fixture.detectChanges();
    expect(closed).toHaveBeenCalledOnce();
  });
});
