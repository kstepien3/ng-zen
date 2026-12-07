import { Component, provideZonelessChangeDetection, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';

import { ZenDetails } from './details';
import { ZenDetailsHint, type ZenDetailsHintContext } from './details-hint';

@Component({
  template: `
    <zen-details [header]="header()" [hide]="hideText()" [name]="name()" [show]="showText()" [(open)]="isOpen">
      <div class="test-body">Main body content</div>
    </zen-details>
  `,
  imports: [ZenDetails],
})
class StandardTestHostComponent {
  readonly header = signal('Section Header');
  readonly name = signal<string | undefined>(undefined);
  readonly showText = signal('Show');
  readonly hideText = signal('Hide');
  readonly isOpen = signal(false);
}

@Component({
  template: `
    <zen-details header="Ignored Header">
      <span class="custom-header" details-header>Custom Projected Header</span>
      <p>Body</p>
    </zen-details>

    <zen-details header="Template Hint">
      <ng-template let-open="open" let-toggle="toggle" zenDetailsHint>
        <button class="custom-toggle-btn" type="button" (click)="toggle()">
          State: {{ open ? 'Expanded' : 'Collapsed' }}
        </button>
      </ng-template>
      <p>Body</p>
    </zen-details>

    <ng-template #externalTmpl let-open="open">
      <span class="external-hint-text">External: {{ open ? 'Open' : 'Closed' }}</span>
    </ng-template>
    <zen-details header="External Template" [hintTemplate]="externalTmpl">
      <p>Body</p>
    </zen-details>
  `,
  imports: [ZenDetails, ZenDetailsHint],
})
class CustomTestHostComponent {
  readonly tmpl = viewChild<TemplateRef<ZenDetailsHintContext>>('externalTmpl');
}

describe('ZenDetails', () => {
  describe('Standard usage', () => {
    async function setupStandard(options?: {
      header?: string;
      name?: string;
      showText?: string;
      hideText?: string;
      isOpen?: boolean;
    }) {
      await TestBed.configureTestingModule({
        imports: [StandardTestHostComponent],
        providers: [provideZonelessChangeDetection()],
      }).compileComponents();

      const fixture = TestBed.createComponent(StandardTestHostComponent);
      const host = fixture.componentInstance;
      if (options?.header !== undefined) host.header.set(options.header);
      if (options?.name !== undefined) host.name.set(options.name);
      if (options?.showText !== undefined) host.showText.set(options.showText);
      if (options?.hideText !== undefined) host.hideText.set(options.hideText);
      if (options?.isOpen !== undefined) host.isOpen.set(options.isOpen);

      await fixture.whenStable();

      const getDetails = () => fixture.nativeElement.querySelector('details') as HTMLDetailsElement;
      const getHeader = () => fixture.nativeElement.querySelector('.zen-details-header') as HTMLElement;
      const getHint = () => fixture.nativeElement.querySelector('.zen-details-hint') as HTMLElement | null;
      const getSummary = () => fixture.nativeElement.querySelector('summary') as HTMLElement;
      const getBody = () => fixture.nativeElement.querySelector('.test-body') as HTMLElement | null;

      return { fixture, host, getDetails, getHeader, getHint, getSummary, getBody };
    }

    it('should be collapsed by default', async () => {
      const { getDetails, host } = await setupStandard();

      expect(getDetails().open).toBe(false);
      expect(host.isOpen()).toBe(false);
    });

    it('should display the header text', async () => {
      const { getHeader } = await setupStandard({ header: 'Section Header' });

      expect(getHeader().textContent).toContain('Section Header');
    });

    it('should display the show hint when collapsed', async () => {
      const { getHint } = await setupStandard({ showText: 'Show' });

      expect(getHint()?.textContent?.trim()).toBe('Show');
    });

    it('should display custom show and hide labels', async () => {
      const { fixture, host, getHint } = await setupStandard({ showText: 'Pokaż', hideText: 'Ukryj' });
      expect(getHint()?.textContent?.trim()).toBe('Pokaż');

      host.isOpen.set(true);
      await fixture.whenStable();

      expect(getHint()?.textContent?.trim()).toBe('Ukryj');
    });

    it('should toggle when clicking the summary', async () => {
      const { fixture, host, getSummary, getDetails, getHint } = await setupStandard();
      const summaryEl = getSummary();
      const detailsEl = getDetails();

      summaryEl.click();
      detailsEl.dispatchEvent(new Event('toggle'));
      await fixture.whenStable();

      expect(host.isOpen()).toBe(true);
      expect(getHint()?.textContent?.trim()).toBe('Hide');

      summaryEl.click();
      detailsEl.dispatchEvent(new Event('toggle'));
      await fixture.whenStable();

      expect(host.isOpen()).toBe(false);
      expect(getHint()?.textContent?.trim()).toBe('Show');
    });

    it('should reflect the open state pushed from the host', async () => {
      const { fixture, host, getDetails } = await setupStandard();

      host.isOpen.set(true);
      await fixture.whenStable();

      expect(getDetails().open).toBe(true);
    });

    it('should bind the name attribute when provided', async () => {
      const { fixture, host, getDetails } = await setupStandard();
      expect(getDetails().getAttribute('name')).toBeNull();

      host.name.set('settings-accordion');
      await fixture.whenStable();

      expect(getDetails().getAttribute('name')).toBe('settings-accordion');
    });

    it('should project body content', async () => {
      const { getBody } = await setupStandard();
      const bodyEl = getBody();

      expect(bodyEl).not.toBeNull();
      expect(bodyEl?.textContent).toBe('Main body content');
    });

    it('should set isClosing and complete close on animationend', async () => {
      const { fixture, host, getDetails } = await setupStandard({ isOpen: true });
      const detailsDebugEl = fixture.debugElement.query(By.directive(ZenDetails));
      const detailsComp = detailsDebugEl.componentInstance as ZenDetails;

      expect(detailsComp.isClosing()).toBe(false);

      detailsComp.isClosing.set(true);
      await fixture.whenStable();

      expect(getDetails().getAttribute('data-closing')).toBe('');

      const wrapperEl = fixture.nativeElement.querySelector('.zen-details-wrapper') as HTMLElement;
      const animationEvent = new Event('animationend') as AnimationEvent;
      Object.defineProperty(animationEvent, 'animationName', { value: 'zen-details-collapse' });
      wrapperEl.dispatchEvent(animationEvent);
      await fixture.whenStable();

      expect(detailsComp.isClosing()).toBe(false);
      expect(host.isOpen()).toBe(false);
    });

    it('should close immediately when the user prefers reduced motion', async () => {
      const { fixture, host, getDetails } = await setupStandard({ isOpen: true });
      const detailsDebugEl = fixture.debugElement.query(By.directive(ZenDetails));
      const detailsComp = detailsDebugEl.componentInstance as ZenDetails;

      const originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockReturnValue({ matches: true });

      try {
        detailsComp.close();
        await fixture.whenStable();
      } finally {
        window.matchMedia = originalMatchMedia;
      }

      expect(detailsComp.isClosing()).toBe(false);
      expect(host.isOpen()).toBe(false);
      expect(getDetails().open).toBe(false);
    });
  });

  describe('Custom templates and projection', () => {
    async function setupCustom() {
      await TestBed.configureTestingModule({
        imports: [CustomTestHostComponent],
        providers: [provideZonelessChangeDetection()],
      }).compileComponents();

      const fixture = TestBed.createComponent(CustomTestHostComponent);
      await fixture.whenStable();
      return { fixture };
    }

    it('should render custom projected header', async () => {
      const { fixture } = await setupCustom();
      const customHeader = fixture.nativeElement.querySelector('.custom-header');

      expect(customHeader).not.toBeNull();
      expect(customHeader.textContent).toBe('Custom Projected Header');
      expect(fixture.nativeElement.textContent).not.toContain('Ignored Header');
    });

    it('should use custom hint template directive and pass context with toggle action', async () => {
      const { fixture } = await setupCustom();
      const button = fixture.nativeElement.querySelector('.custom-toggle-btn') as HTMLButtonElement;
      expect(button).not.toBeNull();
      expect(button.textContent).toContain('State: Collapsed');

      button.click();
      await fixture.whenStable();

      expect(button.textContent).toContain('State: Expanded');
    });

    it('should render hint through hintTemplate input', async () => {
      const { fixture } = await setupCustom();
      const hint = fixture.nativeElement.querySelector('.external-hint-text');

      expect(hint).not.toBeNull();
      expect(hint.textContent).toBe('External: Closed');
    });
  });
});
