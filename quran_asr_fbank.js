(function (root) {
  'use strict';
  // Kaldi-compatible 80-bin log-mel filterbank (16 kHz, 25 ms / 10 ms).
  // Matches kaldi-native-fbank defaults used by sherpa-onnx: dither 0,
  // pre-emphasis 0.97, DC removal, Povey window, power spectrum, natural log.
  function nextPow2(n) { let p = 1; while (p < n) p <<= 1; return p; }
  function hzToMel(f) { return 1127.0 * Math.log(1.0 + f / 700.0); }
  function melToHz(m) { return 700.0 * (Math.exp(m / 1127.0) - 1.0); }

  function buildMelBanks(numBins, sampleRate, fftSize, lowFreq, highFreq) {
    const nyquist = sampleRate / 2;
    let high = highFreq;
    if (high <= 0) high = nyquist + highFreq;
    const melLow = hzToMel(lowFreq), melHigh = hzToMel(high);
    const binWidth = sampleRate / fftSize;
    const banks = [];
    const melStep = (melHigh - melLow) / (numBins + 1);
    for (let b = 0; b < numBins; b++) {
      const leftMel = melLow + b * melStep;
      const centerMel = leftMel + melStep;
      const rightMel = centerMel + melStep;
      const left = melToHz(leftMel), center = melToHz(centerMel), right = melToHz(rightMel);
      const weights = [];
      // Kaldi iterates FFT bins and applies the triangular weight per bin.
      for (let k = 0; k < fftSize / 2; k++) {
        const freq = k * binWidth;
        let w = 0;
        if (freq > left && freq < right) {
          w = freq <= center ? (freq - left) / (center - left) : (right - freq) / (right - center);
        }
        weights.push(w);
      }
      banks.push(weights);
    }
    return banks;
  }

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len;
      const wRe = Math.cos(ang), wIm = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let curRe = 1, curIm = 0;
        for (let k = 0; k < len / 2; k++) {
          const uRe = re[i + k], uIm = im[i + k];
          const vRe = re[i + k + len / 2] * curRe - im[i + k + len / 2] * curIm;
          const vIm = re[i + k + len / 2] * curIm + im[i + k + len / 2] * curRe;
          re[i + k] = uRe + vRe; im[i + k] = uIm + vIm;
          re[i + k + len / 2] = uRe - vRe; im[i + k + len / 2] = uIm - vIm;
          const nRe = curRe * wRe - curIm * wIm;
          curIm = curRe * wIm + curIm * wRe; curRe = nRe;
        }
      }
    }
  }

  function computeFbank(samples, opts) {
    opts = opts || {};
    const sampleRate = opts.sampleRate || 16000;
    const numBins = opts.numBins || 80;
    const frameLength = Math.round(0.001 * (opts.frameLengthMs || 25) * sampleRate);
    const frameShift = Math.round(0.001 * (opts.frameShiftMs || 10) * sampleRate);
    const lowFreq = opts.lowFreq == null ? 20 : opts.lowFreq;
    const highFreq = opts.highFreq == null ? -400 : opts.highFreq;
    const preemph = opts.preemph == null ? 0.97 : opts.preemph;
    const fftSize = nextPow2(frameLength);
    const numFrames = Math.max(0, 1 + Math.floor((samples.length - frameLength) / frameShift));
    const melBanks = buildMelBanks(numBins, sampleRate, fftSize, lowFreq, highFreq);

    // Window: Povey (Kaldi).
    const window = new Float32Array(frameLength);
    for (let i = 0; i < frameLength; i++) {
      const x = 2 * Math.PI * i / (frameLength - 1);
      window[i] = Math.pow(0.5 - 0.5 * Math.cos(x), 0.85);
    }

    const out = new Float32Array(numFrames * numBins);
    const re = new Float32Array(fftSize);
    const im = new Float32Array(fftSize);
    const frame = new Float32Array(frameLength);
    for (let f = 0; f < numFrames; f++) {
      const start = f * frameShift;
      let mean = 0;
      for (let i = 0; i < frameLength; i++) mean += samples[start + i];
      mean /= frameLength;
      for (let i = 0; i < frameLength; i++) frame[i] = samples[start + i] - mean;
      // Pre-emphasis across the frame (kaldi treats the first sample specially).
      for (let i = frameLength - 1; i > 0; i--) frame[i] -= preemph * frame[i - 1];
      frame[0] -= preemph * frame[0];
      for (let i = 0; i < fftSize; i++) {
        re[i] = i < frameLength ? frame[i] * window[i] : 0;
        im[i] = 0;
      }
      fft(re, im);
      const power = new Float32Array(fftSize / 2);
      for (let k = 0; k < fftSize / 2; k++) power[k] = re[k] * re[k] + im[k] * im[k];
      for (let b = 0; b < numBins; b++) {
        const weights = melBanks[b];
        let sum = 0;
        for (let k = 0; k < weights.length; k++) sum += weights[k] * power[k];
        out[f * numBins + b] = Math.log(Math.max(sum, 1.1754944e-38));
      }
    }
    return { data: out, numFrames: numFrames, numBins: numBins };
  }

  root.QuranASRFbank = { computeFbank: computeFbank, fft: fft };
})(typeof self !== 'undefined' ? self : globalThis);