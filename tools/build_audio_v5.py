import importlib.util
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent


def load_mod(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


v2 = load_mod('build_audio_v2_for_v5', ROOT / 'tools' / 'build_audio_v2.py')
ba3 = load_mod('build_audio_base_for_v5', ROOT / 'tools' / 'build_audio.py')

SR = v2.SR
N = v2.N
LIMITER_AF = ba3.LIMITER_AF  # alimiter=limit=0.871:level=false:latency=true:attack=5:release=60 (-1.2 dBFS)

assert LIMITER_AF.startswith('alimiter=limit=0.871'), f'Unexpected outer limiter: {LIMITER_AF}'
assert SR == 48000 and N == 7674960 and abs(N / SR - 159.895) < 1e-9, (SR, N)


def run_chain(in_wav, af, out_wav):
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(in_wav), '-af', af,
        '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s24le', str(out_wav),
    ], check=True)


def measure_wav(path):
    return ba3.measure_ebur128(path)


def aac192_preview_ebu(wav_path, tag):
    bdir = ROOT / 'build' / 'v5_audio'
    bdir.mkdir(parents=True, exist_ok=True)
    m4a = bdir / f'{tag}_aac192.m4a'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(wav_path), '-c:a', 'aac', '-b:a', '192k', '-ar', str(SR), '-ac', '2', str(m4a)], check=True)
    return ba3.measure_ebur128(m4a)


def window_max_abs(arr, t0, t1):
    s = arr[:, int(round(t0 * SR)):int(round(t1 * SR))]
    return float(np.max(np.abs(s))) if s.size else 0.0


def converge_gain(in_wav, tail_builder, out_wav, tag, target_i=-14.5, tol_lo=-14.85, tol_hi=-14.15):
    """Find static gain + inner 192k limiter level meeting AAC 192k I window and TP <= -1.2 dBTP on WAV & AAC."""
    base_ebu = measure_wav(in_wav)
    inner_candidates = [0.85, 0.83, 0.82, 0.81, 0.80, 0.78, 0.76] if 'sfx_only' in tag else [0.85, 0.84, 0.83, 0.82]
    best = None
    for inner in inner_candidates:
        tail = tail_builder(inner)
        g_db = target_i - base_ebu['I_LUFS']
        for it in range(10):
            run_chain(in_wav, f'volume={g_db:.4f}dB,{tail}', out_wav)
            w_ebu = measure_wav(out_wav)
            a_ebu = aac192_preview_ebu(out_wav, f'{tag}_{inner:.2f}_it{it}')
            print(f'{tag} inner={inner:.3f} it{it}: g={g_db:.3f} WAV I={w_ebu["I_LUFS"]} TP={w_ebu["TP_dBTP"]} | AAC192 I={a_ebu["I_LUFS"]} TP={a_ebu["TP_dBTP"]}', flush=True)
            tp_ok = w_ebu['TP_dBTP'] <= -1.2 and a_ebu['TP_dBTP'] <= -1.2
            i_ok = tol_lo <= a_ebu['I_LUFS'] <= tol_hi and tol_lo <= w_ebu['I_LUFS'] <= tol_hi + 0.35
            if tp_ok and i_ok:
                return {'static_gain_db': round(g_db, 4), 'inner_limit_192k': inner, 'wav_ebu': w_ebu, 'aac192_ebu': a_ebu,
                        'chain': f'volume={g_db:.4f}dB,{tail}'}
            # Track best attempt by combined error if loop needs inner adjustment
            err = abs(a_ebu['I_LUFS'] - target_i) + max(0.0, a_ebu['TP_dBTP'] + 1.2) * 4 + max(0.0, w_ebu['TP_dBTP'] + 1.2) * 4
            if best is None or err < best['err']:
                best = {'err': err}
            adj = target_i - a_ebu['I_LUFS']
            if a_ebu['TP_dBTP'] > -1.25 or w_ebu['TP_dBTP'] > -1.25:
                # Too close to peak ceiling: slightly reduce gain; inner limiter will relax peaks on next outer loop if needed
                adj = min(adj, -(max(a_ebu['TP_dBTP'], w_ebu['TP_dBTP']) - (-1.3)))
            if abs(adj) < 0.02 and not tp_ok:
                adj = -0.06
            g_db += adj
        # inner did not converge cleanly -> next inner limiter candidate
    raise RuntimeError(f'{tag} failed to converge loudness/TP with TP-safe chains (last best err={best["err"]:.3f})')


