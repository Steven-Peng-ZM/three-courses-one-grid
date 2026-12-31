import importlib.util
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent

spec = importlib.util.spec_from_file_location('build_audio_v1_mod', ROOT / 'tools' / 'build_audio.py')
ba = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ba)

SR = ba.SR
N = ba.N
DUR = ba.DUR
LIMITER_AF = 'alimiter=limit=0.871:level=false:latency=true:attack=5:release=60'
TARGET_MIX_LUFS = -14.5


def raised_attack(n, attack_s):
    return ba.raised_attack(n, attack_s)


def cosine_tail(n, tail_s):
    return ba.cosine_tail(n, tail_s)


def cosine_down(n):
    return 0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, n)))


def cosine_up(n):
    return 0.5 * (1.0 - np.cos(np.pi * np.linspace(0.0, 1.0, n)))


def add_dry(mix, sig, t_onset, gain=1.0):
    i0 = int(round(t_onset * SR))
    n = min(len(sig), N - i0)
    if i0 < 0 or n <= 0:
        return
    mix[0, i0:i0 + n] += sig[:n] * gain
    mix[1, i0:i0 + n] += sig[:n] * gain


def make_breaker_clack(dur=0.24):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(290415)
    snap = signal.sosfilt(signal.butter(2, (480.0 / (SR / 2), 1900.0 / (SR / 2)), btype='bandpass', output='sos'), rng.standard_normal(n))
    snap *= np.exp(-t / 0.011) * 0.7
    body = np.sin(2 * np.pi * 128.0 * t) * np.exp(-t / 0.028) * 0.55
    ring = np.sin(2 * np.pi * 620.0 * t) * np.exp(-t / 0.018) * 0.08
    sig = snap + body + ring
    sig = ba.filter_apply(sig, 'lowpass', 2400.0, 2)
    sig *= raised_attack(n, 0.002) * cosine_tail(n, 0.05)
    return sig


def clean_sfx_tail_and_gaps(mix):
    mix = mix.copy()
    sos_hp = signal.butter(2, 20.0 / (SR / 2.0), btype='highpass', output='sos')
    mix[0] = signal.sosfilt(sos_hp, mix[0])
    mix[1] = signal.sosfilt(sos_hp, mix[1])
    mix *= raised_attack(N, 0.02)[None, :]

    i_f1a = int(round((16.615 - 0.012) * SR))
    i_f1b = int(round(16.615 * SR))
    mix[:, i_f1a:i_f1b] *= cosine_down(i_f1b - i_f1a)[None, :]
    i_drop1 = int(round(16.8873 * SR))
    mix[:, i_f1b:i_drop1] = 0.0

    i_f2a = int(round((93.120 - 0.020) * SR))
    i_f2b = int(round(93.120 * SR))
    mix[:, i_f2a:i_f2b] *= cosine_down(i_f2b - i_f2a)[None, :]
    i_drop2 = int(round(93.4100 * SR))
    mix[:, i_f2b:i_drop2] = 0.0

    i_j40a = int(round(157.05 * SR))
    i_j40b = int(round(157.20 * SR))
    mix[:, i_j40a:i_j40b] *= cosine_down(i_j40b - i_j40a)[None, :]
    mix[:, i_j40b:] = 0.0
    return mix


