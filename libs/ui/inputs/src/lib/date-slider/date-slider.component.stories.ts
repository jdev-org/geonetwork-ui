import { provideI18n } from '@geonetwork-ui/util/i18n'
import { applicationConfig, Meta, StoryObj } from '@storybook/angular'
import { DateSliderComponent } from './date-slider.component'

const meta: Meta<DateSliderComponent> = {
  title: 'Inputs/DateSliderComponent',
  component: DateSliderComponent,
  decorators: [applicationConfig({ providers: [provideI18n()] })],
  args: {
    minDate: new Date(2023, 0, 1),
    maxDate: new Date(2025, 11, 31),
    temporalExtent: {
      start: new Date(2024, 1, 28),
      end: new Date(2025, 6, 15),
    },
  },
}

export default meta

type Story = StoryObj<DateSliderComponent>

export const ByYear: Story = { args: { step: 'year' } }
export const ByMonth: Story = { args: { step: 'month' } }
export const ByDay: Story = { args: { step: 'day' } }
