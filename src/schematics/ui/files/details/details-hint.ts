import { Directive, inject, TemplateRef } from '@angular/core';

/** Context exposed to a hint template rendered by `ZenDetails`. */
export interface ZenDetailsHintContext {
  /** Whether the details are currently expanded (and not animating closed). */
  $implicit: boolean;
  /** Whether the details are currently expanded (and not animating closed). */
  open: boolean;
  /** Toggles the details open or closed. */
  toggle: () => void;
}

/**
 * Marks an `ng-template` as the custom hint content of a `ZenDetails` component.
 *
 * @example
 * ```html
 * <zen-details header="Advanced settings">
 *   <ng-template let-open="open" let-toggle="toggle" zenDetailsHint>
 *     <button type="button" (click)="toggle()">{{ open ? 'Hide' : 'Show' }}</button>
 *   </ng-template>
 *   <p>Body</p>
 * </zen-details>
 * ```
 *
 * @author Konrad Stępień
 * @license {@link https://github.com/kstepien3/ng-zen/blob/master/LICENSE|BSD-2-Clause}
 * @see [GitHub](https://github.com/kstepien3/ng-zen)
 */
@Directive({
  selector: 'ng-template[zenDetailsHint]',
})
export class ZenDetailsHint {
  readonly templateRef = inject<TemplateRef<ZenDetailsHintContext>>(TemplateRef);
}
