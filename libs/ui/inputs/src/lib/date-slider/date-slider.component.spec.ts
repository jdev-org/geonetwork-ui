import { TestBed } from '@angular/core/testing'
import { provideTranslateService } from '@ngx-translate/core'
import { DateSliderComponent, DateSliderStep } from './date-slider.component'

describe('DateSliderComponent', () => {
  function render(step: DateSliderStep, minDate: Date, maxDate: Date) {
    TestBed.configureTestingModule({
      imports: [DateSliderComponent],
      providers: [provideTranslateService()],
    })

    const fixture = TestBed.createComponent(DateSliderComponent)
    fixture.componentRef.setInput('minDate', minDate)
    fixture.componentRef.setInput('maxDate', maxDate)
    fixture.componentRef.setInput('step', step)
    fixture.componentRef.setInput('temporalExtent', {
      start: minDate,
      end: maxDate,
    })
    fixture.detectChanges()

    const extentChange = jest.fn()
    fixture.componentInstance.temporalExtent.subscribe(extentChange)
    const startThumb: HTMLInputElement = fixture.nativeElement.querySelector(
      '[data-test="date-slider-start-thumb"]'
    )
    const endThumb: HTMLInputElement = fixture.nativeElement.querySelector(
      '[data-test="date-slider-end-thumb"]'
    )
    const moveThumb = (thumb: HTMLInputElement, position: number) => {
      thumb.value = String(position)
      thumb.dispatchEvent(new Event('input'))
      fixture.detectChanges()
      thumb.dispatchEvent(new Event('change'))
      fixture.detectChanges()
    }
    return { fixture, startThumb, endThumb, moveThumb, extentChange }
  }

  it('moves both thumbs by calendar years and restores the exact bounds', () => {
    const min = new Date(2022, 10, 15)
    const max = new Date(2024, 2, 10)
    const { startThumb, endThumb, moveThumb, extentChange } = render(
      'year',
      min,
      max
    )
    const middle = new Date(2023, 0, 1)

    moveThumb(startThumb, 1)
    moveThumb(endThumb, 1)
    moveThumb(endThumb, 2)
    moveThumb(startThumb, 0)

    expect(extentChange.mock.calls).toEqual([
      [{ start: middle, end: max }],
      [{ start: middle, end: middle }],
      [{ start: middle, end: max }],
      [{ start: min, end: max }],
    ])
  })

  it('moves by calendar months across year boundaries', () => {
    const min = new Date(2023, 10, 30)
    const { endThumb, moveThumb, extentChange } = render(
      'month',
      min,
      new Date(2024, 2, 15)
    )

    moveThumb(endThumb, 2)

    expect(extentChange).toHaveBeenLastCalledWith({
      start: min,
      end: new Date(2024, 0, 1),
    })
  })

  it('moves by calendar days including leap day', () => {
    const max = new Date(2024, 2, 2)
    const { startThumb, moveThumb, extentChange } = render(
      'day',
      new Date(2024, 1, 28),
      max
    )

    moveThumb(startThumb, 1)
    moveThumb(startThumb, 2)

    expect(extentChange.mock.calls).toEqual([
      [{ start: new Date(2024, 1, 29), end: max }],
      [{ start: new Date(2024, 2, 1), end: max }],
    ])
  })

  it('keeps the dates ordered when both thumbs meet on a day with a start time', () => {
    const { fixture, endThumb, moveThumb, extentChange } = render(
      'day',
      new Date(2024, 1, 1),
      new Date(2024, 1, 10)
    )
    const start = new Date(2024, 1, 2, 12)
    fixture.componentRef.setInput('temporalExtent', {
      start,
      end: new Date(2024, 1, 10),
    })
    fixture.detectChanges()

    moveThumb(endThumb, 1)

    expect(extentChange).toHaveBeenLastCalledWith({ start, end: start })
  })

  it('disables both thumbs when only one calendar step is available', () => {
    const { startThumb, endThumb } = render(
      'month',
      new Date(2024, 1, 1),
      new Date(2024, 1, 29)
    )

    expect(startThumb.disabled).toBe(true)
    expect(endThumb.disabled).toBe(true)
  })

  it('updates both thumbs when the selected range moves beyond the old range', () => {
    const { fixture, startThumb, endThumb } = render(
      'day',
      new Date(2024, 1, 1),
      new Date(2024, 1, 10)
    )
    fixture.componentRef.setInput('temporalExtent', {
      start: new Date(2024, 1, 2),
      end: new Date(2024, 1, 3),
    })
    fixture.detectChanges()
    fixture.componentRef.setInput('temporalExtent', {
      start: new Date(2024, 1, 5),
      end: new Date(2024, 1, 6),
    })
    fixture.detectChanges()

    expect([startThumb.value, endThumb.value]).toEqual(['4', '5'])
  })
})
