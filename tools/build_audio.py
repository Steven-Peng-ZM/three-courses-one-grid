import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.optimize import brentq

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
DUR = 159.895
N = int(round(DUR * SR))

BAR = 2.125632
BEAT = 0.531408
SIX = 0.132852
ROLL_P = [0, 1, 2, 4, 5, 6, 8, 10, 12, 13, 14]

BOOM_TIMES = [16.8873, 93.4100, 110.4151]
GAP1 = (16.626, 16.8873)
GAP2 = (93.172, 93.4100)
GAP1_CLEAN_END = 16.615
GAP2_CLEAN_START = 93.120

NOTE = {
    'D1': 36.7082,
    'D2': 73.4162, 'F2': 87.3071, 'G2': 97.9989, 'A2': 110.0, 'C3': 130.8128,
    'D3': 146.8324, 'F3': 174.6141, 'G3': 195.9977, 'A3': 220.0, 'C4': 261.6256,
    'D4': 293.6648, 'F4': 349.2282, 'G4': 391.9954, 'A4': 440.0, 'C5': 523.2511,
    'D5': 587.3295, 'F5': 698.4565, 'A5': 880.0, 'E5': 659.255,
}

LIMITER_AF = 'alimiter=limit=0.871:level=false:latency=true:attack=5:release=60'
TARGET_MIX_LUFS = -14.5
SFX_REL_BELOW_BGM_DB = 6.0

RNG = np.random.default_rng(20261229)


def B(m):
    return 0.0 if m == 1 else -0.1178 + BAR * (m - 1)


def ease_in_out(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x < 0.5, 2.0 * x * x, 1.0 - (-2.0 * x + 2.0) ** 2 / 2.0)


def ease_out(x):
    x = np.clip(x, 0.0, 1.0)
    return 1.0 - (1.0 - x) ** 3


def time_arr(dur):
    return np.arange(int(round(dur * SR))) / SR


def raised_attack(n, attack_s):
    na = min(n, max(1, int(round(attack_s * SR))))
    env = np.ones(n)
    env[:na] = 0.5 - 0.5 * np.cos(np.pi * np.arange(na) / na)
    return env


def cosine_tail(n, tail_s):
    nt = min(n, max(1, int(round(tail_s * SR))))
    env = np.ones(n)
    env[-nt:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(nt) / nt)
    return env


def filter_apply(x, kind, fc, order=2):
    if isinstance(fc, (list, tuple)):
        wn = [c / (SR / 2.0) for c in fc]
    else:
        wn = fc / (SR / 2.0)
    sos = signal.butter(order, wn, btype=kind, output='sos')
    pad = int(0.05 * SR)
    xp = np.pad(x, (pad, pad), mode='constant')
    yp = signal.sosfiltfilt(sos, xp)
    return yp[pad:-pad]


def sine_sweep(f_inst, dur):
    t = time_arr(dur)
    phase = 2.0 * np.pi * np.cumsum(f_inst) / SR
    return np.sin(phase), t


def make_marimba(freq, dur=0.55):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for ratio, amp, tau in [(1.0, 1.0, 0.21), (2.0, 0.06, 0.09), (3.99, 0.17, 0.042)]:
        if freq * ratio < SR * 0.4:
            sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t / tau)
    click_n = int(0.008 * SR)
    click = RNG.standard_normal(click_n)
    click = filter_apply(click, 'lowpass', 1500, 2)
    click *= np.exp(-np.arange(click_n) / (0.0018 * SR)) * 0.10
    sig[:click_n] += click
    sig = filter_apply(sig, 'lowpass', 1850, 2)
    sig *= raised_attack(n, 0.0022) * cosine_tail(n, 0.06)
    return sig


def make_harp(freq, dur=1.5):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    tau0 = 0.92
    for k in range(1, 12):
        fk = freq * k * (1.0 + 0.00012 * k * k)
        if fk > 8000:
            break
        pluck_shape = abs(math.sin(math.pi * k * 0.18)) ** 0.85
        amp = (1.0 / (k ** 1.25)) * (0.35 + 0.65 * pluck_shape)
        tau_k = tau0 / (1.0 + 0.34 * (k - 1))
        sig += amp * np.sin(2 * np.pi * fk * t + 0.13 * k) * np.exp(-t / tau_k)
    sig = filter_apply(sig, 'lowpass', 4600, 2)
    sig *= raised_attack(n, 0.0038) * cosine_tail(n, 0.18)
    return sig


def make_chime(freq, dur=1.8, lpf=3500.0):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for ratio, amp, tau in [(1.0, 1.0, 0.95), (2.0, 0.26, 0.55), (2.76, 0.16, 0.36), (3.0, 0.10, 0.4), (4.16, 0.05, 0.2)]:
        sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t / tau)
    sig = filter_apply(sig, 'lowpass', lpf, 2)
    sig *= raised_attack(n, 0.003) * cosine_tail(n, 0.25)
    return sig


def make_thud(f_lo=80.0, f_hi=135.0, dur=0.42, woody=False, body_amp=1.0):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f_inst = f_lo + (f_hi - f_lo) * np.exp(-t / 0.032)
    body, _ = sine_sweep(f_inst, dur)
    body *= np.exp(-t / 0.115) * body_amp
    knock = RNG.standard_normal(n)
    knock = filter_apply(knock, 'bandpass', (90.0, 340.0), 2)
    knock *= np.exp(-t / 0.018) * 0.55
    sig = body + knock
    if woody:
        sig += 0.22 * np.sin(2 * np.pi * 185.0 * t) * np.exp(-t / 0.028)
    sig *= raised_attack(n, 0.003) * cosine_tail(n, 0.07)
    return sig


def make_relay(dur=0.13):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    noise = RNG.standard_normal(n)
    snap = filter_apply(noise, 'bandpass', (650.0, 2600.0), 2) * np.exp(-t / 0.0045) * 0.85
    thump = np.sin(2 * np.pi * 135.0 * t) * np.exp(-t / 0.026) * 0.7
    ping = np.sin(2 * np.pi * NOTE['A4'] * 2 * t) * np.exp(-t / 0.016) * 0.08
    sig = filter_apply(snap + thump + ping, 'lowpass', 3400.0, 2)
    sig *= raised_attack(n, 0.0015) * cosine_tail(n, 0.025)
    return sig


def make_latch(dur=0.11):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    modes = (0.36 * np.sin(2 * np.pi * NOTE['D5'] * t) * np.exp(-t / 0.016)
             + 0.30 * np.sin(2 * np.pi * NOTE['A5'] * t) * np.exp(-t / 0.011)
             + 0.20 * np.sin(2 * np.pi * 1174.66 * t) * np.exp(-t / 0.007))
    click = filter_apply(RNG.standard_normal(n), 'lowpass', 3800.0, 2) * np.exp(-t / 0.0035) * 0.5
    sig = filter_apply(modes + click, 'lowpass', 4000.0, 2)
    sig *= raised_attack(n, 0.0015) * cosine_tail(n, 0.02)
    return sig


def make_wheel_tick(dur=0.06):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    click = filter_apply(RNG.standard_normal(n), 'bandpass', (700.0, 2200.0), 2) * np.exp(-t / 0.0028) * 0.7
    body = np.sin(2 * np.pi * 165.0 * t) * np.exp(-t / 0.009) * 0.35
    sig = filter_apply(click + body, 'lowpass', 2600.0, 2)
    sig *= raised_attack(n, 0.0012) * cosine_tail(n, 0.012)
    return sig


def make_paper(dur=0.20, seed_shift=0):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(9100 + seed_shift)
    noise = rng.standard_normal(n)
    swish = filter_apply(noise, 'bandpass', (500.0, 3200.0), 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    env *= 0.75 + 0.25 * np.sin(2 * np.pi * 19.0 * t)
    sig = swish * env
    sig = filter_apply(sig, 'lowpass', 3600.0, 2)
    sig *= raised_attack(n, 0.006) * cosine_tail(n, 0.04)
    return sig


def make_book_close(dur=0.55):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f_inst = 112.0 + 28.0 * np.exp(-t / 0.03)
    thump, _ = sine_sweep(f_inst, dur)
    thump *= np.exp(-t / 0.085) * 0.85
    rustle = filter_apply(RNG.standard_normal(n), 'bandpass', (350.0, 1800.0), 2)
    rustle *= (np.exp(-t / 0.09) * 0.55 + 0.18 * np.exp(-np.maximum(0, t - 0.06) / 0.07) * (t > 0.06))
    sig = thump + rustle
    sig *= raised_attack(n, 0.004) * cosine_tail(n, 0.12)
    return sig


def make_brush(dur=0.4):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    noise = filter_apply(RNG.standard_normal(n), 'bandpass', (900.0, 2600.0), 2)
    env = np.sin(np.pi * t / dur) ** 1.8 * (0.85 + 0.15 * np.sin(2 * np.pi * 7.0 * t))
    sig = noise * env
    sig *= raised_attack(n, 0.01) * cosine_tail(n, 0.03)
    return sig


def make_gate_spark(dur=0.18):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f = NOTE['F5']
    bell = (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.085)
            + 0.32 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.048)
            + 0.18 * np.sin(2 * np.pi * 2.99 * f * t) * np.exp(-t / 0.028)
            + 0.07 * np.sin(2 * np.pi * 4.2 * f * t) * np.exp(-t / 0.018))
    spark = np.zeros(n)
    for off, amp in [(0.0, 0.42), (0.013, 0.26), (0.028, 0.14)]:
        i0 = int(round(off * SR))
        nb = int(0.007 * SR)
        seg = RNG.standard_normal(nb)
        seg = filter_apply(seg, 'bandpass', (2200.0, 5200.0), 2)
        seg *= np.exp(-np.arange(nb) / (0.0014 * SR)) * amp
        spark[i0:i0 + nb] += seg[:max(0, min(nb, n - i0))]
    sig = bell * 0.8 + spark
    sig = filter_apply(sig, 'lowpass', 5800.0, 2)
    sig *= raised_attack(n, 0.0012) * cosine_tail(n, 0.03)
    return sig


