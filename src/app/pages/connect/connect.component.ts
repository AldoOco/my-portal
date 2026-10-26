import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject
} from '@angular/core';

const PAGE_COUNT = 4;
const SINGLE_PAGE_COUNT = 9;
const FLIP_MS = 500;
const BOOK_REM_WIDTH = 66;
const BOOK_REM_HEIGHT = 45;
const COMPACT_BELOW_PX = 760;

@Component({
  selector: 'app-connect',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './connect.component.html',
  styleUrls: ['./connect.component.css']
})
export class ConnectComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly timers = new Set<number>();
  private observer?: ResizeObserver;

  // libro
  coverTurned = false;
  coverZ = 100;
  turned: boolean[] = Array(PAGE_COUNT).fill(true);
  z: number[] = Array.from({ length: PAGE_COUNT }, (_, i) => this.turnedZ(i));

  // adaptación a la pantalla
  compact = false;
  scale = 1;
  scaleTransform = 'scale(1)';
  stageW = BOOK_REM_WIDTH * 16;
  stageH = BOOK_REM_HEIGHT * 16;

  // vista de una página
  current = 0;
  readonly totalPages = SINGLE_PAGE_COUNT;

  ngOnInit(): void {
    if (!this.isBrowser) {
      return;
    }

    this.measure();

    this.later(() => (this.coverTurned = true), 2100);
    this.later(() => (this.coverZ = -1), 2800);

    for (let k = 0; k < PAGE_COUNT; k++) {
      const page = PAGE_COUNT - 1 - k;
      this.later(() => this.setTurned(page, false), (k + 1) * 200 + 2100);
    }
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser || typeof ResizeObserver === 'undefined') {
      return;
    }

    this.observer = new ResizeObserver(() =>
      this.zone.run(() => this.measure())
    );
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.timers.forEach(id => clearTimeout(id));
    this.timers.clear();
  }

  private measure(): void {
    const rem =
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const bookWidth = BOOK_REM_WIDTH * rem;
    const bookHeight = BOOK_REM_HEIGHT * rem;
    const available =
      this.host.nativeElement.clientWidth || window.innerWidth - 32;

    this.compact = available < COMPACT_BELOW_PX;
    this.scale = Math.min(1, available / bookWidth);
    this.scaleTransform = `scale(${this.scale})`;
    this.stageW = bookWidth * this.scale;
    this.stageH = bookHeight * this.scale;
  }

  // ----- libro -----

  flip(page: number): void {
    this.setTurned(page, !this.turned[page]);
  }

  turnAll(): void {
    for (let page = 0; page < PAGE_COUNT; page++) {
      this.later(() => this.setTurned(page, true), (page + 1) * 200 + 100);
    }
  }

  backToProfile(): void {
    for (let k = 0; k < PAGE_COUNT; k++) {
      const page = PAGE_COUNT - 1 - k;
      this.later(() => this.setTurned(page, false), (k + 1) * 200 + 100);
    }
  }

  // ----- vista de una página -----

  next(): void {
    this.current = Math.min(this.current + 1, SINGLE_PAGE_COUNT - 1);
  }

  prev(): void {
    this.current = Math.max(this.current - 1, 0);
  }

  contactMe(): void {
    if (this.compact) {
      this.current = SINGLE_PAGE_COUNT - 1;
    } else {
      this.turnAll();
    }
  }

  // ----- auxiliares -----

  private setTurned(page: number, value: boolean): void {
    this.turned[page] = value;

    this.later(() => {
      this.z[page] = value ? this.turnedZ(page) : this.unturnedZ(page);
    }, FLIP_MS);
  }

  private turnedZ(page: number): number {
    return 20 + page;
  }

  private unturnedZ(page: number): number {
    return 10 + (PAGE_COUNT - 1 - page);
  }

  private later(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);

    this.timers.add(id);
  }
}