def apply_bgm_lowmid_ducking_and_gaps(bgm):
    # Zero-phase-equivalent complementary band split: low = <450Hz band, high = bgm - low
    sos_lp = signal.butter(4, 450.0 / (SR / 2.0), btype='lowpass', output='sos')
    low = signal.sosfilt(sos_lp, bgm, axis=1)
    high = bgm - low

    duck_db = np.zeros(N, dtype=np.float64)

    def window_env(t0, t1, t2, t3, depth):
        # t0..t1 cosine attack 0->depth, t1..t2 hold depth, t2..t3 cosine release depth->0
        a0, a1, a2, a3 = [int(round(x * SR)) for x in (t0, t1, t2, t3)]
        a1, a2 = max(a0, a1), max(a1, a2)
        a3 = max(a2, a3)
        if a1 > a0:
            duck_db[a0:a1] += depth * 0.5 * (1.0 - np.cos(np.pi * np.arange(a1 - a0) / (a1 - a0)))
        if a2 > a1:
            duck_db[a1:a2] += depth
        if a3 > a2:
            duck_db[a2:a3] += depth * 0.5 * (1.0 + np.cos(np.pi * np.arange(a3 - a2) / (a3 - a2)))

    # 1) J04 boundary crack / stamp thuds at 10.5104, 11.5732, 12.6360 (-1.8 dB low-mid duck)
    for t_on in [10.5104, 11.5732, 12.6360]:
        window_env(t_on - 0.020, t_on, t_on + 0.100, t_on + 0.320, -1.8)

    # 2) J10 gate pulse trigger at 34.955 (-1.8 dB) and main conduction at 36.018 (-1.5 dB)
    window_env(34.955 - 0.020, 34.955, 35.100, 35.380, -1.8)
    window_env(36.018 - 0.020, 36.018, 36.140, 36.400, -1.5)

    # 3) J28 valve tower module placement roll (B(52)=108.2894 .. last latch 110.1493): -1.8 dB low-mid plateau, released before J29
    window_env(108.254, 108.2894, 110.180, 110.370, -1.8)

    # 4) J29 bipolar block hard cut at 110.4151: -2.0 dB transient low-mid duck
    window_env(110.4151 - 0.020, 110.4151, 110.570, 110.950, -2.0)

    g = (10.0 ** (duck_db / 20.0))[None, :]
    bgm_out = low * g + high

    # Clean silence gaps on BGM itself (remove BGM tail & noise floor to exact digital zero in vacuum intervals)
    # Gap 1: visual blackout [16.626, 16.8873) — fade out by 16.624, exact zero until Drop1 16.8873, 2ms fade-in from 0
    f1a, f1b = int(round(16.600 * SR)), int(round(16.624 * SR))
    bgm_out[:, f1a:f1b] *= cosine_down(f1b - f1a)[None, :]
    i_d1 = int(round(16.8873 * SR))
    bgm_out[:, f1b:i_d1] = 0.0
    f1c = int(round(16.8893 * SR))
    bgm_out[:, i_d1:f1c] *= cosine_up(f1c - i_d1)[None, :]

    # Gap 2: visual blackout [93.172, 93.4100) — fade out by 93.170, exact zero until Drop2 93.4100, 2ms fade-in from 0
    f2a, f2b = int(round(93.148 * SR)), int(round(93.170 * SR))
    bgm_out[:, f2a:f2b] *= cosine_down(f2b - f2a)[None, :]
    i_d2 = int(round(93.4100 * SR))
    bgm_out[:, f2b:i_d2] = 0.0
    f2c = int(round(93.4120 * SR))
    bgm_out[:, i_d2:f2c] *= cosine_up(f2c - i_d2)[None, :]

    # End linear micro fade 159.2 -> 159.895 per spec
    i_fo = int(round(159.2 * SR))
    bgm_out[:, i_fo:N] *= np.linspace(1.0, 0.0, N - i_fo)[None, :]

    return bgm_out, duck_db


def aac_roundtrip_ebu(wav_path, tag):
    bdir = ROOT / 'build' / 'v2'
    bdir.mkdir(parents=True, exist_ok=True)
    m4a = bdir / f'preview_{tag}.m4a'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(wav_path), '-c:a', 'aac', '-b:a', '256k', '-ar', str(SR), '-ac', '2', str(m4a),
    ], check=True)
    return ba.measure_ebur128(m4a), m4a