def make_conduction(dur=0.85):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f_inst = NOTE['D2'] * (1.0 + 0.10 * np.exp(-t / 0.025))
    pluck, _ = sine_sweep(f_inst, dur)
    pluck = pluck + 0.35 * np.sin(2 * np.pi * NOTE['D2'] * 2 * t) * np.exp(-t / 0.14) + 0.15 * np.sin(2 * np.pi * NOTE['D3'] * 2 * t) * np.exp(-t / 0.08)
    pluck *= np.exp(-t / 0.34)
    surge = filter_apply(RNG.standard_normal(n), 'bandpass', (110.0, 850.0), 2)
    surge_env = (1.0 - np.exp(-t / 0.018)) * np.exp(-t / 0.11)
    hum = filter_apply(np.sin(2 * np.pi * NOTE['D2'] * t) + 0.4 * np.sin(2 * np.pi * NOTE['A2'] * t), 'lowpass', 500.0, 2)
    hum *= (1.0 - np.exp(-t / 0.02)) * np.exp(-t / 0.30) * 0.35
    sig = pluck * 0.85 + surge * surge_env * 0.45 + hum
    sig *= raised_attack(n, 0.002) * cosine_tail(n, 0.15)
    return sig


def make_boom(kind):
    dur = 2.9
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f_start = 96.0 if kind != 'j29' else 115.0
    f_inst = NOTE['D1'] + (f_start - NOTE['D1']) * np.exp(-t / 0.075)
    sub, _ = sine_sweep(f_inst, dur)
    sub *= np.exp(-t / (1.05 if kind != 'j29' else 1.18)) * 0.58

    if kind == 'drop1':
        modes = [(NOTE['D2'], 0.34, 0.22), (NOTE['A2'], 0.20, 0.13), (NOTE['D3'], 0.12, 0.07)]
        punch_fc, punch_tau, punch_amp = 520.0, 0.026, 0.38
    elif kind == 'drop2':
        modes = [(NOTE['D2'], 0.38, 0.26), (NOTE['A2'], 0.22, 0.15), (NOTE['D3'], 0.14, 0.09), (NOTE['A3'], 0.07, 0.05)]
        punch_fc, punch_tau, punch_amp = 680.0, 0.032, 0.46
    else:
        # J29 bipolar block: breaker opening thud + contactor mechanical clunk + D1 sub
        modes = [(82.0, 0.42, 0.12), (185.0, 0.22, 0.055), (277.0, 0.13, 0.035)]
        punch_fc, punch_tau, punch_amp = 800.0, 0.024, 0.52

    head = np.zeros(n)
    for f, a, tau in modes:
        head += a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    punch = filter_apply(RNG.standard_normal(n), 'lowpass', punch_fc, 2) * np.exp(-t / punch_tau) * punch_amp
    sig = sub + head + punch
    sig *= raised_attack(n, 0.0028) * cosine_tail(n, 0.4)
    return sig


def make_pad(freqs, dur, attack=0.4, release=0.8, harmonics=((1, 1.0), (2, 0.22)), lpf=2600.0, detune_cents=2.5):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for f in freqs:
        for dc in ([0.0] if detune_cents == 0 else [-detune_cents, 0.0, detune_cents]):
            fv = f * (2.0 ** (dc / 1200.0))
            for h, ha in harmonics:
                if fv * h < 12000:
                    sig += (ha / (len(freqs) * (3 if detune_cents else 1))) * np.sin(2 * np.pi * fv * h * t)
    sig = filter_apply(sig, 'lowpass', lpf, 2)
    sig *= raised_attack(n, attack) * cosine_tail(n, release)
    return sig


def make_glide(f0, f1, dur, glide_frac=1.0, harmonics=((1, 1.0), (2, 0.35), (3, 0.15)), lpf=1200.0, attack=0.02, release=0.25, exp_curve=True):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    u = np.clip(t / max(dur * glide_frac, 1e-4), 0.0, 1.0)
    if exp_curve:
        f_inst = f0 * ((f1 / f0) ** u)
    else:
        f_inst = f0 + (f1 - f0) * u
    phase = 2.0 * np.pi * np.cumsum(f_inst) / SR
    sig = np.zeros(n)
    for h, ha in harmonics:
        sig += ha * np.sin(h * phase)
    sig = filter_apply(sig, 'lowpass', lpf, 2)
    sig *= raised_attack(n, attack) * cosine_tail(n, release)
    return sig


def make_whoosh(t_start, t_peak, t_end, fc_start, fc_peak, seed_off=0):
    n = int(round((t_end - t_start) * SR))
    rng = np.random.default_rng(5500 + seed_off)
    noise = rng.standard_normal(n)
    nperseg = 2048
    noverlap = 1792
    f, tt, Z = signal.stft(noise, fs=SR, window='hann', nperseg=nperseg, noverlap=noverlap, boundary='even')
    t_abs = t_start + tt
    fc = np.where(
        t_abs <= t_peak,
        fc_start * ((fc_peak / fc_start) ** np.clip((t_abs - t_start) / max(t_peak - t_start, 1e-4), 0.0, 1.0)),
        fc_peak * (1.0 - 0.35 * np.clip((t_abs - t_peak) / max(t_end - t_peak, 1e-4), 0.0, 1.0)),
    )
    bw = fc * 0.55 + 120.0
    mask = np.exp(-0.5 * ((f[:, None] - fc[None, :]) / bw[None, :]) ** 2)
    _, y = signal.istft(Z * mask, fs=SR, window='hann', nperseg=nperseg, noverlap=noverlap, boundary=True)
    y = y[:n]
    if len(y) < n:
        y = np.pad(y, (0, n - len(y)))
    u = np.arange(n) / SR
    env = np.where(
        u <= (t_peak - t_start),
        np.sin(0.5 * np.pi * np.clip(u / max(t_peak - t_start, 1e-4), 0.0, 1.0)) ** 2,
        np.cos(0.5 * np.pi * np.clip((u - (t_peak - t_start)) / max(t_end - t_peak, 1e-4), 0.0, 1.0)) ** 2,
    )
    return y * env


def make_riser(t0, t_end):
    n = int(round((t_end - t0) * SR))
    t = np.arange(n) / SR
    u = np.clip(t / (t_end - t0), 0.0, 1.0)
    nperseg = 1024
    noverlap = 896
    f, tt, Z = signal.stft(RNG.standard_normal(n), fs=SR, window='hann', nperseg=nperseg, noverlap=noverlap, boundary='even')
    uu = np.clip(tt / (t_end - t0), 0.0, 1.0)
    f_low = 260.0 + 1500.0 * uu ** 1.6
    f_high = f_low * 3.2
    mask = np.exp(-0.5 * ((np.log(f[:, None] + 1.0) - np.log(f_low[None, :] + 1.0)) / 0.55) ** 2)
    mask *= 1.0 - np.exp(-(f[:, None] / f_low[None, :]) ** 4)
    _, y = signal.istft(Z * mask, fs=SR, window='hann', nperseg=nperseg, noverlap=noverlap, boundary=True)
    y = y[:n]
    if len(y) < n:
        y = np.pad(y, (0, n - len(y)))
    tone = np.sin(2 * np.pi * np.cumsum(NOTE['D3'] * (2.0 ** (0.75 * u))) / SR) * (u ** 2.0) * 0.12
    sig = y * (u ** 2.2) * 1.4 + tone * 0.5
    # Smooth hard-stop by 16.61s: 10ms cosine taper to exact zero, no click
    cut_env = np.ones(n)
    nc = int(round(0.010 * SR))
    cut_env[-nc:] = 0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, nc)))
    sig *= cut_env
    return sig


