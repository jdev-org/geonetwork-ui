import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core'
import { MatSlider, MatSliderRangeThumb } from '@angular/material/slider'
import { DatasetTemporalExtent } from '@geonetwork-ui/common/domain/model/record'
import { DateService } from '@geonetwork-ui/util/shared'
import { TranslatePipe } from '@ngx-translate/core'
import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarYears,
  max,
  min,
  startOfDay,
  startOfMonth,
  startOfYear,
} from 'date-fns'

export type DateSliderStep = 'year' | 'month' | 'day'

// Slider positions count calendar boundaries crossed since minDate.
const calendarSteps = {
  year: {
    startOf: startOfYear,
    difference: differenceInCalendarYears,
    add: addYears,
    format: { year: 'numeric' },
  },
  month: {
    startOf: startOfMonth,
    difference: differenceInCalendarMonths,
    add: addMonths,
    format: { year: 'numeric', month: 'short' },
  },
  day: {
    startOf: startOfDay,
    difference: differenceInCalendarDays,
    add: addDays,
    format: { year: 'numeric', month: 'short', day: 'numeric' },
  },
} satisfies Record<
  DateSliderStep,
  {
    startOf: typeof startOfDay
    difference: typeof differenceInCalendarDays
    add: typeof addDays
    format: Intl.DateTimeFormatOptions
  }
>

@Component({
  selector: 'gn-ui-date-slider',
  imports: [MatSlider, MatSliderRangeThumb, TranslatePipe],
  templateUrl: './date-slider.component.html',
  styleUrl: './date-slider.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateSliderComponent implements AfterViewChecked {
  private readonly dateService = inject(DateService)
  private readonly startThumb = viewChild<MatSliderRangeThumb>('startThumb')
  // Track the previous model-derived position so change detection can leave an
  // in-progress drag alone while the model still holds the previous selection.
  private lastStartPosition: number | undefined

  readonly minDate = input.required<Date>()
  readonly maxDate = input.required<Date>()
  readonly step = input<DateSliderStep>('day')
  // An open end is displayed at its corresponding limit until the user moves it.
  readonly temporalExtent = model<DatasetTemporalExtent | null>(null)

  private readonly calendarStep = computed(() => calendarSteps[this.step()])
  protected readonly maxPosition = computed(() =>
    this.calendarStep().difference(this.maxDate(), this.minDate())
  )
  protected readonly hasValidRange = computed(
    () => this.minDate() <= this.maxDate()
  )
  protected readonly endPosition = computed(() =>
    this.positionOf(this.temporalExtent()?.end ?? this.maxDate())
  )
  protected readonly startPosition = computed(() =>
    Math.min(
      this.positionOf(this.temporalExtent()?.start ?? this.minDate()),
      this.endPosition()
    )
  )

  protected readonly formatPosition = (position: number) =>
    this.dateService.formatDate(
      this.dateAt(position),
      this.calendarStep().format
    )

  ngAfterViewChecked(): void {
    const thumb = this.startThumb()
    const position = this.startPosition()
    const positionChanged = position !== this.lastStartPosition
    // Reset when the slider is hidden so a new thumb gets its initial correction.
    this.lastStartPosition = thumb ? position : undefined
    // When the range moves past its previous end, Material can clamp the new
    // start to that old end. Restore it after both thumb bindings have updated.
    if (thumb && positionChanged && thumb.value < position) {
      thumb.value = position
    }
  }

  protected formatBound(date: Date): string {
    return this.dateService.formatDate(date)
  }

  // Thumbs can share a calendar position even when their exact dates differ.
  // Compare the dates themselves when updating either end of the range.
  protected selectStart(position: number): void {
    const end = this.temporalExtent()?.end
    const upperBound = end && end >= this.minDate() ? end : this.maxDate()
    const start = min([this.dateAt(position), upperBound])
    this.temporalExtent.set({ start, end: end && max([end, start]) })
  }

  protected selectEnd(position: number): void {
    const start = this.temporalExtent()?.start
    const lowerBound = start && start <= this.maxDate() ? start : this.minDate()
    const end = max([this.dateAt(position), lowerBound])
    this.temporalExtent.set({ start: start && min([start, end]), end })
  }

  private positionOf(date: Date): number {
    const offset = this.calendarStep().difference(date, this.minDate())
    // A selected date may fall outside the limits after the inputs change.
    return Math.max(0, Math.min(this.maxPosition(), offset || 0))
  }

  private dateAt(position: number): Date {
    // Keep the exact bounds selectable, including partial months and years.
    if (position <= 0) return this.minDate()
    if (position >= this.maxPosition()) return this.maxDate()
    // Interior positions represent the first instant of their calendar period.
    const { startOf, add } = this.calendarStep()
    return add(startOf(this.minDate()), position)
  }
}