def main():
    audio_dir = ROOT / 'audio'
    bdir = ROOT / 'build' / 'v2'
    bdir.mkdir(parents=True, exist_ok=True)

    # 1. Base v1-style SFX events + additive clarity layers at the 4 physical action points
    base_sfx, meta = ba.build_events()
    sfx = base_sfx.copy()

    # J04 boundary stamps: extra warm low-mid punch body (no harsh highs)
    for t_on in [10.5104, 11.5732, 12.6360]:
        add_dry(sfx, ba.make_thud(88.0, 145.0, dur=0.45, woody=True, body_amp=1.1), t_on, gain=0.26)

    # J10 gate pulse spark: add clean F5 glass harmonic body for cut-through clarity (still far below boom peaks)
    add_dry(sfx, ba.make_chime(ba.NOTE['F5'], dur=0.55, lpf=3500.0), 34.955, gain=0.22)
    add_dry(sfx, ba.make_conduction(), 36.018, gain=0.12)

    # J28 valve module placement latches: boost mechanical latch presence on all 11 roll placement times
    roll52 = ba.B(52)
    for p in ba.ROLL_P:
        t_l = roll52 + p * ba.SIX
        add_dry(sfx, ba.make_latch(), t_l, gain=0.14)

    # J29 bipolar block hard cut: add breaker contactor clack + heavy mechanical seat (smooth 2ms attack, zero click)
    add_dry(sfx, make_breaker_clack(), 110.4151, gain=0.22)
    add_dry(sfx, ba.make_thud(72.0, 125.0, dur=0.5), 110.4151, gain=0.22)

    sfx_clean = clean_sfx_tail_and_gaps(sfx)
    raw_v2_path = bdir / 'sfx_raw_v2_float.wav'
    sf.write(str(raw_v2_path), sfx_clean.T, SR, subtype='FLOAT')

    # 2. BGM decode, low-mid ducking & clean silence gaps
    bgm_dec = ba.decode_pcm_float(ROOT / 'assets' / 'bgm' / 'we-never.mp3')
    bgm = np.zeros((2, N), dtype=np.float64)
    n_copy = min(N, bgm_dec.shape[1])
    bgm[:, :n_copy] = bgm_dec[:, :n_copy]
    bgm_orig_wav = bdir / 'bgm_orig_decoded.wav'
    sf.write(str(bgm_orig_wav), bgm.T, SR, subtype='FLOAT')
    bgm_orig_ebu = ba.measure_ebur128(bgm_orig_wav)

    bgm_v2, duck_db = apply_bgm_lowmid_ducking_and_gaps(bgm)
    bgm_v2_wav = audio_dir / 'bgm_clean_ducked_v2.wav'
    sf.write(str(bgm_v2_wav), bgm_v2.T, SR, subtype='FLOAT')
    bgm_v2_ebu = ba.measure_ebur128(bgm_v2_wav)

    # Calibrate SFX bus to sit ~6 dB below original BGM loudness
    raw_v2_ebu = ba.measure_ebur128(raw_v2_path)
    target_sfx_lufs = bgm_orig_ebu['I_LUFS'] - 6.0
    sfx_cal_db = target_sfx_lufs - raw_v2_ebu['I_LUFS']
    cal_path = bdir / 'sfx_cal_v2_float.wav'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(raw_v2_path), '-af', f'volume={sfx_cal_db:.4f}dB',
        '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', str(cal_path),
    ], check=True)

    # Pure SFX track through alimiter limit=0.871 (-1.2 dBFS)
    sfx_pure_v2_path = audio_dir / 'sfx_pure_track_v2.wav'
    ba.run_limiter_file(cal_path, sfx_pure_v2_path)
    sfx_pure_v2_ebu = ba.measure_ebur128(sfx_pure_v2_path)

    # SFX-only +4dB export track: keep exact +4.0 dB boost, 4x-oversampled true-peak pre-limiter (inner limit=0.83)
    # + final required sample-peak alimiter at limit=0.871 (-1.2 dBFS). Ensures TP <= -1.2 dBTP even after AAC.
    sfx_plus_v2_path = audio_dir / 'sfx_only_plus4_v2.wav'
    boost_db = 4.0
    os_chain_sfx = 'aresample=192000,alimiter=limit=0.83:level=false:latency=true:attack=3:release=60,aresample=48000'
    chain_sfx = f'volume={boost_db:.3f}dB,{os_chain_sfx},{LIMITER_AF}'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(sfx_pure_v2_path), '-af', chain_sfx,
        '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le', str(sfx_plus_v2_path),
    ], check=True)
    sfx_plus_ebu = ba.measure_ebur128(sfx_plus_v2_path)
    sfx_plus_aac_ebu, _ = aac_roundtrip_ebu(sfx_plus_v2_path, 'sfx_plus')
    sfx_plus_arr, _ = sf.read(str(sfx_plus_v2_path), dtype='float64')
    sfx_plus_arr = sfx_plus_arr.T
    sfx_pure_arr, _ = sf.read(str(sfx_pure_v2_path), dtype='float64')
    sfx_pure_arr = sfx_pure_arr.T
    print(f'SFX+4dB TP-safe: boost={boost_db:.2f}dB -> WAV I={sfx_plus_ebu["I_LUFS"]} TP={sfx_plus_ebu["TP_dBTP"]} | AAC I={sfx_plus_aac_ebu["I_LUFS"]} TP={sfx_plus_aac_ebu["TP_dBTP"]}', flush=True)

    # Mix with BGM: single static gain + oversampled TP pre-limiter (inner 0.85) + final alimiter limit=0.871
    premix_v2_path = bdir / 'premix_v2_float.wav'
    sf.write(str(premix_v2_path), (bgm_v2 + sfx_pure_arr).T, SR, subtype='FLOAT')
    mix_v2_path = audio_dir / 'mix_with_bgm_v2.wav'
    os_chain_mix = 'aresample=192000,alimiter=limit=0.85:level=false:latency=true:attack=3:release=60,aresample=48000'
    chain_mix_tail = f'{os_chain_mix},{LIMITER_AF}'

    g_db = TARGET_MIX_LUFS - ba.measure_ebur128(premix_v2_path)['I_LUFS']
    mix_wav_ebu = mix_aac_ebu = mix_arr = None
    for it in range(8):
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-i', str(premix_v2_path),
            '-af', f'volume={g_db:.4f}dB,{chain_mix_tail}', '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le', str(mix_v2_path),
        ], check=True)
        mix_wav_ebu = ba.measure_ebur128(mix_v2_path)
        mix_aac_ebu, _ = aac_roundtrip_ebu(mix_v2_path, 'mix')
        mix_arr, _ = sf.read(str(mix_v2_path), dtype='float64')
        mix_arr = mix_arr.T
        wtp, atp = mix_wav_ebu['TP_dBTP'], mix_aac_ebu['TP_dBTP']
        wi, ai = mix_wav_ebu['I_LUFS'], mix_aac_ebu['I_LUFS']
        print(f'Mix v2 it{it}: g={g_db:+.3f}dB -> WAV I={wi} TP={wtp} | AAC I={ai} TP={atp}', flush=True)
        if -14.95 <= ai <= -14.15 and wtp <= -1.2 and atp <= -1.2:
            break
        adj = TARGET_MIX_LUFS - ai
        if atp > -1.2:
            adj = min(adj, -(atp - (-1.3)))
        if abs(adj) < 0.03:
            adj = -0.08 if atp > -1.2 else 0.08
        g_db += adj

    LIMITER_AF_FULL_MIX = f'volume={g_db:.4f}dB,{chain_mix_tail}'
    LIMITER_AF_FULL_SFX = chain_sfx

    # Measure local SFX improvements vs v1 pure track
    v1_sfx_path = audio_dir / 'sfx_pure_track.wav'
    v1_sfx = None
    if v1_sfx_path.exists():
        v1_sfx = sf.read(str(v1_sfx_path), dtype='float64')[0].T

    def peak_win(x, t0, w):
        seg = x[:, int(round(t0 * SR)):int(round((t0 + w) * SR))]
        return float(np.max(np.abs(seg)))

    def local_improve(t0, w):
        p_new = peak_win(sfx_pure_arr, t0, w)
        p_old = peak_win(v1_sfx, t0, w) if v1_sfx is not None else None
        out = {'v2_peak_dbfs': round(20 * math.log10(p_new + 1e-12), 2)}
        if p_old is not None and p_old > 0:
            out['v1_peak_dbfs'] = round(20 * math.log10(p_old + 1e-12), 2)
            out['sfx_peak_boost_db'] = round(20 * math.log10(p_new / p_old), 2)
        return out

    def bgm_duck_at(t_center):
        seg = duck_db[int(round((t_center - 0.02) * SR)):int(round((t_center + 0.08) * SR))]
        return round(float(seg.min()), 2) if seg.size else 0.0

    report = {
        'sr': SR, 'duration_s': DUR, 'samples': N,
        'limiter_filter': LIMITER_AF,
        'limiter_chain_sfx_only': LIMITER_AF_FULL_SFX,
        'limiter_chain_mix': LIMITER_AF_FULL_MIX,
        'true_peak_target_dbtp': -1.2,
        'bgm_orig_ebur128': bgm_orig_ebu,
        'bgm_clean_ducked_v2_ebur128_wav': bgm_v2_ebu,
        'sfx_cal_db': round(sfx_cal_db, 4),
        'sfx_boost_db_used': round(boost_db, 3),
        'mix_static_gain_db': round(g_db, 4),
        'files': {
            'sfx_pure_track_v2.wav': {
                'path': str(sfx_pure_v2_path),
                'ebur128_wav': sfx_pure_v2_ebu,
                'sample_peak_abs': float(np.max(np.abs(sfx_pure_arr))),
                'gaps': {
                    'gap1_full_[16.626,16.8872]': ba.window_stats(sfx_pure_arr, 16.626, 16.8872),
                    'gap2_full_[93.172,93.408]': ba.window_stats(sfx_pure_arr, 93.172, 93.408),
                    'around_16.75_[16.68,16.84]': ba.window_stats(sfx_pure_arr, 16.68, 16.84),
                    'around_93.29_[93.22,93.36]': ba.window_stats(sfx_pure_arr, 93.22, 93.36),
                },
            },
            'sfx_only_plus4_v2.wav': {
                'path': str(sfx_plus_v2_path),
                'ebur128_wav': sfx_plus_ebu,
                'ebur128_aac_preview': sfx_plus_aac_ebu,
                'sample_peak_abs': float(np.max(np.abs(sfx_plus_arr))),
                'gaps': {
                    'gap1_full_[16.626,16.8872]': ba.window_stats(sfx_plus_arr, 16.626, 16.8872),
                    'gap2_full_[93.172,93.408]': ba.window_stats(sfx_plus_arr, 93.172, 93.408),
                    'around_16.75_[16.68,16.84]': ba.window_stats(sfx_plus_arr, 16.68, 16.84),
                    'around_93.29_[93.22,93.36]': ba.window_stats(sfx_plus_arr, 93.22, 93.36),
                },
            },
            'mix_with_bgm_v2.wav': {
                'path': str(mix_v2_path),
                'ebur128_wav': mix_wav_ebu,
                'ebur128_aac_preview': mix_aac_ebu,
                'sample_peak_abs': float(np.max(np.abs(mix_arr))),
                'gaps_wav': {
                    'gap1_full_[16.626,16.8872]': ba.window_stats(mix_arr, 16.626, 16.8872),
                    'gap2_full_[93.172,93.408]': ba.window_stats(mix_arr, 93.172, 93.408),
                    'around_16.75_[16.68,16.84]': ba.window_stats(mix_arr, 16.68, 16.84),
                    'around_93.29_[93.22,93.36]': ba.window_stats(mix_arr, 93.22, 93.36),
                },
            },
        },
        'action_point_clarity': {
            'J04_boundary_10.5104': {**local_improve(10.5104, 0.25), 'bgm_lowmid_duck_db': bgm_duck_at(10.52)},
            'J10_gate_34.955': {**local_improve(34.955, 0.18), 'bgm_lowmid_duck_db': bgm_duck_at(34.97)},
            'J28_latch_first_108.2894': {**local_improve(108.2894, 0.12), 'bgm_lowmid_duck_db': bgm_duck_at(108.35)},
            'J29_block_110.4151': {**local_improve(110.4151, 0.25), 'bgm_lowmid_duck_db': bgm_duck_at(110.44)},
        },
        'boom_meta': {'boom_count': 3, 'boom_times_s': ba.BOOM_TIMES},
    }

    # Assertions on WAV masters: limiter sample peak ceiling & TP & clean gaps
    for key in ['sfx_pure_track_v2.wav', 'sfx_only_plus4_v2.wav', 'mix_with_bgm_v2.wav']:
        info = report['files'][key]
        assert info['sample_peak_abs'] <= 0.8715, f'{key} sample peak {info["sample_peak_abs"]} > 0.8715'
    assert report['files']['sfx_only_plus4_v2.wav']['ebur128_wav']['TP_dBTP'] <= -1.2
    assert report['files']['sfx_only_plus4_v2.wav']['ebur128_aac_preview']['TP_dBTP'] <= -1.2
    assert report['files']['mix_with_bgm_v2.wav']['ebur128_wav']['TP_dBTP'] <= -1.2
    assert report['files']['mix_with_bgm_v2.wav']['ebur128_aac_preview']['TP_dBTP'] <= -1.2
    for key in ['sfx_pure_track_v2.wav', 'sfx_only_plus4_v2.wav', 'mix_with_bgm_v2.wav']:
        gw = report['files'][key]['gaps_wav'] if 'gaps_wav' in report['files'][key] else report['files'][key]['gaps']
        assert gw['gap1_full_[16.626,16.8872]']['max_abs'] < 1e-6, f'{key} gap1 not zero: {gw["gap1_full_[16.626,16.8872]"]}'
        assert gw['gap2_full_[93.172,93.408]']['max_abs'] < 1e-6, f'{key} gap2 not zero: {gw["gap2_full_[93.172,93.408]"]}'

    (audio_dir / 'audio_qc_report_v2.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print('Wrote', audio_dir / 'audio_qc_report_v2.json')
    print('Action point clarity improvements:', json.dumps(report['action_point_clarity'], ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