def make_reverb_ir(rtau=0.17, dur=1.1):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    irs = []
    for ch in range(2):
        rng = np.random.default_rng(3300 + ch * 71)
        noise = rng.standard_normal(n)
        noise = filter_apply(noise, 'bandpass', (240.0, 5200.0), 2)
        env = np.exp(-t / rtau) * raised_attack(n, 0.012) * cosine_tail(n, 0.25)
        ir = noise * env
        taps = [(0.011, 0.32), (0.017, -0.24), (0.023, 0.20), (0.031, -0.16), (0.043, 0.12), (0.057, -0.09)]
        for tap_t, w in taps:
            idx = int(round(tap_t * SR))
            ir[idx] += w * (1.0 if ch == 0 else -1.0) * 0.7 + w * 0.5
        rms = np.sqrt(np.sum(ir ** 2))
        irs.append(ir / max(rms, 1e-9))
    return irs


class Mixer:
    def __init__(self):
        self.dry = np.zeros((2, N), dtype=np.float64)
        self.send = np.zeros((2, N), dtype=np.float64)
        self.events_log = []
        self.boom_count = 0

    def add(self, sig, t_onset, gain=1.0, pan=0.0, verb=0.0, tag=''):
        if sig.ndim == 1:
            L = sig
            R = sig
        else:
            L, R = sig[0], sig[1]
        i0 = int(round(t_onset * SR))
        n = len(L)
        s0 = 0
        if i0 < 0:
            s0 = -i0
            i0 = 0
        i1 = min(N, i0 + (n - s0))
        if i1 <= i0 or s0 >= n:
            return
        sl = slice(s0, s0 + (i1 - i0))
        gl = (1.0 - max(0.0, pan)) * gain
        gr = (1.0 - max(0.0, -pan)) * gain
        self.dry[0, i0:i1] += L[sl] * gl
        self.dry[1, i0:i1] += R[sl] * gr
        if verb > 0.0:
            self.send[0, i0:i1] += L[sl] * gl * verb
            self.send[1, i0:i1] += R[sl] * gr * verb
        if tag:
            self.events_log.append({'t': round(t_onset, 4), 'tag': tag, 'gain': round(gain, 4), 'pan': round(pan, 3)})

    def add_pan(self, sig, t_onset, gain, pan, verb=0.0, tag=''):
        self.add(sig, t_onset, gain, pan, verb, tag)

    def finalize(self):
        irL, irR = make_reverb_ir()
        wetL = signal.fftconvolve(self.send[0], irL)[:N]
        wetR = signal.fftconvolve(self.send[1], irR)[:N]
        mix = np.zeros((2, N), dtype=np.float64)
        mix[0] = self.dry[0] + 0.11 * wetL + 0.02 * wetR
        mix[1] = self.dry[1] + 0.11 * wetR + 0.02 * wetL
        sos_hp = signal.butter(2, 20.0 / (SR / 2.0), btype='highpass', output='sos')
        mix[0] = signal.sosfilt(sos_hp, mix[0])
        mix[1] = signal.sosfilt(sos_hp, mix[1])
        mix *= raised_attack(N, 0.02)[None, :]

        # Clean vacuum gap 1: fade to exact zero before 16.615, hard zero until Drop1 onset 16.8873
        i_f1a = int(round((GAP1_CLEAN_END - 0.012) * SR))
        i_f1b = int(round(GAP1_CLEAN_END * SR))
        mix[:, i_f1a:i_f1b] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(i_f1b - i_f1a) / (i_f1b - i_f1a)))[None, :]
        i_drop1 = int(round(16.8873 * SR))
        mix[:, i_f1b:i_drop1] = 0.0

        # Clean vacuum gap 2: fade to exact zero by 93.120, hard zero until Drop2 onset 93.4100
        i_f2a = int(round((GAP2_CLEAN_START - 0.020) * SR))
        i_f2b = int(round(GAP2_CLEAN_START * SR))
        mix[:, i_f2a:i_f2b] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(i_f2b - i_f2a) / (i_f2b - i_f2a)))[None, :]
        i_drop2 = int(round(93.4100 * SR))
        mix[:, i_f2b:i_drop2] = 0.0

        # J40 has no new SFX: fade all J39 tail cleanly to zero before 157.20s
        i_j40a = int(round(157.05 * SR))
        i_j40b = int(round(157.20 * SR))
        mix[:, i_j40a:i_j40b] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(i_j40b - i_j40a) / (i_j40b - i_j40a)))[None, :]
        mix[:, i_j40b:] = 0.0
        return mix


