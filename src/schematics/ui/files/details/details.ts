import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

import { ZenDetailsHint, type ZenDetailsHintContext } from './details-hint';

/**
 * ZenDetails is an accessible disclosure widget built on the native HTML `<details>`
 * and `<summary>` elements. It animates its body open and closed and can group
 * sibling instances into an accordion via the `name` input.
 *
 * @example
 * ```html
 * <zen-details header="Shipping information" [(open)]="isExpanded">
 *   <p>We ship worldwide within 2-3 business days.</p>
 * </zen-details>
 * ```
 *
 * Project a custom header with the `details-header` slot, or replace the default
 * show/hide hint with the `zenDetailsHint` template directive:
 *
 * ```html
 * <zen-details header="Returns">
 *   <span details-header>30-day returns</span>
 *   <ng-template let-open="open" let-toggle="toggle" zenDetailsHint>
 *     <button type="button" (click)="toggle()">{{ open ? 'Hide' : 'Show' }}</button>
 *   </ng-template>
 *   <p>Unused items can be returned within 30 days.</p>
 * </zen-details>
 * ```
 *
 * ### CSS Custom Properties
 *
 * You can customize the component using CSS custom properties:
 *
 * ```css
 * :root {
 *   --zen-details-border: 1px solid hsl(0deg 0% 0% / 10%);
 *   --zen-details-radius: 0.75rem;
 *   --zen-details-bg: hsl(0deg 0% 100%);
 *   --zen-details-summary-min-height: 3rem;
 *   --zen-details-summary-padding: 0.75rem 1rem;
 *   --zen-details-summary-font-size: 0.8125rem;
 *   --zen-details-summary-font-weight: 700;
 *   --zen-details-summary-color: hsl(0deg 0% 10%);
 *   --zen-details-summary-hover-bg: hsl(0deg 0% 96%);
 *   --zen-details-hint-font-size: 0.75rem;
 *   --zen-details-hint-font-weight: 600;
 *   --zen-details-hint-color: hsl(0deg 0% 40%);
 *   --zen-details-body-padding: 1rem;
 *   --zen-details-body-gap: 0.75rem;
 * }
 * ```
 *
 * Expand and collapse animations honor the global `--zen-transition-duration` custom property.
 *
 * @author Konrad Stępień
 * @license {@link https://github.com/kstepien3/ng-zen/blob/master/LICENSE|BSD-2-Clause}
 * @see [GitHub](https://github.com/kstepien3/ng-zen)
 * @see [MDN Details Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details)
 */
@Component({
  selector: 'zen-details',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './details.html',
  styleUrl: './details.scss',
  // Host attributes expose the visual state as styling hooks for consumers.
  host: {
    '[attr.data-open]': 'isOpenVisual() ? "" : null',
    '[attr.data-closing]': 'isClosing() ? "" : null',
  },
})
export class ZenDetails {
  /** Header text rendered inside the summary. Ignored when custom header content is projected via `details-header`. */
  readonly header = input<string>('');
  /** Groups details into an accordion. Details sharing the same `name` close each other when one opens. */
  readonly name = input<string | undefined>(undefined);
  /** Hint label displayed while the details are collapsed. */
  readonly show = input<string>('Show');
  /** Hint label displayed while the details are expanded. */
  readonly hide = input<string>('Hide');
  /** Controls the expanded state. Supports two-way binding via `[(open)]`. */
  readonly open = model(false);
  /** Whether the close animation is currently running. */
  readonly isClosing = signal(false);
  /** Optional hint template provided as a `TemplateRef`. Takes precedence over an inline `zenDetailsHint` template. */
  readonly hintTemplate = input<TemplateRef<ZenDetailsHintContext> | null>(null);

  protected readonly detailsRef = viewChild<ElementRef<HTMLDetailsElement>>('details');
  protected readonly wrapperRef = viewChild<ElementRef<HTMLElement>>('wrapper');
  protected readonly hintDirective = contentChild(ZenDetailsHint);

  protected readonly effectiveHintTemplate = computed(
    () => this.hintTemplate() ?? this.hintDirective()?.templateRef ?? null
  );

  /** Whether the details appear expanded, ignoring an in-flight close animation. */
  readonly isOpenVisual = computed(() => this.open() && !this.isClosing());

  private readonly destroyRef = inject(DestroyRef);
  private closeTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearCloseTimeout();
    });
  }

  /** Toggles the details open or closed. */
  readonly toggle = (): void => {
    if (this.open()) {
      this.close();
    } else {
      this.openDetails();
    }
  };

  /**
   * Closes the details with the collapse animation. Falls back to an immediate
   * close when the user prefers reduced motion or no animation is running.
   */
  readonly close = (): void => {
    if (!this.open() || this.isClosing()) return;

    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      this.finishClose();
      return;
    }

    this.isClosing.set(true);

    const wrapper = this.wrapperRef()?.nativeElement;
    if (
      wrapper &&
      (window.getComputedStyle(wrapper).animationName === 'none' ||
        window.getComputedStyle(wrapper).animationName === '')
    ) {
      this.finishClose();
      return;
    }

    // Safety net for interrupted animations, set slightly longer than the
    // default 0.2s --zen-transition-duration used by the collapse keyframes.
    this.closeTimeout = setTimeout(() => {
      if (this.isClosing()) {
        this.finishClose();
      }
    }, 250);
  };

  protected onSummaryClick(event: MouseEvent): void {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target !== event.currentTarget &&
      target.closest('button, a, input, select, textarea')
    ) {
      return;
    }

    if (this.open()) {
      event.preventDefault();
      if (this.isClosing()) {
        this.clearCloseTimeout();
        this.isClosing.set(false);
      } else {
        this.close();
      }
    }
  }

  protected onToggle(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLDetailsElement)) return;
    if (!target.open && this.isClosing()) return;
    if (target.open !== this.open()) {
      this.open.set(target.open);
    }
  }

  protected onAnimationEnd(event: AnimationEvent): void {
    if (event.animationName === 'zen-details-collapse' && this.isClosing()) {
      this.finishClose();
    }
  }

  private openDetails(): void {
    const details = this.detailsRef()?.nativeElement;
    if (details) {
      details.open = true;
    }
    this.open.set(true);
  }

  private finishClose(): void {
    this.clearCloseTimeout();
    const details = this.detailsRef()?.nativeElement;
    if (details) {
      details.open = false;
    }
    this.isClosing.set(false);
    this.open.set(false);
  }

  private clearCloseTimeout(): void {
    if (this.closeTimeout) {
      clearTimeout(this.closeTimeout);
      this.closeTimeout = null;
    }
  }
}
