import {
  Component,
  ChangeDetectionStrategy,
  HostListener,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { GlobalSearchResult, GlobalSearchService } from './global-search.service';

@Component({
  selector: 'app-command-palette-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './command-palette-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommandPaletteModalComponent {
  readonly searchService = inject(GlobalSearchService);
  private readonly router = inject(Router);

  readonly activeIndex = signal<number>(0);

  readonly results = computed<readonly GlobalSearchResult[]>(() =>
    this.searchService.search(this.searchService.query())
  );

  constructor() {
    effect(() => {
      // Reiniciar índice activo cada vez que cambian los resultados o se abre el modal
      this.results();
      this.activeIndex.set(0);
    });
  }

  @HostListener('window:keydown', ['$event'])
  onWindowKeyDown(event: KeyboardEvent): void {
    const isShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    if (isShortcut) {
      event.preventDefault();
      this.searchService.toggle();
      return;
    }

    if (!this.searchService.isOpen()) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.searchService.close();
      return;
    }

    const items = this.results();
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((idx) => (idx + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((idx) => (idx - 1 + items.length) % items.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = items[this.activeIndex()];
      if (target) {
        this.selectResult(target);
      }
    }
  }

  onQueryInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchService.query.set(target?.value ?? '');
  }

  selectResult(item: GlobalSearchResult): void {
    this.searchService.close();
    void this.router.navigateByUrl(item.route);
  }
}