def build_events():
    m = Mixer()

    # J01 0.0-2.0078: two soft heartbeat sub pulses on beats 0.4136 & 0.9450 + two ultra-light ticks; no heavy hit
    for t_b in [0.4136, 0.9450]:
        n = int(round(0.38 * SR))
        t = np.arange(n) / SR
        f_inst = 62.0 + 20.0 * np.exp(-t / 0.03)
        pulse, _ = sine_sweep(f_inst, 0.38)
        pulse *= np.exp(-t / 0.11) * raised_attack(n, 0.006) * cosine_tail(n, 0.06)
        m.add(pulse, t_b, gain=0.30, pan=0.0, verb=0.0, tag='J01 heartbeat pulse')
    for t_tick in [0.6793, 1.2107]:
        tick = make_wheel_tick(0.045) * 0.28
        m.add(tick, t_tick, gain=0.16, pan=0.08, verb=0.05, tag='J01 mech tick')

    # J02 2.0078-6.2591: page/water low whoosh rising into 2.0078 downbeat + three pentatonic marimba path nodes D4/F4/A4
    m.add(make_whoosh(1.68, 2.0078, 2.55, 220.0, 950.0, seed_off=2), 1.68, gain=0.42, pan=0.0, tag='J02 whoosh to downbeat')
    for t_p, note, pan in [(2.5392, 'D4', -0.22), (3.0706, 'F4', 0.0), (3.6021, 'A4', 0.22)]:
        m.add(make_marimba(NOTE[note]), t_p, gain=0.30, pan=pan, verb=0.35, tag=f'J02 path pop {note}')

    # J03 6.2591-10.5104: three books stand upright -> soft thuds on specified beat points + light page sound
    for t_p, pan in [(6.2591, -0.28), (6.7905, 0.0), (7.3219, 0.28)]:
        m.add(make_thud(85.0, 135.0, woody=True), t_p, gain=0.46, pan=pan * 0.5, verb=0.08, tag='J03 book thud')
        m.add(make_paper(0.16), t_p - 0.04, gain=0.12, pan=pan, verb=0.1, tag='J03 page rustle')

    # J04 10.5104-14.7616: three wood/brass stamp thuds at B(6), B(6)+2*BEAT, B(7); no harsh highs
    for t_p, pan in [(10.5104, -0.2), (11.5732, 0.2), (12.6360, 0.0)]:
        m.add(make_thud(82.0, 128.0, woody=True), t_p, gain=0.56, pan=pan * 0.4, verb=0.06, tag='J04 stamp thud')
    m.add(make_thud(75.0, 110.0, dur=0.6, body_amp=0.8), 14.05, gain=0.25, pan=0.0, verb=0.0, tag='J04 boundary tension')

    # J05 14.7616-16.8873: three disaster converging low pulses + riser 14.8 -> hard clean stop 16.61; zero in gap
    for t_p in [14.762, 15.293, 15.824]:
        m.add(make_thud(78.0, 118.0, dur=0.36), t_p, gain=0.28, pan=0.0, verb=0.05, tag='J05 convergence low pulse')
    m.add(make_riser(14.80, 16.61), 14.80, gain=0.40, pan=0.0, verb=0.0, tag='J05 riser to 16.61')

    # J06 BOOM 1/3 at 16.8873 + soft shimmer pad
    b1 = make_boom('drop1')
    m.boom_count += 1
    m.add(b1, 16.8873, gain=0.95, pan=0.0, verb=0.0, tag='BOOM 1 Drop1')
    m.add(make_pad([NOTE['D3'], NOTE['A3'], NOTE['D4'], NOTE['F4']], 2.4, attack=0.025, release=1.6, harmonics=((1, 1.0), (2, 0.18), (3, 0.06)), lpf=3500.0, detune_cents=4.0),
          16.8873, gain=0.24, pan=0.0, verb=0.45, tag='J06 shimmer pad')

    # J07 21.1385-25.3898: D3 warm pad fade-in + very light formula writing沙沙 + bar12 beat3 light note (B(12)+1.062816 = 24.3270)
    m.add(make_pad([NOTE['D3'], NOTE['A3']], 4.1, attack=1.1, release=1.3, harmonics=((1, 1.0), (2, 0.12)), lpf=700.0, detune_cents=2.0),
          21.18, gain=0.14, pan=0.0, verb=0.25, tag='J07 D3 pad')
    for t_w in [21.55, 22.15, 22.75]:
        m.add(make_brush(0.36), t_w, gain=0.055, pan=0.15, verb=0.05, tag='J07 writing brush')
    m.add(make_marimba(NOTE['A4']), B(12) + 1.062816, gain=0.20, pan=0.18, verb=0.35, tag='J07 bar12 beat3 note')

    # J08 25.3898-29.6410: glass overtone D5 at split + Dm arpeggio pluck landing on bar14 downbeat 27.5154
    m.add(make_chime(NOTE['D5'], lpf=3500.0), 25.3898, gain=0.30, pan=0.0, verb=0.40, tag='J08 D5 chime')
    for k, note in enumerate(['D4', 'F4', 'A4', 'D4']):
        t_n = B(14) + k * (BEAT / 2.0)
        m.add(make_harp(NOTE[note], dur=1.2), t_n, gain=0.22 if k < 3 else 0.18, pan=(-0.15 + 0.1 * k), verb=0.35, tag='J08 Dm arpeggio')
    m.add(make_chime(NOTE['D4'], dur=1.6, lpf=3500.0), B(14), gain=0.18, pan=0.0, verb=0.35, tag='J08 Dm chord root')

    # J09 29.6410-33.8923: 4 soft electronic key notes on BEAT steps from 29.641, then 11 roll key notes on ROLL_P alternating high/low
    for k in range(4):
        t_k = 29.641 + k * BEAT
        m.add(make_marimba(NOTE[['D4', 'F4', 'G4', 'A4'][k]]), t_k, gain=0.20, pan=-0.12 + 0.08 * k, verb=0.25, tag='J09 key test note')
    roll16 = B(16)
    penta_cycle = ['D4', 'F4', 'G4', 'A4']
    for idx, p in enumerate(ROLL_P):
        t_r = roll16 + p * SIX
        base_f = NOTE[penta_cycle[idx % 4]]
        f = base_f if idx % 2 == 0 else base_f * 0.5
        m.add(make_marimba(f, dur=0.35), t_r, gain=0.16, pan=(-0.15 if idx % 2 == 0 else 0.15), verb=0.15, tag='J09 roll key')

    # J10 33.8923-38.1436: gate spark F5 chime at 34.955 -> main circuit conduction D2 at 36.018
    m.add(make_gate_spark(), 34.955, gain=0.30, pan=-0.22, verb=0.18, tag='J10 gate spark F5')
    m.add(make_pad([NOTE['D2']], 1.05, attack=0.55, release=0.12, harmonics=((1, 1.0), (2, 0.2)), lpf=260.0, detune_cents=0.0),
          34.97, gain=0.10, pan=-0.15, verb=0.0, tag='J10 gate pulse swell')
    m.add(make_conduction(), 36.018, gain=0.42, pan=0.05, verb=0.20, tag='J10 main conduction D2')
    m.add(make_chime(NOTE['D4'], dur=1.4, lpf=3500.0), 36.018, gain=0.12, pan=0.18, verb=0.35, tag='J10 conduction glow')

    # J11 38.1436-42.3948: 4 device light-ups D4 -> F4 -> G4 -> A4 marimba
    for t_d, note in [(38.144, 'D4'), (39.206, 'F4'), (40.269, 'G4'), (41.332, 'A4')]:
        m.add(make_marimba(NOTE[note], dur=0.6), t_d, gain=0.34, pan=-0.24, verb=0.35, tag=f'J11 device {note}')
        m.add(make_harp(NOTE[note] * 2, dur=0.9), t_d + 0.012, gain=0.07, pan=0.2, verb=0.3, tag='J11 PWM soft harmonic')

    # J12 42.3948-44.5205: industrial hall hum + soft upward whoosh 42.395-43.6
    m.add(make_pad([NOTE['D2'], NOTE['A2'], NOTE['D3']], 2.05, attack=0.35, release=0.65, harmonics=((1, 1.0), (2, 0.18)), lpf=380.0, detune_cents=1.5),
          42.40, gain=0.22, pan=0.0, verb=0.2, tag='J12 hall hum')
    m.add(make_whoosh(42.395, 43.6, 44.42, 180.0, 820.0, seed_off=12), 42.395, gain=0.30, pan=0.0, tag='J12 pull-back whoosh')

    # J13 44.5205-48.7717: tension string pitch glide up with delta -> drop & loss-of-sync thud when delta>90.5 (unstable red flip)
    t_j13_0 = 44.5205
    u_apex = 2.6
    t_apex = t_j13_0 + u_apex  # 47.1205, delta reaches 90

    def delta_at(t_abs):
        u = t_abs - t_j13_0
        if u < u_apex:
            return 15.0 + 75.0 * ease_in_out(u / u_apex)
        return 90.0 + 7.5 * ease_in_out(np.clip((u - u_apex) / 1.65, 0.0, 1.0))

    t_unstable = brentq(lambda tt: delta_at(tt) - 90.5, t_apex, t_apex + 1.0)
    # Rising string glide from D3 (146.83) to A3 (220.0) matching delta 15 -> 90
    n_up = int(round((t_apex - t_j13_0) * SR))
    u_up = np.arange(n_up) / (n_up - 1)
    f_up = NOTE['D3'] * ((NOTE['A3'] / NOTE['D3']) ** (np.clip(ease_in_out(u_up), 0, 1)))
    ph_up = 2 * np.pi * np.cumsum(f_up) / SR
    s_up = np.sin(ph_up) + 0.3 * np.sin(2 * ph_up) + 0.12 * np.sin(3 * ph_up)
    s_up = filter_apply(s_up, 'lowpass', 900.0, 2) * raised_attack(n_up, 0.25) * cosine_tail(n_up, 0.03)
    m.add(s_up, t_j13_0, gain=0.16, pan=-0.1, verb=0.2, tag='J13 delta tension glide')
    # Pitch plunge from A3 down to D2 over ~0.4s starting at t_unstable + low loss-of-sync thud
    dur_down = 0.55
    n_dn = int(round(dur_down * SR))
    td = np.arange(n_dn) / SR
    f_dn = NOTE['D2'] + (NOTE['A3'] - NOTE['D2']) * np.exp(-td / 0.11)
    s_dn, _ = sine_sweep(f_dn, dur_down)
    s_dn = s_dn + 0.3 * np.sin(2 * np.pi * np.cumsum(f_dn) / SR)
    s_dn = filter_apply(s_dn, 'lowpass', 600.0, 2) * np.exp(-td / 0.24) * raised_attack(n_dn, 0.004) * cosine_tail(n_dn, 0.12)
    m.add(s_dn, t_unstable, gain=0.26, pan=0.0, verb=0.15, tag='J13 pitch plunge after 90deg')
    m.add(make_thud(70.0, 115.0, dur=0.5), t_unstable, gain=0.48, pan=0.0, verb=0.05, tag='J13 loss-of-sync low thud')

    # J14 48.7717-53.0230: sea cable water whoosh to 50.897 -> F4+A4 chord at 50.8974 -> crisp lock A4 at 51.96
    m.add(make_whoosh(48.85, 50.8974, 51.55, 180.0, 1100.0, seed_off=14), 48.85, gain=0.28, pan=-0.1, tag='J14 sea cable whoosh')
    m.add(make_chime(NOTE['F4'], dur=1.6), 50.8974, gain=0.24, pan=-0.15, verb=0.4, tag='J14 Gotland F4')
    m.add(make_chime(NOTE['A4'], dur=1.6), 50.8974 + 0.012, gain=0.22, pan=0.15, verb=0.4, tag='J14 Gotland A4')
    m.add(make_marimba(NOTE['F4']), 50.8974, gain=0.2, pan=0.0, verb=0.2, tag='J14 chord body')
    m.add(make_wheel_tick(0.08), 51.96, gain=0.22, pan=0.1, verb=0.2, tag='J14 1970 lock click')
    m.add(make_chime(NOTE['A4'], dur=1.0), 51.96, gain=0.28, pan=0.1, verb=0.4, tag='J14 1970 lock A4')

    # J15 53.0230-57.2743: three low overtones when spectrum bars rise at 54.0 + bar27 downbeat 55.1486 soft low note
    for i, note in enumerate(['D3', 'F3', 'G3']):
        f = NOTE[note]
        det = np.sin(2 * np.pi * f * time_arr(0.9)) + 0.85 * np.sin(2 * np.pi * f * 1.004 * time_arr(0.9))
        det = filter_apply(det, 'lowpass', 600.0, 2) * raised_attack(len(det), 0.03) * cosine_tail(len(det), 0.35) * np.exp(-time_arr(0.9) / 0.45)
        m.add(det, 54.0 + i * 0.18, gain=0.15, pan=-0.15 + 0.15 * i, verb=0.25, tag='J15 harmonic overtone')
    m.add(make_thud(82.0, 115.0, dur=0.5), B(27), gain=0.28, pan=0.0, verb=0.1, tag='J15 bar27 low tone')

    # J16 57.2743-61.5255: lightning sag low thud bandpass 60-180Hz at 57.6 (non-boom) + meter below redline dull tone at scrVal=2.0 crossing
    n_th = int(round(0.65 * SR))
    t_th = np.arange(n_th) / SR
    thunder = filter_apply(RNG.standard_normal(n_th), 'bandpass', (60.0, 180.0), 2)
    thunder *= (1.0 - np.exp(-t_th / 0.02)) * np.exp(-t_th / 0.18)
    m.add(thunder, 57.6, gain=0.85, pan=0.0, verb=0.05, tag='J16 sag thunder 60-180Hz')
    t_weak = brentq(lambda tt: (4.5 + (1.8 - 4.5) * ease_in_out((tt - 58.5) / 2.0)) - 2.0, 58.5, 60.5)
    m.add(make_thud(85.0, 110.0, dur=0.45), t_weak, gain=0.36, pan=0.15, verb=0.1, tag='J16 SCR meter redline dull tone')

    # J17 61.5255-63.6512: roll bar 30 — 5 paper card flips on appear times pTimes[0..4], 5 light stamp ticks on stamp times pTimes[5..9]; nothing at p14
    base30 = B(30)
    p_times17 = [base30 + p * SIX for p in ROLL_P]
    for i in range(5):
        m.add(make_paper(0.12, seed_shift=30 + i), p_times17[i], gain=0.12, pan=-0.3 + 0.15 * i, verb=0.05, tag='J17 card paper flip')
    for i in range(5):
        m.add(make_wheel_tick(0.07), p_times17[5 + i], gain=0.20, pan=0.15, verb=0.08, tag='J17 light stamp tick')

    # J18 63.6512-67.9024: nose-point tension glide -> bright fifth D4->A4 chord at qUp 64.95 + gentle stable confirm chime
    m.add(make_glide(NOTE['D2'], NOTE['A2'], 1.30, glide_frac=1.0, harmonics=((1, 1.0), (2, 0.25), (3, 0.08)), lpf=500.0, attack=0.15, release=0.12),
          63.65, gain=0.20, pan=0.0, verb=0.15, tag='J18 nose tension glide')
    m.add(make_chime(NOTE['D4'], dur=1.4, lpf=3500.0), 64.95, gain=0.26, pan=-0.1, verb=0.35, tag='J18 reactive D4')
    m.add(make_chime(NOTE['A4'], dur=1.6, lpf=3500.0), 64.95 + 0.03, gain=0.28, pan=0.1, verb=0.4, tag='J18 reactive A4')
    m.add(make_harp(NOTE['D5'], dur=1.0), 65.65, gain=0.13, pan=0.05, verb=0.35, tag='J18 stable confirm')

    # J19 67.9024-72.1537: 5 relay trips at exact corridor trip times + low wind -> 3 rising bronze bell chords D3/F3/A3 at shield times
    m.add(make_pad([NOTE['A2']], 3.0, attack=0.25, release=0.9, harmonics=((1, 1.0), (2, 0.08)), lpf=420.0, detune_cents=6.0),
          68.964, gain=0.09, pan=0.0, verb=0.2, tag='J19 low wind bed')
    for i in range(5):
        trip_t = 69.495 + i * (1.063 / 5.0)
        m.add(make_relay(), trip_t, gain=0.28, pan=-0.2 + 0.1 * i, verb=0.12, tag='J19 relay trip')
    for t_s, note in [(70.558, 'D3'), (70.85, 'F3'), (71.14, 'A3')]:
        m.add(make_chime(NOTE[note], dur=1.8, lpf=3500.0), t_s, gain=0.26, pan=0.0, verb=0.45, tag=f'J19 shield bell {note}')
        m.add(make_harp(NOTE[note] * 2, dur=1.2), t_s, gain=0.10, pan=0.0, verb=0.4, tag='J19 shield bell octave')

    # J20 72.1537-76.405: distant low D2 drone + slight space wind fading into interlude
    m.add(make_pad([NOTE['D2'], NOTE['A2']], 4.0, attack=1.0, release=1.2, harmonics=((1, 1.0), (2, 0.12)), lpf=300.0, detune_cents=2.0),
          72.2, gain=0.20, pan=0.0, verb=0.3, tag='J20 D2 distant drone')
    m.add(make_whoosh(72.4, 74.8, 76.3, 140.0, 320.0, seed_off=20), 72.4, gain=0.10, pan=0.0, tag='J20 space wind')

    # J21 76.405-80.6562: camera pan whoosh peaking 76.405 + Quebec D3 & US A3 bass plucks (76.405, 78.531) + dashed frame pop 79.594
    m.add(make_whoosh(76.05, 76.405, 77.05, 180.0, 850.0, seed_off=21), 76.05, gain=0.32, pan=0.0, tag='J21 pan whoosh')
    m.add(make_harp(NOTE['D3'], dur=1.5), 76.405, gain=0.28, pan=0.2, verb=0.3, tag='J21 Quebec D3 pluck')
    m.add(make_harp(NOTE['A3'], dur=1.5), 78.531, gain=0.28, pan=-0.2, verb=0.3, tag='J21 US A3 pluck')
    m.add(make_marimba(NOTE['A4']), 79.594, gain=0.20, pan=-0.1, verb=0.3, tag='J21 dashed box pop')

    # J22 80.6562-84.9075: trunk bass pluck crescendo (80.656->81.719) -> 82.782 cello slide to D2 -> 3 wheel counter ticks in 83.313..84.313 fade
    m.add(make_harp(NOTE['D3'], dur=1.4), 80.656, gain=0.26, pan=0.0, verb=0.25, tag='J22 trunk pluck start')
    m.add(make_harp(NOTE['D3'], dur=1.4), 81.7188, gain=0.20, pan=0.0, verb=0.25, tag='J22 trunk pluck swell')
    m.add(make_glide(NOTE['A3'], NOTE['D2'], 1.55, glide_frac=0.72, harmonics=((1, 1.0), (2, 0.42), (3, 0.2), (4, 0.08)), lpf=520.0, attack=0.04, release=0.45),
          82.782, gain=0.26, pan=0.0, verb=0.2, tag='J22 cello glide to D2')
    for i, t_c in enumerate([83.313, 83.5787, 83.8444]):
        m.add(make_wheel_tick(0.06), t_c, gain=0.20, pan=0.12, verb=0.08, tag='J22 voltage counter wheel tick')

    # J23 84.9075-89.1587: 4 trunk reveal chimes D4 F4 G4 A4 at code reveals -> 87.033 F3 confirm tone + light stamp
    for t_r, note, pan in [(84.908, 'D4', -0.28), (85.30, 'F4', -0.1), (85.65, 'G4', 0.1), (85.97, 'A4', 0.28)]:
        m.add(make_chime(NOTE[note], dur=1.3, lpf=3500.0), t_r, gain=0.25, pan=pan, verb=0.35, tag=f'J23 trunk chime {note}')
    m.add(make_paper(0.14, seed_shift=55), 85.6, gain=0.09, pan=0.0, verb=0.08, tag='J23 fan card light tick')
    m.add(make_harp(NOTE['F3'], dur=1.2), 87.033, gain=0.26, pan=0.0, verb=0.25, tag='J23 F3 soft confirm')
    m.add(make_wheel_tick(0.07), 87.033, gain=0.16, pan=0.05, verb=0.08, tag='J23 light stamp tick')

    # J24 89.1587-93.41: ledger page turn at 89.6 + thick book close at 92.2 -> pure vacuum gap 93.172-93.41
    m.add(make_paper(0.26, seed_shift=24), 89.6, gain=0.12, pan=-0.05, verb=0.1, tag='J24 ledger open page')
    m.add(make_book_close(), 92.2, gain=0.50, pan=0.0, verb=0.08, tag='J24 thick book close 92.2')

    # J25 Drop 2 BOOM 2/3 at 93.4100 + bright D chord pad + subtle map sparkle & plaque pop
    b2 = make_boom('drop2')
    m.boom_count += 1
    m.add(b2, 93.4100, gain=1.0, pan=0.0, verb=0.0, tag='BOOM 2 Drop2')
    m.add(make_pad([NOTE['D3'], NOTE['A3'], NOTE['D4'], NOTE['F4'], NOTE['A4']], 2.8, attack=0.03, release=2.0,
                   harmonics=((1, 1.0), (2, 0.2), (3, 0.07)), lpf=3500.0, detune_cents=3.5),
          93.4100, gain=0.25, pan=0.0, verb=0.45, tag='J25 D chord pad')
    m.add(make_chime(NOTE['A4'], dur=1.2), 93.5 + BEAT, gain=0.11, pan=-0.2, verb=0.4, tag='J25 map sparkle 1')
    m.add(make_chime(NOTE['D5'], dur=1.2), 93.5 + 2 * BEAT, gain=0.10, pan=0.2, verb=0.4, tag='J25 map sparkle 2')
    m.add(make_marimba(NOTE['D4']), 95.536, gain=0.20, pan=0.0, verb=0.25, tag='J25 plaque pop D4')
    m.add(make_marimba(NOTE['A4']), 95.536 + 0.02, gain=0.16, pan=0.1, verb=0.25, tag='J25 plaque pop A4')

    # J26 97.6613-101.9125: three soft thuds at card code t0s + tiny current air shimmer
    for t_c, pan in [(98.724, -0.26), (99.787, 0.0), (100.850, 0.26)]:
        m.add(make_thud(84.0, 132.0, dur=0.4, woody=False), t_c, gain=0.44, pan=pan * 0.4, verb=0.1, tag='J26 data card thud')
    m.add(make_whoosh(98.0, 99.8, 101.7, 500.0, 1600.0, seed_off=26), 98.0, gain=0.08, pan=0.0, tag='J26 current air shimmer')

    # J27 101.9125-106.1638: odometer ticks every other beat during mileage run + metallic lock D4+A4 at B(50)=104.0382
    t_km0, t_km1 = 101.9125, B(50)
    for k in [0, 2, 4]:
        t_tick = t_km0 + k * BEAT
        if t_tick < t_km1 - 0.05:
            m.add(make_wheel_tick(0.06), t_tick, gain=0.20, pan=0.0, verb=0.08, tag='J27 mileage tick')
    m.add(make_chime(NOTE['D4'], dur=1.5), t_km1, gain=0.26, pan=-0.08, verb=0.35, tag='J27 lock D4')
    m.add(make_chime(NOTE['A4'], dur=1.5), t_km1 + 0.008, gain=0.26, pan=0.08, verb=0.35, tag='J27 lock A4')
    m.add(make_latch(0.12), t_km1, gain=0.22, pan=0.0, verb=0.1, tag='J27 metallic lock click')

    # J28 106.1638-110.4151: 6-inch thyristor soft pop + roll 11 valve module metal latches (lowpass 4kHz) on ROLL_P from B(52)=108.2894
    m.add(make_marimba(NOTE['D4']), 106.1638, gain=0.22, pan=0.0, verb=0.25, tag='J28 thyristor pop')
    roll52 = B(52)
    for k, p in enumerate(ROLL_P):
        t_place = roll52 + p * SIX
        m.add(make_latch(), t_place, gain=0.20, pan=-0.12 + 0.024 * k, verb=0.08, tag='J28 valve module latch')

    # J29 BOOM 3/3 at 110.4151: D1 impact + breaker trip thud -> 2s frequency dive glide decaying smoothly (clean hard cut, no click/pop)
    b3 = make_boom('j29')
    m.boom_count += 1
    m.add(b3, 110.4151, gain=1.0, pan=0.0, verb=0.0, tag='BOOM 3 J29 bipolar block')
    m.add(make_glide(NOTE['D3'] * 1.5, NOTE['D2'], 2.4, glide_frac=0.85, harmonics=((1, 1.0), (2, 0.28), (3, 0.1)), lpf=450.0, attack=0.035, release=1.1),
          110.4151 + 0.05, gain=0.20, pan=0.0, verb=0.18, tag='J29 frequency plunge glide ~2s')

    # J30 114.6663-118.9176: low tension drone fading + long soft rising whoosh 114.7-118.6 leading to bar57 downbeat 118.9176
    m.add(make_pad([NOTE['D2'], NOTE['F2']], 2.5, attack=0.2, release=1.8, harmonics=((1, 1.0), (2, 0.1)), lpf=280.0, detune_cents=3.0),
          114.68, gain=0.18, pan=0.0, verb=0.15, tag='J30 low tension drone fade')
    m.add(make_whoosh(114.75, 118.60, 118.95, 160.0, 980.0, seed_off=30), 114.75, gain=0.34, pan=0.0, tag='J30 long rising whoosh')

    # J31 118.9176-123.1689: thick book page turn 120.4 + highlighter 0.4s brush at 121.2 + fifth bass resonance D2+A2 at 122.0 shield lock
    m.add(make_paper(0.34, seed_shift=31), 120.4, gain=0.16, pan=0.0, verb=0.1, tag='J31 book page turn')
    m.add(make_brush(0.4), 121.2, gain=0.11, pan=0.1, verb=0.05, tag='J31 highlighter 0.4s brush')
    m.add(make_pad([NOTE['D2'], NOTE['A2'], NOTE['D3']], 1.12, attack=0.03, release=0.65, harmonics=((1, 1.0), (2, 0.22), (3, 0.06)), lpf=600.0, detune_cents=2.0),
          122.0, gain=0.32, pan=0.0, verb=0.3, tag='J31 shield fifth resonance')
    m.add(make_thud(75.0, 110.0, dur=0.4), 122.0, gain=0.28, pan=0.0, verb=0.1, tag='J31 shield seat thud')

    # J32 123.1689-127.4201: underground low resonance + ground current fine flow (<2kHz) + transformer core hum D2 & 146.8Hz harmonic
    m.add(make_pad([NOTE['D2']], 3.9, attack=0.5, release=0.7, harmonics=((1, 1.0), (2, 0.2)), lpf=220.0, detune_cents=1.5),
          123.25, gain=0.18, pan=0.0, verb=0.2, tag='J32 underground resonance')
    cur_n = int(round(3.4 * SR))
    cur_t = np.arange(cur_n) / SR
    cur_noise = filter_apply(RNG.standard_normal(cur_n), 'lowpass', 2000.0, 2)
    cur_noise = filter_apply(cur_noise, 'highpass', 220.0, 2)
    cur_mod = 0.7 + 0.3 * np.sin(2 * np.pi * 3.2 * cur_t)
    cur_env = raised_attack(cur_n, 0.4) * cosine_tail(cur_n, 0.6) * cur_mod
    m.add(cur_noise * cur_env, 123.4, gain=0.065, pan=0.0, verb=0.1, tag='J32 ground current flow <2kHz')
    hum_n = int(round(2.05 * SR))
    hum_t = np.arange(hum_n) / SR
    core_hum = (np.sin(2 * np.pi * NOTE['D2'] * hum_t) + 0.8 * np.sin(2 * np.pi * 146.8 * hum_t)
                + 0.25 * np.sin(2 * np.pi * 220.2 * hum_t))
    core_hum = filter_apply(core_hum, 'lowpass', 480.0, 2)
    core_hum *= raised_attack(hum_n, 0.35) * cosine_tail(hum_n, 0.55)
    m.add(core_hum, B(60), gain=0.20, pan=0.0, verb=0.15, tag='J32 transformer core hum 146.8Hz')

    # J33 127.4201-131.6714: pentatonic arpeggio density increasing & tapering into sine chord at bar62 129.5457
    notes33 = ['D4', 'F4', 'G4', 'A4', 'C5']
    t_ar = 127.4201
    idx_ar = 0
    while t_ar < 129.50:
        note = notes33[idx_ar % 5]
        fade_vel = 1.0 - 0.45 * ((t_ar - 127.4201) / 2.08)
        m.add(make_marimba(NOTE[note], dur=0.4), t_ar, gain=0.19 * fade_vel, pan=(-0.2 + 0.1 * (idx_ar % 5)), verb=0.3, tag='J33 pentatonic arpeggio')
        step = BEAT / 2.0 if t_ar < 128.48 else SIX
        t_ar += step
        idx_ar += 1
    m.add(make_chime(NOTE['D4'], dur=2.0, lpf=3500.0), B(62), gain=0.26, pan=-0.1, verb=0.4, tag='J33 sine glass chord D4')
    m.add(make_chime(NOTE['A4'], dur=2.0, lpf=3500.0), B(62) + 0.01, gain=0.24, pan=0.1, verb=0.4, tag='J33 sine glass chord A4')
    m.add(make_pad([NOTE['D3'], NOTE['A3']], 1.85, attack=0.05, release=0.8, harmonics=((1, 1.0), (2, 0.12)), lpf=900.0, detune_cents=0.0),
          B(62), gain=0.14, pan=0.0, verb=0.2, tag='J33 pure sine sustain')

    # J34 131.6714-135.9226: left voltage jitter noise quickly fading + warm pure fifth (D3+A3, A3 prominent) soft organ at 131.7
    jit_n = int(round(1.4 * SR))
    jit_t = np.arange(jit_n) / SR
    jit_noise = filter_apply(RNG.standard_normal(jit_n), 'bandpass', (300.0, 1600.0), 2)
    jit_am = 0.5 + 0.5 * np.sin(2 * np.pi * 23.0 * jit_t) * np.sin(2 * np.pi * 13.0 * jit_t)
    jit_env = np.exp(-jit_t / 0.42) * raised_attack(jit_n, 0.02) * cosine_tail(jit_n, 0.3)
    m.add(jit_noise * jit_am * jit_env, 131.6714, gain=0.11, pan=-0.3, verb=0.05, tag='J34 left voltage jitter decay')
    m.add(make_pad([NOTE['A3'], NOTE['D3']], 3.75, attack=0.35, release=1.1,
                   harmonics=((1, 1.0), (2, 0.28), (3, 0.12)), lpf=1600.0, detune_cents=2.5),
          131.7, gain=0.22, pan=0.08, verb=0.3, tag='J34 warm pure fifth A3 organ')

    # J35 135.9226-140.1739: 4 harp stars F4 A4 C5 D5 at exact code star times; NO roll SFX; warm D4+A4 chord at 139.908
    for t_s, note, pan in [(135.923, 'F4', -0.24), (136.454, 'A4', -0.08), (136.985, 'C5', 0.08), (137.517, 'D5', 0.24)]:
        m.add(make_harp(NOTE[note], dur=1.5), t_s, gain=0.32, pan=pan, verb=0.4, tag=f'J35 star harp {note}')
    m.add(make_harp(NOTE['D4'], dur=1.5), 139.908, gain=0.28, pan=-0.08, verb=0.35, tag='J35 badge D4')
    m.add(make_harp(NOTE['A4'], dur=1.5), 139.908 + 0.01, gain=0.26, pan=0.08, verb=0.35, tag='J35 badge A4')
    m.add(make_thud(88.0, 120.0, dur=0.3), 139.908, gain=0.24, pan=0.0, verb=0.05, tag='J35 badge soft seat')

    # J36 140.1739-144.4252: low bearing creak (lowpassed, gentle) + uneasy low string drone
    cr_n = int(round(3.8 * SR))
    cr_t = np.arange(cr_n) / SR
    f_cr = 195.0 + 12.0 * np.sin(2 * np.pi * 0.65 * cr_t) + 4.0 * np.sin(2 * np.pi * 6.2 * cr_t)
    ph_cr = 2 * np.pi * np.cumsum(f_cr) / SR
    creak = np.sin(ph_cr) + 0.4 * np.sin(2 * ph_cr)
    creak = filter_apply(creak, 'lowpass', 340.0, 2)
    creak_env = raised_attack(cr_n, 0.4) * cosine_tail(cr_n, 0.5) * (0.35 + 0.65 * np.abs(np.sin((cr_t + 0.2) * 5.2 / 2.0)))
    m.add(creak * creak_env, 140.3, gain=0.075, pan=-0.1, verb=0.15, tag='J36 low bearing creak')
    m.add(make_pad([NOTE['D2'], NOTE['F2']], 3.9, attack=0.9, release=0.65, harmonics=((1, 1.0), (2, 0.3), (3, 0.1)), lpf=420.0, detune_cents=5.0),
          140.45, gain=0.18, pan=0.0, verb=0.25, tag='J36 uneasy string drone')

    # J37 144.4252-148.6764: crisp digital lock D3+A3 at 144.975 -> wobble noise following convW to 0 + pure D harmonic bloom
    t_gfm = 144.975
    m.add(make_chime(NOTE['D3'], dur=1.2), t_gfm, gain=0.26, pan=-0.06, verb=0.3, tag='J37 GFM lock D3')
    m.add(make_chime(NOTE['A3'], dur=1.2), t_gfm + 0.006, gain=0.26, pan=0.06, verb=0.3, tag='J37 GFM lock A3')
    w_n = int(round(2.25 * SR))
    w_t = np.arange(w_n) / SR
    w_noise = filter_apply(RNG.standard_normal(w_n), 'bandpass', (400.0, 2200.0), 2)
    conv_w = 1.0 - ease_in_out((w_t + t_gfm - 145.0) / 2.1)
    w_env = (conv_w ** 1.5) * raised_attack(w_n, 0.03) * cosine_tail(w_n, 0.12) * (0.6 + 0.4 * np.sin(2 * np.pi * 19.0 * w_t))
    m.add(w_noise * w_env, t_gfm, gain=0.12, pan=0.0, verb=0.05, tag='J37 wobble noise converging')
    m.add(make_pad([NOTE['D3'], NOTE['A3'], NOTE['D4'], NOTE['A4']], 3.2, attack=1.4, release=0.9,
                   harmonics=((1, 1.0), (2, 0.1)), lpf=2000.0, detune_cents=0.0),
          145.2, gain=0.18, pan=0.0, verb=0.35, tag='J37 pure D harmonic bloom')

    # J38 148.6764-152.9277: tree growth harp arpeggio D-F-A-C in code stagger -> cyan branch chime bloom at 150.2
    tree_notes = [('D4', 148.6764, 0.0), ('F4', 148.9264, -0.22), ('A4', 149.0664, 0.0), ('C5', 149.2064, 0.22), ('D5', 149.3464, 0.1)]
    for note, t_n, pan in tree_notes:
        m.add(make_harp(NOTE[note], dur=1.5), t_n, gain=0.26, pan=pan, verb=0.4, tag=f'J38 branch harp {note}')
    m.add(make_chime(NOTE['D4'], dur=1.9), 150.2, gain=0.23, pan=-0.16, verb=0.4, tag='J38 cyan bloom D4')
    m.add(make_chime(NOTE['F4'], dur=1.9), 150.2 + 0.012, gain=0.20, pan=0.0, verb=0.4, tag='J38 cyan bloom F4')
    m.add(make_chime(NOTE['A4'], dur=1.9), 150.2 + 0.024, gain=0.22, pan=0.16, verb=0.4, tag='J38 cyan bloom A4')
    m.add(make_chime(NOTE['C5'], dur=1.4), 151.4, gain=0.12, pan=0.2, verb=0.4, tag='J38 leaf dot sparkle')

    # J39 152.9277-157.179: 3 panel texture notes (heartbeat / electric pulse tick / water current) -> roll converge -> unified warm heartbeat at lockT=156.9132
    m.add(make_thud(62.0, 95.0, dur=0.35, body_amp=0.8), 152.9277, gain=0.34, pan=-0.25, verb=0.15, tag='J39 panel1 heartbeat')
    m.add(make_gate_spark(0.14), 153.4591, gain=0.13, pan=0.0, verb=0.15, tag='J39 panel2 electric pulse tick')
    m.add(make_whoosh(153.90, 154.15, 154.55, 240.0, 620.0, seed_off=39), 153.90, gain=0.16, pan=0.25, tag='J39 panel3 water current')
    for k, t_b in enumerate([B(74), B(74) + BEAT, B(74) + 2 * BEAT, B(74) + 3 * BEAT]):
        m.add(make_thud(64.0, 92.0, dur=0.28), t_b, gain=0.24 + 0.04 * k, pan=0.0, verb=0.1, tag='J39 converging heartbeat on beat')
    lock39 = 156.9132
    m.add(make_thud(58.0, 96.0, dur=0.42, body_amp=1.1), lock39, gain=0.48, pan=0.0, verb=0.1, tag='J39 unified warm heartbeat')
    m.add(make_pad([NOTE['D3'], NOTE['A3'], NOTE['D4']], 0.26, attack=0.015, release=0.16, harmonics=((1, 1.0), (2, 0.2)), lpf=1200.0, detune_cents=1.5),
          lock39, gain=0.22, pan=0.0, verb=0.3, tag='J39 unified warm chord short')

    # J40: intentionally no new SFX events

    assert m.boom_count == 3, f'Expected exactly 3 booms, got {m.boom_count}'
    out = m.finalize()
    meta = {
        'boom_count': m.boom_count,
        'boom_times_s': BOOM_TIMES,
        'event_count': len(m.events_log),
        'events': m.events_log,
    }
    return out, meta


