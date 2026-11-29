export class TurkishVoiceAnnouncer {
  private lastSpoken = 0;

  public speak(text: string, priority = false): void {
    const now = performance.now();
    if (!priority && now - this.lastSpoken < 3500) return;
    this.lastSpoken = now;

    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 1.05;
    utter.pitch = 0.95;
    utter.volume = 0.9;
    window.speechSynthesis.speak(utter);
  }
}
