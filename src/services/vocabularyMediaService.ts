export class VocabularyMediaService {
  private static currentAudio: HTMLAudioElement | null = null;
  private static audioEnabled: boolean = false;
  private static preloadedUrls: Set<string> = new Set();
  private static audioBlobCache: Map<string, string> = new Map();
  private static customRate: number = 0.85;

  static setRate(rate: number) {
    if (Number.isFinite(rate) && rate >= 0.5 && rate <= 1.5) {
      this.customRate = rate;
    }
  }

  static getRate(): number {
    return this.customRate;
  }

  // Resolvers
  static resolveImage(filename: string): string {
    return `./media/vocab/${encodeURIComponent(filename)}`;
  }

  static resolveAudio(filename: string): string {
    return `./media/vocab/${encodeURIComponent(filename)}?v=2`;
  }

  private static getPlayableAudioSrc(filename: string): string {
    const url = this.resolveAudio(filename);
    return this.audioBlobCache.get(url) ?? url;
  }

  static preload(image?: string, audio?: string, exampleAudio?: string) {
    if (typeof window === 'undefined') return;

    if (image) {
      const imgUrl = this.resolveImage(image);
      if (!this.preloadedUrls.has(imgUrl)) {
        this.preloadedUrls.add(imgUrl);
        const img = new Image();
        img.src = imgUrl;
      }
    }

    for (const audioFile of [audio, exampleAudio]) {
      if (audioFile) {
        const audioUrl = this.resolveAudio(audioFile);
        if (!this.preloadedUrls.has(audioUrl)) {
          this.preloadedUrls.add(audioUrl);
          fetch(audioUrl)
            .then((res) => (res.ok ? res.blob() : null))
            .then((blob) => {
              if (blob) {
                this.audioBlobCache.set(audioUrl, URL.createObjectURL(blob));
              }
            })
            .catch(() => {});
        }
      }
    }
  }

  // Interaction unlocker
  static unlockAudio() {
    this.audioEnabled = true;
  }
  
  static isAudioEnabled(): boolean {
    return this.audioEnabled;
  }

  // Playback control
  static stop() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  private static playTTS(text: string, isExample: boolean = false) {
    if (!window.speechSynthesis) return;
    this.stop();
    const utterance = new SpeechSynthesisUtterance(text);
    // Prefer en-US or en-GB
    const voices = window.speechSynthesis.getVoices();
    const engVoice = voices.find(v => v.lang.startsWith('en-US') || v.lang.startsWith('en-GB')) || voices.find(v => v.lang.startsWith('en'));
    if (engVoice) utterance.voice = engVoice;
    
    // Use customRate for examples; for single words keep natural speed scaled gently
    utterance.rate = isExample ? this.customRate : Math.min(1.25, this.customRate + 0.1);
    
    window.speechSynthesis.speak(utterance);
  }

  private static async playFile(filename: string | undefined, fallbackText: string, isExample: boolean) {
    this.stop();

    if (!filename) {
      this.playTTS(fallbackText, isExample);
      return;
    }

    try {
      const audio = new Audio(this.getPlayableAudioSrc(filename));
      audio.playbackRate = isExample ? this.customRate : Math.min(1.25, Math.max(0.75, this.customRate + 0.15));
      this.currentAudio = audio;
      await audio.play();
      this.audioEnabled = true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const isAutoplayBlocked =
        err instanceof DOMException && err.name === 'NotAllowedError';
      if (isAutoplayBlocked) {
        // Wait for first user gesture to play the real MP3 instead of falling back to robotic browser TTS
        const playOnGesture = () => {
          window.removeEventListener('pointerdown', playOnGesture);
          window.removeEventListener('keydown', playOnGesture);
          const retryAudio = new Audio(this.getPlayableAudioSrc(filename));
          retryAudio.playbackRate = isExample ? this.customRate : Math.min(1.25, Math.max(0.75, this.customRate + 0.15));
          this.currentAudio = retryAudio;
          retryAudio.play().then(() => {
            this.audioEnabled = true;
          }).catch(() => {});
        };
        window.addEventListener('pointerdown', playOnGesture, { once: true });
        window.addEventListener('keydown', playOnGesture, { once: true });
        return;
      }
      console.warn("Audio file missing/failed, falling back to TTS:", err);
      this.playTTS(fallbackText, isExample);
    }
  }

  // Specific player methods
  static playWord(filename: string | undefined, wordText: string) {
    this.playFile(filename, wordText, false);
  }

  static playExample(filename: string | undefined, exampleText: string) {
    // strip html tags for tts
    const cleanText = exampleText.replace(/<[^>]*>?/gm, '');
    this.playFile(filename, cleanText, true);
  }
}
