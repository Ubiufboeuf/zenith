export function beep () {
  navigator.vibrate?.(70)
  try {
    const audio = new AudioContext()
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    gain.gain.value = 0.06
    oscillator.frequency.value = 950
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(audio.currentTime + 0.09)
    oscillator.onended = () => { void audio.close() }
  } catch { /* La confirmación visual sigue disponible. */ }
}
