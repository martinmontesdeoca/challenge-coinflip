import type { CoinFlipViewModel, ViewIntent } from '../presenter/coin-flip-view.ts';
import { copy, isCopyKey, noticeCopy, phaseCopy } from './text.ts';
import type { CoinTheme } from './theme.ts';
import type { AudioState } from './game-audio.ts';

export function requiredElement<T extends Element>(
  root: ParentNode, selector: string, type: { new(): T },
): T {
  const found = root.querySelector(selector);
  if (!(found instanceof type)) throw new Error('Missing or invalid View element: ' + selector);
  return found;
}

export class DomControls {
  private readonly root: HTMLElement;
  private model: CoinFlipViewModel | null = null;
  private readonly events = new AbortController();
  private readonly bet: HTMLInputElement;
  private readonly turbo: HTMLInputElement;
  private readonly theme: HTMLSelectElement;
  private readonly sound: HTMLInputElement;
  private readonly flip: HTMLButtonElement;
  private readonly retry: HTMLButtonElement;
  private readonly numbers = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  private readonly emit: (intent: ViewIntent) => void;
  private readonly changeTheme: (id: string) => void;
  private readonly changeSound: (enabled: boolean) => void;

  constructor(
    root: HTMLElement, themes: readonly CoinTheme[],
    emit: (intent: ViewIntent) => void, changeTheme: (id: string) => void,
    changeSound: (enabled: boolean) => void,
  ) {
    this.root = root;
    this.emit = emit;
    this.changeTheme = changeTheme;
    this.changeSound = changeSound;
    this.sound = requiredElement(root, '#sound', HTMLInputElement);
    this.bet = requiredElement(root, '#bet', HTMLInputElement);
    this.turbo = requiredElement(root, '#turbo', HTMLInputElement);
    this.theme = requiredElement(root, '#theme', HTMLSelectElement);
    this.flip = requiredElement(root, '#flip', HTMLButtonElement);
    this.retry = requiredElement(root, '#retry', HTMLButtonElement);
    for (const element of root.querySelectorAll<HTMLElement>('[data-text]')) {
      const key = element.dataset.text;
      if (key !== undefined && isCopyKey(key)) element.textContent = copy[key];
    }
    for (const theme of themes) {
      const option = document.createElement('option');
      option.value = theme.id;
      option.textContent = theme.label;
      this.theme.append(option);
    }
    root.addEventListener('click', event => this.click(event), { signal: this.events.signal });
    root.addEventListener('change', event => this.change(event), { signal: this.events.signal });
    root.addEventListener('input', event => {
      if (event.target === this.bet) {
        this.emit({ type: 'bet-changed', betMinor: this.bet.valueAsNumber * 100 });
      }
    }, { signal: this.events.signal });
    root.addEventListener('focusout', event => {
      if (event.target === this.bet && this.model !== null) {
        this.bet.value = String(this.model.betMinor / 100);
        this.emit({ type: 'bet-changed', betMinor: this.model.betMinor });
      }
    }, { signal: this.events.signal });
  }

  render(model: CoinFlipViewModel): void {
    this.model = model;
    if (document.activeElement !== this.bet) this.bet.value = String(model.betMinor / 100);
    this.bet.disabled = !model.canEdit;
    this.turbo.checked = model.turbo;
    this.turbo.disabled = false;
    this.theme.disabled = !model.canEdit;
    this.flip.disabled = !model.canFlip || !this.bet.validity.valid ||
      this.bet.valueAsNumber * 100 !== model.betMinor;
    this.retry.hidden = !model.canRetry;
    this.setText('#connection', phaseCopy[model.phase]);
    this.root.dataset.phase = model.phase;
    this.setText('#balance', model.balanceMinor === null ? '—' : this.numbers.format(model.balanceMinor / 100));
    this.setText('#multiplier', model.quotedMultiplier === null ? '—' : model.quotedMultiplier.toFixed(2) + '×');
    this.setText('#potential-win', model.potentialWinMinor === null
      ? '—' : this.numbers.format(model.potentialWinMinor / 100));
    this.setText('#wins', String(model.wins));
    this.setText('#losses', String(model.losses));
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-pick]')) {
      button.setAttribute('aria-pressed', String(button.dataset.pick === model.pick));
      button.disabled = !model.canEdit;
    }
    const completed = model.phase === 'settled';
    this.setText('#result', completed && model.result !== null ? copy[model.result] : copy.noResult);
    this.setText('#payout', completed && model.payoutMinor !== null
      ? this.numbers.format(model.payoutMinor / 100) : '—');
    this.setText('#applied', completed && model.appliedMultiplier !== null
      ? model.appliedMultiplier.toFixed(2) + '×' : '—');
    this.setText('#notice', model.notice !== null ? noticeCopy[model.notice]
      : model.phase === 'disconnected' ? copy.offline
        : (model.phase === 'ready' || model.phase === 'settled') && model.quotedMultiplier === null
          ? copy.quoting : phaseCopy[model.phase]);
  }

  setAudioState(state: AudioState): void {
    this.root.dataset.audioState = state.mode;
    this.sound.checked = state.enabled && state.mode !== 'unavailable';
    this.sound.disabled = state.mode === 'unavailable' || state.mode === 'disposed';
    this.setText('#sound-label', state.mode === 'unavailable' ? copy.soundUnavailable : copy.sound);
  }

  dispose(): void { this.events.abort(); }

  private setText(selector: string, text: string): void {
    requiredElement(this.root, selector, HTMLElement).textContent = text;
  }

  private click(event: Event): void {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button');
    if (!(button instanceof HTMLButtonElement) || !this.root.contains(button) || button.disabled) return;
    const pick = button.dataset.pick;
    if (pick === 'heads' || pick === 'tails') this.emit({ type: 'pick-changed', pick });
    else if (button === this.flip) this.emit({ type: 'flip' });
    else if (button === this.retry) this.emit({ type: 'retry' });
  }

  private change(event: Event): void {
    if (event.target === this.sound) {
      this.changeSound(this.sound.checked);
    } else if (event.target === this.turbo) {
      this.emit({ type: 'turbo-changed', enabled: this.turbo.checked });
    } else if (event.target === this.theme) {
      this.changeTheme(this.theme.value);
    }
  }
}