def measure_ebur128(path):
    p = subprocess.run(
        ['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
        capture_output=True, text=True, encoding='utf-8', errors='replace', check=True,
    )
    err = p.stderr
    summary = err[err.rfind('Summary:'):]
    m_i = re.search(r'Integrated loudness:\s*\n\s*I:\s*(-?\d+\.\d+)\s*LUFS', summary)
    m_tp = re.search(r'True peak:\s*\n\s*Peak:\s*(-?\d+\.\d+)\s*dBFS', summary)
    m_lra = re.search(r'Loudness range:\s*\n\s*LRA:\s*(-?\d+\.\d+)\s*LU', summary)
    return {
        'I_LUFS': float(m_i.group(1)) if m_i else None,
        'TP_dBTP': float(m_tp.group(1)) if m_tp else None,
        'LRA_LU': float(m_lra.group(1)) if m_lra else None,
    }


def decode_pcm_float(path, sr=SR):
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(sr), '-']
    raw = subprocess.check_output(cmd)
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    return x


def run_limiter_file(in_path, out_path, extra_pre_af=None, subtype='PCM_24'):
    if extra_pre_af:
        af = f'{extra_pre_af},{LIMITER_AF}'
    else:
        af = LIMITER_AF
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(in_path), '-af', af,
        '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le' if subtype == 'PCM_24' else 'pcm_f32le', str(out_path),
    ], check=True)
    x, _ = sf.read(str(out_path), dtype='float64')
    return x.T