def main():
    audio_dir = ROOT / 'audio'
    bdir = ROOT / 'build' / 'v5_audio'
    audio_dir.mkdir(exist_ok=True)
    bdir.mkdir(parents=True, exist_ok=True)

    # 1. SFX events: unmodified build_audio.py already places J11 marimba and J35 harps at exact storyboard times.
    base_sfx, meta = ba3.build_events()
    sfx = base_sfx.copy()
    for t_on in [10.5104, 11.5732, 12.6360]:
        v2.add_dry(sfx, ba3.make_thud(88.0, 145.0, dur=0.45, woody=True, body_amp=1.1), t_on, gain=0.26)
    v2.add_dry(sfx, ba3.make_chime(ba3.NOTE['F5'], dur=0.55, lpf=3500.0), 34.955, gain=0.22)
    v2.add_dry(sfx, ba3.make_conduction(), 36.018, gain=0.12)
    for p in ba3.ROLL_P:
        v2.add_dry(sfx, ba3.make_latch(), ba3.B(52) + p * ba3.SIX, gain=0.14)
    v2.add_dry(sfx, v2.make_breaker_clack(), 110.4151, gain=0.22)
    v2.add_dry(sfx, ba3.make_thud(72.0, 125.0, dur=0.5), 110.4151, gain=0.22)

    sfx_clean = v2.clean_sfx_tail_and_gaps(sfx)
    raw_path = bdir / 'sfx_raw_v5.wav'
    sf.write(str(raw_path), sfx_clean.T, SR, subtype='FLOAT')

    # 2. BGM identical V2/V3 processing (low-mid ducking + exact silence gaps + end fade)
    bgm_dec = ba3.decode_pcm_float(ROOT / 'assets' / 'bgm' / 'we-never.mp3')
    bgm = np.zeros((2, N), dtype=np.float64)
    n_copy = min(N, bgm_dec.shape[1])
    bgm[:, :n_copy] = bgm_dec[:, :n_copy]
    bgm_orig_wav = bdir / 'bgm_orig_ref_v5.wav'
    sf.write(str(bgm_orig_wav), bgm.T, SR, subtype='FLOAT')
    bgm_orig_ebu = measure_wav(bgm_orig_wav)

    bgm_v5, _ = v2.apply_bgm_lowmid_ducking_and_gaps(bgm)
    bgm_v5_wav = audio_dir / 'bgm_clean_ducked_v5.wav'
    sf.write(str(bgm_v5_wav), bgm_v5.T, SR, subtype='FLOAT')

    # 3. Calibrate SFX pure bus (~6 dB below original BGM), outer limiter 0.871
    raw_ebu = measure_wav(raw_path)
    cal_db = (bgm_orig_ebu['I_LUFS'] - 6.0) - raw_ebu['I_LUFS']
    cal_wav = bdir / 'sfx_cal_v5.wav'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-i', str(raw_path), '-af', f'volume={cal_db:.4f}dB',
        '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', str(cal_wav),
    ], check=True)
    sfx_pure_v5 = audio_dir / 'sfx_pure_track_v5.wav'
    ba3.run_limiter_file(cal_wav, sfx_pure_v5)
    sfx_pure_ebu = measure_wav(sfx_pure_v5)
    sfx_pure_arr = sf.read(str(sfx_pure_v5), dtype='float64')[0].T

    # 4. SFX-only deliverable WAV: converges to ~-14.5 LUFS integrated (target window -15 ~ -14 LUFS) & TP <= -1.2
    sfx_out_wav = audio_dir / 'sfx_only_v5.wav'
    sfx_res = converge_gain(
        sfx_pure_v5,
        lambda inner: f'aresample=192000,alimiter=limit={inner:.3f}:level=false:latency=true:attack=3:release=60,aresample=48000,{LIMITER_AF}',
        sfx_out_wav, 'sfx_only', target_i=-14.5, tol_lo=-14.85, tol_hi=-14.15
    )

    # 5. With-BGM master mix WAV: premix + static gain + 192k inner limiter + outer 0.871 alimiter
    premix = bdir / 'premix_v5.wav'
    sf.write(str(premix), (bgm_v5 + sfx_pure_arr).T, SR, subtype='FLOAT')
    mix_out_wav = audio_dir / 'mix_with_bgm_v5.wav'
    mix_res = converge_gain(
        premix,
        lambda inner: f'aresample=192000,alimiter=limit={inner:.3f}:level=false:latency=true:attack=3:release=60,aresample=48000,{LIMITER_AF}',
        mix_out_wav, 'mix_with_bgm', target_i=-14.5, tol_lo=-14.85, tol_hi=-14.15
    )

    # Beat event timing verification from meta event log
    evs = meta['events']
    marimba_t = sorted(round(e['t'], 4) for e in evs if e['tag'].startswith('J11 device '))
    star_harp_t = sorted(round(e['t'], 4) for e in evs if e['tag'].startswith('J35 star harp'))
    badge_d4_t = sorted(round(e['t'], 4) for e in evs if e['tag'] == 'J35 badge D4')
    assert len(marimba_t) == 4 and all(abs(a - b) <= 0.001 for a, b in zip(marimba_t, [38.144, 39.206, 40.269, 41.332])), marimba_t
    assert len(star_harp_t) == 4 and all(abs(a - b) <= 0.0005 for a, b in zip(star_harp_t, [135.923, 136.454, 136.985, 137.517])), star_harp_t
    assert badge_d4_t == [139.908], badge_d4_t

    beat_events = {
        'j11_marimba_s': marimba_t,
        'j35_star_harp_s': star_harp_t,
        'j35_badge_lock_s': 139.908,
        'j39_roll_start_s': 155.053336,
        'j39_badge_lock_s': 156.913264,
    }

    # Verify music vacuum gaps on final limited WAVs
    gaps_report = {}
    for name, p in [('mix_with_bgm_v5.wav', mix_out_wav), ('sfx_only_v5.wav', sfx_out_wav)]:
        arr = sf.read(str(p), dtype='float64')[0].T
        assert arr.shape[1] == N, (name, arr.shape)
        g1 = window_max_abs(arr, 16.68, 16.84)
        g2 = window_max_abs(arr, 93.22, 93.36)
        gaps_report[name] = {'16.68_16.84_max_abs': g1, '93.22_93.36_max_abs': g2, 'duration_s': arr.shape[1] / SR}
        assert g1 < 1e-4 and g2 < 1e-4, f'{name} gap not silent: {g1}, {g2}'

    report = {
        'limiter_outer': LIMITER_AF,
        'limiter_outer_dBFS': -1.2,
        'target_lufs_window': [-15.0, -14.0],
        'target_true_peak_max_dBTP': -1.0,
        'beat_events': beat_events,
        'bgm_clean_ducked_ebu': measure_wav(bgm_v5_wav),
        'sfx_pure_track_ebu': sfx_pure_ebu,
        'files': {
            'mix_with_bgm_v5.wav': {'path': str(mix_out_wav), **mix_res},
            'sfx_only_v5.wav': {'path': str(sfx_out_wav), **sfx_res},
        },
        'gaps_wav': gaps_report,
    }
    (audio_dir / 'audio_qc_report_v5.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print('V5 AUDIO BUILD DONE:', json.dumps({
        'beat_events': beat_events,
        'mix_aac192': mix_res['aac192_ebu'], 'sfx_aac192': sfx_res['aac192_ebu'],
        'mix_wav': mix_res['wav_ebu'], 'sfx_wav': sfx_res['wav_ebu'],
    }, ensure_ascii=False, indent=2), flush=True)


if __name__ == '__main__':
    main()
