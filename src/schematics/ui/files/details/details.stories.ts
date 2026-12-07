import { NgComponentOutlet } from '@angular/common';
import { Component, signal, TemplateRef, viewChild } from '@angular/core';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';

import { ZenDetails } from './details';
import { ZenDetailsHint, type ZenDetailsHintContext } from './details-hint';

interface StoryParams {
  content: string;
}

type Options = ZenDetails & StoryParams;

export default {
  title: 'Ui/Details',
  component: ZenDetails,
  decorators: [moduleMetadata({ imports: [ZenDetailsHint] })],
  args: {
    content: 'We ship worldwide within 2-3 business days with full tracking.',
    header: 'Shipping information',
  },
  argTypes: {
    content: {
      control: 'text',
      table: { category: 'story parameters', type: { summary: 'ng-content' } },
    },
    header: { control: 'text' },
    name: { control: 'text' },
    show: { control: 'text' },
    hide: { control: 'text' },
    open: {
      control: 'boolean',
      table: { category: 'models' },
    },
  },
  render: ({ content, header, open }) => ({
    props: {},
    template: `
      <zen-details header="${header}"${open ? ' [open]="true"' : ''}>
        ${content}
      </zen-details>
    `,
  }),
} satisfies Meta<Options>;

type Story = StoryObj<Options>;

export const Default: Story = {};

export const Open: Story = {
  args: {
    open: true,
  },
};

export const TwoWayBound: Story = {
  render: () => ({
    moduleMetadata: { imports: [NgComponentOutlet] },
    props: { component: TwoWayBoundComponent },
    template: '<ng-container [ngComponentOutlet]="component"></ng-container>',
  }),
};

export const Accordion: Story = {
  render: ({ content }) => ({
    props: {},
    template: `
      <div style="display: flex; flex-direction: column; gap: 0.5rem;">
        <zen-details header="Shipping" name="checkout" [open]="true">${content}</zen-details>
        <zen-details header="Payment" name="checkout">Only secure payment methods are accepted.</zen-details>
        <zen-details header="Returns" name="checkout">Unused items can be returned within 30 days.</zen-details>
      </div>
    `,
  }),
};

export const CustomHeader: Story = {
  render: ({ content }) => ({
    props: {},
    template: `
      <zen-details>
        <span details-header>30-day returns</span>
        ${content}
      </zen-details>
    `,
  }),
};

export const CustomHint: Story = {
  render: ({ content, header }) => ({
    props: {},
    template: `
      <zen-details header="${header}">
        <ng-template let-open="open" let-toggle="toggle" zenDetailsHint>
          <button type="button" (click)="toggle()">{{ open ? 'Hide details' : 'Show details' }}</button>
        </ng-template>
        ${content}
      </zen-details>
    `,
  }),
};

export const ExternalHintTemplate: Story = {
  render: () => ({
    moduleMetadata: { imports: [NgComponentOutlet] },
    props: { component: ExternalHintTemplateComponent },
    template: '<ng-container [ngComponentOutlet]="component"></ng-container>',
  }),
};

@Component({
  standalone: true,
  template: `
    <zen-details header="Advanced settings" [(open)]="isOpen">
      <p>Toggling the summary updates the checkbox below.</p>
    </zen-details>
    <label style="display: inline-flex; gap: 0.5rem; align-items: center;">
      <input type="checkbox" [checked]="isOpen()" (change)="isOpen.set($any($event.target).checked)" />
      Open
    </label>
  `,
  imports: [ZenDetails],
})
class TwoWayBoundComponent {
  readonly isOpen = signal(false);
}

@Component({
  standalone: true,
  template: `
    <zen-details header="External template hint" [hintTemplate]="hintTemplate()">
      <p>The hint is provided as an external template via the input.</p>
    </zen-details>

    <ng-template #hint let-open="open">
      <span style="color: hsl(221deg 83% 53%);">{{ open ? '− Hide' : '+ Show' }}</span>
    </ng-template>
  `,
  imports: [ZenDetails],
})
class ExternalHintTemplateComponent {
  readonly hintTemplate = viewChild.required<TemplateRef<ZenDetailsHintContext>>('hint');
}