def window_stats(x, t0, t1):
    seg = x[:, int(round(t0 * SR)):int(round(t1 * SR))]
    max_abs = float(np.max(np.abs(seg))) if seg.size else 0.0
    rms = float(np.sqrt(np.mean(seg ** 2))) if seg.size else 0.0
    return {
        'max_abs': max_abs,
        'max_dbfs': 20.0 * math.log10(max_abs + 1e-15),
        'rms_dbfs': 20.0 * math.log10(rms + 1e-15),
    }


def main():
    audio_dir = ROOT / 'audio'
    audio_dir.mkdir(parents=True, exist_ok=True)
    build_dir = ROOT / 'build'
    build_dir.mkdir(parents=True, exist_ok=True)

    print('Synthesizing pure SFX track...', flush=True)
    raw_sfx, meta = build_events()
    raw_path = build_dir / 'sfx_raw_float.wav'
    sf.write(str(raw_path), raw_sfx.T, SR, subtype='FLOAT')

    # Decode BGM and measure its loudness
    bgm_path = ROOT / 'assets' / 'bgm' / 'we-never.mp3'
    bgm_decoded = decode_pcm_float(bgm_path)
    print(f'BGM decoded samples: {bgm_decoded.shape[1]} ({bgm_decoded.shape[1]/SR:.6f}s), target N={N}', flush=True)
    bgm = np.zeros((2, N), dtype=np.float64)
    n_copy = min(N, bgm_decoded.shape[1])
    bgm[:, :n_copy] = bgm_decoded[:, :n_copy]
    bgm_wav = build_dir / 'bgm_decoded_48k.wav'
    sf.write(str(bgm_wav), bgm.T, SR, subtype='FLOAT')
    bgm_ebu = measure_ebur128(bgm_wav)
    print('BGM ebur128:', bgm_ebu, flush=True)

    # Calibrate SFX bus loudness to sit ~6 dB below BGM (Integrated LUFS difference)
    raw_ebu = measure_ebur128(raw_path)
    target_sfx_lufs = bgm_ebu['I_LUFS'] - SFX_REL_BELOW_BGM_DB
    sfx_cal_gain_db = target_sfx_lufs - raw_ebu['I_LUFS']
    print(f'Raw SFX I={raw_ebu["I_LUFS"]} LUFS; calibrating by {sfx_cal_gain_db:+.2f} dB to {target_sfx_lufs:.2f} LUFS (~{SFX_REL_BELOW_BGM_DB} dB below BGM)', flush=True)
    cal_float_path = build_dir / 'sfx_calibrated_float.wav'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(raw_path),
        '-af', f'volume={sfx_cal_gain_db:.4f}dB', '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', str(cal_float_path),
    ], check=True)

    # Pure SFX track through alimiter limit=0.871 (-1.2 dBFS)
    sfx_pure_path = audio_dir / 'sfx_pure_track.wav'
    sfx_pure = run_limiter_file(cal_float_path, sfx_pure_path)
    sfx_pure_ebu = measure_ebur128(sfx_pure_path)
    print('Pure SFX track (post alimiter) ebur128:', sfx_pure_ebu, flush=True)

    # SFX-only export track per project audio_spec.dual_export: +4 dB then independent alimiter limit=0.871
    sfx_plus4_path = audio_dir / 'sfx_only_plus4.wav'
    sfx_plus4 = run_limiter_file(sfx_pure_path, sfx_plus4_path, extra_pre_af='volume=4dB')
    sfx_plus4_ebu = measure_ebur128(sfx_plus4_path)
    print('SFX only +4dB track (post independent alimiter) ebur128:', sfx_plus4_ebu, flush=True)

    # BGM continuous from 0.000s with linear micro fade only in final 0.695s (159.2 -> 159.895)
    bgm_faded = bgm.copy()
    i_fo0 = int(round(159.2 * SR))
    i_fo1 = N
    bgm_faded[:, i_fo0:i_fo1] *= np.linspace(1.0, 0.0, i_fo1 - i_fo0)[None, :]

    # Mix = BGM + pure SFX track, single static gain to target LUFS, then alimiter limit=0.871 (no dynamic loudnorm)
    premix_path = build_dir / 'premix_with_bgm_float.wav'
    sf.write(str(premix_path), (bgm_faded + sfx_pure).T, SR, subtype='FLOAT')
    mix_master_path = audio_dir / 'mix_with_bgm_master.wav'

    g_db = TARGET_MIX_LUFS - (measure_ebur128(premix_path)['I_LUFS'] or TARGET_MIX_LUFS)
    mix_ebu = None
    mix_arr = None
    for it in range(6):
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-i', str(premix_path),
            '-af', f'volume={g_db:.4f}dB,{LIMITER_AF}',
            '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le', str(mix_master_path),
        ], check=True)
        mix_ebu = measure_ebur128(mix_master_path)
        mix_arr, _ = sf.read(str(mix_master_path), dtype='float64')
        mix_arr = mix_arr.T
        tp = mix_ebu['TP_dBTP']
        I = mix_ebu['I_LUFS']
        print(f'Mix iteration {it+1}: static gain {g_db:+.3f} dB -> I={I} LUFS, TP={tp} dBTP', flush=True)
        if -14.85 <= I <= -14.05 and tp <= -1.08:
            break
        adj_I = TARGET_MIX_LUFS - I
        adj = min(adj_I, -(tp - (-1.08))) if tp > -1.08 else adj_I
        g_db += adj

    def gap_report(x, label):
        return {
            'label': label,
            'gap1_16.75_window_[16.70,16.86]': window_stats(x, 16.70, 16.86),
            'gap1_full_visual_[16.626,16.8873]': window_stats(x, 16.626, 16.88729),
            'gap2_93.29_window_[93.22,93.38]': window_stats(x, 93.22, 93.38),
            'gap2_full_visual_[93.172,93.41]': window_stats(x, 93.172, 93.4099),
        }

    def j29_report(x):
        # Check sample continuity & absence of clicks/abrupt steps around J29 hard cut onset 110.4151
        seg = x[:, int(round(110.38 * SR)):int(round(113.3 * SR))]
        diffs = np.abs(np.diff(seg, axis=1))
        near = x[:, int(round((110.4151 - 0.002) * SR)):int(round((110.4151 + 0.002) * SR))]
        near_steps = np.abs(np.diff(near, axis=1)).max()
        return {
            'window_[110.38,113.3]_max_sample': window_stats(x, 110.38, 113.3)['max_abs'],
            'window_max_sample_to_sample_step': float(diffs.max()),
            'onset_±2ms_max_sample_step': float(near_steps),
        }

    report = {
        'sr': SR,
        'duration_s': DUR,
        'samples': N,
        'bgm_ebur128': bgm_ebu,
        'sfx_calibration_gain_db': sfx_cal_gain_db,
        'target_sfx_lufs': target_sfx_lufs,
        'sfx_rel_bgm_db_measured': round(sfx_pure_ebu['I_LUFS'] - bgm_ebu['I_LUFS'], 3),
        'limiter_filter': LIMITER_AF,
        'files': {},
        'boom_meta': {k: meta[k] for k in ['boom_count', 'boom_times_s', 'event_count']},
        'j29_sfx_only_plus4': j29_report(sfx_plus4),
        'j29_sfx_pure': j29_report(sfx_pure),
    }

    for label, path, arr in [
        ('sfx_pure_track.wav', sfx_pure_path, sfx_pure),
        ('sfx_only_plus4.wav', sfx_plus4_path, sfx_plus4),
        ('mix_with_bgm_master.wav', mix_master_path, mix_arr),
    ]:
        ebu = measure_ebur128(path)
        report['files'][label] = {
            'path': str(path),
            'ebur128_wav': ebu,
            'sample_peak_abs': float(np.max(np.abs(arr))),
            'sample_peak_dbfs': 20.0 * math.log10(float(np.max(np.abs(arr))) + 1e-15),
            'gaps': gap_report(arr, label),
            'j29': j29_report(arr),
        }

    # Hard assertions on pure SFX tracks' silent vacuum gaps and limiter ceiling
    for label in ['sfx_pure_track.wav', 'sfx_only_plus4.wav']:
        info = report['files'][label]
        assert info['sample_peak_abs'] <= 0.8715, f"{label} sample peak exceeds 0.871: {info['sample_peak_abs']}"
        for gk in ['gap1_16.75_window_[16.70,16.86]', 'gap1_full_visual_[16.626,16.8873]',
                   'gap2_93.29_window_[93.22,93.38]', 'gap2_full_visual_[93.172,93.41]']:
            mx = info['gaps'][gk]['max_abs']
            assert mx < 1e-4, f'{label} gap {gk} not clean: max_abs={mx}'
        assert info['ebur128_wav']['TP_dBTP'] <= -1.0, f"{label} TP too high: {info['ebur128_wav']['TP_dBTP']}"

    assert report['files']['mix_with_bgm_master.wav']['sample_peak_abs'] <= 0.8715
    assert report['files']['mix_with_bgm_master.wav']['ebur128_wav']['TP_dBTP'] <= -1.0

    (audio_dir / 'audio_qc_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print('Wrote audio QC report:', audio_dir / 'audio_qc_report.json', flush=True)
    print(json.dumps({k: v['ebur128_wav'] for k, v in report['files'].items()}, ensure_ascii=False, indent=2), flush=True)


if __name__ == '__main__':
    main()
